export const ESTADOS_VENTA = {
  BORRADOR: "Borrador", CONFIRMADO: "Confirmada", EN_PRODUCCION: "En producción", LISTO: "Lista para entregar",
  PARCIALMENTE_ENTREGADO: "Entrega parcial", ENTREGADO: "Entregada", CANCELADO: "Cancelada"
};
export const ESTADOS_COBRO = { PENDIENTE: "Sin pagos", PARCIAL: "Pago parcial", VENCIDA: "Vencida", PAGADA: "Pagada", CANCELADA: "Cancelada" };
export const METODOS_PAGO = ["Transferencia", "Efectivo", "Tarjeta", "Cheque", "Depósito"];

export const moneda = (valor) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(valor || 0);
export const cantidad = (valor) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(valor || 0);
/** Fecha sin hora ("2026-12-03"); se arma en hora local para que no cambie de día. */
export const fecha = (iso) => iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }) : "";
export const fechaHora = (instante) => instante ? new Date(instante).toLocaleString("es-MX", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
export const hoy = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
};

const porcentaje = (parte, total) => total > 0 ? Math.min(100, Math.floor((parte / total) * 100)) : 0;

/** Avance de la venta en fabricación, entrega y cobro (0 a 100). El cobro es null si el usuario no puede verlo. */
export function avanceVenta(venta) {
  const detalles = venta.detalles || [];
  const sumar = (campo) => detalles.reduce((suma, d) => suma + Number(d[campo] || 0), 0);
  const pedidas = sumar("cantidadSolicitada");
  const entregadas = sumar("cantidadEntregada");
  const listas = sumar("cantidadReservada") + entregadas;
  const completa = pedidas > 0 && listas >= pedidas;
  return {
    pedidas, entregadas,
    fabricacion: completa ? 100 : Math.min(99, Math.floor(Number(venta.porcentajeFabricacion || 0))),
    entrega: porcentaje(entregadas, pedidas),
    cobro: !venta.cobro ? null : venta.cobro.estado === "PAGADA" ? 100 : porcentaje(Number(venta.cobro.pagado), Number(venta.total))
  };
}
