/*
 * Orden de producción impresa: una hoja carta horizontal por área (Almacén, Herrería, Pintado…).
 * Todas las hojas llevan las mismas partidas; cambia el título y quién firma.
 */
import { obtenerLogoDocumentoPng } from "../../../utils/documentLogo.js";
import { GRIS, NEGRO, VERDE, cantidadTexto, descargarBlob, herramientasPdf } from "../../../utils/formatoDocumentoMobilesco.js";

export const ALMACEN = "ALMACÉN";
const ANCHO = 279.4;
const X0 = 15;
const X1 = ANCHO - 15;
const COL = { cantidad: [X0, 62], descripcion: [62, 214], estructura: [214, X1] };
const ALTO_FILA = 9;
const Y_TABLA = 76;
const Y_FIN_TABLA = 184;
const FILAS_POR_HOJA = Math.floor((Y_FIN_TABLA - Y_TABLA - 8) / ALTO_FILA);
const FRANJA = [214, 226, 222];

/** "2026-11-23" o "2026-11-23T10:00" -> "23/11/2026" */
export function fechaNumerica(valor) {
  const [a, m, d] = String(valor || "").slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : "";
}

/** Quién firma la hoja del área. */
export function firmaArea(area) {
  return area === ALMACEN ? "FIRMA DEL ALMACENISTA" : `FIRMA DEL JEFE DE ${area}`;
}

/** Áreas para elegir al imprimir: Almacén, las del catálogo y las de la ruta de la orden, sin repetir. */
export function areasDisponibles(orden, catalogo = []) {
  const nombres = [
    ALMACEN,
    ...catalogo.filter((a) => a?.activo !== false).map((a) => a?.nombre),
    ...(orden?.operaciones || []).map((op) => op.areaTrabajoNombre)
  ];
  const vistos = new Set();
  return nombres
    .map((nombre) => String(nombre || "").trim().toUpperCase())
    .filter((nombre) => nombre && !vistos.has(nombre) && vistos.add(nombre));
}

export function partidasOrden(orden) {
  return (orden?.partidas || []).map((p) => ({
    cantidad: p.cantidadPlaneada,
    descripcion: String(p.nombre || p.sku || "").toUpperCase(),
    estructura: String(p.colorEstructura || "").toUpperCase()
  }));
}

function dibujarHoja(pdf, { area, orden, partidas, logo, lugarEntrega, hoja, totalHojas }) {
  const { texto, fuente, caja, recortar } = herramientasPdf(pdf);

  /* Encabezado: franjas verdes y logo al centro. */
  pdf.setFillColor(...VERDE);
  pdf.rect(X0, 22, 92, 2.4, "F");
  pdf.rect(X1 - 88, 24, 88, 2.4, "F");
  if (logo) pdf.addImage(logo, "PNG", 110, 8, 60, 20);
  else { fuente(22, "bold", VERDE); texto("Mobilesco", ANCHO / 2, 22, { align: "center" }); }

  const tituloArea = `DE ${area}`;
  fuente(12.5, "bold", VERDE);
  texto("ORDEN DE", 234.4, 35, { align: "center" });
  texto("PRODUCCIÓN", 234.4, 40.5, { align: "center" });
  fuente(tituloArea.length > 16 ? 10.5 : 12.5, "bold", VERDE);
  texto(tituloArea, 234.4, 46, { align: "center" });

  const folio = String(orden.folio || "");
  caja(205, 49, X1 - 205, 12, GRIS);
  fuente(13, "bold", [200, 40, 40]);
  texto("Nº", 208, 57.5);
  fuente(folio.length > 9 ? 11 : 14, "bold", [200, 40, 40]);
  texto(folio, X1 - 3, 57.5, { align: "right" });

  /* Fechas y lugar de entrega. */
  const campo = (etiqueta, valor, xEtiqueta, xCaja, ancho, y) => {
    fuente(9.5, "normal", GRIS);
    texto(etiqueta, xEtiqueta, y + 5.6);
    caja(xCaja, y, ancho, 9, GRIS);
    fuente(10, "normal", NEGRO);
    texto(recortar(valor, ancho - 4), xCaja + ancho / 2, y + 5.8, { align: "center" });
  };
  campo("FECHA", fechaNumerica(orden.fechaRegistro), 70, 112, 60, 40);
  campo("FECHA DE ENTREGA", fechaNumerica(orden.fechaCompromiso), 70, 112, 60, 53);
  fuente(9.5, "normal", GRIS);
  texto("LUGAR DE ENTREGA", 202, 69.4, { align: "right" });
  caja(205, 63.8, X1 - 205, 9, GRIS);
  fuente(10, "normal", NEGRO);
  texto(recortar(String(lugarEntrega || "").toUpperCase(), X1 - 209), (205 + X1) / 2, 69.6, { align: "center" });

  if (orden.clienteNombre) {
    fuente(8.5, "normal", GRIS);
    texto("CLIENTE:", X0, 42);
    fuente(8.5, "bold", NEGRO);
    texto(pdf.splitTextToSize(String(orden.clienteNombre).toUpperCase(), 52).slice(0, 2), X0, 46.5);
  }
  if (orden.pedidoVentaFolio || orden.cotizacionFolio) {
    fuente(8.5, "normal", GRIS);
    texto(orden.pedidoVentaFolio ? "PEDIDO:" : "COTIZACIÓN:", X0, 58);
    fuente(9, "bold", NEGRO);
    texto(String(orden.pedidoVentaFolio || orden.cotizacionFolio), X0, 63);
  }

  /* Tabla de partidas con franjas. */
  pdf.setFillColor(...FRANJA);
  pdf.rect(X0, Y_TABLA, X1 - X0, 8, "F");
  fuente(11, "normal", GRIS);
  texto("CANTIDAD", (COL.cantidad[0] + COL.cantidad[1]) / 2, Y_TABLA + 5.6, { align: "center" });
  texto("DESCRIPCIÓN", (COL.descripcion[0] + COL.descripcion[1]) / 2, Y_TABLA + 5.6, { align: "center" });
  texto("ESTRUCTURA", (COL.estructura[0] + COL.estructura[1]) / 2, Y_TABLA + 5.6, { align: "center" });
  for (let i = 0; i < FILAS_POR_HOJA; i++) {
    const y = Y_TABLA + 8 + i * ALTO_FILA;
    if (i % 2 === 1) { pdf.setFillColor(...FRANJA); pdf.rect(X0, y, X1 - X0, ALTO_FILA, "F"); }
    const p = partidas[i];
    if (!p) continue;
    fuente(9.5, "normal", NEGRO);
    texto(cantidadTexto(p.cantidad), (COL.cantidad[0] + COL.cantidad[1]) / 2, y + 5.8, { align: "center" });
    texto(recortar(p.descripcion, COL.descripcion[1] - COL.descripcion[0] - 6), COL.descripcion[0] + 4, y + 5.8);
    texto(recortar(p.estructura, COL.estructura[1] - COL.estructura[0] - 4), COL.estructura[1] - 4, y + 5.8, { align: "right" });
  }
  const yFin = Y_TABLA + 8 + FILAS_POR_HOJA * ALTO_FILA;
  pdf.setDrawColor(...GRIS); pdf.setLineWidth(0.3);
  pdf.line(COL.cantidad[1], Y_TABLA + 8, COL.cantidad[1], yFin);
  pdf.line(COL.estructura[0], Y_TABLA + 8, COL.estructura[0], yFin);

  if (totalHojas > 1) {
    fuente(8, "italic", GRIS);
    texto(`Hoja ${hoja} de ${totalHojas}`, X1, yFin + 4, { align: "right" });
  }
  if (orden.observaciones && hoja === totalHojas) {
    fuente(8.5, "normal", GRIS);
    texto("OBSERVACIONES:", X0, yFin + 4.5);
    fuente(8.5, "normal", NEGRO);
    texto(recortar(orden.observaciones, 200), X0 + 28, yFin + 4.5);
  }

  /* Firmas. */
  caja(X0, 192, 105, 14, GRIS);
  caja(X1 - 105, 192, 105, 14, GRIS);
  fuente(9.5, "normal", GRIS);
  texto("FIRMA DEL COORDINADOR", X0 + 52.5, 203.5, { align: "center" });
  texto(firmaArea(area), X1 - 52.5, 203.5, { align: "center" });
}

/**
 * @param {object} orden Orden de producción (respuesta del API).
 * @param {{ areas: string[], lugarEntrega?: string }} opciones
 */
export async function crearPdfOrdenProduccion(orden, { areas, lugarEntrega = "PLANTA" } = {}) {
  if (!areas?.length) throw new Error("Selecciona al menos un área para imprimir.");
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "letter", orientation: "landscape" });
  const logo = await obtenerLogoDocumentoPng();
  const partidas = partidasOrden(orden);
  const bloques = [];
  for (let i = 0; i < Math.max(1, partidas.length); i += FILAS_POR_HOJA) bloques.push(partidas.slice(i, i + FILAS_POR_HOJA));

  let primera = true;
  areas.forEach((area) => bloques.forEach((bloque, i) => {
    if (!primera) pdf.addPage("letter", "landscape");
    primera = false;
    dibujarHoja(pdf, { area, orden, partidas: bloque, logo, lugarEntrega, hoja: i + 1, totalHojas: bloques.length });
  }));
  return pdf.output("blob");
}

export async function descargarPdfOrdenProduccion(orden, opciones) {
  descargarBlob(await crearPdfOrdenProduccion(orden, opciones), `Orden-produccion-${orden.folio}.pdf`);
}
