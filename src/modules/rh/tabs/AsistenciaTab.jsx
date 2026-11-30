import { useState } from "react";
import { rhPut } from "../services/rh";
import { Fila, Panel } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { fechaHora } from "../utils/formato";

export default function AsistenciaTab({ rh, attendance }) {
  const { manage, busy, ejecutar, employeeId } = rh;
  const [correction, setCorrection] = useState(null);
  const set = (key) => campo(correction, setCorrection, key);
  const abrir = (a) => setCorrection({ id: a.id, entrada: a.entrada?.slice(0, 16), salida: a.salida?.slice(0, 16) || "", nota: a.nota || "" });
  const guardar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await rhPut(`/asistencias/${correction.id}`, { entrada: correction.entrada, salida: correction.salida, nota: correction.nota });
      setCorrection(null);
    });
  };
  return (
    <Panel titulo="Registros de asistencia">
      {!employeeId ? <p className="rh-empty">Selecciona un empleado para consultar sus turnos.</p>
        : attendance.length ? attendance.map((a) => (
          <Fila key={a.id} titulo={fechaHora(a.entrada)} detalle={`Salida: ${fechaHora(a.salida)} · ${a.origen}`}>
            {a.nota && <small>{a.nota}</small>}
            {manage && <button className="rh-link" onClick={() => abrir(a)}>Corregir</button>}
          </Fila>
        )) : <p className="rh-empty">Sin registros.</p>}
      {manage && correction && (
        <form className="rh-form rh-form-inset" onSubmit={guardar}>
          <h3>Corrección de asistencia #{correction.id}</h3>
          <div className="rh-fields">
            <label>Entrada<input type="datetime-local" required value={correction.entrada} onChange={set("entrada")} /></label>
            <label>Salida<input type="datetime-local" required value={correction.salida} onChange={set("salida")} /></label>
          </div>
          <label>Justificación<input required value={correction.nota} onChange={set("nota")} /></label>
          <button className="rh-primary" disabled={busy}>Guardar corrección</button>
          <button type="button" className="rh-link" onClick={() => setCorrection(null)}>Cerrar</button>
        </form>
      )}
    </Panel>
  );
}
