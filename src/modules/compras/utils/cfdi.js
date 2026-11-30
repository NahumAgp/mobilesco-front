export const ESTADOS_FACTURA = {
  PENDIENTE_PROVEEDOR: { label: "Sin proveedor", clase: "text-bg-warning" },
  PENDIENTE_CONCILIACION: { label: "Por conciliar", clase: "text-bg-primary" },
  CONCILIADA: { label: "Conciliada", clase: "text-bg-info" },
  COMPRA_GENERADA: { label: "Compra generada", clase: "text-bg-success" },
  VINCULADA_ORDEN: { label: "Vinculada a compra", clase: "text-bg-success" }
};

export const ESTADOS_SAT = {
  NO_VERIFICADO: { label: "SAT sin verificar", clase: "text-bg-light border" },
  VIGENTE: { label: "Vigente", clase: "text-bg-success" },
  CANCELADO: { label: "Cancelada SAT", clase: "text-bg-danger" }
};

export const ESTADOS_CONCEPTO = {
  PENDIENTE: { label: "Pendiente", clase: "text-bg-secondary" },
  SUGERIDO: { label: "Sugerido", clase: "text-bg-warning" },
  CONFIRMADO: { label: "Confirmado", clase: "text-bg-success" },
  IGNORADO: { label: "No inventariable", clase: "text-bg-light border" }
};

export const ORIGENES = {
  EQUIVALENCIA: "Equivalencia guardada",
  ORDEN_COMPRA: "Partida de la compra",
  DESCRIPCION: "Descripción similar",
  MANUAL: "Asignación manual"
};

export const METODOS_PAGO = [
  { value: "TRANSFERENCIA", label: "Transferencia" },
  { value: "EFECTIVO", label: "Efectivo" },
  { value: "TARJETA", label: "Tarjeta" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "CREDITO", label: "Crédito" },
  { value: "OTRO", label: "Otro" }
];

/** Forma de pago y método del CFDI → método de pago interno sugerido. */
export function metodoPagoSugerido(factura) {
  if (factura?.metodoPago === "PPD") return "CREDITO";
  switch (factura?.formaPago) {
    case "01": return "EFECTIVO";
    case "02": return "CHEQUE";
    case "03": return "TRANSFERENCIA";
    case "04":
    case "28": return "TARJETA";
    default: return "TRANSFERENCIA";
  }
}

export function formatoNumero(valor, decimales = 3) {
  if (valor === null || valor === undefined || valor === "") return "—";
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "—";
  return numero.toLocaleString("es-MX", { maximumFractionDigits: decimales });
}

export function formatoMoneda(valor, moneda = "MXN") {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "—";
  return numero.toLocaleString("es-MX", { style: "currency", currency: moneda || "MXN" });
}

/** Cantidad en unidad de consumo: cantidad facturada × factor de la presentación. */
export function cantidadEnConsumo(cantidad, factor) {
  const total = Number(cantidad) * Number(factor);
  return Number.isFinite(total) && total > 0 ? Math.round(total * 1e6) / 1e6 : null;
}

export function folioFactura(factura) {
  const folio = `${factura?.serie || ""}${factura?.folio || ""}`.trim();
  return folio || factura?.uuid?.slice(0, 8) || "";
}

export function resumenConciliacion(conceptos = []) {
  return conceptos.reduce(
    (acc, c) => {
      acc[c.estadoConciliacion] = (acc[c.estadoConciliacion] || 0) + 1;
      if (c.estadoConciliacion === "CONFIRMADO" || c.estadoConciliacion === "IGNORADO") acc.resueltos += 1;
      return acc;
    },
    { resueltos: 0, total: conceptos.length }
  );
}
