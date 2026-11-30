/** Fecha local de hoy en formato yyyy-mm-dd (para inputs type="date"). */
export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Fecha sin hora (yyyy-mm-dd) en formato es-MX; al mediodía para evitar saltos por zona horaria. */
export const fecha = (value) => (value ? new Date(`${value}T12:00:00`).toLocaleDateString("es-MX") : "—");

export const fechaHora = (value) => (value ? new Date(value).toLocaleString("es-MX") : "—");

export const nombreCompleto = (e) => [e?.nombre, e?.apellidoPaterno, e?.apellidoMaterno].filter(Boolean).join(" ");

export const moneda = (value) =>
  value == null ? "Sin salario" : Number(value).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

/** Acepta una lista o una página de Spring ({ content: [...] }) y devuelve siempre la lista. */
export const contenido = (respuesta) => (Array.isArray(respuesta) ? respuesta : respuesta?.content || []);

/** Convierte "" en null y lo demás en número, para campos opcionales de formularios. */
export const numeroONulo = (value) => (value === "" || value == null ? null : Number(value));
