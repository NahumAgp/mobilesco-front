/*
 * Recibo de entrega: lo firma el cliente al recibir el mobiliario.
 * Va en hoja carta con dos tantos (ORIGINAL arriba y COPIA abajo) para cortar a la mitad.
 */
import { obtenerLogoDocumentoPng } from "../../../utils/documentLogo.js";
import {
  GRIS, NEGRO, VERDE, cantidadTexto, datosEmpresa, descargarBlob, dibujarEncabezado, direccionCliente,
  ciudadCliente, herramientasPdf, nombreCliente
} from "../../../utils/formatoDocumentoMobilesco.js";
import { reunirDatosPedido } from "./pedidoPdf.js";

const MEDIA_HOJA = 279.4 / 2;
const FILAS_POR_TANTO = 7;
const ALTO_FILA = 4.8;

const n = (v) => Number(v || 0);

/** "2026-11-23" -> "23/11/2026" */
export function fechaNumerica(valor) {
  const [a, m, d] = String(valor || "").slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : "";
}

/**
 * Partidas a entregar. Si no se indican cantidades se toma lo pendiente de entregar
 * (pedido menos entregado); las partidas en cero no se imprimen.
 */
export function partidasRecibo(pedido, cantidades) {
  return (pedido.detalles || [])
    .map((d) => {
      const pendiente = Math.max(0, n(d.cantidadSolicitada) - n(d.cantidadEntregada));
      const capturada = cantidades?.[d.id];
      const cantidad = capturada === undefined || capturada === "" ? pendiente : n(capturada);
      return { cantidad, descripcion: String(d.nombre || d.sku || "").toUpperCase() };
    })
    .filter((p) => p.cantidad > 0);
}

/** Divide las partidas en hojas de FILAS_POR_TANTO renglones. */
export function hojasRecibo(partidas) {
  if (!partidas.length) return [[]];
  const hojas = [];
  for (let i = 0; i < partidas.length; i += FILAS_POR_TANTO) hojas.push(partidas.slice(i, i + FILAS_POR_TANTO));
  return hojas;
}

function dibujarTanto(pdf, { dy, etiqueta, folio, partidas, datos, empresa, logo, hoja, totalHojas }) {
  const { texto, fuente, caja, recortar } = herramientasPdf(pdf);
  dibujarEncabezado(pdf, { titulo: "RECIBO DE ENTREGA", folio, empresa, logo, dy: dy - 2 });

  fuente(7, "bold", GRIS);
  texto(totalHojas > 1 ? `${etiqueta} · HOJA ${hoja} DE ${totalHojas}` : etiqueta, 204, 6 + dy, { align: "right" });

  fuente(8.6, "bold", VERDE);
  texto("RECIBÍ DE MOBILESCO PACHUCA, S.A. DE C.V., EL MOBILIARIO CORRESPONDIENTE A:", 12, 58 + dy);

  /* Tabla de cantidad y descripción con renglones alternados. */
  const yTabla = 60 + dy;
  pdf.setFillColor(250, 228, 214);
  pdf.rect(12, yTabla, 192, 5.5, "F");
  fuente(8, "bold", VERDE);
  texto("CANTIDAD", 23, yTabla + 3.9, { align: "center" });
  texto("D E S C R I P C I Ó N", 119, yTabla + 3.9, { align: "center" });
  for (let i = 0; i < FILAS_POR_TANTO; i++) {
    const y = yTabla + 5.5 + i * ALTO_FILA;
    if (i % 2 === 0) { pdf.setFillColor(253, 241, 234); pdf.rect(12, y, 192, ALTO_FILA, "F"); }
    const partida = partidas[i];
    if (!partida) continue;
    fuente(8.5, "normal", NEGRO);
    texto(cantidadTexto(partida.cantidad), 23, y + 3.4, { align: "center" });
    texto(recortar(partida.descripcion, 164), 38, y + 3.4);
  }
  const yFinTabla = yTabla + 5.5 + FILAS_POR_TANTO * ALTO_FILA;
  caja(12, yTabla, 192, yFinTabla - yTabla, [232, 119, 58]);
  pdf.setDrawColor(232, 119, 58);
  pdf.line(34, yTabla, 34, yFinTabla);

  /* Renglones con línea para escribir o con el dato impreso. */
  const renglon = (etiquetaTexto, valor, x, y, xFin) => {
    fuente(8.3, "bold", VERDE);
    texto(etiquetaTexto, x, y);
    const xLinea = x + pdf.getTextWidth(etiquetaTexto) + 1.5;
    pdf.setDrawColor(...VERDE); pdf.setLineWidth(0.25);
    pdf.line(xLinea, y + 0.8, xFin, y + 0.8);
    fuente(8.5, "normal", NEGRO);
    texto(recortar(String(valor || "").toUpperCase(), xFin - xLinea - 2), xLinea + 1.5, y - 0.3);
  };
  let y = yFinTabla + 6;
  renglon("EN PERFECTAS CONDICIONES PARA ENTREGAR A", datos.entregarA, 12, y, 204);
  y += 6;
  renglon("DIRECCIÓN", datos.direccion, 12, y, 204);
  y += 6;
  renglon("CON ORDEN DE PEDIDO No.", datos.pedido, 12, y, 82);
  renglon("Y FACTURA No.", datos.factura, 84, y, 140);
  renglon("FECHA:", datos.fecha, 142, y, 204);

  /* Firmas. */
  const yFirma = y + 12;
  pdf.setDrawColor(...GRIS); pdf.setLineWidth(0.25);
  pdf.line(30, yFirma, 100, yFirma);
  pdf.line(128, yFirma, 190, yFirma);
  fuente(8.5, "normal", NEGRO);
  texto(String(datos.recibe || "").toUpperCase(), 65, yFirma - 1.5, { align: "center" });
  texto(String(datos.entrego || "").toUpperCase(), 159, yFirma - 1.5, { align: "center" });
  fuente(7.5, "bold", GRIS);
  texto("Nombre y Firma del Comité y/o Persona que Recibe", 65, yFirma + 3.5, { align: "center" });
  texto("ENTREGÓ", 159, yFirma + 3.5, { align: "center" });
}

/**
 * @param {object} pedido Pedido de venta con detalles.
 * @param {{ folio?, cantidades?, factura?, fecha?, entrego?, recibe?, entregarA?, direccion?, datos? }} opciones
 */
export async function crearPdfReciboEntrega(pedido, opciones = {}) {
  const { cliente, config } = opciones.datos || await reunirDatosPedido(pedido);
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "letter" });
  const logo = await obtenerLogoDocumentoPng();
  const empresa = datosEmpresa(config, (t) => pdf.splitTextToSize(t, 70));

  const direccion = [direccionCliente(cliente), ciudadCliente(cliente)].filter(Boolean).join(", ");
  const datos = {
    entregarA: opciones.entregarA || nombreCliente(cliente, pedido.clienteNombre),
    direccion: opciones.direccion || direccion,
    pedido: pedido.folio,
    factura: opciones.factura || "",
    fecha: fechaNumerica(opciones.fecha) || "",
    entrego: opciones.entrego || "",
    recibe: opciones.recibe || ""
  };
  const folio = opciones.folio || pedido.folio;
  const hojas = hojasRecibo(partidasRecibo(pedido, opciones.cantidades));

  hojas.forEach((partidas, i) => {
    if (i) pdf.addPage();
    const comun = { folio, partidas, datos, empresa, logo, hoja: i + 1, totalHojas: hojas.length };
    dibujarTanto(pdf, { ...comun, dy: 0, etiqueta: "ORIGINAL" });
    pdf.setDrawColor(170, 170, 170); pdf.setLineWidth(0.2);
    pdf.setLineDashPattern([2, 2], 0);
    pdf.line(6, MEDIA_HOJA, 210, MEDIA_HOJA);
    pdf.setLineDashPattern([], 0);
    dibujarTanto(pdf, { ...comun, dy: MEDIA_HOJA, etiqueta: "COPIA" });
  });
  return pdf.output("blob");
}

export async function descargarPdfReciboEntrega(pedido, opciones = {}) {
  descargarBlob(await crearPdfReciboEntrega(pedido, opciones), `Recibo-entrega-${opciones.folio || pedido.folio}.pdf`);
}
