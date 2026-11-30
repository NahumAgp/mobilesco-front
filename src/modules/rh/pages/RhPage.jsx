import { createElement, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ClipboardCheck, Clock3, FileText, UserRoundSearch, UsersRound } from "lucide-react";
import { getUser, hasPermission } from "../../auth/services/authService";
import { useAccion } from "../hooks/useAccion";
import { useCandidaturas, useEmpleadoRh, useRhGeneral } from "../hooks/useRhDatos";
import { EmpleadoSelect } from "../components/Comunes";
import { nombreCompleto } from "../utils/formato";
import ResumenTab from "../tabs/ResumenTab";
import EquipoTab from "../tabs/EquipoTab";
import AusenciasTab from "../tabs/AusenciasTab";
import AsistenciaTab from "../tabs/AsistenciaTab";
import ReclutamientoTab from "../tabs/ReclutamientoTab";
import EvaluacionesTab from "../tabs/EvaluacionesTab";
import ConfiguracionTab from "../tabs/ConfiguracionTab";
import "./rh.css";

const TABS = [
  ["resumen", "Resumen", UsersRound], ["equipo", "Equipo", UsersRound],
  ["ausencias", "Ausencias", CalendarDays], ["asistencia", "Asistencia", Clock3],
  ["reclutamiento", "Reclutamiento", UserRoundSearch], ["evaluaciones", "Evaluaciones", ClipboardCheck],
  ["configuracion", "Configuración", FileText],
];
/** Pestañas que trabajan sobre una persona y muestran el selector arriba. */
const CON_SELECTOR = new Set(["equipo", "asistencia", "evaluaciones"]);

export default function RhPage() {
  const user = getUser();
  const [tab, setTab] = useState("resumen");
  const [error, setError] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [vacancyId, setVacancyId] = useState("");

  const [general, recargarGeneral] = useRhGeneral(setError);
  const [empleadoRh, recargarEmpleado] = useEmpleadoRh(employeeId, setError);
  const [applicants, recargarCandidaturas] = useCandidaturas(vacancyId, setError);
  const recargarTodo = useCallback(
    () => Promise.all([recargarGeneral(), recargarEmpleado(), recargarCandidaturas()]),
    [recargarGeneral, recargarEmpleado, recargarCandidaturas],
  );
  const { busy, ejecutar } = useAccion(setError, recargarTodo);

  const { employees, tipos } = general;
  const empleado = employees.find((e) => String(e.id) === String(employeeId));

  /** Contexto común que reciben las pestañas. */
  const rh = useMemo(() => ({
    manage: hasPermission(user, "ACTION_HR_MANAGE"),
    approve: hasPermission(user, "ACTION_HR_APPROVE"),
    busy, ejecutar, employees, tipos, employeeId, setEmployeeId,
    employeeName: (id) => nombreCompleto(employees.find((e) => e.id === id)) || `Empleado #${id}`,
    typeName: (id) => tipos.find((t) => t.id === id)?.nombre || "Ausencia",
  }), [user, busy, ejecutar, employees, tipos, employeeId]);

  return (
    <div className="rh-page">
      <header className="rh-hero">
        <div className="rh-kicker">GESTIÓN DE PERSONAS</div>
        <h1>Recursos Humanos</h1>
        <p>Expedientes, tiempo, talento y desarrollo en un solo lugar.</p>
        <div className="rh-hero-links">
          {hasPermission(user, "VIEW_EMPLOYEES") && <Link to="/empleados">Directorio de empleados</Link>}
          <Link to="/rh/mi">Mi RH</Link>
        </div>
      </header>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <nav className="rh-tabs" aria-label="Secciones de recursos humanos">
        {TABS.map(([key, label, icon]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
            {createElement(icon, { size: 17 })}{label}
          </button>
        ))}
      </nav>

      {CON_SELECTOR.has(tab) && (
        <div className="rh-selector">
          <label>Empleado
            <EmpleadoSelect employees={employees} placeholder="Selecciona una persona" value={employeeId} onChange={setEmployeeId} />
          </label>
          {empleado && <span>{empleado.activo ? "Activo" : "Inactivo"} · {empleado.areaTrabajoNombre || "Sin área"}</span>}
        </div>
      )}

      {tab === "resumen" && (
        <ResumenTab summary={general.summary} pending={general.pending} vacancies={general.vacancies}
          employeeName={rh.employeeName} typeName={rh.typeName}
          onVerAusencias={() => setTab("ausencias")}
          onVerVacante={(id) => { setVacancyId(String(id)); setTab("reclutamiento"); }} />
      )}
      {tab === "equipo" && (
        <EquipoTab rh={rh} empleado={empleadoRh} expedientes={general.expedientes}
          puedeVerDirectorio={hasPermission(user, "VIEW_EMPLOYEES")} />
      )}
      {tab === "ausencias" && <AusenciasTab rh={rh} pending={general.pending} absences={empleadoRh.absences} />}
      {tab === "asistencia" && <AsistenciaTab rh={rh} attendance={empleadoRh.attendance} />}
      {tab === "reclutamiento" && (
        <ReclutamientoTab rh={rh} vacancies={general.vacancies} vacancyId={vacancyId} setVacancyId={setVacancyId} applicants={applicants} />
      )}
      {tab === "evaluaciones" && <EvaluacionesTab rh={rh} empleado={empleado} reviews={empleadoRh.reviews} />}
      {tab === "configuracion" && <ConfiguracionTab rh={rh} holidays={general.holidays} />}
    </div>
  );
}
