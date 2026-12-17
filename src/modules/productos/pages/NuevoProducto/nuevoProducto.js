// Lógica del asistente "Nuevo producto": opciones de cada atributo, combinaciones
// (categoría × material × color, y × modelo y color de cada complemento: paleta, asiento...)
// y la solicitud a /productos/creacion-completa.

export const MODELO_NUEVO_REF = "modelo-nuevo";

const texto = (valor) => (valor ?? "").toString().trim();

export const getLista = (respuesta) => {
  if (Array.isArray(respuesta)) return respuesta;
  if (Array.isArray(respuesta?.content)) return respuesta.content;
  return [];
};

/** Ruta legible de un modelo o clasificación: "Línea › Familia". */
export const rutaClasificacion = ({ lineaNombre, familiaNombre } = {}) =>
  [lineaNombre, familiaNombre].map(texto).filter(Boolean).join(" › ");

export const valorClasificacion = (familiaId) => String(familiaId || "");

// Acepta también el formato anterior "familia::subfamilia" de borradores guardados.
export const leerClasificacion = (valor = "") => {
  const [familiaId = ""] = String(valor || "").split("::");
  return { familiaId };
};

/** Una opción por familia, con su línea, para elegir la clasificación en un solo buscador. */
export const construirOpcionesClasificacion = (familias = []) =>
  familias
    .map((familia) => {
      const familiaId = familia.id ?? familia.ref;
      return {
        value: valorClasificacion(familiaId),
        familiaId,
        familiaNombre: familia.nombre,
        codigo: familia.codigo || "",
        lineaNombre: familia.lineaNombre || familia.linea?.nombre || "",
        pendiente: Boolean(familia._pending)
      };
    })
    .sort((a, b) => rutaClasificacion(a).localeCompare(rutaClasificacion(b), "es"));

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

export const claveCombinacion = (categoria, material, color, complementos = []) =>
  [categoria.key, material.key, color.key, ...complementos.map(({ modelo, color: colorComplemento }) => `${modelo.key}:${colorComplemento.key}`)].join("|");

/** Texto de un complemento para nombres y listas: "PALETA GOTA FORMAICA NATURAL". */
export const textoComplemento = ({ tipo, modelo, color }) => {
  const nombreModelo = texto(modelo?.nombre);
  const nombreTipo = texto(tipo?.nombre);
  // Si el modelo ya empieza con el tipo ("PALETA GOTA") no se repite.
  const conTipo = nombreModelo.toUpperCase().startsWith(nombreTipo.toUpperCase()) ? nombreModelo : `${nombreTipo} ${nombreModelo}`;
  return `${conTipo} ${texto(color?.nombre)}`.trim();
};

const nombreProducto = (modeloNombre, categoria, material, color, complementos = []) =>
  [modeloNombre || "Modelo", categoria?.nombre, material?.nombre, color?.nombre, ...complementos.map(textoComplemento)]
    .map(texto)
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .toLocaleUpperCase("es-MX");

// El servidor manda id_nivel, id_material...; se aceptan también los nombres en camelCase.
const idDe = (producto, camel, snake) => producto?.[snake] ?? producto?.[camel] ?? "";
const firmaComplementos = (pares) => pares.map(([complemento, color]) => `${complemento}:${color}`).sort().join(",");
const firmaProducto = (producto) => [
  idDe(producto, "nivelId", "id_nivel"),
  idDe(producto, "materialId", "id_material"),
  idDe(producto, "colorId", "id_color"),
  firmaComplementos((producto?.complementos || []).map((item) => [item.complementoId, item.colorId]))
].join("|");

// El SKU es la clave única real en el servidor. Algunos productos históricos
// conservan IDs de catálogos distintos aunque su código ya esté ocupado.
const firmaSkuProducto = (sku) => {
  const partes = texto(sku).toUpperCase().split("-");
  return partes.length >= 4 ? partes.slice(1).join("-") : "";
};

const firmaSkuCombinacion = (categoria, material, color, complementos) => {
  const base = [categoria.codigo, material.codigo, color.codigo];
  const extras = [...complementos]
    .sort((a, b) => (a.tipo.orden ?? 0) - (b.tipo.orden ?? 0) || Number(a.tipo.id) - Number(b.tipo.id))
    .flatMap((item) => [item.modelo.codigo, item.color.codigo]);
  const partes = [...base, ...extras];
  return partes.every((codigo) => texto(codigo)) ? partes.map((codigo) => texto(codigo).toUpperCase()).join("-") : "";
};

/** Complementos que ya usan los productos del modelo, agrupados por tipo: { tipoId: { modelos, colores } }. */
export const complementosDeProductos = (productos = []) => {
  const porTipo = {};
  productos.forEach((producto) => (producto?.complementos || []).forEach((item) => {
    const grupo = porTipo[item.tipoId] || (porTipo[item.tipoId] = { modelos: new Set(), colores: new Set() });
    grupo.modelos.add(item.complementoId);
    grupo.colores.add(item.colorId);
  }));
  return Object.fromEntries(Object.entries(porTipo).map(([tipoId, grupo]) => [tipoId, {
    modelos: [...grupo.modelos],
    colores: [...grupo.colores]
  }]));
};

export const materialDeProducto = (producto) => idDe(producto, "materialId", "id_material");

/** Clave de la foto de un color en un material (BLANCO en FORMAICA). */
export const claveFotoColorMaterial = (color, material) => `${color?.key}|${material?.key}`;

/**
 * Todas las combinaciones de lo seleccionado. `versionDe(material, color)` da la versión del color
 * (el material de cuya foto sale: BLANCO formaica en un producto de polipropileno); sin ella, el
 * del producto. Queda en `colorMaterial`. Si llega `coloresPorMaterial` ({ [materialKey]: [color] }),
 * cada material se combina sólo con sus colores (FORMAICA con los blancos de formaica,
 * POLIPROPILENO con los suyos); si no, todos los materiales con `colores`. Cada grupo de complemento ({ tipo, modelos, colores })
 * multiplica las combinaciones por sus modelos × colores. Las que el modelo ya tiene se marcan
 * como existentes para no duplicarlas.
 */
export const construirCombinaciones = ({
  categorias = [],
  materiales = [],
  colores = [],
  coloresPorMaterial,
  versionDe,
  gruposComplemento = [],
  productosExistentes = [],
  modeloNombre = ""
}) => {
  const coloresDe = (material) => (coloresPorMaterial ? coloresPorMaterial[material.key] || [] : colores);
  const existentes = new Set(productosExistentes.map(firmaProducto));
  const skusExistentes = new Set(productosExistentes.map((producto) => firmaSkuProducto(producto.sku)).filter(Boolean));
  // Producto cartesiano de los complementos: [[paleta1, asiento1], [paleta1, asiento2], ...].
  const opcionesComplementos = gruposComplemento.reduce(
    (acumulado, { tipo, modelos, colores: coloresComplemento }) => acumulado.flatMap((previos) =>
      modelos.flatMap((modelo) => coloresComplemento.map((colorComplemento) => [...previos, { tipo, modelo, color: colorComplemento }]))),
    [[]]
  );
  const combinaciones = [];
  categorias.forEach((categoria) => {
    materiales.forEach((material) => {
      coloresDe(material).forEach((color) => {
        opcionesComplementos.forEach((complementos) => {
          const conIds = Boolean(categoria.nivelId && material.id && color.id)
            && complementos.every((item) => item.modelo.id && item.color.id);
          const firma = [
            categoria.nivelId,
            material.id,
            color.id,
            firmaComplementos(complementos.map((item) => [item.modelo.id, item.color.id]))
          ].join("|");
          combinaciones.push({
            key: claveCombinacion(categoria, material, color, complementos),
            categoria,
            material,
            color,
            colorMaterial: versionDe?.(material, color) || material,
            complementos,
            nombre: nombreProducto(modeloNombre, categoria, material, color, complementos),
            existe: (conIds && existentes.has(firma))
              || skusExistentes.has(firmaSkuCombinacion(categoria, material, color, complementos))
          });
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
  const { familiaId } = leerClasificacion(modeloNuevo.clasificacion);
  const esRef = (valor) => String(valor || "").startsWith("draft-");

  const categoriasUsadas = new Map();
  const materialesUsados = new Map();
  const coloresUsados = new Map();
  const complementosUsados = new Map();
  seleccionadas.forEach(({ categoria, material, colorMaterial, color, complementos = [] }) => {
    categoriasUsadas.set(categoria.key, categoria);
    materialesUsados.set(material.key, material);
    if (colorMaterial) materialesUsados.set(colorMaterial.key, colorMaterial);
    coloresUsados.set(color.key, color);
    complementos.forEach((item) => {
      complementosUsados.set(item.modelo.key, item.modelo);
      coloresUsados.set(item.color.key, item.color);
    });
  });

  const categoriaBorrador = (categoria) => ({
    ref: categoria.key,
    categoriaId: categoria.categoriaId ?? undefined,
    nombre: categoria.nombre,
    descripcion: categoria.borrador?.descripcion || undefined,
    activo: true
  });

  const familiaBorradores = (borradores.familias || []).filter((item) => item.ref === familiaId);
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
    modelo: esNuevo
      ? {
          ref: MODELO_NUEVO_REF,
          nombre: modeloNombre,
          descripcion: texto(modeloNuevo.descripcion) || undefined,
          descripcionCorta: texto(modeloNuevo.descripcionCorta) || undefined,
          activo: true,
          familiaId: esRef(familiaId) ? undefined : Number(familiaId),
          familiaRef: esRef(familiaId) ? familiaId : undefined,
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
    complementos: [...complementosUsados.values()]
      .filter((complemento) => complemento.pendiente)
      .map(({ borrador }) => ({
        ref: borrador.ref,
        tipoId: Number(borrador.tipoId),
        codigo: borrador.codigo || undefined,
        nombre: borrador.nombre,
        descripcion: borrador.descripcion || undefined
      })),
    variantes: seleccionadas.map(({ key, categoria, material, colorMaterial, color, complementos = [], nombre }) => {
      const materialRef = idOReferencia(material);
      const colorRef = idOReferencia(color);
      // La versión del color sólo se manda si es de otro material.
      const versionRef = colorMaterial && colorMaterial.key !== material.key ? idOReferencia(colorMaterial) : {};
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
        colorRef: colorRef.ref,
        colorMaterialId: versionRef.id,
        colorMaterialRef: versionRef.ref,
        complementos: complementos.map((item) => {
          const modeloRef = idOReferencia(item.modelo);
          const colorComplementoRef = idOReferencia(item.color);
          return {
            complementoId: modeloRef.id,
            complementoRef: modeloRef.ref,
            colorId: colorComplementoRef.id,
            colorRef: colorComplementoRef.ref
          };
        })
      };
    })
  };
};
