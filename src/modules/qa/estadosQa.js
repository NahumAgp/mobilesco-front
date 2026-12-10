export const ESTADOS_QA = {
  pendiente: { etiqueta: "Pendiente", icono: "bi-circle", clase: "qa-estado-pendiente" },
  aprobado: { etiqueta: "Aprobado", icono: "bi-check-circle-fill", clase: "qa-estado-aprobado" },
  fallido: { etiqueta: "Fallido", icono: "bi-x-circle-fill", clase: "qa-estado-fallido" },
  bloqueado: { etiqueta: "Bloqueado", icono: "bi-slash-circle-fill", clase: "qa-estado-bloqueado" }
};

export const PRIORIDADES_QA = {
  alta: "Prioridad alta",
  media: "Prioridad media",
  baja: "Prioridad baja"
};

export const TIPOS_QA = {
  funcional: "Funcional",
  negativa: "Caso negativo",
  seguridad: "Seguridad"
};

export function porcentaje(parte, total) {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

export function formatearFechaQa(valor) {
  if (!valor) return "";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "";
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" }).format(fecha);
}
