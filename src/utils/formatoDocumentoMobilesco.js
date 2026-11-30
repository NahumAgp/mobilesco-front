/*
 * Formato impreso de Mobilesco (pedido, cotización, recibo de entrega): encabezado con logo y folio,
 * cajas de datos, tabla de partidas, totales y firmas.
 */
import { obtenerLogoDocumentoPng } from "./documentLogo.js";

/* Datos impresos de la empresa. Los de la configuración de empresa tienen prioridad. */
export const EMPRESA_BASE = {
  correos: ["mobilesco_firmeza@outlook.com", "mobilescoconfirmeza@gmail.com"],
  redes: ["Mobilesco con Firmeza", "Mobilesco.com.mx"],
  direccion: ["Calle Rosales No. 214", "Ampl. La Palma", "Santiago Tlapacoya,", "Pachuca de Soto, Hgo. C.P. 42110"],
  telefonos: ["771 792 51 52", "771 792 51 51"],
  whatsapp: "771 163 59 91",
  rfc: "MPA9602063B4",
  beneficiarioPagare: "Mobilesco Pachuca, S.A. de C.V. y/o Lucio Vallarte Barreiro",
  ciudadPagare: "Pachuca, Hgo."
};

export const NARANJA = [232, 119, 58];
export const VERDE = [38, 78, 72];
export const GRIS = [70, 70, 70];
export const NEGRO = [20, 20, 20];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const n = (v) => Number(v || 0);
export const redondear = (v) => Math.round(n(v) * 100) / 100;
export const importe = (v) => new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n(v));
export const cantidadTexto = (v) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(n(v));

function parsearFecha(valor) {
  if (!valor) return null;
  const [a, m, d] = String(valor).slice(0, 10).split("-").map(Number);
  return a && m && d ? new Date(a, m - 1, d) : null;
}

export function fechaLarga(valor, conDia = false) {
  const f = parsearFecha(valor);
  if (!f) return "";
  const texto = `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`;
  return conDia ? `${DIAS[f.getDay()]}, ${texto}` : texto;
}

/** "2026-11-27" -> "27 nov 2026" */
export function fechaCorta(valor) {
  const f = parsearFecha(valor);
  return f ? `${f.getDate()} ${MESES[f.getMonth()].slice(0, 3)} ${f.getFullYear()}` : "";
}

export function direccionCliente(cliente) {
  if (!cliente) return "";
  const numero = [cliente.numeroExterior && `NO. ${cliente.numeroExterior}`, cliente.numeroInterior && `INT. ${cliente.numeroInterior}`].filter(Boolean).join(" ");
  return [[cliente.calle, numero].filter(Boolean).join(" "), cliente.colonia].filter(Boolean).join(", ");
}

export const nombreCliente = (cliente, respaldo = "") =>
  cliente?.razonSocial || cliente?.nombreVisual || cliente?.nombre || respaldo || "";

export const ciudadCliente = (cliente) => [cliente?.ciudad, cliente?.estado].filter(Boolean).join(", ");

/** Datos de empresa para el encabezado, combinando la configuración con los datos impresos. */
export function datosEmpresa(config, partirDireccion = (t) => [t]) {
  return {
    ...EMPRESA_BASE,
    rfc: config?.rfc || EMPRESA_BASE.rfc,
    correos: config?.correo ? [config.correo] : EMPRESA_BASE.correos,
    telefonos: config?.telefono ? [config.telefono] : EMPRESA_BASE.telefonos,
    direccion: config?.direccion ? partirDireccion(config.direccion) : EMPRESA_BASE.direccion,
    redes: config?.sitioWeb ? [EMPRESA_BASE.redes[0], config.sitioWeb] : EMPRESA_BASE.redes
  };
}

/** Columnas de la tabla de partidas (mm). */
export const COLUMNAS = { cantidad: [12, 34], descripcion: [34, 158], precio: [158, 181], importe: [181, 204] };

/** Funciones de dibujo básicas sobre un jsPDF. */
export function herramientasPdf(pdf) {
  const texto = (t, x, y, o = {}) => pdf.text(Array.isArray(t) ? t : String(t ?? ""), x, y, o);
  const fuente = (tam, estilo = "normal", color = GRIS) => { pdf.setFontSize(tam); pdf.setFont("helvetica", estilo); pdf.setTextColor(...color); };
  const caja = (x, y, w, h, color = VERDE) => { pdf.setDrawColor(...color); pdf.setLineWidth(0.35); pdf.roundedRect(x, y, w, h, 1.5, 1.5, "S"); };
  const recortar = (t, ancho) => pdf.splitTextToSize(String(t ?? ""), ancho)[0] || "";
  return { texto, fuente, caja, recortar };
}

/**
 * Encabezado con logo, datos de contacto, título y folio. Ocupa de y=8 a y=55 (+dy).
 * dy desplaza todo hacia abajo (p. ej. para la copia en media hoja).
 */
export function dibujarEncabezado(pdf, { titulo, folio, empresa, logo, dy = 0 }) {
  const { texto, fuente, caja } = herramientasPdf(pdf);
  const folioTexto = String(folio ?? "");
  pdf.setFillColor(...NARANJA);
  pdf.rect(12, 18 + dy, 62, 2.2, "F");
  pdf.rect(142, 18 + dy, 62, 2.2, "F");
  if (logo) pdf.addImage(logo, "PNG", 78, 8 + dy, 60, 20);
  else { fuente(20, "bold", VERDE); texto("Mobilesco", 108, 20 + dy, { align: "center" }); }

  fuente(titulo.length > 14 ? 13 : titulo.length > 8 ? 14 : 16, "bold", VERDE);
  texto(titulo, 182, 31 + dy, { align: "center" });
  caja(156, 33 + dy, 48, 17);
  fuente(10, "bold", VERDE);
  texto("F O L I O", 180, 38 + dy, { align: "center" });
  fuente(folioTexto.length > 8 ? 12 : 16, "bold", [200, 40, 40]);
  texto("Nº", 159, 46.5 + dy);
  texto(folioTexto, 201, 46.5 + dy, { align: "right" });
  fuente(8, "normal", GRIS);
  texto(`R.F.C. ${empresa.rfc}`, 180, 54 + dy, { align: "center" });

  fuente(8.5, "normal", GRIS);
  [...empresa.correos, ...empresa.redes].slice(0, 4).forEach((linea, i) => {
    pdf.setFillColor(...NARANJA);
    pdf.circle(14.5, 32.2 + i * 4.6 + dy, 1.1, "F");
    texto(linea, 17.5, 33 + i * 4.6 + dy);
  });
  fuente(9, "bold", NARANJA);
  texto("FÁBRICA", 100, 33 + dy, { align: "center" });
  fuente(8.5, "normal", GRIS);
  empresa.direccion.slice(0, 4).forEach((linea, i) => texto(linea, 100, 37.3 + i * 3.9 + dy, { align: "center" }));
  fuente(8, "normal", GRIS);
  empresa.telefonos.slice(0, 2).forEach((tel, i) => texto(`Tel. ${tel}`, 127, 33 + i * 4.2 + dy));
  if (empresa.whatsapp) { texto("WhatsApp:", 127, 43.5 + dy); texto(empresa.whatsapp, 127, 47.5 + dy); }
}

/**
 * Crea el PDF carta con encabezado y devuelve utilidades de dibujo.
 * @param {{ titulo: string, folio: string, config?: object }} opciones
 */
export async function crearDocumento({ titulo, folio, config }) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "letter" });
  const logo = await obtenerLogoDocumentoPng();
  const empresa = datosEmpresa(config, (t) => pdf.splitTextToSize(t, 70));

  const { texto, fuente, caja, recortar } = herramientasPdf(pdf);
  const folioTexto = String(folio ?? "");
  dibujarEncabezado(pdf, { titulo, folio: folioTexto, empresa, logo });

  /** Caja con renglones de etiqueta/valor. campos: [{ etiqueta, valor, x, xValor, fila, ancho }] */
  const cajaDatos = (y, alto, campos, divisiones = []) => {
    caja(12, y, 192, alto);
    divisiones.forEach((x) => pdf.line(x, y, x, y + alto));
    campos.forEach(({ etiqueta, valor, x, xValor, fila = 0, ancho = 80, negritas = false, alinear }) => {
      const yy = y + 4.5 + fila * 5.5;
      fuente(8, "normal", GRIS);
      texto(etiqueta, x, yy);
      fuente(negritas ? 10 : 8.5, negritas ? "bold" : "normal", NEGRO);
      texto(alinear === "right" ? String(valor ?? "") : recortar(valor, ancho), xValor, yy + (xValor === x ? 4.2 : 0), alinear ? { align: alinear } : {});
    });
  };

  /** Tabla de partidas con salto de página. filas: [{ cantidad, descripcion, precio, importe }] */
  const tablaPartidas = (yInicio, filas, yFin = 215) => {
    const { cantidad: colCant, descripcion: colDesc, precio: colPrecio, importe: colImp } = COLUMNAS;
    const encabezadoTabla = (yy) => {
      pdf.setFillColor(250, 228, 214);
      pdf.rect(12, yy, 192, 7, "F");
      caja(12, yy, 192, 7);
      fuente(8.5, "bold", VERDE);
      texto("CANTIDAD", 23, yy + 4.8, { align: "center" });
      texto("D E S C R I P C I Ó N", 96, yy + 4.8, { align: "center" });
      texto("PRECIO UNIT.", 169.5, yy + 4.8, { align: "center" });
      texto("IMPORTE", 192.5, yy + 4.8, { align: "center" });
      return yy + 7;
    };
    const marco = (yIni, yHasta) => {
      caja(12, yIni, 192, yHasta - yIni);
      [colCant[1], colDesc[1], colPrecio[1]].forEach((x) => pdf.line(x, yIni, x, yHasta));
    };
    let yIni = yInicio;
    let y = encabezadoTabla(yIni) + 6;
    filas.forEach((f) => {
      const lineas = pdf.splitTextToSize(String(f.descripcion || "").toUpperCase(), colDesc[1] - colDesc[0] - 4);
      const alto = Math.max(7, lineas.length * 3.8 + 3.2);
      if (y + alto > yFin) {
        marco(yIni, yFin + 4);
        fuente(8, "italic", GRIS);
        texto("Continúa en la siguiente hoja…", 108, yFin + 9, { align: "center" });
        pdf.addPage();
        if (logo) pdf.addImage(logo, "PNG", 12, 8, 42, 14);
        fuente(11, "bold", VERDE);
        texto(`${titulo} Nº ${folioTexto}`, 204, 17, { align: "right" });
        yIni = 26;
        y = encabezadoTabla(yIni) + 6;
      }
      fuente(8.5, "normal", NEGRO);
      texto(cantidadTexto(f.cantidad), 23, y, { align: "center" });
      texto(lineas, colDesc[0] + 3, y);
      texto(importe(f.precio), colPrecio[1] - 2, y, { align: "right" });
      texto(importe(f.importe), colImp[1] - 2, y, { align: "right" });
      y += alto;
    });
    marco(yIni, yFin + 4);
    return yFin + 4;
  };

  /** Observaciones a la izquierda y totales a la derecha. filas: [[etiqueta, valor]]; la última va en negritas. */
  const bloqueTotales = (y, filas, observaciones = "") => {
    const { descripcion: colDesc, precio: colPrecio } = COLUMNAS;
    const altoFila = 6;
    const alto = filas.length * altoFila;
    caja(12, y, 192, alto);
    pdf.line(colDesc[1], y, colDesc[1], y + alto);
    pdf.line(colPrecio[1], y, colPrecio[1], y + alto);
    fuente(8, "normal", GRIS);
    texto("OBSERVACIONES:", 14, y + 4.2);
    fuente(8, "normal", NEGRO);
    texto(pdf.splitTextToSize(observaciones || "", 140).slice(0, Math.max(1, Math.floor(alto / 3.6) - 1)), 14, y + 8.5);
    filas.forEach(([etiqueta, valor], i) => {
      const yy = y + i * altoFila;
      if (i) pdf.line(colDesc[1], yy, 204, yy);
      const esTotal = i === filas.length - 1;
      fuente(8.5, esTotal ? "bold" : "normal", VERDE);
      texto(etiqueta, colPrecio[1] - 1.5, yy + 4.2, { align: "right" });
      fuente(9, esTotal ? "bold" : "normal", NEGRO);
      texto(importe(valor), 202, yy + 4.2, { align: "right" });
    });
    return y + alto;
  };

  /** Dos líneas de firma; el nombre opcional va sobre la línea derecha. */
  const firmas = (izquierda, derecha, nombreDerecha = "", yFirma = 266) => {
    pdf.setDrawColor(...GRIS);
    pdf.setLineWidth(0.25);
    pdf.line(24, yFirma, 92, yFirma);
    pdf.line(124, yFirma, 192, yFirma);
    fuente(9, "normal", NEGRO);
    texto(String(nombreDerecha || "").toUpperCase(), 158, yFirma - 1.5, { align: "center" });
    fuente(8.5, "normal", GRIS);
    texto(izquierda, 58, yFirma + 4, { align: "center" });
    texto(derecha, 158, yFirma + 4, { align: "center" });
  };

  return { pdf, logo, empresa, texto, fuente, caja, recortar, cajaDatos, tablaPartidas, bloqueTotales, firmas };
}

/** Totales a partir de una cotización (subtotal, descuento, flete, IVA y total). */
export function filasTotalesCotizacion({ subtotal, descuento, flete, ivaPorcentaje, iva, total }) {
  const filas = [["SUBTOTAL $", subtotal]];
  if (descuento > 0) filas.push(["DESCUENTO $", -descuento]);
  if (flete > 0) filas.push(["FLETE $", flete]);
  filas.push([`I.V.A.${ivaPorcentaje ? ` ${ivaPorcentaje}%` : ""} $`, iva], ["TOTAL $", total]);
  return filas;
}

export function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = nombre;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
