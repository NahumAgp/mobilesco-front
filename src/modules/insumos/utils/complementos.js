// Calculo de complementos fabricados (asiento, respaldo, paleta, cubierta...).
// Debe coincidir con ComponenteInsumoModel / OperacionConjuntoModel del back.

const numero = (valor) => {
  if (valor === "" || valor == null) return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
};

/** consumo / rendimiento x (1 + merma%). Sin rendimiento, el consumo es la cantidad por pieza. */
export function cantidadEfectiva({ consumo, rendimiento, mermaPorcentaje, cantidad }) {
  const r = numero(rendimiento);
  const c = numero(consumo) ?? (r ? 1 : numero(cantidad));
  if (c == null || c <= 0) return null;
  if (r != null && r <= 0) return null;
  const merma = numero(mermaPorcentaje) ?? 0;
  return (r ? c / r : c) * (1 + merma / 100);
}

/** Convierte un componente guardado al formulario: muestra lo que se capturo, no la cantidad derivada. */
export function componenteAFormulario(c) {
  const tieneDesglose = c.consumo != null || c.rendimiento != null;
  return {
    ...c,
    consumo: tieneDesglose ? c.consumo ?? 1 : c.cantidad,
    rendimiento: c.rendimiento ?? "",
    mermaPorcentaje: c.mermaPorcentaje ?? "",
  };
}

export const complementoNuevo = () => ({ nombre: "", descripcion: "", unidadMedidaId: "", componentes: [], operaciones: [] });

// Lo guardado se abre como formulario: materiales con consumo/rendimiento/merma y mano de obra.
export const complementoAFormulario = (c) => c && ({
  ...c,
  componentes: (c.componentes || []).map(componenteAFormulario),
  operaciones: (c.operaciones || []).map((op) => ({ ...op, tiempoMinutos: op.tiempoMinutos ?? "" })),
});

/** Copia sin id para crear una variante (otro nivel o acabado) a partir de un complemento. */
export const duplicarComplemento = (c) => {
  const form = complementoAFormulario(c);
  return { ...form, id: undefined, version: undefined, nombre: `${c.nombre} (COPIA)`.slice(0, 150) };
};

export const tiempoOperacion = (op) => numero(op.tiempoMinutos) ?? numero(op.tiempoEstandar) ?? 0;

export function importeOperacion(op) {
  const veces = numero(op.cantidad) ?? 0;
  const minutos = veces * tiempoOperacion(op);
  return { minutos, importe: minutos * (numero(op.costoMinuto) ?? 0) };
}

export function resumenComplemento(componentes = [], operaciones = []) {
  let materiales = 0;
  let materialesCompletos = componentes.length > 0;
  for (const c of componentes) {
    const cantidad = cantidadEfectiva(c);
    if (!(c.costoCotizacion > 0) || cantidad == null) { materialesCompletos = false; continue; }
    materiales += cantidad * c.costoCotizacion;
  }
  let manoObra = 0;
  let minutos = 0;
  for (const op of operaciones) {
    const r = importeOperacion(op);
    manoObra += r.importe;
    minutos += r.minutos;
  }
  return {
    materiales,
    materialesCompletos,
    manoObra,
    minutos,
    total: materialesCompletos ? materiales + manoObra : null,
  };
}

/** Payload que espera /insumos/conjuntos. */
export function complementoAPayload(form) {
  return {
    ...form,
    nombre: form.nombre.trim(),
    unidadMedidaId: Number(form.unidadMedidaId),
    componentes: form.componentes.map((c) => ({
      insumoId: c.insumoId,
      consumo: numero(c.consumo),
      rendimiento: numero(c.rendimiento),
      mermaPorcentaje: numero(c.mermaPorcentaje),
    })),
    operaciones: (form.operaciones || []).map((op) => ({
      operacionId: op.operacionId,
      cantidad: numero(op.cantidad),
      tiempoMinutos: numero(op.tiempoMinutos),
    })),
  };
}

/** Mensaje de error del formulario, o "" si es valido. */
export function validarComplemento(form) {
  if (!form.nombre.trim() || !form.unidadMedidaId || !form.componentes.length) {
    return "Captura nombre, unidad y al menos un insumo.";
  }
  for (const c of form.componentes) {
    const merma = numero(c.mermaPorcentaje);
    if (merma != null && (merma < 0 || merma >= 100)) return `La merma de ${c.nombre} debe estar entre 0 y 99.99%.`;
    const rendimiento = numero(c.rendimiento);
    if (c.rendimiento !== "" && c.rendimiento != null && !(rendimiento > 0)) return `El rendimiento de ${c.nombre} debe ser mayor a cero.`;
    if (cantidadEfectiva(c) == null) return `Captura el consumo de ${c.nombre}.`;
  }
  for (const op of form.operaciones || []) {
    if (!(numero(op.cantidad) > 0)) return `Las veces de ${op.nombre} deben ser mayores a cero.`;
    const t = numero(op.tiempoMinutos);
    if (op.tiempoMinutos !== "" && op.tiempoMinutos != null && (t == null || t < 0)) return `Los minutos de ${op.nombre} no pueden ser negativos.`;
  }
  return "";
}

/** Filtros de la pagina de complementos. */
export function filtrarComplementos(complementos = [], { busqueda = "", estado = "ACTIVOS", tipo = "TODOS" } = {}) {
  const texto = busqueda.trim().toLowerCase();
  return complementos.filter((c) => {
    const activo = c.activo !== false;
    if (estado === "ACTIVOS" && !activo) return false;
    if (estado === "INACTIVOS" && activo) return false;
    const manoObra = Number(c.costoManoObra) > 0;
    if (tipo === "CON_MANO_OBRA" && !manoObra) return false;
    if (tipo === "SIN_MANO_OBRA" && manoObra) return false;
    if (tipo === "SIN_COSTO" && c.costoCotizacion > 0) return false;
    if (tipo === "SIN_USO" && Number(c.productos || 0) + Number(c.plantillas || 0) > 0) return false;
    if (!texto) return true;
    return c.nombre.toLowerCase().includes(texto)
      || (c.componentes || []).some((m) => String(m.nombre || "").toLowerCase().includes(texto));
  });
}
