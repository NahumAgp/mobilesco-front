/** Clave estable de un nivel/tamaño del modelo (los nuevos aún no tienen id). */
export const claveNivel = (nivel, index = 0) =>
  String(nivel?.clave ?? nivel?.id ?? `nivel-${index}`);

/** Mueve el elemento de `desde` a `hasta` (índices) sin mutar la lista. */
export function moverNivel(lista, desde, hasta) {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= lista.length || hasta >= lista.length) return lista;
  const copia = [...lista];
  const [item] = copia.splice(desde, 1);
  copia.splice(hasta, 0, item);
  return copia;
}
