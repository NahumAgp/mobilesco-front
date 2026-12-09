export const DIAS_REVISION_COSTO = 90;

/**
 * El costo de cotización ya no se captura: el sistema lo calcula con las compras recibidas.
 * Es el promedio ponderado de las compras de los últimos 12 meses (de todas si no hay en
 * ese periodo); si ese promedio es menor que la última compra, se usa la última compra.
 */
export const EXPLICACION_COSTO_COTIZACION =
  "Se calcula solo con las compras recibidas: el promedio ponderado de los últimos 12 meses, " +
  "o el costo de la última compra si es mayor. No se puede editar.";

export function describirOrigenCosto(item) {
  const costo = Number(item?.costoCotizacion || 0);
  if (item?.conjunto || item?.origenCostoCotizacion === "DESPIECE") {
    return "Suma de los costos de su despiece";
  }
  if (costo <= 0) return "Sin costo: se calculará con su primera compra";
  if (item?.origenCostoCotizacion === "COMPRAS") {
    const promedio = Number(item.costoPromedioCompras || 0);
    const ultima = Number(item.costoUltimaCompra || 0);
    return promedio >= ultima
      ? "Promedio ponderado de compras (12 meses)"
      : "Última compra (mayor que el promedio)";
  }
  return "Costo inicial: aún no tiene compras";
}

export function evaluarAlertasCosto(item, ahora = new Date()) {
  const costo = Number(item?.costoCotizacion || 0);
  if (costo <= 0) return ["Sin costo de cotización"];
  if (item?.conjunto || item?.origenCostoCotizacion === "DESPIECE") return [];
  if (item?.origenCostoCotizacion !== "COMPRAS") return ["Sin compras registradas"];

  const fecha = item.fechaCostoCotizacion ? new Date(item.fechaCostoCotizacion) : null;
  if (fecha && !Number.isNaN(fecha.getTime())
    && (ahora.getTime() - fecha.getTime()) / 86400000 > DIAS_REVISION_COSTO) {
    return [`Última compra hace más de ${DIAS_REVISION_COSTO} días`];
  }
  return [];
}
