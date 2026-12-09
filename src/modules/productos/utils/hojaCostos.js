/*
 * Hoja de costos de una variante: filas editables, agrupación por tipo de insumo y área de trabajo,
 * y totales calculados igual que el backend (estructura-costos):
 *   materia prima  = Σ cantidad · (1 + desperdicio/100) · costo unitario
 *   mano de obra   = Σ cantidad · tiempo (min) · costo/min
 *   minutos        = Σ cantidad · tiempo (min)
 *   indirectos     = minutos · tasa CIF por minuto
 *   costo de fabricación = materia prima + mano de obra + indirectos
 * Los complementos fabricados (asiento, respaldo, paleta...) traen su propia mano de obra dentro
 * del precio del insumo: se pasa de materia prima a mano de obra y sus minutos también reciben CIF.
 */

export const SIN_TIPO = "SIN TIPO";
export const SIN_AREA = "SIN ÁREA";

const num = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};
const redondear6 = (valor) => Math.round(num(valor) * 1e6) / 1e6;
const texto = (valor) => (valor == null ? "" : String(valor));
const etiqueta = (valor, respaldo) => {
  const limpio = String(valor || "").trim().toUpperCase();
  return limpio || respaldo;
};

/**
 * El API de productos nombra algunos campos en snake_case (id_modelo, nombre_material, ...).
 * Devuelve el producto con ambos formatos resueltos a camelCase.
 */
export function normalizarProducto(producto) {
  if (!producto) return producto;
  const p = producto;
  return {
    ...p,
    modeloId: p.modeloId ?? p.id_modelo ?? null,
    modeloNombre: p.modeloNombre ?? p.nombre_modelo ?? "",
    nivelId: p.nivelId ?? p.id_nivel ?? null,
    nivelNombre: p.nivelNombre ?? p.nombre_nivel ?? "",
    colorId: p.colorId ?? p.id_color ?? null,
    colorNombre: p.colorNombre ?? p.nombre_color ?? "",
    colorCodigo: p.colorCodigo ?? p.codigo_color ?? "",
    materialId: p.materialId ?? p.id_material ?? null,
    materialNombre: p.materialNombre ?? p.nombre_material ?? "",
  };
}

/**
 * Mapa código/nombre de tipo de insumo -> nombre, a partir del catálogo de tipos.
 * El insumo guarda el código (H, HE, PL...), y la hoja muestra el nombre.
 */
export function mapaTiposInsumo(tipos = []) {
  const mapa = {};
  tipos.forEach((t) => {
    const nombre = String(t?.nombre || "").trim().toUpperCase();
    if (!nombre) return;
    [t.codigo, t.nombre].forEach((clave) => {
      const k = String(clave || "").trim().toUpperCase();
      if (k) mapa[k] = nombre;
    });
  });
  return mapa;
}

/** Filas editables a partir de la respuesta de /productos/{id}/estructura-costos. */
export function filasDesdeEstructura(estructura) {
  const insumos = (estructura?.insumos || []).map((item) => ({
    insumoId: item.insumoId,
    nombre: item.insumoNombre || "",
    codigo: item.insumoCodigo || "",
    tipo: etiqueta(item.tipoInsumo, SIN_TIPO),
    unidad: item.insumoUnidad || "",
    observaciones: item.observaciones || null,
    cantidad: texto(item.cantidad),
    desperdicio: texto(item.desperdicioPorcentaje ?? 0),
    costo: texto(item.costoUnitario ?? 0),
    costoOriginal: num(item.costoUnitario),
    manoObraUnitaria: item.conjunto ? num(item.costoManoObraUnitario) : 0,
    minutosUnitarios: item.conjunto ? num(item.minutosManoObraUnitario) : 0,
    complemento: item.conjunto ? item : null,
  }));
  const operaciones = [...(estructura?.operaciones || [])]
    .sort((a, b) => num(a.orden) - num(b.orden))
    .map((item) => ({
      operacionId: item.operacionId,
      nombre: item.operacionNombre || "",
      codigo: item.operacionCodigo || "",
      area: etiqueta(item.areaTrabajoNombre, SIN_AREA),
      centro: item.centroTrabajoNombre || "",
      observaciones: item.observaciones || null,
      cantidad: texto(item.cantidad),
      tiempo: num(item.tiempoOperacion),
      costoMinuto: num(item.costoMinutoOperacion),
    }));
  return { insumos, operaciones };
}

/** Agrupa conservando el orden de aparición de cada grupo; `ultimo` se manda al final. */
function agrupar(filas, clave, ultimo) {
  const grupos = new Map();
  filas.forEach((fila) => {
    const nombre = fila[clave];
    if (!grupos.has(nombre)) grupos.set(nombre, []);
    grupos.get(nombre).push(fila);
  });
  return [...grupos.entries()]
    .sort(([a], [b]) => (a === ultimo) - (b === ultimo))
    .map(([nombre, filasGrupo]) => ({ nombre, filas: filasGrupo }));
}

export function calcularInsumo(fila) {
  const cantidad = num(fila.cantidad);
  const desperdicio = num(fila.desperdicio);
  const cantidadTotal = redondear6(cantidad * (1 + desperdicio / 100));
  return {
    cantidadTotal,
    importe: redondear6(cantidadTotal * num(fila.costo)),
    manoObraComplemento: redondear6(cantidadTotal * num(fila.manoObraUnitaria)),
    minutosComplemento: redondear6(cantidadTotal * num(fila.minutosUnitarios)),
  };
}

export function calcularOperacion(fila) {
  const minutos = redondear6(num(fila.cantidad) * num(fila.tiempo));
  return { minutos, importe: redondear6(minutos * num(fila.costoMinuto)) };
}

/** Totales y grupos para pintar la hoja. `nombresTipo` traduce el código del tipo de insumo a su nombre. */
export function calcularHoja({ insumos = [], operaciones = [] }, tasaCifMinuto = 0, nombresTipo = {}) {
  const insumosCalculados = insumos.map((fila) => ({
    ...fila,
    tipo: nombresTipo[fila.tipo] || fila.tipo,
    ...calcularInsumo(fila),
  }));
  const operacionesCalculadas = operaciones.map((fila) => ({ ...fila, ...calcularOperacion(fila) }));

  const gruposInsumos = agrupar(
    [...insumosCalculados].sort((a, b) => a.tipo.localeCompare(b.tipo, "es")),
    "tipo",
    SIN_TIPO
  ).map((g) => ({ ...g, subtotal: redondear6(g.filas.reduce((t, f) => t + f.importe, 0)) }));

  const gruposOperaciones = agrupar(operacionesCalculadas, "area", SIN_AREA).map((g) => ({
    ...g,
    subtotal: redondear6(g.filas.reduce((t, f) => t + f.importe, 0)),
    minutos: redondear6(g.filas.reduce((t, f) => t + f.minutos, 0)),
  }));

  const manoObraComplementos = redondear6(insumosCalculados.reduce((t, f) => t + f.manoObraComplemento, 0));
  const minutosComplementos = redondear6(insumosCalculados.reduce((t, f) => t + f.minutosComplemento, 0));
  const materiaPrima = redondear6(insumosCalculados.reduce((t, f) => t + f.importe, 0) - manoObraComplementos);
  const manoObra = redondear6(operacionesCalculadas.reduce((t, f) => t + f.importe, 0) + manoObraComplementos);
  const minutos = redondear6(operacionesCalculadas.reduce((t, f) => t + f.minutos, 0) + minutosComplementos);
  const costoPrimo = redondear6(materiaPrima + manoObra);
  const indirectos = redondear6(minutos * num(tasaCifMinuto));

  return {
    gruposInsumos,
    gruposOperaciones,
    materiaPrima,
    manoObra,
    manoObraComplementos,
    minutosComplementos,
    costoPrimo,
    minutos,
    tasaCifMinuto: num(tasaCifMinuto),
    indirectos,
    costoFabricacion: redondear6(costoPrimo + indirectos),
  };
}

/**
 * Mueve una operación arriba (-1) o abajo (+1) dentro de su misma área:
 * se intercambia con la operación vecina más cercana de esa área.
 */
export function moverOperacion(operaciones, operacionId, direccion) {
  const indice = operaciones.findIndex((op) => op.operacionId === operacionId);
  if (indice < 0) return operaciones;
  const area = operaciones[indice].area;
  let vecino = indice + direccion;
  while (vecino >= 0 && vecino < operaciones.length && operaciones[vecino].area !== area) vecino += direccion;
  if (vecino < 0 || vecino >= operaciones.length) return operaciones;
  const copia = [...operaciones];
  [copia[indice], copia[vecino]] = [copia[vecino], copia[indice]];
  return copia;
}

/**
 * Valida lo capturado antes de guardar. Devuelve el primer error o "".
 * El costo del insumo no se captura aquí: es su costo de cotización calculado con las compras.
 */
export function validarFilas({ insumos = [], operaciones = [] }) {
  for (const fila of insumos) {
    if (!(num(fila.cantidad) > 0)) return `Captura una cantidad mayor a 0 para ${fila.nombre}.`;
    if (num(fila.desperdicio) < 0) return `El desperdicio de ${fila.nombre} no puede ser negativo.`;
  }
  for (const fila of operaciones) {
    const cantidad = Number(fila.cantidad);
    if (!Number.isInteger(cantidad) || cantidad < 1) return `La cantidad de ${fila.nombre} debe ser un entero mayor a 0.`;
  }
  return "";
}

/**
 * Compara lo capturado con lo guardado y devuelve qué hay que enviar al API.
 * El orden de operaciones cambia si la secuencia de IDs es distinta.
 */
export function cambiosPendientes(original, actual) {
  const insumosOriginales = new Map(original.insumos.map((f) => [f.insumoId, f]));
  const operacionesOriginales = new Map(original.operaciones.map((f) => [f.operacionId, f]));

  const insumos = actual.insumos.filter((f) => {
    const o = insumosOriginales.get(f.insumoId);
    return o && (num(o.cantidad) !== num(f.cantidad) || num(o.desperdicio) !== num(f.desperdicio));
  });
  const operaciones = actual.operaciones.filter((f) => {
    const o = operacionesOriginales.get(f.operacionId);
    return o && num(o.cantidad) !== num(f.cantidad);
  });
  const ordenOriginal = original.operaciones.map((f) => f.operacionId).join(",");
  const ordenActual = actual.operaciones.map((f) => f.operacionId).join(",");
  const orden = ordenOriginal !== ordenActual;

  return {
    insumos,
    operaciones,
    orden,
    hayCambios: insumos.length > 0 || operaciones.length > 0 || orden,
  };
}

/** Variantes del modelo agrupadas por material y nivel, para el selector y la copia. */
export function agruparVariantes(variantes = []) {
  const grupos = new Map();
  variantes
    .map(normalizarProducto)
    .sort((a, b) => String(a.sku || "").localeCompare(String(b.sku || ""), "es"))
    .forEach((v) => {
      const clave = [v.materialNombre || "Sin material", v.nivelNombre || ""].filter(Boolean).join(" · ");
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(v);
    });
  return [...grupos.entries()].map(([nombre, items]) => ({ nombre, variantes: items }));
}
