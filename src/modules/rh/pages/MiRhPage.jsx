import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock3, LogIn, LogOut, UserRound } from "lucide-react";
import { rhGet, rhPost } from "../services/rh";
import { useAccion } from "../hooks/useAccion";
import { EstadoBadge, Fila, Panel, TipoSelect } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { contenido, fecha, fechaHora, hoy } from "../utils/formato";
import "./rh.css";

const solicitudVacia = () => ({ tipoId: "", desde: hoy(), hasta: hoy(), motivo: "" });
const cargarMiRh = () => Promise.all([rhGet("/me"), rhGet("/me/tipos-ausencia")]);

export default function MiRhPage() {
  const [datos, setDatos] = useState(null);
  const [tipos, setTipos] = useState([]);
  const [form, setForm] = useState(solicitudVacia);
  const [error, setError] = useState("");
  const aplicar = useCallback(([personal, catalogo]) => {
    setDatos(personal);
    setTipos(contenido(catalogo));
    setError("");
  }, []);
  const fallo = useCallback((e) => setError(e.message || "No se pudo cargar tu información de RH"), []);
  const cargar = useCallback(() => cargarMiRh().then(aplicar).catch(fallo), [aplicar, fallo]);
  useEffect(() => {
    let vigente = true;
    cargarMiRh().then((r) => vigente && aplicar(r)).catch((e) => vigente && fallo(e));
    return () => { vigente = false; };
  }, [aplicar, fallo]);
  const { busy, ejecutar } = useAccion(setError, cargar, "No se pudo completar la operación");

  const set = (key) => campo(form, setForm, key);
  const solicitar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await rhPost("/me/ausencias", { ...form, tipoId: Number(form.tipoId) });
      setForm(solicitudVacia());
    });
  };
  const abierta = datos?.asistencias?.find((a) => !a.salida);
  const tipoElegido = tipos.find((t) => String(t.id) === form.tipoId);
  const nombreTipo = (id) => tipos.find((t) => t.id === id)?.nombre || "Ausencia";

  return (
    <div className="rh-page">
      <header className="rh-hero">
        <div className="rh-kicker">PERSONAL · AUTOGESTIÓN</div>
        <h1>Mi RH</h1>
        <p>Consulta tus datos laborales, registra asistencia y solicita ausencias.</p>
      </header>
      {error && <div className="alert alert-warning">{error}</div>}
      {!datos ? (
        <div className="rh-panel">{error ? "Tu cuenta debe estar vinculada a un empleado para usar Mi RH." : "Cargando…"}</div>
      ) : (
        <>
          <div className="rh-grid rh-grid-three">
            <Panel titulo={<><UserRound size={20} /> Expediente</>}>
              <h2>{datos.nombre}</h2>
              <p>{datos.expediente?.puesto || "Puesto sin registrar"}</p>
              <div className="rh-meta">Ingreso: {fecha(datos.expediente?.fechaIngreso)}</div>
              <div className="rh-meta">Jefatura: {datos.expediente?.jefeId ? `Empleado #${datos.expediente.jefeId}` : "Sin asignar"}</div>
            </Panel>
            <Panel titulo={<><Clock3 size={20} /> Asistencia</>}>
              <h2>{abierta ? "Turno en curso" : "Fuera de turno"}</h2>
              <p>{abierta ? `Entrada: ${fechaHora(abierta.entrada)}` : "Registra tu entrada al comenzar la jornada."}</p>
              <button className="rh-primary" disabled={busy}
                onClick={() => ejecutar(() => rhPost(abierta ? "/me/asistencia/salida" : "/me/asistencia/entrada"))}>
                {abierta ? <LogOut size={17} /> : <LogIn size={17} />} {abierta ? "Registrar salida" : "Registrar entrada"}
              </button>
            </Panel>
            <Panel titulo={<><CalendarDays size={20} /> Saldos</>}>
              {datos.saldos?.map((s) => (
                <div className="rh-balance" key={s.tipoId}>
                  <span>{s.nombre}</span>
                  <strong>{s.requiereSaldo ? `${s.diasDisponibles} días` : "No requiere saldo"}</strong>
                </div>
              ))}
            </Panel>
          </div>

          <div className="rh-grid rh-grid-two">
            <Panel titulo="Solicitar ausencia">
              <form onSubmit={solicitar} className="rh-form">
                <label>Tipo<TipoSelect tipos={tipos} required value={form.tipoId} onChange={(v) => setForm({ ...form, tipoId: v })} /></label>
                <div className="rh-fields">
                  <label>Desde<input type="date" required value={form.desde} onChange={set("desde")} /></label>
                  <label>Hasta<input type="date" required value={form.hasta} onChange={set("hasta")} /></label>
                </div>
                <label>Motivo<textarea value={form.motivo} onChange={set("motivo")} maxLength={500} /></label>
                <small>
                  {tipoElegido?.diasNaturales
                    ? "Se cuentan todos los días del periodo."
                    : "Se cuentan lunes a viernes y se excluyen los feriados configurados."}
                </small>
                <button className="rh-primary" disabled={busy}>Enviar solicitud</button>
              </form>
            </Panel>
            <Panel titulo="Mis solicitudes">
              {!datos.ausencias?.length ? <p className="rh-empty">Aún no hay solicitudes.</p> : (
                <div className="rh-list">
                  {datos.ausencias.map((a) => (
                    <Fila key={a.id} titulo={nombreTipo(a.tipoId)} detalle={`${fecha(a.desde)} – ${fecha(a.hasta)} · ${a.dias} días`}>
                      <div>
                        <EstadoBadge estado={a.estado} />
                        {a.estado === "PENDIENTE" && (
                          <button className="rh-link" disabled={busy} onClick={() => ejecutar(() => rhPost(`/me/ausencias/${a.id}/cancelar`))}>Cancelar</button>
                        )}
                      </div>
                    </Fila>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <div className="rh-grid rh-grid-two">
            <Panel titulo="Contratos">
              {datos.contratos?.length ? datos.contratos.map((c) => (
                <Fila key={c.id} titulo={c.tipo} detalle={`${fecha(c.fechaInicio)} – ${fecha(c.fechaFin)}`}>
                  <EstadoBadge estado={c.estado} />
                </Fila>
              )) : <p className="rh-empty">No hay contratos registrados.</p>}
            </Panel>
            <Panel titulo="Últimas asistencias y evaluaciones">
              {datos.asistencias?.slice(0, 5).map((a) => (
                <div className="rh-list-row" key={a.id}><span>{fechaHora(a.entrada)}</span><span>{fechaHora(a.salida)}</span></div>
              ))}
              {datos.evaluaciones?.map((e) => (
                <div className="rh-list-row" key={`ev-${e.id}`}>
                  <span>Evaluación {fecha(e.periodoDesde)} – {fecha(e.periodoHasta)}</span>
                  <strong>{e.calificacion}/5</strong>
                </div>
              ))}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
