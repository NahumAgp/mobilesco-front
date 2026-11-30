/* Utilidades de fechas para los filtros. */
const fechaISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const fechaCortaFiltro = (iso) => { if (!iso) return ""; const [a, m, d] = iso.split("-").map(Number); return `${d} ${MESES[m - 1]}${a !== new Date().getFullYear() ? ` ${a}` : ""}`; };

export function atajosFecha(hoy = new Date()) {
  const inicioSemana = new Date(hoy); inicioSemana.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const hace30 = new Date(hoy); hace30.setDate(hoy.getDate() - 29);
  return [
    { id: "hoy", label: "Hoy", desde: fechaISO(hoy), hasta: fechaISO(hoy) },
    { id: "semana", label: "Esta semana", desde: fechaISO(inicioSemana), hasta: fechaISO(hoy) },
    { id: "mes", label: "Este mes", desde: fechaISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: fechaISO(hoy) },
    { id: "30", label: "Últimos 30 días", desde: fechaISO(hace30), hasta: fechaISO(hoy) }
  ];
}


/** "2026-11" -> "nov 2026" */
export const mesCortoFiltro = (valor) => { if (!valor) return ""; const [a, m] = valor.split("-").map(Number); return `${MESES[m - 1]} ${a}`; };
