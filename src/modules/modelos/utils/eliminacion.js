export const plural = (cantidad, singular, varios) => `${cantidad} ${cantidad === 1 ? singular : varios}`;

/** "2 pedidos de venta, 1 cotización y 3 registros de producto terminado" */
export function describirMovimientos(revision = {}) {
  const partes = [
    [revision.pedidosVenta, "pedido de venta", "pedidos de venta"],
    [revision.cotizaciones, "cotización", "cotizaciones"],
    [revision.ordenesProduccion, "orden de producción", "órdenes de producción"],
    [revision.inventarioTerminado, "registro de producto terminado", "registros de producto terminado"]
  ]
    .filter(([cantidad]) => cantidad > 0)
    .map(([cantidad, singular, varios]) => plural(cantidad, singular, varios));
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
}
