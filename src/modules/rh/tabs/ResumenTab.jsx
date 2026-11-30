import { createElement } from "react";
import { BriefcaseBusiness, CalendarDays, ClipboardCheck, UsersRound } from "lucide-react";
import { EstadoBadge, Fila, Panel } from "../components/Comunes";
import { fecha } from "../utils/formato";

export default function ResumenTab({ summary, pending, vacancies, employeeName, typeName, onVerAusencias, onVerVacante }) {
  const metricas = [
    ["Personal activo", summary.empleadosActivos, UsersRound],
    ["Ausencias por resolver", summary.ausenciasPendientes, CalendarDays],
    ["Vacantes abiertas", summary.vacantesAbiertas, BriefcaseBusiness],
    ["Evaluaciones en borrador", summary.evaluacionesBorrador, ClipboardCheck],
  ];
  const abiertas = vacancies.filter((v) => v.estado === "ABIERTA");
  return (
    <>
      <div className="rh-grid rh-grid-four">
        {metricas.map(([label, count, icon]) => (
          <section className="rh-metric" key={label}>
            {createElement(icon, { size: 21 })}
            <strong>{count ?? "—"}</strong>
            <span>{label}</span>
          </section>
        ))}
      </div>
      <div className="rh-grid rh-grid-two">
        <Panel titulo="Pendientes de aprobación">
          {pending.length ? pending.slice(0, 6).map((a) => (
            <Fila key={a.id} titulo={employeeName(a.empleadoId)} detalle={`${typeName(a.tipoId)} · ${fecha(a.desde)} – ${fecha(a.hasta)}`}>
              <EstadoBadge estado="PENDIENTE" />
            </Fila>
          )) : <p className="rh-empty">Sin solicitudes pendientes.</p>}
          <button className="rh-link" onClick={onVerAusencias}>Ver todas →</button>
        </Panel>
        <Panel titulo="Vacantes abiertas">
          {abiertas.slice(0, 6).map((v) => (
            <Fila key={v.id} titulo={v.titulo} detalle={`Desde ${fecha(v.fechaApertura)}`}>
              <button className="rh-link" onClick={() => onVerVacante(v.id)}>Ver candidatos →</button>
            </Fila>
          ))}
          {!abiertas.length && <p className="rh-empty">No hay vacantes abiertas.</p>}
        </Panel>
      </div>
    </>
  );
}
