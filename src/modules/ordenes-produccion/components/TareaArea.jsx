import { useRef, useState } from "react";
import { getUser, hasPermission } from "../../auth/services/authService";
import { registrarAvanceMiArea } from "../services/ordenesProduccion";
import { estaAtrasada, fechaCorta, numero } from "../utils/trabajoArea";

const ESTADOS = { PENDIENTE: "Pendiente", EN_PROCESO: "En proceso", TERMINADA: "Terminada" };

function Receta({ tarea }) {
  const secciones = [
    ["Cómo se hace", tarea.instruccionesTecnicas],
    ["Cortes y medidas", tarea.indicacionesCorte],
    ["Dobleces y medidas", tarea.indicacionesDoblez],
    ["Revisión de calidad", tarea.criteriosCalidad],
  ].filter(([, texto]) => texto);
  return (
    <details className="tarea-area-receta">
      <summary>Instrucciones y materiales</summary>
      {secciones.length
        ? secciones.map(([titulo, texto]) => <section key={titulo}><h4>{titulo}</h4><p>{texto}</p></section>)
        : <p>Esta operación aún no tiene instrucciones capturadas.</p>}
      <h4>Materiales del producto</h4>
      <ul>{(tarea.materiales || []).map((m) => (
        <li key={m.codigo}>{m.nombre}: {numero(m.cantidadRequerida)} {m.unidad}</li>
      ))}</ul>
    </details>
  );
}

export default function TareaArea({ tarea, mostrarArea = false, onRegistrado }) {
  const usuario = getUser();
  const puedeRegistrar = ["ACTION_AREA_PROGRESS", "ACTION_PRODUCTION_PROGRESS"].some((permiso) => hasPermission(usuario, permiso));
  const [cantidad, setCantidad] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const solicitud = useRef(null);
  const disponible = Number(tarea.cantidadDisponible);
  const avance = Math.min(100, 100 * Number(tarea.cantidadCompletada) / Math.max(1, Number(tarea.cantidadPlaneada)));
  const cambiar = (guardar) => (e) => { solicitud.current = null; guardar(e.target.value); };

  const registrar = async (e) => {
    e.preventDefault();
    const piezas = Number(cantidad);
    if (!(piezas > 0 && piezas <= disponible)) {
      setAviso({ error: true, texto: `Captura una cantidad mayor a cero y hasta ${numero(disponible)} piezas.` });
      return;
    }
    solicitud.current ||= crypto.randomUUID();
    try {
      setGuardando(true);
      await registrarAvanceMiArea(tarea.ordenId, tarea.operacionId, { solicitudId: solicitud.current, cantidad: piezas, observaciones });
      solicitud.current = null;
      setCantidad("");
      setObservaciones("");
      setAviso({ texto: piezas === 1 ? "Se registró 1 pieza." : `Se registraron ${numero(piezas)} piezas.` });
      await onRegistrado?.();
    } catch (err) {
      setAviso({ error: true, texto: err.message || "No se pudo registrar el avance" });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <article className="tarea-area" aria-label={`${tarea.operacion}, ${tarea.producto}`}>
      <header>
        <div>
          <h3>{tarea.operacion}</h3>
          <p>{tarea.producto}</p>
          <small>
            {tarea.ordenFolio}{mostrarArea ? ` · ${tarea.area}` : ""} · {tarea.centroTrabajo}
            {tarea.fechaCompromiso && <span className={estaAtrasada(tarea) ? "es-atrasada" : ""}> · Entrega {fechaCorta(tarea.fechaCompromiso)}</span>}
          </small>
        </div>
        <span className={`tarea-area-estado es-${tarea.estado.toLowerCase()}`}>{ESTADOS[tarea.estado]}</span>
      </header>
      <div className="tarea-area-avance">
        <div className="tarea-area-barra"><span style={{ width: `${avance}%` }} /></div>
        <span><strong>{numero(tarea.cantidadCompletada)}</strong> de {numero(tarea.cantidadPlaneada)}</span>
      </div>
      {tarea.estado !== "TERMINADA" && disponible <= 0 && <p className="tarea-area-espera">Esperando piezas del paso anterior.</p>}
      {tarea.estado !== "TERMINADA" && disponible > 0 && puedeRegistrar && (
        <form onSubmit={registrar} noValidate>
          <label>Piezas terminadas
            <input className="form-control" type="number" inputMode="decimal" min="0.001" step="0.001" max={disponible}
              placeholder={`Hasta ${numero(disponible)}`} value={cantidad} onChange={cambiar(setCantidad)} />
          </label>
          <label>Observaciones
            <input className="form-control" maxLength={500} placeholder="Opcional" value={observaciones} onChange={cambiar(setObservaciones)} />
          </label>
          <button className="btn btn-primary" disabled={guardando}>{guardando ? "Guardando…" : "Registrar avance"}</button>
        </form>
      )}
      {aviso && <p className={`tarea-area-aviso${aviso.error ? " es-error" : ""}`} role={aviso.error ? "alert" : "status"}>{aviso.texto}</p>}
      <Receta tarea={tarea} />
    </article>
  );
}
