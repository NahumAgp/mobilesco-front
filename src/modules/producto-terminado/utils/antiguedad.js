/** Días de calendario que lleva una pieza en el almacén: «Hoy», «1 día», «3 días». */
export const antiguedad = (fecha, ahora = new Date()) => {
  if (!fecha) return "—";
  const desde = new Date(fecha);
  const inicio = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dias = Math.round((inicio(ahora) - inicio(desde)) / 86400000);
  if (dias <= 0) return "Hoy";
  return dias === 1 ? "1 día" : `${dias} días`;
};
