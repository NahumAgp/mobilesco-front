export const numero = (valor) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(Number(valor || 0));

export const nombreArea = (area) => area.charAt(0).toUpperCase() + area.slice(1).toLowerCase();

export const fechaCorta = (fecha) => new Date(`${fecha}T00:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

export const estaAtrasada = (tarea) => Boolean(tarea.fechaCompromiso) && tarea.estado !== "TERMINADA"
  && new Date(`${tarea.fechaCompromiso}T23:59:59`) < new Date();

export const claveOperacion = (tarea) => `${tarea.area}|${tarea.operacion}`;

/** Avance de cada área en una orden, con el mismo peso por tiempo que usa el porcentaje total. */
export function avancePorArea({ partidas, operaciones }) {
  const planeadas = new Map(partidas.map((partida) => [partida.id, Number(partida.cantidadPlaneada)]));
  const areas = new Map();
  operaciones.forEach((operacion) => {
    const area = operacion.areaTrabajoNombre || "Sin área";
    const suma = areas.get(area) || { total: 0, hecho: 0 };
    const peso = Math.max(1, Number(operacion.tiempoPlaneado || 0));
    const completada = Number(operacion.cantidadCompletada || 0);
    const parte = operacion.estado === "TERMINADA" ? 1 : completada / (planeadas.get(operacion.partidaId) || 1);
    suma.total += peso;
    suma.hecho += peso * parte;
    areas.set(area, suma);
  });
  return [...areas].map(([area, { total, hecho }]) => ({ area, porcentaje: Math.min(100, Math.floor(100 * hecho / total)) }));
}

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
