/**
 * Portapapeles de la hoja de costos: guarda en el navegador los insumos y/o operaciones
 * copiados de un producto para pegarlos en cualquier otro (de otro modelo, material o variante).
 */
export const CLAVE_PORTAPAPELES = "hojaCostos.portapapeles";
export const EVENTO_PORTAPAPELES = "hoja-costos-portapapeles";

/** Arma lo que se copia. `tipo`: "ambos" | "insumos" | "operaciones". */
export function crearCopia(producto, filas, tipo = "ambos") {
  const conInsumos = tipo !== "operaciones";
  const conOperaciones = tipo !== "insumos";
  return {
    origen: { id: producto?.id ?? null, sku: producto?.sku || "", nombre: producto?.nombre || "" },
    fecha: new Date().toISOString(),
    insumos: conInsumos
      ? filas.insumos.map((f) => ({
        insumoId: f.insumoId,
        nombre: f.nombre,
        codigo: f.codigo || "",
        unidad: f.unidad || "",
        cantidad: Number(f.cantidad),
        desperdicio: Number(f.desperdicio || 0),
      }))
      : [],
    operaciones: conOperaciones
      ? filas.operaciones.map((f) => ({ operacionId: f.operacionId, nombre: f.nombre, cantidad: Number(f.cantidad) }))
      : [],
  };
}

export function leerPortapapeles(storage = globalThis.localStorage) {
  try {
    const copia = JSON.parse(storage?.getItem(CLAVE_PORTAPAPELES) || "null");
    if (!copia || (!copia.insumos?.length && !copia.operaciones?.length)) return null;
    return { ...copia, insumos: copia.insumos || [], operaciones: copia.operaciones || [] };
  } catch {
    return null;
  }
}

export function guardarPortapapeles(copia, storage = globalThis.localStorage) {
  storage?.setItem(CLAVE_PORTAPAPELES, JSON.stringify(copia));
  globalThis.dispatchEvent?.(new CustomEvent(EVENTO_PORTAPAPELES));
}

export function limpiarPortapapeles(storage = globalThis.localStorage) {
  storage?.removeItem(CLAVE_PORTAPAPELES);
  globalThis.dispatchEvent?.(new CustomEvent(EVENTO_PORTAPAPELES));
}

/** Cuerpos para los endpoints de pegar. */
export function cuerposPegar(copia) {
  return {
    insumos: copia.insumos.map((f) => ({ insumoId: f.insumoId, cantidad: f.cantidad, desperdicioPorcentaje: f.desperdicio || 0 })),
    operaciones: copia.operaciones.map((f, i) => ({ operacionId: f.operacionId, cantidad: f.cantidad, orden: i + 1 })),
  };
}

/** Variantes del mismo modelo y mismo material (cualquier color o nivel), sin incluir la abierta. */
export function variantesMismoMaterial(producto, variantes = []) {
  if (!producto) return [];
  return variantes.filter((v) => String(v.id) !== String(producto.id)
    && String(v.materialId ?? "") === String(producto.materialId ?? ""));
}

export function describirCopia(copia) {
  const partes = [];
  if (copia.insumos.length) partes.push(`${copia.insumos.length} insumo${copia.insumos.length === 1 ? "" : "s"}`);
  if (copia.operaciones.length) partes.push(`${copia.operaciones.length} operaci${copia.operaciones.length === 1 ? "ón" : "ones"}`);
  return partes.join(" y ");
}
