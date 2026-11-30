import { useState } from "react";
import { rhPost, rhPut } from "../services/rh";
import { EmpleadoSelect, EstadoBadge, Fila, Panel } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { fecha, hoy, nombreCompleto, numeroONulo } from "../utils/formato";

const evaluacionVacia = () => ({ periodoDesde: hoy(), periodoHasta: hoy(), objetivos: "", comentarios: "", calificacion: "" });

export default function EvaluacionesTab({ rh, empleado, reviews }) {
  const { manage, busy, ejecutar, employees, employeeId, setEmployeeId } = rh;
  const [form, setForm] = useState(evaluacionVacia);
  const set = (key) => campo(form, setForm, key);
  const crear = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await rhPost("/evaluaciones", { ...form, empleadoId: Number(employeeId), calificacion: numeroONulo(form.calificacion) });
      setForm(evaluacionVacia());
    });
  };
  return (
    <>
      <div className="rh-grid rh-grid-two">
        <Panel titulo={`Evaluaciones de ${empleado ? nombreCompleto(empleado) : "la persona seleccionada"}`}>
          {reviews.map((r) => (
            <Fila key={r.id} titulo={`${fecha(r.periodoDesde)} – ${fecha(r.periodoHasta)}`} detalle={r.objetivos || "Sin objetivos"}>
              <div>
                <EstadoBadge estado={r.estado} />
                {r.calificacion != null && <strong>{r.calificacion}/5</strong>}
                {manage && r.estado === "BORRADOR" && (
                  <button className="rh-link" disabled={busy} onClick={() => ejecutar(() => rhPost(`/evaluaciones/${r.id}/finalizar`))}>Finalizar</button>
                )}
              </div>
            </Fila>
          ))}
          {!reviews.length && <p className="rh-empty">No hay evaluaciones para esta persona.</p>}
        </Panel>
        <Panel titulo="Nueva evaluación">
          {manage && (
            <form className="rh-form" onSubmit={crear}>
              <label>Empleado<EmpleadoSelect employees={employees} required value={employeeId} onChange={setEmployeeId} /></label>
              <div className="rh-fields">
                <label>Desde<input type="date" required value={form.periodoDesde} onChange={set("periodoDesde")} /></label>
                <label>Hasta<input type="date" required value={form.periodoHasta} onChange={set("periodoHasta")} /></label>
              </div>
              <label>Objetivos<textarea value={form.objetivos} onChange={set("objetivos")} /></label>
              <label>Comentarios<textarea value={form.comentarios} onChange={set("comentarios")} /></label>
              <label>Calificación de 0 a 5<input type="number" min="0" max="5" step="0.01" value={form.calificacion} onChange={set("calificacion")} /></label>
              <button className="rh-primary" disabled={busy}>Guardar borrador</button>
            </form>
          )}
        </Panel>
      </div>
      {employeeId && manage && reviews.some((r) => r.estado === "BORRADOR") && <CorregirEvaluacion rh={rh} reviews={reviews} />}
    </>
  );
}

function CorregirEvaluacion({ rh, reviews }) {
  const { busy, ejecutar, employeeId } = rh;
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(null);
  const set = (key) => campo(form, setForm, key);
  const elegir = (id) => {
    const r = reviews.find((item) => String(item.id) === id);
    setEditId(id);
    setForm(r ? { periodoDesde: r.periodoDesde, periodoHasta: r.periodoHasta, objetivos: r.objetivos || "", comentarios: r.comentarios || "", calificacion: r.calificacion ?? "" } : null);
  };
  const guardar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await rhPut(`/evaluaciones/${editId}`, { ...form, empleadoId: Number(employeeId), calificacion: numeroONulo(form.calificacion) });
      setEditId(""); setForm(null);
    });
  };
  return (
    <Panel titulo="Corregir evaluación en borrador">
      <form className="rh-form" onSubmit={guardar}>
        <label>Evaluación
          <select required value={editId} onChange={(e) => elegir(e.target.value)}>
            <option value="">Selecciona un borrador</option>
            {reviews.filter((r) => r.estado === "BORRADOR").map((r) => (
              <option key={r.id} value={r.id}>#{r.id} · {fecha(r.periodoDesde)} – {fecha(r.periodoHasta)}</option>
            ))}
          </select>
        </label>
        {form && (
          <>
            <div className="rh-fields">
              <label>Desde<input type="date" required value={form.periodoDesde} onChange={set("periodoDesde")} /></label>
              <label>Hasta<input type="date" required value={form.periodoHasta} onChange={set("periodoHasta")} /></label>
              <label>Calificación<input type="number" min="0" max="5" step="0.01" value={form.calificacion} onChange={set("calificacion")} /></label>
            </div>
            <label>Objetivos<textarea value={form.objetivos} onChange={set("objetivos")} /></label>
            <label>Comentarios<textarea value={form.comentarios} onChange={set("comentarios")} /></label>
            <button className="rh-primary" disabled={busy}>Guardar corrección</button>
          </>
        )}
      </form>
    </Panel>
  );
}
