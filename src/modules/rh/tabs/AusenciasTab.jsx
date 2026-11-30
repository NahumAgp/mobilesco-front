import { useState } from "react";
import { rhPost } from "../services/rh";
import { EmpleadoSelect, EstadoBadge, Fila, Panel, TipoSelect } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { fecha, hoy } from "../utils/formato";

const solicitudVacia = () => ({ tipoId: "", desde: hoy(), hasta: hoy(), motivo: "" });

export default function AusenciasTab({ rh, pending, absences }) {
  const { manage, approve, busy, ejecutar, employees, tipos, employeeId, setEmployeeId, employeeName, typeName } = rh;
  const [form, setForm] = useState(solicitudVacia);
  const set = (key) => campo(form, setForm, key);
  const resolver = (id, estado) => ejecutar(() => rhPost(`/ausencias/${id}/resolver`, { estado }));
  const crear = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await rhPost(`/empleados/${employeeId}/ausencias`, { ...form, tipoId: Number(form.tipoId) });
      setForm(solicitudVacia());
    });
  };
  return (
    <div className="rh-grid rh-grid-two">
      <Panel titulo="Solicitudes por resolver">
        {pending.length ? pending.map((a) => (
          <div className="rh-request" key={a.id}>
            <div>
              <strong>{employeeName(a.empleadoId)}</strong>
              <small>{typeName(a.tipoId)} · {fecha(a.desde)} – {fecha(a.hasta)} · {a.dias} días</small>
              {a.motivo && <p>{a.motivo}</p>}
            </div>
            {approve && (
              <div className="rh-actions">
                <button className="rh-primary" disabled={busy} onClick={() => resolver(a.id, "APROBADA")}>Aprobar</button>
                <button className="rh-secondary" disabled={busy} onClick={() => resolver(a.id, "RECHAZADA")}>Rechazar</button>
              </div>
            )}
          </div>
        )) : <p className="rh-empty">No hay solicitudes pendientes.</p>}
      </Panel>
      <Panel titulo="Solicitar por un empleado">
        {manage && (
          <form className="rh-form" onSubmit={crear}>
            <label>Empleado<EmpleadoSelect employees={employees} required value={employeeId} onChange={setEmployeeId} /></label>
            <label>Tipo<TipoSelect tipos={tipos} required value={form.tipoId} onChange={(v) => setForm({ ...form, tipoId: v })} /></label>
            <div className="rh-fields">
              <label>Desde<input type="date" value={form.desde} onChange={set("desde")} /></label>
              <label>Hasta<input type="date" value={form.hasta} onChange={set("hasta")} /></label>
            </div>
            <label>Motivo<textarea value={form.motivo} onChange={set("motivo")} /></label>
            <button className="rh-primary" disabled={busy}>Crear solicitud</button>
          </form>
        )}
        {employeeId && (
          <>
            <h3>Historial de {employeeName(Number(employeeId))}</h3>
            {absences.map((a) => (
              <Fila key={a.id} titulo={typeName(a.tipoId)} detalle={`${fecha(a.desde)} – ${fecha(a.hasta)}`}>
                <EstadoBadge estado={a.estado} />
              </Fila>
            ))}
          </>
        )}
      </Panel>
    </div>
  );
}
