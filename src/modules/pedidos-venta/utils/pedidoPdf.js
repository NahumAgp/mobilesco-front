import { obtenerConfiguracionSistema } from "../../configuracion/services/configuracionSistema.js";
import { obtenerCotizacion } from "../../cotizaciones/services/cotizaciones.js";
import { obtenerCliente } from "../../clientes/services/clientes.js";
import {
  ciudadCliente, crearDocumento, descargarBlob, direccionCliente, fechaLarga, filasTotalesCotizacion, importe, nombreCliente, redondear
} from "../../../utils/formatoDocumentoMobilesco.js";

export { direccionCliente, fechaLarga, importe };

const n = (v) => Number(v || 0);

const UNIDADES = ["", "UN", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE", "DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE",
  "DIECISÉIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE", "VEINTE", "VEINTIÚN", "VEINTIDÓS", "VEINTITRÉS", "VEINTICUATRO", "VEINTICINCO",
  "VEINTISÉIS", "VEINTISIETE", "VEINTIOCHO", "VEINTINUEVE"];
const DECENAS = ["", "", "", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
const CENTENAS = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];

function menorAMil(num) {
  if (num === 0) return "";
  if (num === 100) return "CIEN";
  const c = Math.floor(num / 100);
  const resto = num % 100;
  let texto = CENTENAS[c];
  if (resto) {
    const parte = resto < 30 ? UNIDADES[resto] : `${DECENAS[Math.floor(resto / 10)]}${resto % 10 ? ` Y ${UNIDADES[resto % 10]}` : ""}`;
    texto = texto ? `${texto} ${parte}` : parte;
  }
  return texto;
}

function enteroALetras(num) {
  if (num === 0) return "CERO";
  const millones = Math.floor(num / 1_000_000);
  const miles = Math.floor((num % 1_000_000) / 1000);
  const resto = num % 1000;
  const partes = [];
  if (millones) partes.push(millones === 1 ? "UN MILLÓN" : `${enteroALetras(millones)} MILLONES`);
  if (miles) partes.push(miles === 1 ? "MIL" : `${menorAMil(miles)} MIL`);
  if (resto) partes.push(menorAMil(resto));
  return partes.join(" ");
}

/** 57645.58 -> "CINCUENTA Y SIETE MIL SEISCIENTOS CUARENTA Y CINCO PESOS 58/100 M.N." */
export function importeConLetra(valor) {
  const total = redondear(valor);
  const entero = Math.floor(total);
  const centavos = Math.round((total - entero) * 100);
  const letras = enteroALetras(entero);
  const millonExacto = entero >= 1_000_000 && entero % 1_000_000 === 0;
  return `${letras}${millonExacto ? " DE" : ""} ${entero === 1 ? "PESO" : "PESOS"} ${String(centavos).padStart(2, "0")}/100 M.N.`;
}

/** Subtotal, IVA y total del pedido: toma los de la cotización si existen; si no, los deriva de las partidas. */
export function calcularTotales(pedido, cotizacion) {
  const sumaPartidas = redondear((pedido.detalles || []).reduce((acc, d) => acc + n(d.importe), 0));
  const total = redondear(pedido.total ?? cotizacion?.total ?? sumaPartidas);
  if (cotizacion) {
    return {
      subtotal: redondear(cotizacion.subtotalVenta ?? sumaPartidas),
      descuento: redondear(cotizacion.montoDescuento),
      flete: redondear(cotizacion.flete),
      ivaPorcentaje: n(cotizacion.ivaPorcentaje),
      iva: redondear(cotizacion.montoIva),
      total
    };
  }
  const iva = redondear(Math.max(0, total - sumaPartidas));
  return { subtotal: sumaPartidas, descuento: 0, flete: 0, ivaPorcentaje: sumaPartidas ? Math.round((iva / sumaPartidas) * 100) : 0, iva, total };
}

/** Reúne pedido, cotización, cliente y empresa; cada consulta adicional es opcional. */
export async function reunirDatosPedido(pedido) {
  const intentar = async (fn) => { try { return await fn(); } catch { return null; } };
  const cotizacion = pedido.cotizacionId ? await intentar(() => obtenerCotizacion(pedido.cotizacionId)) : null;
  const clienteId = pedido.clienteId || cotizacion?.clienteId;
  const [cliente, config] = await Promise.all([
    clienteId ? intentar(() => obtenerCliente(clienteId)) : null,
    intentar(() => obtenerConfiguracionSistema())
  ]);
  return { cotizacion, cliente, config };
}

export async function crearPdfPedido(pedido, opciones = {}) {
  const { cotizacion, cliente, config } = opciones.datos || await reunirDatosPedido(pedido);
  const doc = await crearDocumento({ titulo: "PEDIDO", folio: pedido.folio, config });
  const { pdf, empresa, texto, fuente, cajaDatos, tablaPartidas, bloqueTotales, firmas } = doc;
  const totales = calcularTotales(pedido, cotizacion);
  const anticipo = redondear(opciones.anticipo);
  const saldo = redondear(totales.total - anticipo);

  cajaDatos(57, 11, [
    { etiqueta: "FECHA:", valor: fechaLarga(pedido.fechaPedido), x: 14, xValor: 38, ancho: 70 },
    { etiqueta: "ENTREGA:", valor: opciones.entrega || "", x: 113, xValor: 130, ancho: 28 },
    { etiqueta: "FACTURA NO.", valor: opciones.factura || "", x: 162, xValor: 162, ancho: 40 }
  ], [111, 160]);

  cajaDatos(71, 19, [
    { etiqueta: "FACTURAR A:", valor: nombreCliente(cliente, pedido.clienteNombre).toUpperCase(), x: 14, xValor: 38, ancho: 92 },
    { etiqueta: "CORREO:", valor: cliente?.correo || cotizacion?.clienteCorreo || "", x: 134, xValor: 148, ancho: 54 },
    { etiqueta: "DIRECCIÓN:", valor: direccionCliente(cliente).toUpperCase(), x: 14, xValor: 38, fila: 1, ancho: 118 },
    { etiqueta: "C.P.:", valor: cliente?.codigoPostal || "", x: 158, xValor: 167, fila: 1, ancho: 34 },
    { etiqueta: "CIUDAD:", valor: ciudadCliente(cliente).toUpperCase(), x: 14, xValor: 38, fila: 2, ancho: 52 },
    { etiqueta: "R.F.C.:", valor: (cliente?.rfc || "").toUpperCase(), x: 92, xValor: 104, fila: 2, ancho: 60 }
  ]);

  cajaDatos(93, 21, [
    { etiqueta: "FECHA DE ENTREGA:", valor: "", x: 14, xValor: 50 },
    { etiqueta: "CONDICIONES DE VENTA:", valor: opciones.condiciones || cotizacion?.condiciones || "", x: 118, xValor: 157, ancho: 46 },
    { etiqueta: "LUGAR DE ENTREGA:", valor: "", x: 14, xValor: 50, fila: 1.2 },
    { etiqueta: "ANTICIPÓ:", valor: anticipo ? importe(anticipo) : "", x: 150, xValor: 199, fila: 1.2, negritas: true, alinear: "right" },
    { etiqueta: "SALDO:", valor: importe(saldo), x: 150, xValor: 199, fila: 2.3, negritas: true, alinear: "right" }
  ]);
  fuente(8.5, "normal", [20, 20, 20]);
  texto(fechaLarga(pedido.fechaCompromiso, true) || "Por definir", 50, 101);
  texto((opciones.lugarEntrega || "MISMO").toUpperCase(), 50, 107);

  const yTotales = tablaPartidas(117, (pedido.detalles || []).map((d) => ({
    cantidad: d.cantidadSolicitada,
    descripcion: [d.nombre, d.sku && `(${d.sku})`].filter(Boolean).join(" "),
    precio: d.precioUnitario,
    importe: d.importe
  })));
  let y = bloqueTotales(yTotales, filasTotalesCotizacion(totales), [opciones.observaciones, pedido.notas].filter(Boolean).join(" · "));

  /* ---------- Pagaré ---------- */
  y += 5;
  fuente(8.3, "normal", [30, 30, 30]);
  const pagare = `Debo(emos) y Pagaré(mos) incondicionalmente a la orden de ${empresa.beneficiarioPagare} en la ciudad de ${empresa.ciudadPagare} la cantidad de $ ${importe(totales.total)} (${importeConLetra(totales.total)}) por mobiliario recibido a mi (nuestra) entera satisfacción. En caso de no liquidar en la fecha establecida este pagaré causará intereses del ${opciones.interesMensual ? `${opciones.interesMensual}` : "_______"} % mensual.`;
  const lineasPagare = pdf.splitTextToSize(pagare, 190);
  texto(lineasPagare, 13, y);
  y += lineasPagare.length * 3.7 + 1;
  fuente(8.8, "bolditalic", [20, 20, 20]);
  texto("Nota: se hará un cargo adicional del 15% del total del pedido por cancelaciones.", 13, y);

  firmas("Nombre y Firma del Cliente", "Nombre y Firma del Representante", opciones.representante || pedido.creadoPor);
  return pdf.output("blob");
}

export async function descargarPdfPedido(pedido, opciones = {}) {
  descargarBlob(await crearPdfPedido(pedido, opciones), `Pedido-${pedido.folio}.pdf`);
}
