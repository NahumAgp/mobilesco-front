/*
 * Arma el mapa del almacén con lo capturado en cada insumo: ubicación (anaquel), fila y columna.
 * Son campos de texto libre, así que aquí se interpretan; el dato original no cambia.
 */
const MAX_HUECOS = 30;
const limpio = (valor) => String(valor ?? "").trim().replace(/\s+/g, " ").toUpperCase();
const numero = (valor) => (/^\d+$/.test(valor) ? Number(valor) : null);
const porOrden = (a, b) => a.localeCompare(b, "es", { numeric: true });

export const stockBajo = (insumo) =>
  insumo.stockMinimo != null && Number(insumo.disponible || 0) <= Number(insumo.stockMinimo);

/** «C43» en el anaquel C, fila 4 es la columna 3; «R3-1» es la 1 y «O2» solo repite la fila. */
function leerColumna(anaquel, fila, columna) {
  const prefijo = `${anaquel}${fila}`;
  const valor = fila && columna.startsWith(prefijo) ? columna.slice(prefijo.length).replace(/^[\s-]+/, "") : columna;
  const n = numero(valor);
  return n == null ? valor : String(n);
}

export function leerLugar(insumo) {
  const anaquel = limpio(insumo.ubicacion);
  const textoFila = limpio(insumo.fila);
  const n = numero(textoFila);
  const fila = n == null ? textoFila : String(n);
  return { anaquel, fila, columna: anaquel ? leerColumna(anaquel, fila, limpio(insumo.columna)) : "" };
}

function agrupar(lista, clave) {
  const grupos = new Map();
  lista.forEach((item) => {
    const k = clave(item);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(item);
  });
  return grupos;
}

/** Completa los huecos numéricos para que las casillas vacías también se vean. */
function completar(valores) {
  const mayor = Math.max(0, ...valores.map(numero).filter((n) => n != null));
  const seguidos = mayor <= MAX_HUECOS ? Array.from({ length: mayor }, (_, i) => String(i + 1)) : [];
  return [...new Set([...seguidos, ...valores])].sort(porOrden);
}

function crearCelda(anaquel, fila, columna, insumos, etiqueta) {
  return { clave: [anaquel, fila, columna].join("|"), anaquel, fila, columna, etiqueta, insumos };
}

function armarFila(anaquel, fila, insumos) {
  const grupos = agrupar(insumos, (i) => i.lugar.columna);
  const sinColumna = grupos.get("") || [];
  const base = `${anaquel.length > 2 ? "" : anaquel}${fila}`;
  const columnas = completar([...grupos.keys()].filter(Boolean));
  const celdas = columnas.map((c) => crearCelda(anaquel, fila, c, grupos.get(c) || [], fila ? `${base}-${c}` : c));
  if (sinColumna.length || !columnas.length) {
    celdas.push(crearCelda(anaquel, fila, "", sinColumna, fila ? base : "Sin fila"));
  }
  return { fila, celdas };
}

export function construirMapa(insumos) {
  const ubicados = insumos.map((insumo) => ({ ...insumo, lugar: leerLugar(insumo) }));
  const porAnaquel = agrupar(ubicados, (i) => i.lugar.anaquel);
  const sinUbicar = porAnaquel.get("") || [];
  porAnaquel.delete("");
  const anaqueles = [...porAnaquel.keys()].sort(porOrden).map((codigo) => {
    const propios = porAnaquel.get(codigo);
    const porFila = agrupar(propios, (i) => i.lugar.fila);
    const filas = completar([...porFila.keys()].filter(Boolean)).map((f) => armarFila(codigo, f, porFila.get(f) || []));
    if (porFila.has("")) filas.push(armarFila(codigo, "", porFila.get("")));
    return { codigo, filas, total: propios.length, ancho: Math.max(...filas.map((f) => f.celdas.length)) };
  });
  return { anaqueles, sinUbicar: crearCelda("", "", "", sinUbicar, "Sin ubicación"), total: ubicados.length };
}

export function describirLugar({ anaquel, fila, columna }) {
  if (!anaquel) return "Sin ubicación";
  return [anaquel.length > 2 ? anaquel : `Anaquel ${anaquel}`, fila && `fila ${fila}`, columna && `columna ${columna}`]
    .filter(Boolean)
    .join(", ");
}

const sinAcentos = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function coincide(insumo, busqueda, soloBajo) {
  if (soloBajo && !stockBajo(insumo)) return false;
  const texto = sinAcentos(`${insumo.codigo} ${insumo.nombre}`);
  return sinAcentos(busqueda).split(/\s+/).filter(Boolean).every((palabra) => texto.includes(palabra));
}
