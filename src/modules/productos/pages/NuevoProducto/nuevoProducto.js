// Lógica del asistente "Nuevo producto": opciones de cada atributo, combinaciones
// (categoría × material × color) y la solicitud a /productos/creacion-completa.

export const MODELO_NUEVO_REF = "modelo-nuevo";

const texto = (valor) => (valor ?? "").toString().trim();

export const getLista = (respuesta) => {
  if (Array.isArray(respuesta)) return respuesta;
  if (Array.isArray(respuesta?.content)) return respuesta.content;
  return [];
};

/** Ruta legible de un modelo o clasificación: "Línea › Familia › Subfamilia". */
export const rutaClasificacion = ({ lineaNombre, familiaNombre, subfamiliaNombre } = {}) =>
  [lineaNombre, familiaNombre, subfamiliaNombre].map(texto).filter(Boolean).join(" › ");

export const valorClasificacion = (familiaId, subfamiliaId = "") => `${familiaId || ""}::${subfamiliaId || ""}`;

export const leerClasificacion = (valor = "") => {
  const [familiaId = "", subfamiliaId = ""] = String(valor || "").split("::");
  return { familiaId, subfamiliaId };
};

/**
 * Una opción por familia y otra por cada subfamilia, para elegir la clasificación
 * en un solo buscador.
 */
export const construirOpcionesClasificacion = (familias = [], subfamilias = []) => {
  const opciones = [];
  familias.forEach((familia) => {
    const familiaId = familia.id ?? familia.ref;
    const base = {
      familiaId,
      familiaNombre: familia.nombre,
      lineaNombre: familia.lineaNombre || familia.linea?.nombre || "",
      pendiente: Boolean(familia._pending)
    };
    opciones.push({ ...base, value: valorClasificacion(familiaId), subfamiliaId: "", subfamiliaNombre: "" });
    subfamilias
      .filter((subfamilia) => String(subfamilia.familiaId ?? subfamilia.familiaRef ?? subfamilia.familia?.id ?? "") === String(familiaId))
      .forEach((subfamilia) => {
        const subfamiliaId = subfamilia.id ?? subfamilia.ref;
        opciones.push({
          ...base,
          value: valorClasificacion(familiaId, subfamiliaId),
          subfamiliaId,
          subfamiliaNombre: subfamilia.nombre,
          pendiente: base.pendiente || Boolean(subfamilia._pending)
        });
      });
  });
  return opciones.sort((a, b) => rutaClasificacion(a).localeCompare(rutaClasificacion(b), "es"));
};

/**
 * Categorías que se pueden elegir. En un modelo existente primero van las que ya tiene
 * (con su nivel), luego las globales que aún no tiene y al final las nuevas.
 */
export const construirOpcionesCategoria = ({ categoriasModelo = [], categoriasGlobales = [], borradores = [] } = {}) => {
  const opciones = categoriasModelo.map((nivel) => ({
    key: `nivel-${nivel.id}`,
    nivelId: nivel.id,
    categoriaId: nivel.categoriaId ?? nivel.categoria_id ?? null,
    nombre: nivel.nombre,
    codigo: nivel.codigo || "",
    enModelo: true
  }));
  const yaEnModelo = new Set(opciones.map((item) => String(item.categoriaId)).filter((id) => id !== "null"));
  const nombresEnModelo = new Set(opciones.map((item) => texto(item.nombre).toUpperCase()));
  categoriasGlobales
    .filter((categoria) => !yaEnModelo.has(String(categoria.id)) && !nombresEnModelo.has(texto(categoria.nombre).toUpperCase()))
    .forEach((categoria) => {
      opciones.push({ key: `cat-${categoria.id}`, nivelId: null, categoriaId: categoria.id, nombre: categoria.nombre, codigo: "", enModelo: false });
    });
  borradores.forEach((borrador) => {
    opciones.push({ key: borrador.ref, nivelId: null, categoriaId: null, nombre: borrador.nombre, codigo: "", enModelo: false, pendiente: true, borrador });
  });
  return opciones;
};

export const construirOpcionesCatalogo = (prefijo, items = [], borradores = []) => [
  ...items.map((item) => ({ ...item, key: `${prefijo}-${item.id}`, pendiente: false })),
  ...borradores.map((borrador) => ({ ...borrador, key: borrador.ref, id: null, pendiente: true, borrador }))
];

export const claveCombinacion = (categoria, material, color) => `${categoria.key}|${material.key}|${color.key}`;

const nombreProducto = (modeloNombre, categoria, material, color) =>
  [modeloNombre || "Modelo", categoria?.nombre, material?.nombre, color?.nombre]
    .map(texto)
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .toLocaleUpperCase("es-MX");

/**
 * Todas las combinaciones de lo seleccionado. Las que el modelo ya tiene se marcan
 * como existentes para no duplicarlas.
 */
export const construirCombinaciones = ({ categorias = [], materiales = [], colores = [], productosExistentes = [], modeloNombre = "" }) => {
  const existentes = new Set(
    productosExistentes.map((producto) => `${producto.nivelId}|${producto.materialId}|${producto.colorId}`)
  );
  const combinaciones = [];
  categorias.forEach((categoria) => {
    materiales.forEach((material) => {
      colores.forEach((color) => {
        const existe = Boolean(categoria.nivelId && material.id && color.id)
          && existentes.has(`${categoria.nivelId}|${material.id}|${color.id}`);
        combinaciones.push({
          key: claveCombinacion(categoria, material, color),
          categoria,
          material,
          color,
          nombre: nombreProducto(modeloNombre, categoria, material, color),
          existe
        });
      });
    });
  });
  return combinaciones;
};

const idOReferencia = (opcion) =>
  opcion?.pendiente ? { ref: opcion.key } : { id: Number(opcion.id) };

/**
 * Arma la solicitud de /productos/creacion-completa. Sólo manda los catálogos
 * nuevos que de verdad usa alguna variante.
 */
export const construirSolicitud = ({
  modo,
  modelo = {},
  modeloNuevo = {},
  combinaciones = [],
  borradores = {}
}) => {
  const seleccionadas = combinaciones.filter((combinacion) => !combinacion.existe && combinacion.incluir !== false);
  if (seleccionadas.length === 0) {
    throw new Error("Elige al menos una combinación nueva de nivel/tamaño, material y color.");
  }

  const esNuevo = modo === "nuevo";
  const { familiaId, subfamiliaId } = leerClasificacion(modeloNuevo.clasificacion);
  const esRef = (valor) => String(valor || "").startsWith("draft-");

  const categoriasUsadas = new Map();
  const materialesUsados = new Map();
  const coloresUsados = new Map();
  seleccionadas.forEach(({ categoria, material, color }) => {
    categoriasUsadas.set(categoria.key, categoria);
    materialesUsados.set(material.key, material);
    coloresUsados.set(color.key, color);
  });

  const categoriaBorrador = (categoria) => ({
    ref: categoria.key,
    categoriaId: categoria.categoriaId ?? undefined,
    nombre: categoria.nombre,
    descripcion: categoria.borrador?.descripcion || undefined,
    activo: true
  });

  const familiaBorradores = (borradores.familias || []).filter((item) =>
    item.ref === familiaId
    || (borradores.subfamilias || []).some((sub) => sub.ref === subfamiliaId && sub.familiaRef === item.ref)
  );
  const subfamiliaBorradores = (borradores.subfamilias || []).filter((item) => item.ref === subfamiliaId);
  const lineaBorradores = (borradores.lineas || []).filter((linea) =>
    familiaBorradores.some((familia) => familia.lineaRef === linea.ref)
  );

  const modeloNombre = esNuevo ? texto(modeloNuevo.nombre) : modelo.nombre;

  return {
    lineas: esNuevo
      ? lineaBorradores.map((item) => ({ ref: item.ref, codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion }))
      : [],
    familias: esNuevo
      ? familiaBorradores.map((item) => ({
          ref: item.ref,
          codigo: item.codigo,
          nombre: item.nombre,
          descripcion: item.descripcion,
          lineaId: item.lineaId || undefined,
          lineaRef: item.lineaRef || undefined
        }))
      : [],
    subfamilias: esNuevo
      ? subfamiliaBorradores.map((item) => ({
          ref: item.ref,
          codigo: item.codigo,
          nombre: item.nombre,
          descripcion: item.descripcion,
          familiaId: item.familiaId || undefined,
          familiaRef: item.familiaRef || undefined
        }))
      : [],
    modelo: esNuevo
      ? {
          ref: MODELO_NUEVO_REF,
          nombre: modeloNombre,
          descripcion: texto(modeloNuevo.descripcion) || undefined,
          descripcionCorta: texto(modeloNuevo.descripcionCorta) || undefined,
          activo: true,
          familiaId: esRef(familiaId) ? undefined : Number(familiaId),
          familiaRef: esRef(familiaId) ? familiaId : undefined,
          subfamiliaId: !subfamiliaId || esRef(subfamiliaId) ? undefined : Number(subfamiliaId),
          subfamiliaRef: esRef(subfamiliaId) ? subfamiliaId : undefined,
          insumos: [],
          operaciones: [],
          categorias: [...categoriasUsadas.values()].map(categoriaBorrador)
        }
      : undefined,
    categorias: esNuevo
      ? []
      : [...categoriasUsadas.values()]
          .filter((categoria) => !categoria.nivelId)
          .map((categoria) => ({ ...categoriaBorrador(categoria), modeloId: Number(modelo.id) })),
    materiales: [...materialesUsados.values()]
      .filter((material) => material.pendiente)
      .map(({ borrador }) => ({ ref: borrador.ref, codigo: borrador.codigo, nombre: borrador.nombre, descripcion: borrador.descripcion })),
    colores: [...coloresUsados.values()]
      .filter((color) => color.pendiente)
      .map(({ borrador }) => ({ ref: borrador.ref, codigo: borrador.codigo, nombre: borrador.nombre, descripcion: borrador.descripcion, hex: borrador.hex })),
    variantes: seleccionadas.map(({ key, categoria, material, color, nombre }) => {
      const materialRef = idOReferencia(material);
      const colorRef = idOReferencia(color);
      return {
        clientRef: key,
        nombre,
        descripcion: texto(esNuevo ? modeloNuevo.descripcion : modelo.descripcion) || undefined,
        descripcionCorta: texto(esNuevo ? modeloNuevo.descripcionCorta : modelo.descripcionCorta) || undefined,
        activo: true,
        modeloId: esNuevo ? undefined : Number(modelo.id),
        modeloRef: esNuevo ? MODELO_NUEVO_REF : undefined,
        categoriaId: categoria.nivelId ? Number(categoria.nivelId) : undefined,
        categoriaRef: categoria.nivelId ? undefined : categoria.key,
        materialId: materialRef.id,
        materialRef: materialRef.ref,
        colorId: colorRef.id,
        colorRef: colorRef.ref
      };
    })
  };
};
