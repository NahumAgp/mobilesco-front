import { useCallback, useEffect, useState } from "react";
import { rhGet } from "../services/rh";
import { contenido } from "../utils/formato";

/**
 * Carga `cargar(clave)` cuando cambia la clave, descartando respuestas que llegan
 * después de un cambio (evita que una persona anterior pise a la seleccionada).
 * Devuelve [datos, recargar].
 */
function useCarga(cargar, clave, inicial, onError) {
  const [datos, setDatos] = useState(inicial);
  useEffect(() => {
    let vigente = true;
    cargar(clave)
      .then((d) => { if (vigente) setDatos(d); })
      .catch((e) => { if (vigente) onError(e.message); });
    return () => { vigente = false; };
  }, [cargar, clave, onError]);
  const recargar = useCallback(async () => setDatos(await cargar(clave)), [cargar, clave]);
  return [datos, recargar];
}

const GENERAL_VACIO = { summary: {}, employees: [], expedientes: [], tipos: [], pending: [], holidays: [], vacancies: [] };

async function cargarGeneral() {
  const [summary, employees, expedientes, tipos, pending, holidays, vacancies] = await Promise.all([
    rhGet("/resumen"), rhGet("/equipo"), rhGet("/expedientes"), rhGet("/tipos-ausencia"),
    rhGet("/ausencias/pendientes"), rhGet("/feriados"), rhGet("/vacantes"),
  ]);
  return {
    summary, employees: contenido(employees), expedientes: contenido(expedientes), tipos: contenido(tipos),
    pending: contenido(pending), holidays: contenido(holidays), vacancies: contenido(vacancies),
  };
}

const EMPLEADO_VACIO = { profile: {}, contracts: [], allocations: [], absences: [], attendance: [], reviews: [], balances: [] };

async function cargarEmpleado(employeeId) {
  if (!employeeId) return EMPLEADO_VACIO;
  const year = new Date().getFullYear();
  const base = `/empleados/${employeeId}`;
  const [profile, contracts, allocations, absences, attendance, reviews, balances] = await Promise.all([
    rhGet(`${base}/expediente`), rhGet(`${base}/contratos`), rhGet(`${base}/asignaciones`),
    rhGet(`${base}/ausencias`), rhGet(`${base}/asistencias`), rhGet(`${base}/evaluaciones`),
    rhGet(`${base}/saldos?ejercicio=${year}`),
  ]);
  return {
    profile: profile || {}, contracts: contenido(contracts), allocations: contenido(allocations),
    absences: contenido(absences), attendance: contenido(attendance), reviews: contenido(reviews),
    balances: contenido(balances),
  };
}

async function cargarCandidaturas(vacancyId) {
  return vacancyId ? contenido(await rhGet(`/vacantes/${vacancyId}/candidaturas`)) : [];
}

/** Catálogos y listas generales del panel de RH. */
export const useRhGeneral = (onError) => useCarga(cargarGeneral, null, GENERAL_VACIO, onError);

/** Todo lo de una persona seleccionada: expediente, contratos, tiempo libre, asistencia y evaluaciones. */
export const useEmpleadoRh = (employeeId, onError) => useCarga(cargarEmpleado, employeeId, EMPLEADO_VACIO, onError);

export const useCandidaturas = (vacancyId, onError) => useCarga(cargarCandidaturas, vacancyId, [], onError);
