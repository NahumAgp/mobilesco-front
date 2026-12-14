/*
 * Operaciones del editor de formatos. Un diseño es { campos, columnas, filas, fondo, vista }:
 * los campos sueltos, las columnas de la tabla de productos (comparten las `filas`) y cómo se
 * encima el escaneo. Todas las medidas van en mm y ninguna función modifica el diseño que recibe.
 */
import { CARTA, DISENO_ORIGINAL } from "./formatosMembretados.js";

const FONDO_ORIGINAL = { x: 0, y: 0, giro: 0, ancho: 100, alto: 100 };
const ALINEACIONES = ["left", "center", "right"];
const MINIMO = 3;
const redondear = (v) => Math.round(v * 100) / 100;
const limitar = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));
const numero = (v, alterno, min, max) => (typeof v === "number" && Number.isFinite(v) ? limitar(v, min, max) : alterno);

function mezclarCampo(base, g = {}) {
  return {
    ...base,
    x: numero(g.x, base.x, 0, CARTA.ancho), y: numero(g.y, base.y, 0, CARTA.alto),
    w: numero(g.w, base.w, MINIMO, CARTA.ancho), h: numero(g.h, base.h, MINIMO, CARTA.alto),
    pt: numero(g.pt, base.pt, 4, 40),
    alinear: ALINEACIONES.includes(g.alinear) ? g.alinear : base.alinear,
    negritas: typeof g.negritas === "boolean" ? g.negritas : base.negritas,
    oculto: typeof g.oculto === "boolean" ? g.oculto : Boolean(base.oculto)
  };
}

/** Diseño guardado (JSON) sobre el original: lo que falte o no sea válido toma la medida original. */
export function prepararDiseno(tipo, guardado) {
  const base = DISENO_ORIGINAL[tipo];
  let g = {};
  try { g = (typeof guardado === "string" ? JSON.parse(guardado) : guardado) || {}; } catch { /* Se usa el original. */ }
  const mezclar = (grupo) => Object.fromEntries(Object.entries(base[grupo]).map(([k, c]) => [k, mezclarCampo(c, g[grupo]?.[k])]));
  const filas = Array.isArray(g.filas) && g.filas.length && g.filas.length <= 60
    && g.filas.every((f) => Number.isFinite(f?.y) && Number.isFinite(f?.h) && f.h > 0)
    ? g.filas.map(({ y, h }) => ({ y, h })) : base.filas.map((f) => ({ ...f }));
  return {
    campos: mezclar("campos"), columnas: mezclar("columnas"), filas,
    fondo: {
      x: numero(g.fondo?.x, 0, -100, 100), y: numero(g.fondo?.y, 0, -100, 100), giro: numero(g.fondo?.giro, 0, -180, 180),
      ancho: numero(g.fondo?.ancho, 100, 50, 150), alto: numero(g.fondo?.alto, 100, 50, 150)
    },
    vista: g.vista === "escaneo" ? "escaneo" : "dibujo"
  };
}

/** Sólo lo que se puede cambiar, para guardar y para saber si hay cambios. */
export function serializarDiseno(d) {
  const geometria = (grupo) => Object.fromEntries(Object.entries(grupo).map(([k, { x, y, w, h, pt, alinear, negritas, oculto }]) => [k, {
    x: redondear(x), y: redondear(y), w: redondear(w), h: redondear(h), pt: redondear(pt), alinear, negritas, oculto: Boolean(oculto) }]));
  return JSON.stringify({
    campos: geometria(d.campos), columnas: geometria(d.columnas),
    filas: d.filas.map(({ y, h }) => ({ y: redondear(y), h: redondear(h) })), fondo: d.fondo || FONDO_ORIGINAL, vista: d.vista
  });
}

/* Cada elemento se identifica como "campos:fecha" o "columnas:cantidad". */
export const partirId = (id) => id.split(":");
export const bloqueFilas = (filas) => {
  const y = filas[0].y;
  const ultima = filas[filas.length - 1];
  return { y, h: ultima.y + ultima.h - y };
};

/** Caja de un elemento; las columnas abarcan todos los renglones. */
export function cajaElemento(d, id) {
  const [grupo, clave] = partirId(id);
  const c = d[grupo][clave];
  return grupo === "columnas" ? { x: c.x, w: c.w, ...bloqueFilas(d.filas) } : { x: c.x, y: c.y, w: c.w, h: c.h };
}

export const idsVisibles = (d) => ["campos", "columnas"].flatMap((g) => Object.entries(d[g]).filter(([, c]) => !c.oculto).map(([k]) => `${g}:${k}`));

export function cambiarElemento(d, id, cambio) {
  const [grupo, clave] = partirId(id);
  return { ...d, [grupo]: { ...d[grupo], [clave]: { ...d[grupo][clave], ...cambio } } };
}

/** Mueve juntos los elementos sin sacar ninguno de la hoja. Subir o bajar una columna mueve toda la tabla. */
export function moverElementos(d, ids, dx, dy) {
  if (!ids.length) return d;
  const cajas = ids.map((id) => cajaElemento(d, id));
  const x = limitar(dx, Math.max(...cajas.map((c) => -c.x)), Math.min(...cajas.map((c) => CARTA.ancho - c.x - c.w)));
  const y = limitar(dy, Math.max(...cajas.map((c) => -c.y)), Math.min(...cajas.map((c) => CARTA.alto - c.y - c.h)));
  let nuevo = d;
  ids.forEach((id) => {
    const [grupo, clave] = partirId(id);
    const c = d[grupo][clave];
    nuevo = cambiarElemento(nuevo, id, grupo === "columnas" ? { x: c.x + x } : { x: c.x + x, y: c.y + y });
  });
  return ids.some((id) => id.startsWith("columnas:")) ? { ...nuevo, filas: d.filas.map((f) => ({ ...f, y: f.y + y })) } : nuevo;
}

/** Cambia ancho y alto. El alto de una columna estira los renglones de la tabla. */
export function redimensionar(d, id, dw, dh) {
  const [grupo] = partirId(id);
  const c = cajaElemento(d, id);
  const w = limitar(c.w + dw, MINIMO, CARTA.ancho - c.x);
  const h = limitar(c.h + dh, grupo === "columnas" ? d.filas.length * MINIMO : MINIMO, CARTA.alto - c.y);
  if (grupo === "campos") return cambiarElemento(d, id, { w, h });
  return { ...cambiarElemento(d, id, { w }), filas: d.filas.map((f) => ({ y: c.y + (f.y - c.y) * (h / c.h), h: f.h * (h / c.h) })) };
}

/** Reparte la tabla en renglones iguales. */
export function cambiarRenglones(d, { total = d.filas.length, y = bloqueFilas(d.filas).y, alto = bloqueFilas(d.filas).h } = {}) {
  const n = Math.round(limitar(Number(total) || 1, 1, 60));
  const inicio = limitar(Number(y) || 0, 0, CARTA.alto - n * MINIMO);
  const h = limitar(Number(alto) || 0, n * MINIMO, CARTA.alto - inicio) / n;
  return { ...d, filas: Array.from({ length: n }, (_, i) => ({ y: inicio + i * h, h })) };
}
