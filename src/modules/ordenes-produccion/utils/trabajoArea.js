export const numero = (valor) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(Number(valor || 0));

export const nombreArea = (area) => area.charAt(0).toUpperCase() + area.slice(1).toLowerCase();

export const fechaCorta = (fecha) => new Date(`${fecha}T00:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

export const estaAtrasada = (tarea) => Boolean(tarea.fechaCompromiso) && tarea.estado !== "TERMINADA"
  && new Date(`${tarea.fechaCompromiso}T23:59:59`) < new Date();

export const claveOperacion = (tarea) => `${tarea.area}|${tarea.operacion}`;

/** Junta las tareas de la misma operación para ver de un vistazo qué puede avanzar el área. */
export function agruparOperaciones(tareas) {
  const grupos = new Map();
  tareas.forEach((tarea) => {
    const clave = claveOperacion(tarea);
    const grupo = grupos.get(clave) || { clave, area: tarea.area, operacion: tarea.operacion, planeadas: 0, completadas: 0, listas: 0 };
    grupo.planeadas += Number(tarea.cantidadPlaneada || 0);
    grupo.completadas += Number(tarea.cantidadCompletada || 0);
    if (tarea.estado !== "TERMINADA") grupo.listas += Number(tarea.cantidadDisponible || 0);
    grupos.set(clave, grupo);
  });
  return [...grupos.values()].sort((a, b) => b.listas - a.listas);
}
