/*
 * Hoja de costos impresa (carta vertical), con el formato de "Determinación de costos de producción":
 * datos del artículo, resumen de costos, materiales por tipo de insumo y mano de obra por área.
 */
import { obtenerLogoDocumentoPng } from "../../../utils/documentLogo.js";
import { GRIS, NEGRO, VERDE, NARANJA, cantidadTexto, descargarBlob, herramientasPdf, importe } from "../../../utils/formatoDocumentoMobilesco.js";

const X0 = 12;
const X1 = 204;
const Y_FIN = 262;
const ALTO_FILA = 4.2;
const BANDA = [214, 226, 222];
const ENCABEZADO = [250, 228, 214];
const RAZON_SOCIAL = "MOBILESCO PACHUCA, S.A. DE C.V.";

/* [inicio, fin] de cada columna en mm. */
export const COLUMNAS_MATERIALES = {
  descripcion: [X0, 92], unidad: [92, 108], cantidad: [108, 124], desperdicio: [124, 140],
  total: [140, 158], precio: [158, 180], importe: [180, X1],
};
export const COLUMNAS_MANO_OBRA = {
  actividad: [X0, 92], cantidad: [92, 112], tiempo: [112, 134], costoMinuto: [134, 156],
  importe: [156, 180], minutos: [180, X1],
};

const centro = ([a, b]) => (a + b) / 2;
const moneda = (v) => `$${importe(v)}`;

/** Filas del resumen, en el orden del formato de Excel. */
export function filasResumen(hoja) {
  return [
    ["MANO DE OBRA", moneda(hoja.manoObra)],
    ["MATERIA PRIMA", moneda(hoja.materiaPrima)],
    ["COSTO PRIMO", moneda(hoja.costoPrimo), true],
    ["INDIRECTOS POR MINUTO (FACTOR)", moneda(hoja.tasaCifMinuto)],
    ["MINUTOS DE ELABORACIÓN", cantidadTexto(hoja.minutos)],
    ["COSTOS INDIRECTOS", moneda(hoja.indirectos)],
    ["COSTO DE FABRICACIÓN", moneda(hoja.costoFabricacion), true],
  ];
}

function nuevaPagina(pdf, { logo, producto }) {
  const { texto, fuente } = herramientasPdf(pdf);
  pdf.addPage("letter", "portrait");
  if (logo) pdf.addImage(logo, "PNG", X0, 8, 36, 12);
  fuente(9, "bold", VERDE);
  texto(`HOJA DE COSTOS · ${producto?.sku || ""}`, X1, 15, { align: "right" });
  return 26;
}

/**
 * @param {{ producto: object, hoja: object, config?: object, elaboro?: string, autorizo?: string, fecha?: Date }} datos
 */
export async function crearPdfHojaCostos({ producto, hoja, config, elaboro = "", autorizo = "", fecha = new Date() }) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "letter" });
  const logo = await obtenerLogoDocumentoPng();
  const { texto, fuente, caja, recortar } = herramientasPdf(pdf);

  /* Encabezado. */
  if (logo) pdf.addImage(logo, "PNG", X0, 8, 45, 15);
  fuente(12, "bold", VERDE);
  texto(String(config?.razonSocial || RAZON_SOCIAL).toUpperCase(), 130, 13, { align: "center" });
  fuente(11, "bold", NEGRO);
  texto("DETERMINACIÓN DE COSTOS DE PRODUCCIÓN", 130, 19.5, { align: "center" });
  pdf.setFillColor(...NARANJA);
  pdf.rect(X0, 25, X1 - X0, 1.4, "F");

  /* Datos del artículo (izquierda). */
  const filaDato = (etiquetaTexto, valor, y, lineas = 1) => {
    fuente(8, "bold", GRIS);
    texto(etiquetaTexto, X0, y);
    fuente(8.5, "normal", NEGRO);
    const partes = pdf.splitTextToSize(String(valor || "—").toUpperCase(), 90).slice(0, lineas);
    texto(partes, 40, y);
    return y + Math.max(1, partes.length) * 4.2 + 1.2;
  };
  let yDatos = 32;
  yDatos = filaDato("ARTÍCULO", [producto?.modeloNombre, producto?.nombre].filter(Boolean).join(" — "), yDatos, 2);
  yDatos = filaDato("CLAVE", producto?.sku, yDatos);
  yDatos = filaDato("MATERIAL", producto?.materialNombre, yDatos);
  yDatos = filaDato("COLOR", producto?.colorNombre, yDatos);
  yDatos = filaDato("NIVEL", producto?.nivelNombre, yDatos);
  yDatos = filaDato("DESCRIPCIÓN", producto?.descripcion || producto?.descripcionCorta, yDatos, 3);

  /* Resumen (derecha). */
  const xResumen = 136;
  let yResumen = 30;
  filasResumen(hoja).forEach(([etiquetaTexto, valor, destacado]) => {
    if (destacado) {
      pdf.setFillColor(...ENCABEZADO);
      pdf.rect(xResumen, yResumen, X1 - xResumen, 5, "F");
    }
    caja(xResumen, yResumen, X1 - xResumen, 5, GRIS);
    fuente(7.3, destacado ? "bold" : "normal", destacado ? VERDE : GRIS);
    texto(etiquetaTexto, xResumen + 2, yResumen + 3.5);
    fuente(8.2, destacado ? "bold" : "normal", NEGRO);
    texto(valor, X1 - 2, yResumen + 3.5, { align: "right" });
    yResumen += 5;
  });

  let y = Math.max(yDatos, yResumen) + 3;

  /* Tablas con salto de página. */
  const asegurar = (alto, repetirEncabezado) => {
    if (y + alto <= Y_FIN) return;
    y = nuevaPagina(pdf, { logo, producto });
    if (repetirEncabezado) repetirEncabezado();
  };
  const tituloSeccion = (titulo) => {
    asegurar(20);
    fuente(9.5, "bold", VERDE);
    texto(titulo, X0, y + 4);
    y += 5.5;
  };
  const encabezadoTabla = (columnas, titulos) => {
    pdf.setFillColor(...ENCABEZADO);
    pdf.rect(X0, y, X1 - X0, 5.5, "F");
    caja(X0, y, X1 - X0, 5.5, GRIS);
    fuente(7, "bold", VERDE);
    Object.entries(titulos).forEach(([clave, titulo]) => texto(titulo, centro(columnas[clave]), y + 3.8, { align: "center" }));
    y += 5.5;
  };
  const bandaGrupo = (nombre, columnas, repetir) => {
    asegurar(ALTO_FILA * 2, repetir);
    pdf.setFillColor(...BANDA);
    pdf.rect(X0, y, X1 - X0, ALTO_FILA, "F");
    fuente(7.4, "bold", VERDE);
    texto(nombre, X0 + 2, y + 3);
    y += ALTO_FILA;
  };
  const filaTabla = (columnas, valores, { negritas = false, linea = true } = {}) => {
    fuente(7.4, negritas ? "bold" : "normal", NEGRO);
    Object.entries(valores).forEach(([clave, valor]) => {
      const [a, b] = columnas[clave];
      const esTexto = clave === "descripcion" || clave === "actividad";
      if (esTexto) texto(recortar(String(valor ?? ""), b - a - 3), a + 2, y + 3);
      else texto(String(valor ?? ""), b - 1.5, y + 3, { align: "right" });
    });
    if (linea) {
      pdf.setDrawColor(220, 220, 220);
      pdf.setLineWidth(0.15);
      pdf.line(X0, y + ALTO_FILA, X1, y + ALTO_FILA);
    }
    y += ALTO_FILA;
  };
  const filaTotal = (etiquetaTexto, valores, columnas, xEtiqueta) => {
    asegurar(ALTO_FILA + 1);
    pdf.setDrawColor(...GRIS);
    pdf.setLineWidth(0.3);
    pdf.line(X0, y, X1, y);
    fuente(7.4, "bold", VERDE);
    texto(etiquetaTexto, xEtiqueta, y + 3.4, { align: "right" });
    fuente(7.6, "bold", NEGRO);
    Object.entries(valores).forEach(([clave, valor]) => texto(String(valor), columnas[clave][1] - 1.5, y + 3.4, { align: "right" }));
    y += ALTO_FILA + 0.5;
  };

  /* Materiales directos. */
  const titulosMateriales = {
    descripcion: "DESCRIPCIÓN", unidad: "UNIDAD", cantidad: "CANT.", desperdicio: "DESP. %",
    total: "TOTAL", precio: "PRECIO", importe: "IMPORTE",
  };
  const encabezadoMateriales = () => encabezadoTabla(COLUMNAS_MATERIALES, titulosMateriales);
  tituloSeccion("MATERIALES DIRECTOS");
  encabezadoMateriales();
  if (!hoja.gruposInsumos.length) filaTabla(COLUMNAS_MATERIALES, { descripcion: "Sin insumos capturados" });
  hoja.gruposInsumos.forEach((grupo) => {
    bandaGrupo(grupo.nombre, COLUMNAS_MATERIALES, encabezadoMateriales);
    grupo.filas.forEach((f) => {
      asegurar(ALTO_FILA, encabezadoMateriales);
      filaTabla(COLUMNAS_MATERIALES, {
        descripcion: String(f.nombre).toUpperCase(),
        unidad: f.unidad,
        cantidad: cantidadTexto(f.cantidad),
        desperdicio: cantidadTexto(f.desperdicio),
        total: cantidadTexto(f.cantidadTotal),
        precio: importe(f.costo),
        importe: importe(f.importe),
      });
    });
    filaTotal(`TOTAL ${grupo.nombre}`, { importe: moneda(grupo.subtotal) }, COLUMNAS_MATERIALES, COLUMNAS_MATERIALES.precio[1] - 1.5);
  });
  filaTotal("TOTAL MATERIALES", { importe: moneda(hoja.materiaPrima) }, COLUMNAS_MATERIALES, COLUMNAS_MATERIALES.precio[1] - 1.5);
  y += 2;

  /* Mano de obra. */
  const titulosManoObra = {
    actividad: "ACTIVIDAD", cantidad: "CANTIDAD", tiempo: "TIEMPO (MIN)", costoMinuto: "COSTO / MIN",
    importe: "IMPORTE", minutos: "TIEMPO TOTAL",
  };
  const encabezadoManoObra = () => encabezadoTabla(COLUMNAS_MANO_OBRA, titulosManoObra);
  tituloSeccion("MANO DE OBRA (SUELDOS)");
  encabezadoManoObra();
  if (!hoja.gruposOperaciones.length) filaTabla(COLUMNAS_MANO_OBRA, { actividad: "Sin operaciones capturadas" });
  hoja.gruposOperaciones.forEach((grupo) => {
    bandaGrupo(grupo.nombre, COLUMNAS_MANO_OBRA, encabezadoManoObra);
    grupo.filas.forEach((f) => {
      asegurar(ALTO_FILA, encabezadoManoObra);
      filaTabla(COLUMNAS_MANO_OBRA, {
        actividad: String(f.nombre).toUpperCase(),
        cantidad: cantidadTexto(f.cantidad),
        tiempo: cantidadTexto(f.tiempo),
        costoMinuto: importe(f.costoMinuto),
        importe: importe(f.importe),
        minutos: cantidadTexto(f.minutos),
      });
    });
    filaTotal(`MANO DE OBRA DIRECTA · ${grupo.nombre}`, { importe: moneda(grupo.subtotal), minutos: cantidadTexto(grupo.minutos) },
      COLUMNAS_MANO_OBRA, COLUMNAS_MANO_OBRA.costoMinuto[1] - 1.5);
  });
  filaTotal("TOTAL MANO DE OBRA", { importe: moneda(hoja.manoObra), minutos: cantidadTexto(hoja.minutos) },
    COLUMNAS_MANO_OBRA, COLUMNAS_MANO_OBRA.costoMinuto[1] - 1.5);

  /* Firmas y pie. */
  if (y + 12 > 268) y = nuevaPagina(pdf, { logo, producto });
  const yFirma = Math.max(y + 11, 264);
  pdf.setDrawColor(...GRIS);
  pdf.setLineWidth(0.25);
  pdf.line(24, yFirma, 92, yFirma);
  pdf.line(124, yFirma, 192, yFirma);
  fuente(8.5, "normal", NEGRO);
  texto(String(elaboro || "").toUpperCase(), 58, yFirma - 1.5, { align: "center" });
  texto(String(autorizo || "").toUpperCase(), 158, yFirma - 1.5, { align: "center" });
  fuente(8, "bold", GRIS);
  texto("ELABORÓ", 58, yFirma + 4, { align: "center" });
  texto("AUTORIZÓ", 158, yFirma + 4, { align: "center" });
  fuente(7, "italic", GRIS);
  const fechaTexto = fecha.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" });
  texto(`Costos vigentes al ${fechaTexto}. Indirectos: minutos de elaboración × tasa CIF por minuto.`, X0, 274);

  const totalPaginas = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPaginas; i++) {
    pdf.setPage(i);
    fuente(7, "normal", GRIS);
    texto(`Hoja ${i} de ${totalPaginas}`, X1, 274, { align: "right" });
  }
  return pdf.output("blob");
}

export const nombreArchivoHojaCostos = (producto) => `Hoja-costos-${producto?.sku || producto?.id || "producto"}.pdf`;

export async function descargarPdfHojaCostos(datos) {
  descargarBlob(await crearPdfHojaCostos(datos), nombreArchivoHojaCostos(datos.producto));
}

/** Abre el PDF en otra pestaña para imprimirlo; si el navegador bloquea la ventana, lo descarga. */
export async function imprimirPdfHojaCostos(datos) {
  const blob = await crearPdfHojaCostos(datos);
  const url = URL.createObjectURL(blob);
  const ventana = window.open(url, "_blank");
  if (!ventana) descargarBlob(blob, nombreArchivoHojaCostos(datos.producto));
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
