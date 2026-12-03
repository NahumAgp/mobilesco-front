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

/** Arma la ruta completa de cada producto: una entrada por producto de cada orden, con sus operaciones en orden. */
export function agruparRutas(tareas) {
  const rutas = new Map();
  tareas.forEach((tarea) => {
    const ruta = rutas.get(tarea.partidaId);
    if (ruta) ruta.operaciones.push(tarea);
    else rutas.set(tarea.partidaId, { ...tarea, operaciones: [tarea] });
  });
  return [...rutas.values()];
}

/** Piezas que se pueden registrar: las que deja el paso anterior, contando lo capturado sin guardar. */
export function maximoPorRegistrar(operacion, operaciones, captura = {}) {
  const hechas = (op) => Number(op.cantidadCompletada);
  const anteriores = operaciones.filter((op) => op.secuencia < operacion.secuencia);
  const ultima = Math.max(...anteriores.map((op) => op.secuencia));
  const recibidas = anteriores.length
    ? Math.min(...anteriores.filter((op) => op.secuencia === ultima).map((op) => hechas(op) + Number(captura[op.operacionId] || 0)))
    : Number(operacion.cantidadPlaneada);
  return Math.max(0, Math.round((recibidas - hechas(operacion)) * 1000) / 1000);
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
