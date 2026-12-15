/*
 * Acomodo físico de los anaqueles: paredes o pasillos con sus anaqueles en orden.
 * La última zona (SIN_ACOMODAR) siempre existe y recibe los anaqueles nuevos.
 */
export const SIN_ACOMODAR = "sin-acomodar";
export const MAX_ZONA = 60;
let consecutivo = 0;

const normalizar = (texto) => String(texto || "").trim().replace(/\s+/g, " ").toLowerCase();
const nuevaZona = (nombre) => {
  consecutivo += 1;
  return { id: `zona-${consecutivo}`, nombre, anaqueles: [] };
};

/** Junta lo guardado con los anaqueles que hoy existen. Los guardados que ya no tienen insumos se conservan. */
export function armarZonas(acomodo, codigos) {
  const zonas = new Map();
  const sueltos = { id: SIN_ACOMODAR, nombre: "", anaqueles: [] };
  acomodo.forEach(({ anaquel, zona }) => {
    if (!zona) { sueltos.anaqueles.push(anaquel); return; }
    const clave = normalizar(zona);
    if (!zonas.has(clave)) zonas.set(clave, nuevaZona(zona));
    zonas.get(clave).anaqueles.push(anaquel);
  });
  const guardados = new Set(acomodo.map(({ anaquel }) => anaquel));
  sueltos.anaqueles.push(...codigos.filter((codigo) => !guardados.has(codigo)));
  return [...zonas.values(), sueltos];
}

export const aAcomodo = (zonas) =>
  zonas.flatMap(({ nombre, anaqueles }) => anaqueles.map((anaquel) => ({ anaquel, zona: nombre.trim() || null })));

export function agregarZona(zonas) {
  const nombres = new Set(zonas.map((zona) => normalizar(zona.nombre)));
  let n = 1;
  while (nombres.has(`pared ${n}`)) n += 1;
  return [...zonas.slice(0, -1), nuevaZona(`Pared ${n}`), zonas.at(-1)];
}

/** Sus anaqueles no se pierden: pasan a «Sin acomodar». */
export function quitarZona(zonas, id) {
  const quitada = zonas.find((zona) => zona.id === id);
  return zonas
    .filter((zona) => zona.id !== id)
    .map((zona) => (zona.id === SIN_ACOMODAR ? { ...zona, anaqueles: [...quitada.anaqueles, ...zona.anaqueles] } : zona));
}

export function moverZona(zonas, id, paso) {
  const desde = zonas.findIndex((zona) => zona.id === id);
  const hasta = desde + paso;
  if (hasta < 0 || hasta >= zonas.length - 1) return zonas;
  const copia = [...zonas];
  [copia[desde], copia[hasta]] = [copia[hasta], copia[desde]];
  return copia;
}

/** Coloca el anaquel en el lugar de otro, o al final de la zona si no se indica sobre cuál. */
export function moverAnaquel(zonas, codigo, zonaId, sobre = null) {
  if (codigo === sobre) return zonas;
  const origen = zonas.find((zona) => zona.anaqueles.includes(codigo));
  return zonas.map((zona) => {
    const resto = zona.anaqueles.filter((anaquel) => anaquel !== codigo);
    if (zona.id !== zonaId) return zona === origen ? { ...zona, anaqueles: resto } : zona;
    let lugar = sobre ? resto.indexOf(sobre) : resto.length;
    // Dentro de la misma zona, al avanzar queda después del anaquel sobre el que se suelta.
    if (sobre && zona === origen && zona.anaqueles.indexOf(codigo) < zona.anaqueles.indexOf(sobre)) lugar += 1;
    return { ...zona, anaqueles: [...resto.slice(0, lugar), codigo, ...resto.slice(lugar)] };
  });
}

export function errorDeZonas(zonas) {
  const vistos = new Set();
  for (const zona of zonas) {
    if (zona.id === SIN_ACOMODAR) continue;
    const clave = normalizar(zona.nombre);
    if (!clave) return "Ponle nombre a todas las paredes.";
    if (vistos.has(clave)) return `Hay dos paredes llamadas «${zona.nombre.trim()}».`;
    vistos.add(clave);
  }
  return "";
}
