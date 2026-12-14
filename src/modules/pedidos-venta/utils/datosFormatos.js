/*
 * Arma los datos de cada formato membretado a partir de la venta (y su orden, si existe).
 */
import { ciudadCliente, direccionCliente, nombreCliente, redondear } from "../../../utils/formatoDocumentoMobilesco.js";
import { calcularTotales } from "./pedidoPdf.js";
import { sumarDias, TIPOS_FORMATO } from "./formatosMembretados.js";

const n = (v) => Number(v || 0);
const mayusculas = (v) => String(v || "").toUpperCase();

export const hoyIso = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
};

/** Dirección completa del cliente en un renglón: calle, colonia, ciudad y C.P. */
export function direccionCompleta(cliente) {
  const cp = cliente?.codigoPostal ? `C.P. ${cliente.codigoPostal}` : "";
  return mayusculas([direccionCliente(cliente), ciudadCliente(cliente), cp].filter(Boolean).join(", "));
}

export const telefonoCliente = (cliente) => cliente?.telefono || cliente?.whatsapp || "";

/** Folio de hoja sugerido: el último usado por este documento o el siguiente de la imprenta. */
export function folioSugerido(folios, tipo) {
  if (tipo !== TIPOS_FORMATO.RECIBO_ENTREGA) {
    const usado = (folios?.registros || []).find((r) => r.tipo === tipo);
    if (usado) return usado.folio;
  }
  return folios?.siguientes?.[tipo] || "";
}

/** Folio de la hoja de pedido de la venta (para el recibo); si no se ha impreso, el del sistema. */
export const folioHojaPedido = (folios, venta) => (folios?.registros || []).find((r) => r.tipo === TIPOS_FORMATO.PEDIDO)?.folio || venta.folio;

/** Valores iniciales de lo que se puede corregir antes de imprimir. */
export function formularioInicial(tipo, { venta, folios, orden, anticipo = 0, pdf = {} }) {
  const comun = { folioHoja: folioSugerido(folios, tipo) };
  if (tipo === TIPOS_FORMATO.PEDIDO) {
    return {
      ...comun,
      anticipo: pdf.anticipo === "" || pdf.anticipo === undefined ? String(redondear(anticipo) || "") : String(pdf.anticipo),
      lugarEntrega: pdf.lugarEntrega || "MISMO",
      representante: pdf.representante || venta.cerradoPor || "",
      fechaEntrega: venta.fechaCompromiso || sumarDias(venta.fechaPedido, 10)
    };
  }
  if (tipo === TIPOS_FORMATO.ORDEN_PRODUCCION) {
    const entregaCliente = venta.fechaCompromiso || sumarDias(venta.fechaPedido, 10);
    return {
      ...comun,
      fecha: hoyIso(),
      fechaEntrega: sumarDias(entregaCliente, -1),
      lugarEntrega: "PLANTA",
      estructuras: Object.fromEntries(partidasOrdenBase(venta, orden).map((p) => [p.clave, p.estructura]))
    };
  }
  return {
    ...comun,
    fecha: hoyIso(),
    pedidoNo: folioHojaPedido(folios, venta),
    cantidades: Object.fromEntries((venta.detalles || []).map((d) => [d.id, String(Math.max(0, n(d.cantidadSolicitada) - n(d.cantidadEntregada)))]))
  };
}

/** Partidas de la orden: las de la orden de producción si existe; si no, las de la venta. */
export function partidasOrdenBase(venta, orden) {
  if (orden?.partidas?.length) {
    return orden.partidas.map((p) => ({ clave: `op-${p.id}`, cantidad: p.cantidadPlaneada, descripcion: mayusculas(p.nombre || p.sku), estructura: mayusculas(p.colorEstructura) }));
  }
  return (venta.detalles || []).map((d) => ({ clave: `pv-${d.id}`, cantidad: d.cantidadSolicitada, descripcion: mayusculas(d.nombre || d.sku), estructura: "" }));
}

export function datosPedido(venta, { cliente, cotizacion }, form) {
  const totales = calcularTotales(venta, cotizacion);
  const anticipo = redondear(form.anticipo);
  return {
    fecha: venta.fechaPedido,
    cliente: mayusculas(nombreCliente(cliente, venta.clienteNombre)),
    direccion: direccionCompleta(cliente),
    telefono: telefonoCliente(cliente),
    fechaEntrega: form.fechaEntrega,
    lugarEntrega: mayusculas(form.lugarEntrega),
    anticipo,
    saldo: redondear(totales.total - anticipo),
    partidas: (venta.detalles || []).map((d) => ({ cantidad: d.cantidadSolicitada, descripcion: mayusculas(d.nombre || d.sku), precio: d.precioUnitario, importe: d.importe })),
    // El formato sólo tiene subtotal, IVA y total: descuento y flete quedan dentro del subtotal.
    subtotal: redondear(totales.total - totales.iva),
    iva: totales.iva,
    total: totales.total,
    representante: mayusculas(form.representante)
  };
}

export function datosOrden(venta, orden, form) {
  return {
    fecha: form.fecha,
    fechaEntrega: form.fechaEntrega,
    lugarEntrega: mayusculas(form.lugarEntrega),
    partidas: partidasOrdenBase(venta, orden).map((p) => ({ ...p, estructura: mayusculas(form.estructuras?.[p.clave] ?? p.estructura) }))
  };
}

export function datosRecibo(venta, { cliente }, folios, form) {
  return {
    partidas: (venta.detalles || [])
      .map((d) => ({ cantidad: n(form.cantidades?.[d.id]), descripcion: mayusculas(d.nombre || d.sku) }))
      .filter((p) => p.cantidad > 0),
    entregarA: mayusculas(nombreCliente(cliente, venta.clienteNombre)),
    direccion: direccionCompleta(cliente),
    telefono: telefonoCliente(cliente),
    pedido: form.pedidoNo ?? folioHojaPedido(folios, venta),
    fecha: form.fecha
  };
}
