import { useEffect, useRef, useState } from "react";
import { getUser, hasPermission } from "../../auth/services/authService";
import { listarTrabajadoresMiArea, registrarAvancesMiArea } from "../services/ordenesProduccion";
import { estaAtrasada, fechaCorta, maximoPorRegistrar, numero } from "../utils/trabajoArea";

function Instrucciones({ tarea }) {
  const secciones = [
    ["Cómo se hace", tarea.instruccionesTecnicas],
    ["Cortes y medidas", tarea.indicacionesCorte],
    ["Dobleces y medidas", tarea.indicacionesDoblez],
    ["Revisión de calidad", tarea.criteriosCalidad],
  ].filter(([, texto]) => texto);
  if (!secciones.length) return null;
  return (
    <details>
      <summary>Instrucciones</summary>
      {secciones.map(([titulo, texto]) => <section key={titulo}><h4>{titulo}</h4><p>{texto}</p></section>)}
    </details>
  );
}

function Paso({ tarea, maximo, valor, editable, onCambiar }) {
  const avance = Math.min(100, 100 * Number(tarea.cantidadCompletada) / Math.max(1, Number(tarea.cantidadPlaneada)));
  const porPieza = tarea.repeticionesPlaneadas / Number(tarea.cantidadPlaneada);
  const excede = valor !== "" && !(Number(valor) >= 0 && Number(valor) <= maximo);
  const terminada = tarea.estado === "TERMINADA";
  return (
    <li className={tarea.propia ? "" : "es-ajena"}>
      <div className="ruta-paso-nombre">
        <strong>{tarea.operacion}</strong>
        <small>{tarea.area || "Sin área"}{porPieza > 1 && ` · ${numero(porPieza)} por pieza`}</small>
        <Instrucciones tarea={tarea} />
      </div>
      <div className="ruta-paso-avance">
        <span><strong>{numero(tarea.cantidadCompletada)}</strong> de {numero(tarea.cantidadPlaneada)}</span>
        <div className="tarea-area-barra"><span className={terminada ? "es-completa" : ""} style={{ width: `${avance}%` }} /></div>
      </div>
      <div className="ruta-paso-captura">
        {terminada ? <span className="ruta-paso-nota">Terminada</span>
          : !editable ? (tarea.propia && !tarea.registrable && <span className="ruta-paso-nota">Lo registra el responsable del área</span>)
            : maximo <= 0 && valor === "" ? <span className="ruta-paso-nota">Espera el paso anterior</span>
              : <>
                <input className={`form-control${excede ? " is-invalid" : ""}`} type="number" inputMode="decimal" min="0" max={maximo} step="any"
                  aria-label={`Piezas de ${tarea.operacion}, ${tarea.producto}, ${tarea.ordenFolio}`} aria-invalid={excede}
                  placeholder="0" value={valor} onChange={(e) => onCambiar(e.target.value)} />
                <button type="button" className="btn btn-outline-primary" aria-label={`Poner las ${numero(maximo)} piezas posibles de ${tarea.operacion}`}
                  onClick={() => onCambiar(maximo ? String(maximo) : "")}>Máx. {numero(maximo)}</button>
                {excede && <small role="alert">Puedes registrar hasta {numero(maximo)}.</small>}
              </>}
      </div>
    </li>
  );
}

/** Todas las operaciones de cada producto. Se capturan las que se hicieron y se guardan juntas. */
export default function CapturaAvances({ rutas, onRegistrado }) {
  const usuario = getUser();
  const puedeRegistrar = ["ACTION_AREA_PROGRESS", "ACTION_PRODUCTION_PROGRESS"].some((permiso) => hasPermission(usuario, permiso));
  const [captura, setCaptura] = useState({});
  const [observaciones, setObservaciones] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const solicitud = useRef(null);
  const [trabajadores, setTrabajadores] = useState([]);
  const [trabajador, setTrabajador] = useState("");

  useEffect(() => {
    if (!puedeRegistrar) return;
    listarTrabajadoresMiArea()
      .then((lista) => setTrabajadores(Array.isArray(lista) ? lista : []))
      .catch(() => setTrabajadores([]));
  }, [puedeRegistrar]);
  const cambiar = (cantidades) => {
    solicitud.current = null;
    setAviso(null);
    setCaptura((actual) => ({ ...actual, ...cantidades }));
  };
  const editable = (tarea) => puedeRegistrar && tarea.registrable && tarea.estado !== "TERMINADA";
  const capturadas = rutas.flatMap((ruta) => ruta.operaciones
    .filter((tarea) => editable(tarea) && Number(captura[tarea.operacionId]) > 0)
    .map((tarea) => ({
      operacionId: tarea.operacionId,
      cantidad: Number(captura[tarea.operacionId]),
      excede: Number(captura[tarea.operacionId]) > maximoPorRegistrar(tarea, ruta.operaciones, captura),
    })));

  const completar = (ruta) => {
    const cantidades = { ...captura };
    ruta.operaciones.filter(editable).forEach((tarea) => {
      cantidades[tarea.operacionId] = String(maximoPorRegistrar(tarea, ruta.operaciones, cantidades) || "");
    });
    cambiar(cantidades);
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (capturadas.some((avance) => avance.excede)) {
      setAviso({ error: true, texto: "Corrige las cantidades marcadas en rojo." });
      return;
    }
    if (!trabajador) {
      setAviso({ error: true, texto: "Elige quién hizo las piezas." });
      return;
    }
    solicitud.current ||= crypto.randomUUID();
    try {
      setGuardando(true);
      await registrarAvancesMiArea({
        solicitudId: solicitud.current,
        observaciones: observaciones.trim() || null,
        empleadoId: Number(trabajador),
        avances: capturadas.map(({ operacionId, cantidad }) => ({ operacionId, cantidad })),
      });
      solicitud.current = null;
      setCaptura((actual) => ({ ...actual, ...Object.fromEntries(capturadas.map(({ operacionId }) => [operacionId, ""])) }));
      setObservaciones("");
      setAviso({ texto: capturadas.length === 1 ? "Se guardó 1 operación." : `Se guardaron ${capturadas.length} operaciones.` });
      await onRegistrado?.();
    } catch (err) {
      setAviso({ error: true, texto: err.message || "No se pudo guardar el avance" });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form className="tareas-area" onSubmit={guardar} noValidate>
      {rutas.map((ruta) => (
        <section className="tarea-area" key={ruta.partidaId} aria-label={`${ruta.producto}, ${ruta.ordenFolio}`}>
          <header>
            <div>
              <h3>{ruta.producto}</h3>
              <small>
                {ruta.ordenFolio} · {numero(ruta.cantidadPlaneada)} {Number(ruta.cantidadPlaneada) === 1 ? "pieza" : "piezas"}
                {ruta.fechaCompromiso && <span className={estaAtrasada(ruta) ? "es-atrasada" : ""}> · Entrega {fechaCorta(ruta.fechaCompromiso)}</span>}
              </small>
            </div>
            {ruta.operaciones.some((tarea) => editable(tarea) && maximoPorRegistrar(tarea, ruta.operaciones, captura) > 0)
              && <button type="button" className="btn btn-outline-primary" disabled={guardando} onClick={() => completar(ruta)}>Poner todo lo que falta</button>}
          </header>
          <ol className="ruta-pasos">
            {ruta.operaciones.map((tarea) => (
              <Paso key={tarea.operacionId} tarea={tarea} editable={editable(tarea)} valor={captura[tarea.operacionId] ?? ""}
                maximo={maximoPorRegistrar(tarea, ruta.operaciones, captura)} onCambiar={(valor) => cambiar({ [tarea.operacionId]: valor })} />
            ))}
          </ol>
          {ruta.materiales?.length > 0 && <details>
            <summary>Materiales</summary>
            <ul>{ruta.materiales.map((m) => <li key={m.codigo}>{m.nombre}: {numero(m.cantidadRequerida)} {m.unidad}</li>)}</ul>
          </details>}
        </section>
      ))}
      {(capturadas.length > 0 || aviso) && <div className="captura-barra">
        {aviso && <p className={aviso.error ? "es-error" : ""} role={aviso.error ? "alert" : "status"}>{aviso.texto}</p>}
        {capturadas.length > 0 && <>
          <select className="form-select" aria-label="Quién hizo las piezas" value={trabajador}
            aria-invalid={aviso?.error && !trabajador}
            onChange={(e) => { solicitud.current = null; setAviso(null); setTrabajador(e.target.value); }}>
            <option value="">¿Quién hizo las piezas?</option>
            {trabajadores.map((empleado) => (
              <option key={empleado.id} value={empleado.id}>{empleado.nombre}{empleado.area ? ` · ${empleado.area}` : ""}</option>
            ))}
          </select>
          <input className="form-control" maxLength={500} aria-label="Observaciones" placeholder="Observaciones (opcional)" value={observaciones}
            onChange={(e) => { solicitud.current = null; setObservaciones(e.target.value); }} />
          <button type="button" className="btn btn-link" disabled={guardando} onClick={() => { setAviso(null); setCaptura({}); }}>Borrar</button>
          <button className="btn btn-primary" disabled={guardando}>
            {guardando ? "Guardando…" : `Guardar ${capturadas.length} ${capturadas.length === 1 ? "operación" : "operaciones"}`}
          </button>
        </>}
      </div>}
    </form>
  );
}
