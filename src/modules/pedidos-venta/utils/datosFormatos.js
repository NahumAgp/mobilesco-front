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

/** Folio de la primera hoja de la última impresión de un formato (una impresión puede ocupar varias hojas). */
export function ultimoFolioUsado(folios, tipo) {
  const usados = (folios?.registros || []).filter((r) => r.tipo === tipo);
  return usados.filter((r) => r.fechaRegistro === usados[0].fechaRegistro).sort((a, b) => a.id - b.id)[0]?.folio || "";
}

/** "0809" con 3 hojas -> ["0809", "0810", "0811"]; sin número al final no se puede sumar. */
export function foliosSeguidos(folio, hojas) {
  const [, serie, numero] = /^(.*?)(\d+)$/.exec(String(folio || "").trim()) || [];
  return Array.from({ length: hojas }, (_, i) => (i === 0 || !numero ? (i === 0 ? folio : "")
    : `${serie}${String(BigInt(numero) + BigInt(i)).padStart(numero.length, "0")}`));
}

/** Folio de hoja sugerido: el último usado por este documento o el siguiente de la imprenta. */
export function folioSugerido(folios, tipo) {
  if (tipo !== TIPOS_FORMATO.RECIBO_ENTREGA) {
    const usado = ultimoFolioUsado(folios, tipo);
    if (usado) return usado;
  }
  return folios?.siguientes?.[tipo] || "";
}

/** Folio de la hoja de pedido de la venta (para el recibo); si no se ha impreso, el del sistema. */
export const folioHojaPedido = (folios, venta) => ultimoFolioUsado(folios, TIPOS_FORMATO.PEDIDO) || venta.folio;

/** Valores iniciales de lo que se puede corregir antes de imprimir. */
export function formularioInicial(tipo, { venta, folios, orden, anticipo = 0, pdf = {} }) {
  const comun = { folioHoja: folioSugerido(folios, tipo) };
  if (tipo === TIPOS_FORMATO.PEDIDO) {
    return {
      ...comun,
      anticipo: pdf.anticipo === "" || pdf.anticipo === undefined ? String(redondear(anticipo) || "") : String(pdf.anticipo),
      lugarEntrega: pdf.lugarEntrega || "MISMO",
      factura: pdf.factura || "",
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
    factura: pdf.factura || "",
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
    representante: mayusculas(form.representante),
    factura: form.factura || "",
    rfc: cliente?.rfc || "",
    folioSistema: venta.folio
  };
}

export function datosOrden(venta, orden, form) {
  return {
    fecha: form.fecha,
    fechaEntrega: form.fechaEntrega,
    lugarEntrega: mayusculas(form.lugarEntrega),
    cliente: mayusculas(venta.clienteNombre),
    folioSistema: venta.folio,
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
    fecha: form.fecha,
    factura: form.factura || "",
    folioSistema: venta.folio
  };
}

/** Documento de muestra para el editor: llena todos los renglones para ver cómo cae cada uno. */
export function datosEjemplo(tipo, renglones) {
  const fecha = hoyIso();
  const partidas = Array.from({ length: renglones }, (_, i) => ({
    cantidad: (i + 1) * 5, descripcion: i % 3 ? `MESA TRAPEZOIDAL MODELO ${i + 1}` : `SILLA ESCOLAR APILABLE MODELO ${i + 1}, ASIENTO DE POLIPROPILENO`,
    ...(tipo === TIPOS_FORMATO.PEDIDO ? { precio: 1250.5, importe: 1250.5 * (i + 1) * 5 } : {}), estructura: "NEGRO"
  }));
  return {
    fecha, fechaEntrega: sumarDias(fecha, 10), cliente: "ESCUELA PRIMARIA DE MUESTRA", entregarA: "ESCUELA PRIMARIA DE MUESTRA",
    direccion: "AV. JUÁREZ 120, CENTRO, PACHUCA, HGO., C.P. 42000", telefono: "771 000 00 00", lugarEntrega: "PLANTA",
    anticipo: 15000, saldo: 85000, subtotal: 86206.9, iva: 13793.1, total: 100000, representante: "NOMBRE DEL REPRESENTANTE",
    pedido: "808", factura: "F-1234", rfc: "XAXX010101000", folioSistema: "PV-2026-00001", partidas
  };
}
