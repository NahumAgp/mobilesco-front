/*
 * Formatos membretados de Mobilesco: pedido, orden de producción y recibo de entrega.
 * Las hojas ya vienen impresas y foliadas de imprenta, así que al imprimir sólo salen los datos,
 * en las mismas posiciones que las hojas PEDIDO, PROCESO y FOR-SAL del Excel con que se llenaban.
 * En pantalla se dibuja además el formato para ver el documento completo.
 *
 * Las tres hojas del Excel están en "Ajustar a 1 página", así que la escala la decide Excel al imprimir.
 * Por eso la rejilla no se calcula de los anchos de columna: se midió del PDF que genera Excel
 * (un texto marcador en cada celda, alineado arriba-izquierda y abajo-derecha) y se guarda en mm.
 * Diferencias de impresora se corrigen con el ajuste de posición y escala de cada formato.
 */
import { cantidadTexto, fechaLarga, importe } from "../../../utils/formatoDocumentoMobilesco.js";

export const CARTA = { ancho: 215.9, alto: 279.4 };

export const TIPOS_FORMATO = {
  PEDIDO: "PEDIDO",
  ORDEN_PRODUCCION: "ORDEN_PRODUCCION",
  RECIBO_ENTREGA: "RECIBO_ENTREGA"
};

/**
 * Rejilla medida de una hoja impresa por Excel.
 * @param {{ columnas: Record<string, [number, number]>, primeraFila: number, filas: number[], fin: number, letra: number }} medida
 *   columnas: borde izquierdo y derecho (mm); filas: borde superior de cada fila desde `primeraFila` (mm);
 *   fin: borde inferior de la última fila; letra: factor con que Excel reduce los puntos de la letra.
 */
export function rejillaMedida({ columnas, primeraFila, filas, fin, letra }) {
  const ultimaFila = primeraFila + filas.length - 1;
  const superior = (f) => filas[f - primeraFila];
  const inferior = (f) => (f === ultimaFila ? fin : superior(f + 1));
  const separar = (ref) => {
    const m = /^([A-Z]+)(\d+)$/.exec(ref);
    const fila = m ? Number(m[2]) : 0;
    if (!m || !columnas[m[1]] || fila < primeraFila || fila > ultimaFila) throw new Error(`Celda fuera del área de impresión: ${ref}`);
    return [m[1], fila];
  };
  /** "B12" o "D17:E17" -> { x, y, w, h } en mm desde la esquina de la hoja. */
  const celda = (ref) => {
    const [desde, hasta = desde] = ref.split(":");
    const [c1, f1] = separar(desde);
    const [c2, f2] = separar(hasta);
    const x = columnas[c1][0];
    const y = superior(f1);
    return { x, y, w: columnas[c2][1] - x, h: inferior(f2) - y };
  };
  const letras = Object.keys(columnas);
  return {
    celda,
    escala: letra,
    inicio: { x: columnas[letras[0]][0], y: filas[0] },
    fin: { x: columnas[letras[letras.length - 1]][1], y: fin }
  };
}

/* ---------- Rejillas medidas del Excel "Formatos" (hoja carta, mm) ---------- */

/** Hoja PEDIDO: área A2:E51, centrada y sin márgenes (Excel la imprime al 75 %). */
export const REJILLA_PEDIDO = rejillaMedida({
  columnas: { A: [7.63, 35.24], B: [35.24, 148.11], C: [148.11, 162.26], D: [162.26, 182.2], E: [182.2, 208.29] },
  primeraFila: 2,
  filas: [1.02, 4.66, 8.3, 11.94, 15.58, 19.22, 22.86, 31.8, 39.72, 60.38, 65.54, 71.3, 77.06, 82.81, 86.21, 92.98, 98.32, 102.89, 104.67,
    106.45, 113.22, 126.13, 134.26, 141.03, 147.81, 154.59, 161.36, 168.13, 175.07, 177.45, 182.78, 186.34, 189.89, 192.85, 196.41, 200.39,
    201.79, 203.18, 204.59, 208.57, 212.55, 216.53, 220.09, 222.46, 224.62, 224.62, 231.94, 237.91, 244.26, 272.88],
  fin: 277.62,
  letra: 0.714
});

/** Hoja PROCESO (orden de producción): área B10:E48, márgenes 6/6/19/19 mm, ajustada al ancho. */
export const REJILLA_ORDEN = rejillaMedida({
  columnas: { B: [6.13, 54.74], C: [54.74, 162.37], D: [162.37, 182.74], E: [182.74, 208.83] },
  primeraFila: 10,
  filas: [18.81, 21.73, 24.65, 27.58, 30.5, 33.42, 36.34, 38.2, 40.06, 46.5, 52.93, 59.37, 69.27, 78.93, 88.59, 98.24, 107.64, 117.29,
    124.53, 132.57, 141.72, 146.3, 152.73, 159.17, 165.6, 172.03, 178.47, 184.9, 191.34, 197.77, 204.22, 209.13, 214.04, 218.95, 223.86,
    228.77, 233.68, 238.59, 243.5],
  fin: 248.41,
  letra: 0.96
});

/** Hoja FOR-SAL (recibo de entrega): área A1:I50, centrada (Excel la imprime al 81 %). */
export const REJILLA_RECIBO = rejillaMedida({
  columnas: { A: [14.73, 17.83], B: [17.83, 36.47], C: [36.47, 63.01], D: [63.01, 80.8], E: [80.8, 98.58], F: [98.58, 116.36],
    G: [116.36, 126.69], H: [126.69, 183.09], I: [183.09, 200.87] },
  primeraFila: 1,
  filas: [0.44, 59.21, 65.73, 72.92, 76.65, 80.38, 84.1, 87.84, 91.56, 97.45, 103.12, 108.58, 114.68, 118.49, 122.3, 126.11, 129.92,
    133.73, 137.54, 141.35, 145.16, 148.97, 152.78, 156.59, 160.4, 164.21, 168.02, 171.83, 175.64, 179.45, 183.26, 187.07, 190.88, 194.69,
    198.5, 202.31, 206.13, 209.94, 213.75, 217.56, 221.37, 225.18, 228.99, 232.8, 236.61, 240.42, 244.23, 248.04, 251.85, 255.66],
  fin: 259.47,
  letra: 0.78
});

/** Renglones de partidas de cada formato (los muy bajos del Excel no caben un renglón de texto). */
export const FILAS_PEDIDO = [22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 34, 35, 36, 40, 41, 42, 43];
export const FILAS_ORDEN = Array.from({ length: 18 }, (_, i) => 22 + i);
export const FILAS_RECIBO = [2, 3, 4, 5, 6, 7, 8];

/* ---------- Campos ---------- */

/**
 * Dato en una celda, con la alineación y letra del Excel. `hasta` extiende la caja hacia la derecha
 * y `desde` hacia la izquierda, como el texto de Excel que se desborda sobre celdas vacías.
 */
export function campo(rejilla, ref, texto, { pt = 10, fuente = "narrow", negritas = false, alinear = "left", v = "bottom", envolver = false, hasta, desde } = {}) {
  let caja = rejilla.celda(ref);
  if (hasta) { const fin = rejilla.celda(hasta); caja = { ...caja, w: fin.x + fin.w - caja.x }; }
  if (desde) { const ini = rejilla.celda(desde); caja = { ...caja, x: ini.x, w: caja.x + caja.w - ini.x }; }
  return { ...caja, texto: texto === null || texto === undefined ? "" : String(texto), pt: pt * rejilla.escala, fuente, negritas, alinear, v, envolver };
}

const partir = (lista, tamano) => {
  if (!lista.length) return [[]];
  const hojas = [];
  for (let i = 0; i < lista.length; i += tamano) hojas.push(lista.slice(i, i + tamano));
  return hojas;
};

/** "2026-12-11" -> "11/12/2026" (fecha corta de Excel en español de México). */
export function fechaCortaMx(valor) {
  const [a, m, d] = String(valor || "").slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : "";
}

/** Suma días a una fecha "AAAA-MM-DD". */
export function sumarDias(valor, dias) {
  const [a, m, d] = String(valor || "").slice(0, 10).split("-").map(Number);
  if (!a || !m || !d) return "";
  const f = new Date(Date.UTC(a, m - 1, d + dias));
  return f.toISOString().slice(0, 10);
}

/*
 * Acomodo original de cada formato: cada campo en su celda del Excel. El editor de formatos guarda
 * cambios sobre estas medidas (ver disenoFormatos.js). Los campos ocultos no existían en el Excel:
 * quedan disponibles por si una hoja nueva los trae.
 */
const oculto = (c) => ({ ...c, oculto: true });
const libre = (x, y, w, h, o = {}) => ({ x, y, w, h, texto: "", pt: 8, fuente: "arial", negritas: false, alinear: "left", v: "center", envolver: false, ...o });
const conEtiqueta = (pares) => Object.fromEntries(Object.entries(pares).map(([clave, [etiqueta, c]]) => [clave, { ...c, etiqueta }]));
const filasDe = (g, columna, filas) => filas.map((f) => { const { y, h } = g.celda(`${columna}${f}`); return { y, h }; });

const P = REJILLA_PEDIDO;
const O = REJILLA_ORDEN;
const R = REJILLA_RECIBO;

export const DISENO_ORIGINAL = {
  [TIPOS_FORMATO.PEDIDO]: {
    campos: conEtiqueta({
      fecha: ["Fecha", campo(P, "B10", "", { envolver: true })],
      cliente: ["Cliente", campo(P, "B12", "", { v: "center", hasta: "C12" })],
      direccion: ["Dirección", campo(P, "B13", "", { v: "center", hasta: "C13" })],
      telefono: ["Teléfono", campo(P, "B14", "", { v: "center", hasta: "C14" })],
      fechaEntrega: ["Fecha de entrega", campo(P, "B16", "", { alinear: "center", v: "center" })],
      lugarEntrega: ["Lugar de entrega", campo(P, "B17", "", { fuente: "segoe", alinear: "center", v: "center", envolver: true })],
      anticipo: ["Anticipo", campo(P, "D17:E17", "", { pt: 14, negritas: true })],
      saldo: ["Saldo", campo(P, "D18:E18", "", { pt: 14, negritas: true })],
      subtotal: ["Subtotal", campo(P, "E47", "", { pt: 14 })],
      iva: ["IVA", campo(P, "E48", "", { pt: 14 })],
      total: ["Total", campo(P, "E49", "", { pt: 14 })],
      representante: ["Representante", campo(P, "C51:E51", "", { pt: 14, v: "center" })],
      factura: ["Factura", oculto(campo(P, "D14:E14", "", { v: "center", alinear: "center" }))],
      rfc: ["RFC del cliente", oculto(libre(110, 72, 45, 5))],
      folioSistema: ["Folio de la venta", oculto(libre(165, 46, 40, 5))]
    }),
    columnas: conEtiqueta({
      cantidad: ["Cantidad", campo(P, "A22", "", { alinear: "center", v: "center" })],
      descripcion: ["Descripción", campo(P, "B22", "", { v: "center", envolver: true })],
      precio: ["Precio unitario", campo(P, "D22", "", { v: "center" })],
      importe: ["Importe", campo(P, "E22", "", { v: "center" })]
    }),
    filas: filasDe(P, "A", FILAS_PEDIDO)
  },
  [TIPOS_FORMATO.ORDEN_PRODUCCION]: {
    campos: conEtiqueta({
      fecha: ["Fecha", campo(O, "C18", "", { alinear: "center" })],
      fechaEntrega: ["Fecha de entrega", campo(O, "C20", "", { alinear: "center" })],
      lugarEntrega: ["Lugar de entrega", campo(O, "D20:E20", "", { alinear: "center" })],
      cliente: ["Cliente", oculto(libre(70, 30, 90, 5))],
      folioSistema: ["Folio de la venta", oculto(libre(165, 27, 40, 5))]
    }),
    columnas: conEtiqueta({
      cantidad: ["Cantidad", campo(O, "B22", "", { pt: 8, fuente: "arial", alinear: "center", v: "center" })],
      descripcion: ["Descripción", campo(O, "C22", "", { pt: 8, v: "center", envolver: true })],
      estructura: ["Estructura", campo(O, "E22", "", { pt: 8, fuente: "arial", alinear: "center", v: "center" })]
    }),
    filas: filasDe(O, "B", FILAS_ORDEN)
  },
  [TIPOS_FORMATO.RECIBO_ENTREGA]: {
    campos: conEtiqueta({
      entregarA: ["Entregar a", campo(R, "F10", "", { fuente: "arial", hasta: "I10" })],
      direccion: ["Dirección", campo(R, "C11", "", { pt: 8, fuente: "arial", hasta: "G11" })],
      telefono: ["Teléfono", campo(R, "H11", "", { fuente: "arial", alinear: "right" })],
      pedido: ["Pedido No.", campo(R, "D12", "", { fuente: "arial", negritas: true })],
      fecha: ["Fecha", campo(R, "H12", "", { fuente: "arial", alinear: "right" })],
      factura: ["Factura", oculto(campo(R, "F12", "", { fuente: "arial" }))],
      folioSistema: ["Folio de la venta", oculto(libre(155, 44, 40, 5))]
    }),
    columnas: conEtiqueta({
      cantidad: ["Cantidad", campo(R, "B2", "", { pt: 8, fuente: "arial", alinear: "center" })],
      descripcion: ["Descripción", campo(R, "C2", "", { pt: 8, fuente: "arial", hasta: "I2" })]
    }),
    filas: filasDe(R, "B", FILAS_RECIBO)
  }
};

/* Texto de cada campo. `ultima`: los totales sólo van en la última hoja. */
const TEXTOS = {
  [TIPOS_FORMATO.PEDIDO]: (d, ultima) => ({
    fecha: fechaLarga(d.fecha), cliente: d.cliente, direccion: d.direccion, telefono: d.telefono,
    fechaEntrega: fechaLarga(d.fechaEntrega, true), lugarEntrega: d.lugarEntrega,
    anticipo: Number(d.anticipo) > 0 ? importe(d.anticipo) : "",
    saldo: ultima ? importe(d.saldo) : "", subtotal: ultima ? importe(d.subtotal) : "",
    iva: ultima ? importe(d.iva) : "", total: ultima ? importe(d.total) : "",
    representante: d.representante, factura: d.factura, rfc: d.rfc, folioSistema: d.folioSistema
  }),
  [TIPOS_FORMATO.ORDEN_PRODUCCION]: (d) => ({
    fecha: fechaCortaMx(d.fecha), fechaEntrega: fechaCortaMx(d.fechaEntrega), lugarEntrega: d.lugarEntrega,
    cliente: d.cliente, folioSistema: d.folioSistema
  }),
  [TIPOS_FORMATO.RECIBO_ENTREGA]: (d) => ({
    entregarA: d.entregarA, direccion: d.direccion, telefono: d.telefono, pedido: d.pedido, fecha: fechaLarga(d.fecha, true),
    factura: d.factura, folioSistema: d.folioSistema
  })
};
const textosPartida = (p) => ({
  cantidad: cantidadTexto(p.cantidad), descripcion: p.descripcion, estructura: p.estructura,
  precio: p.precio === undefined ? "" : importe(p.precio), importe: p.importe === undefined ? "" : importe(p.importe)
});

/**
 * Coloca los datos de un documento en sus hojas.
 * @param {string} tipo formato
 * @param {object} d datos de datosPedido, datosOrden o datosRecibo
 * @param {object} diseno acomodo de los campos
 * @returns {object[][]} campos por hoja
 */
export function camposFormato(tipo, d, diseno = DISENO_ORIGINAL[tipo]) {
  const poner = (c, texto, fila) => ({ ...c, ...fila, texto: texto === null || texto === undefined ? "" : String(texto) });
  const visibles = (grupo) => Object.entries(grupo).filter(([, c]) => !c.oculto);
  const hojas = partir(d.partidas || [], diseno.filas.length);
  return hojas.map((partidas, i) => {
    const textos = TEXTOS[tipo](d, i === hojas.length - 1);
    return [
      ...visibles(diseno.campos).map(([clave, c]) => poner(c, textos[clave])),
      ...partidas.flatMap((p, j) => {
        const fila = textosPartida(p);
        return visibles(diseno.columnas).map(([clave, c]) => poner(c, fila[clave], diseno.filas[j]));
      })
    ];
  });
}

export const camposPedido = (d, diseno) => camposFormato(TIPOS_FORMATO.PEDIDO, d, diseno);
export const camposOrden = (d, diseno) => camposFormato(TIPOS_FORMATO.ORDEN_PRODUCCION, d, diseno);
export const camposRecibo = (d, diseno) => camposFormato(TIPOS_FORMATO.RECIBO_ENTREGA, d, diseno);

/* ---------- Formato dibujado (sólo en pantalla o en una prueba en hoja blanca) ---------- */

const VERDE = "#264e48";
const NARANJA = "#e8773a";
const DURAZNO = "#fae4d6";
const FRANJA = "#fdf1ea";

const texto = (x, y, w, h, contenido, o = {}) => ({ tipo: "texto", x, y, w, h, texto: contenido, pt: 7.5, fuente: "arial", alinear: "left", v: "center", color: VERDE, ...o });
const caja = (x, y, w, h, o = {}) => ({ tipo: "caja", x, y, w, h, ...o });
const linea = (x, y, w, o = {}) => ({ tipo: "caja", x, y, w, h: 0, borde: `0 0 ${o.grosor || 0.25}mm 0`, color: o.color || "#8a8a8a", punteada: o.punteada });
const vertical = (x, y, h, color = NARANJA) => ({ tipo: "caja", x, y, w: 0, h, borde: "0 0 0 0.3mm", color });
const etiquetaCelda = (g, ref, contenido, o = {}) => ({ ...campo(g, ref, contenido, { fuente: "arial", v: "center", ...o }), tipo: "texto", color: o.color || VERDE, pt: o.pt ?? 7.5 });

/** Encabezado común: logo, contactos, título y caja de folio. */
function encabezado({ x0, x1, y, titulo, folio, empresa, logo }) {
  const centro = (x0 + x1) / 2;
  const contactos = [...(empresa?.correos || []), ...(empresa?.redes || [])].slice(0, 4);
  return [
    caja(x0, y + 9, 58, 1.8, { fondo: NARANJA }),
    caja(x1 - 58, y + 9, 58, 1.8, { fondo: NARANJA }),
    logo ? { tipo: "logo", x: centro - 30, y, w: 60, h: 20, src: logo } : texto(centro - 30, y + 4, 60, 12, "Mobilesco", { pt: 20, negritas: true, alinear: "center" }),
    ...contactos.map((l, i) => texto(x0, y + 21 + i * 3.6, 62, 3.6, `• ${l}`, { pt: 6.8, color: "#444" })),
    texto(centro - 28, y + 20.5, 56, 3.6, "FÁBRICA", { pt: 7.5, negritas: true, color: NARANJA, alinear: "center" }),
    ...(empresa?.direccion || []).slice(0, 4).map((l, i) => texto(centro - 28, y + 24 + i * 3.3, 56, 3.3, l, { pt: 6.6, color: "#444", alinear: "center" })),
    ...(empresa?.telefonos || []).slice(0, 2).map((t, i) => texto(centro + 21, y + 21 + i * 3.4, 24, 3.4, `Tel. ${t}`, { pt: 6.4, color: "#444" })),
    ...(empresa?.whatsapp ? [texto(centro + 21, y + 27.8, 24, 3.4, `WhatsApp ${empresa.whatsapp}`, { pt: 6.4, color: "#444" })] : []),
    texto(x1 - 46, y + 13, 46, 5, titulo, { pt: titulo.length > 14 ? 10 : 13, negritas: true, alinear: "center" }),
    caja(x1 - 46, y + 18.5, 46, 13, { borde: "0.35mm", color: VERDE, radio: "1.5mm" }),
    texto(x1 - 46, y + 19.5, 46, 3.5, "F O L I O", { pt: 7.5, negritas: true, alinear: "center" }),
    texto(x1 - 44, y + 23.5, 42, 7, `Nº ${folio || ""}`, { pt: 13, negritas: true, color: "#c82828", alinear: "right" }),
    texto(x1 - 46, y + 32, 46, 3.5, `R.F.C. ${empresa?.rfc || ""}`, { pt: 6.8, color: "#444", alinear: "center" })
  ];
}

export function membretePedido({ folio, empresa, logo }) {
  const g = REJILLA_PEDIDO;
  const a = (ref) => g.celda(ref);
  const x0 = g.inicio.x + 2;
  const x1 = g.fin.x - 2;
  const tabla = a("A21:E45");
  const filas = FILAS_PEDIDO.map((f) => a(`A${f}:E${f}`));
  return [
    ...encabezado({ x0, x1, y: 4, titulo: "PEDIDO", folio, empresa, logo }),
    etiquetaCelda(g, "A10", "FECHA:", { v: "bottom", negritas: true }),
    linea(a("B10").x, a("B10").y + a("B10").h, a("B10").w),
    caja(a("A12").x, a("A12").y, a("A12:C14").w, a("A12:C14").h, { borde: "0.3mm", color: VERDE, radio: "1.2mm" }),
    etiquetaCelda(g, "A12", "CLIENTE:", { negritas: true }),
    etiquetaCelda(g, "A13", "DIRECCIÓN:", { negritas: true }),
    etiquetaCelda(g, "A14", "TELÉFONO:", { negritas: true }),
    caja(a("D12").x, a("D12").y, a("D12:E16").w, a("D12:E16").h, { borde: "0.3mm", color: VERDE, radio: "1.2mm" }),
    etiquetaCelda(g, "D12:E12", "FACTURA NO.", { pt: 6.5, negritas: true, v: "top" }),
    linea(a("D14").x + 2, a("D14").y + a("D14").h, a("D14:E14").w - 4),
    etiquetaCelda(g, "D15:E16", "CONDICIONES DE VENTA", { pt: 6.5, negritas: true, v: "top" }),
    etiquetaCelda(g, "A16", "FECHA DE ENTREGA:", { pt: 6.8, negritas: true }),
    etiquetaCelda(g, "A17", "LUGAR DE ENTREGA:", { pt: 6.8, negritas: true }),
    linea(a("B16").x, a("B16").y + a("B16").h, a("B16").w),
    linea(a("B17").x, a("B17").y + a("B17").h, a("B17").w),
    etiquetaCelda(g, "C17", "ANTICIPO $", { pt: 6.5, negritas: true, alinear: "right" }),
    etiquetaCelda(g, "C18", "SALDO $", { pt: 6.5, negritas: true, alinear: "right" }),
    caja(a("D17").x, a("D17").y, a("D17:E18").w, a("D17:E18").h, { borde: "0.3mm", color: VERDE, radio: "1.2mm" }),
    caja(tabla.x, a("A21").y, tabla.w, a("A21").h, { fondo: DURAZNO }),
    ...filas.filter((_, i) => i % 2 === 1).map((f) => caja(f.x, f.y, f.w, f.h, { fondo: FRANJA })),
    caja(tabla.x, tabla.y, tabla.w, tabla.h, { borde: "0.35mm", color: NARANJA }),
    vertical(a("B21").x, tabla.y, tabla.h),
    vertical(a("D21").x, tabla.y, tabla.h),
    vertical(a("E21").x, tabla.y, tabla.h),
    etiquetaCelda(g, "A21", "CANTIDAD", { alinear: "center", negritas: true }),
    etiquetaCelda(g, "B21:C21", "D E S C R I P C I Ó N", { alinear: "center", negritas: true }),
    etiquetaCelda(g, "D21", "P. UNITARIO", { alinear: "center", negritas: true, pt: 6.8 }),
    etiquetaCelda(g, "E21", "IMPORTE", { alinear: "center", negritas: true }),
    etiquetaCelda(g, "D47", "SUBTOTAL $", { alinear: "right", negritas: true }),
    etiquetaCelda(g, "D48", "I.V.A. $", { alinear: "right", negritas: true }),
    etiquetaCelda(g, "D49", "TOTAL $", { alinear: "right", negritas: true }),
    caja(a("E47").x, a("E47").y, a("E47").w, a("E47:E49").h, { borde: "0.3mm", color: VERDE }),
    texto(a("A47").x, a("A47").y + 0.5, a("A47:C47").w - 6, a("A47:C49").h, "Debo(emos) y pagaré(mos) incondicionalmente a la orden de "
      + `${empresa?.beneficiarioPagare || "Mobilesco Pachuca, S.A. de C.V."} en la ciudad de ${empresa?.ciudadPagare || "Pachuca, Hgo."} la cantidad `
      + "señalada como total por mobiliario recibido a mi (nuestra) entera satisfacción. Nota: se hará un cargo adicional del 15% del total del pedido por cancelaciones.",
    { pt: 6.3, color: "#444", envolver: true, v: "top" }),
    linea(a("A50").x + 8, a("A51").y - 0.5, 70, { color: "#555" }),
    texto(a("A50").x + 8, a("A51").y, 70, 4, "Nombre y firma del cliente", { pt: 6.8, color: "#444", alinear: "center" }),
    linea(a("C51").x, a("C51").y - 0.5, a("C51:E51").w, { color: "#555" })
  ];
}

export function membreteOrden({ folio, empresa, logo }) {
  const g = REJILLA_ORDEN;
  const a = (ref) => g.celda(ref);
  const tabla = a("B21:E39");
  const filas = FILAS_ORDEN.map((f) => a(`B${f}:E${f}`));
  const x0 = g.inicio.x;
  const x1 = g.fin.x;
  return [
    caja(x0, 26, 62, 1.8, { fondo: VERDE }),
    logo ? { tipo: "logo", x: x0, y: 5, w: 55, h: 19, src: logo } : texto(x0, 8, 55, 12, "Mobilesco", { pt: 20, negritas: true }),
    texto(x0, 29, 62, 3.4, `R.F.C. ${empresa?.rfc || ""}`, { pt: 6.8, color: "#444" }),
    texto(x0 + 66, 10, 80, 7, "ORDEN DE PRODUCCIÓN", { pt: 14, negritas: true, alinear: "center" }),
    caja(x0 + 76, 18.5, 60, 1.8, { fondo: VERDE }),
    caja(x1 - 46, 7, 46, 15, { borde: "0.35mm", color: VERDE, radio: "1.5mm" }),
    texto(x1 - 46, 8, 46, 3.5, "F O L I O", { pt: 7.5, negritas: true, alinear: "center" }),
    texto(x1 - 44, 12.5, 42, 8, `Nº ${folio || ""}`, { pt: 14, negritas: true, color: "#c82828", alinear: "right" }),
    etiquetaCelda(g, "B18", "FECHA", { alinear: "right", negritas: true, pt: 8.5 }),
    caja(a("C18").x + 20, a("C18").y, a("C18").w - 40, a("C18").h, { borde: "0.3mm", color: "#666", radio: "1.2mm" }),
    etiquetaCelda(g, "D19:E19", "LUGAR DE ENTREGA", { alinear: "center", negritas: true, pt: 7 }),
    etiquetaCelda(g, "B20", "FECHA DE ENTREGA", { alinear: "right", negritas: true, pt: 8.5 }),
    caja(a("C20").x + 20, a("C20").y, a("C20").w - 40, a("C20").h, { borde: "0.3mm", color: "#666", radio: "1.2mm" }),
    caja(a("D20").x, a("D20").y, a("D20:E20").w, a("D20").h, { borde: "0.3mm", color: "#666", radio: "1.2mm" }),
    caja(tabla.x, a("B21").y, tabla.w, a("B21").h, { fondo: "#d6e2de" }),
    ...filas.filter((_, i) => i % 2 === 1).map((f) => caja(f.x, f.y, f.w, f.h, { fondo: "#edf3f1" })),
    caja(tabla.x, tabla.y, tabla.w, tabla.h, { borde: "0.3mm", color: "#666" }),
    vertical(a("C21").x, tabla.y, tabla.h, "#666"),
    vertical(a("E21").x, tabla.y, tabla.h, "#666"),
    etiquetaCelda(g, "B21", "CANTIDAD", { alinear: "center", negritas: true, pt: 9, color: "#444" }),
    etiquetaCelda(g, "C21:D21", "DESCRIPCIÓN", { alinear: "center", negritas: true, pt: 9, color: "#444" }),
    etiquetaCelda(g, "E21", "ESTRUCTURA", { alinear: "center", negritas: true, pt: 8, color: "#444" }),
    caja(a("B41").x, a("B41").y, 80, a("B41:B46").h, { borde: "0.3mm", color: "#666", radio: "1.2mm" }),
    caja(x1 - 80, a("B41").y, 80, a("B41:B46").h, { borde: "0.3mm", color: "#666", radio: "1.2mm" }),
    texto(a("B41").x, a("B46").y, 80, 4, "FIRMA DEL COORDINADOR", { pt: 7.5, color: "#444", alinear: "center" }),
    texto(x1 - 80, a("B46").y, 80, 4, "FIRMA DEL JEFE DE ÁREA", { pt: 7.5, color: "#444", alinear: "center" })
  ];
}

export function membreteRecibo({ folio, empresa, logo }) {
  const g = REJILLA_RECIBO;
  const a = (ref) => g.celda(ref);
  const x0 = a("B1").x;
  const x1 = g.fin.x;
  const tabla = a("B2:I8");
  const filas = FILAS_RECIBO.map((f) => a(`B${f}:I${f}`));
  const subrayar = (desde, hastaX, ref) => linea(desde, a(ref).y + a(ref).h - 0.6, hastaX - desde, { color: VERDE });
  return [
    ...encabezado({ x0, x1, y: 8, titulo: "RECIBO DE ENTREGA", folio, empresa, logo }),
    texto(x0, tabla.y - 9.5, x1 - x0, 4, "RECIBÍ DE MOBILESCO PACHUCA, S.A. DE C.V., EL MOBILIARIO CORRESPONDIENTE A:", { pt: 7.5, negritas: true }),
    caja(x0, tabla.y - 5, tabla.w, 5, { fondo: DURAZNO }),
    texto(a("B2").x, tabla.y - 5, a("B2").w, 5, "CANTIDAD", { pt: 7, negritas: true, alinear: "center" }),
    texto(a("C2").x, tabla.y - 5, a("C2:I2").w, 5, "D E S C R I P C I Ó N", { pt: 7, negritas: true, alinear: "center" }),
    ...filas.filter((_, i) => i % 2 === 0).map((f) => caja(f.x, f.y, f.w, f.h, { fondo: FRANJA })),
    caja(x0, tabla.y - 5, tabla.w, tabla.h + 5, { borde: "0.3mm", color: NARANJA }),
    vertical(a("C2").x, tabla.y - 5, tabla.h + 5),
    etiquetaCelda(g, "B10:E10", "EN PERFECTAS CONDICIONES PARA ENTREGAR A", { negritas: true, v: "bottom", pt: 7.2 }),
    subrayar(a("F10").x, x1, "F10"),
    etiquetaCelda(g, "B11", "DIRECCIÓN", { negritas: true, v: "bottom", pt: 7.2 }),
    subrayar(a("C11").x, a("G11").x - 2, "C11"),
    texto(a("H11").x + 1, a("H11").y, 10, a("H11").h, "TEL.", { negritas: true, v: "bottom", pt: 7.2 }),
    subrayar(a("H11").x + 9, a("I11").x, "H11"),
    etiquetaCelda(g, "B12:C12", "CON ORDEN DE PEDIDO No.", { negritas: true, v: "bottom", pt: 7.2 }),
    subrayar(a("D12").x, a("E12").x - 1, "D12"),
    etiquetaCelda(g, "E12:F12", "Y FACTURA No.", { negritas: true, v: "bottom", pt: 7.2 }),
    subrayar(a("E12").x + 20, a("G12").x - 1, "E12"),
    etiquetaCelda(g, "G12", "FECHA:", { negritas: true, v: "bottom", pt: 7.2 }),
    subrayar(a("H12").x, a("I12").x, "H12"),
    linea(x0 + 10, a("A16").y, 70, { color: "#555" }),
    linea(x1 - 75, a("A16").y, 65, { color: "#555" }),
    texto(x0 + 10, a("A16").y + 0.8, 70, 3.5, "Nombre y firma del comité y/o persona que recibe", { pt: 6.5, color: "#444", alinear: "center" }),
    texto(x1 - 75, a("A16").y + 0.8, 65, 3.5, "ENTREGÓ", { pt: 6.5, color: "#444", alinear: "center" }),
    linea(4, CARTA.alto / 2, CARTA.ancho - 8, { color: "#bbb", punteada: true })
  ];
}

export const TITULOS_FORMATO = {
  [TIPOS_FORMATO.PEDIDO]: "Pedido",
  [TIPOS_FORMATO.ORDEN_PRODUCCION]: "Orden de producción",
  [TIPOS_FORMATO.RECIBO_ENTREGA]: "Recibo de entrega"
};
const MEMBRETES = {
  [TIPOS_FORMATO.PEDIDO]: membretePedido,
  [TIPOS_FORMATO.ORDEN_PRODUCCION]: membreteOrden,
  [TIPOS_FORMATO.RECIBO_ENTREGA]: membreteRecibo
};

/** Formato que se ve detrás de los datos: el escaneo de la hoja si el diseño lo pide, o el dibujado. */
export function membreteFormato(tipo, { diseno, escaneo, ...datos }) {
  if (diseno?.vista === "escaneo" && escaneo) return [elementoEscaneo(escaneo, diseno.fondo)];
  return MEMBRETES[tipo](datos);
}

/** Escaneo a lo ancho de la hoja, con el ajuste para encimarlo exactamente. */
export function elementoEscaneo(src, { x = 0, y = 0, giro = 0, ancho = 100, alto = 100 } = {}) {
  return { tipo: "escaneo", src, transform: `translate(${mm(x)},${mm(y)}) rotate(${Number(giro).toFixed(2)}deg) scale(${(ancho / 100).toFixed(4)},${(alto / 100).toFixed(4)})` };
}

/* ---------- HTML de las hojas (misma salida en pantalla y al imprimir) ---------- */

const escapar = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mm = (v) => `${Number(v).toFixed(2)}mm`;
const VERTICAL = { top: "flex-start", center: "center", bottom: "flex-end" };

function htmlTexto(c, clase) {
  const alinear = c.alinear || "left";
  const estilo = [`left:${mm(c.x)}`, `top:${mm(c.y)}`, `width:${mm(c.w)}`, `height:${mm(c.h)}`, `font-size:${Number(c.pt).toFixed(2)}pt`,
    `justify-content:${VERTICAL[c.v] || "flex-end"}`, `text-align:${alinear}`, c.color ? `color:${c.color}` : ""].filter(Boolean).join(";");
  const clases = [clase, `hf-f-${c.fuente || "narrow"}`, c.negritas ? "hf-b" : "", c.envolver ? "hf-w" : ""].filter(Boolean).join(" ");
  return `<div class="${clases}" style="${estilo}"><span>${escapar(c.texto)}</span></div>`;
}

function htmlElemento(e) {
  if (e.tipo === "logo") return `<img class="hf-logo" alt="" src="${escapar(e.src)}" style="left:${mm(e.x)};top:${mm(e.y)};width:${mm(e.w)};height:${mm(e.h)}">`;
  if (e.tipo === "escaneo") return `<img class="hf-escaneo" alt="" src="${escapar(e.src)}" style="transform:${e.transform}">`;
  if (e.tipo === "caja") {
    const estilo = [`left:${mm(e.x)}`, `top:${mm(e.y)}`, `width:${mm(e.w)}`, `height:${mm(e.h)}`,
      e.fondo ? `background:${e.fondo}` : "",
      e.borde ? `border-style:${e.punteada ? "dashed" : "solid"};border-color:${e.color || VERDE};border-width:${e.borde}` : "",
      e.radio ? `border-radius:${e.radio}` : ""].filter(Boolean).join(";");
    return `<div class="hf-caja" style="${estilo}"></div>`;
  }
  return htmlTexto(e, "hf-m");
}

/**
 * HTML de las hojas. Con `conFormato` se dibuja el formato completo; sin él sólo los datos.
 * `membrete` puede ser una función de la hoja, porque cada una lleva su propio folio.
 * `ajuste` ({ x, y } en mm y `escala` en %) cuadra los datos con la impresora.
 * @param {object[][]} hojas campos por hoja
 */
export function htmlHojas(hojas, { membrete = [], conFormato = true, ajuste = { x: 0, y: 0 } } = {}) {
  const dx = Number(ajuste?.x) || 0;
  const dy = Number(ajuste?.y) || 0;
  const escala = Number(ajuste?.escala) || 100;
  const mover = dx || dy || escala !== 100
    ? ` style="transform-origin:0 0;transform:translate(${mm(dx)},${mm(dy)}) scale(${(escala / 100).toFixed(4)})"` : "";
  return hojas.map((campos, i) => `<section class="hf-hoja" aria-label="Hoja ${i + 1} de ${hojas.length}">`
    + (conFormato ? `<div class="hf-formato">${(typeof membrete === "function" ? membrete(i) : membrete).map(htmlElemento).join("")}</div>` : "")
    + `<div class="hf-datos"${mover}>${campos.map((c) => htmlTexto(c, "hf-c")).join("")}</div></section>`).join("");
}

export const CSS_HOJAS = `
.hf-hoja{position:relative;width:${CARTA.ancho}mm;height:${CARTA.alto}mm;background:#fff;overflow:hidden;color:#000;font-family:Arial,Helvetica,sans-serif;box-sizing:border-box}
.hf-formato,.hf-datos{position:absolute;inset:0}
.hf-c,.hf-m{position:absolute;display:flex;flex-direction:column;box-sizing:border-box;padding:0 .35mm;overflow:hidden;white-space:nowrap;line-height:1.22}
.hf-c>span,.hf-m>span{display:block}
.hf-w{white-space:normal;overflow-wrap:anywhere}
.hf-b{font-weight:700}
.hf-f-narrow{font-family:"Arial Narrow","Liberation Sans Narrow","Roboto Condensed",Arial,sans-serif;font-stretch:condensed}
.hf-f-arial{font-family:Arial,Helvetica,sans-serif}
.hf-f-segoe{font-family:"Segoe UI",Arial,sans-serif}
.hf-caja{position:absolute;box-sizing:border-box}
.hf-logo{position:absolute;object-fit:contain}
.hf-escaneo{position:absolute;left:0;top:0;width:${CARTA.ancho}mm;height:auto;transform-origin:${CARTA.ancho / 2}mm ${CARTA.alto / 2}mm}
`;

export const CSS_IMPRESION = `@page{size:letter;margin:0}
html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
${CSS_HOJAS}
.hf-hoja{break-after:page;page-break-after:always}
.hf-hoja:last-child{break-after:auto;page-break-after:auto}`;

/** Imprime las hojas desde un marco oculto, con hoja carta sin márgenes. */
export function imprimirHtml(html, titulo = "Formato") {
  return new Promise((resolve, reject) => {
    const marco = document.createElement("iframe");
    marco.setAttribute("aria-hidden", "true");
    marco.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0";
    marco.srcdoc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${escapar(titulo)}</title><style>${CSS_IMPRESION}</style></head><body>${html}</body></html>`;
    marco.onload = async () => {
      try {
        const doc = marco.contentDocument;
        await doc.fonts?.ready;
        await Promise.all([...doc.images].map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
        marco.contentWindow.focus();
        marco.contentWindow.print();
        resolve();
      } catch (e) { reject(e); }
      finally { setTimeout(() => marco.remove(), 1500); }
    };
    document.body.appendChild(marco);
  });
}

/* ---------- Ajuste de impresión por formato (se guarda en este equipo) ---------- */

/** Líneas de la hoja de calibración (mm). */
export const CALIBRACION = { margen: 20, largo: 230 };

/** Hoja con líneas a distancias conocidas, para medir con regla lo que recorre la impresora. */
export function htmlCalibracion(titulo) {
  const { margen: m, largo } = CALIBRACION;
  const ancho = CARTA.ancho - 2 * m;
  const negra = { color: "#000", grosor: 0.3 };
  const nota = (y, contenido, o = {}) => texto(m + 12, y, ancho - 12, 7, contenido, { pt: 11, color: "#000", ...o });
  const elementos = [
    { ...vertical(m, 8, CARTA.alto - 16, "#000") }, linea(8, m, CARTA.ancho - 16, negra), linea(8, m + largo, CARTA.ancho - 16, negra),
    nota(30, `Hoja de calibración: ${titulo}`, { pt: 15, negritas: true }),
    nota(42, "Mide con una regla, en milímetros, y captura las tres medidas en Formatos de impresión:"),
    nota(52, `A. De la orilla izquierda del papel a la línea vertical (debe dar ${m}).`),
    nota(60, `B. De la orilla de arriba del papel a la primera línea horizontal (debe dar ${m}).`),
    nota(68, `C. De la primera a la segunda línea horizontal (debe dar ${largo}).`),
    texto(m + 2, 130, 10, 7, "A", { pt: 16, negritas: true, color: "#000" }),
    texto(110, m + 1, 10, 7, "B", { pt: 16, negritas: true, color: "#000" }),
    texto(110, m + largo - 8, 10, 7, "C", { pt: 16, negritas: true, color: "#000" })
  ];
  return `<section class="hf-hoja">${elementos.map(htmlElemento).join("")}</section>`;
}

/** Ajuste que corrige lo medido en la hoja de calibración; null si las medidas no son razonables. */
export function ajusteDeCalibracion({ izquierda, arriba, largo }) {
  const [a, b, c] = [izquierda, arriba, largo].map(Number);
  const k = c / CALIBRACION.largo;
  if (![a, b, c].every(Number.isFinite) || k < 0.8 || k > 1.25 || a < 0 || b < 0 || a > 60 || b > 60) return null;
  const redondo = (v) => Math.round(v * 100) / 100 || 0;
  const corrimiento = (medida) => redondo(CALIBRACION.margen - medida / k);
  return { x: corrimiento(a), y: corrimiento(b), escala: redondo(100 / k) };
}

const LLAVE_AJUSTE = "mobilesco.formatosMembretados.ajuste";

export function leerAjuste(tipo) {
  try {
    const todos = JSON.parse(localStorage.getItem(LLAVE_AJUSTE) || "{}");
    const a = todos[tipo] || {};
    return { x: Number(a.x) || 0, y: Number(a.y) || 0, escala: Number(a.escala) || 100 };
  } catch { return { x: 0, y: 0, escala: 100 }; }
}

export function guardarAjuste(tipo, ajuste) {
  try {
    const todos = JSON.parse(localStorage.getItem(LLAVE_AJUSTE) || "{}");
    todos[tipo] = { x: Number(ajuste.x) || 0, y: Number(ajuste.y) || 0, escala: Number(ajuste.escala) || 100 };
    localStorage.setItem(LLAVE_AJUSTE, JSON.stringify(todos));
  } catch { /* Sin almacenamiento local se imprime sin ajuste. */ }
}
