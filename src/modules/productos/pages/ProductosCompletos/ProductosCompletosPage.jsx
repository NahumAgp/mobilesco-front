import { useCallback, useEffect, useMemo, useState } from "react";
import useDebouncedValue from "../../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";
import ProductoWizard from "./components/ProductoWizard";
import { actualizarModelo, subirImagenModelo } from "../../../modelos/services/modelos";
import { crearImagen, subirImagenArchivo } from "../../services/imagenes";
import { activarProducto, crearProductoCompleto, obtenerProductos, eliminarProducto, exportarProductosExcel } from "../../services/productos";
import { obtenerModelos } from "../../../modelos/services/modelos";
import { obtenerNiveles } from "../../services/niveles";
import { obtenerColores } from "../../../colores/services/color";
import { obtenerFamiliasActivas } from "../../../familias/services/familias";
import { obtenerLineasActivas } from "../../../lineas-producto/services/lineaProducto";
import { obtenerMaterialesActivos } from "../../../materiales/services/materiales";
import ProductosListadoTable from "./components/ProductosListadoTable";
import PageHeader from "../../../../components/Sistema/PageHeader";
import CatalogPagination from "../../../../components/ui/CatalogPagination";
import Toast from "../../../../components/ui/Toast";
import { uniqueOptionsByLabel } from "../../../../utils/uniqueOptions.js";
import { getUser, hasPermission } from "../../../auth/services/authService.js";
import SkuRevalidationModal from "./components/SkuRevalidationModal.jsx";
import "./ProductosCompletosPage.css";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../../components/ui/FiltrosBarra.jsx";
import { Boxes, CircleDot, FolderTree, Layers, Palette, Rows3 } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../../hooks/useFilasPorPantalla.js";

const PAGE_SIZE = 10;
const PAGE_INFO_DEFAULT = {
  page: 0,
  size: PAGE_SIZE,
  totalElements: 0,
  totalPages: 0
};
const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  filtroLinea: "",
  filtroFamilia: "",
  filtroModelo: "",
  filtroNivel: "",
  filtroColor: "",
  sortField: "sku",
  sortDirection: "asc"
};

const getLista = (respuesta) => {
  if (Array.isArray(respuesta)) return respuesta;
  const visitados = new Set();
  const buscarLista = (valor, nivel = 0) => {
    if (Array.isArray(valor)) return valor;
    if (!valor || typeof valor !== "object" || nivel > 4 || visitados.has(valor)) return null;

    visitados.add(valor);

    const clavesPreferidas = [
      "content",
      "data",
      "items",
      "results",
      "productos",
      "variantes",
      "lista",
      "rows",
      "payload"
    ];

    for (const clave of clavesPreferidas) {
      const candidato = valor?.[clave];
      if (Array.isArray(candidato)) return candidato;
    }

    for (const nested of Object.values(valor)) {
      const encontrado = buscarLista(nested, nivel + 1);
      if (Array.isArray(encontrado)) return encontrado;
    }

    return null;
  };

  return buscarLista(respuesta) || [];
};

const toOptionalNumber = (value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const parseCategoriaCodigo = (codigo) => {
  const parsed = Number.parseInt(String(codigo || "").trim(), 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

const ordenarCategoriasPorCodigo = (a, b) => {
  const codigoA = parseCategoriaCodigo(a?.codigo);
  const codigoB = parseCategoriaCodigo(b?.codigo);
  if (codigoA !== codigoB) return codigoA - codigoB;
  return String(a?.nombre || "").localeCompare(String(b?.nombre || ""), "es", {
    numeric: true,
    sensitivity: "base"
  });
};

const getNombrePorCatalogo = (item, catalogo, clavesId = [], clavesNombre = []) => {
  for (const clave of clavesNombre) {
    const valorDirecto = item?.[clave];
    if (typeof valorDirecto === "string" && valorDirecto.trim()) return valorDirecto.trim();
  }

  for (const clave of clavesId) {
    const id = item?.[clave];
    if (id === null || id === undefined || id === "") continue;
    const encontrado = catalogo.find((registro) => String(registro?.id) === String(id));
    if (encontrado?.nombre) return encontrado.nombre;
  }

  return "";
};

const getRelacionadoId = (item, claves = []) => {
  for (const clave of claves) {
    const valor = item?.[clave];
    if (valor !== undefined && valor !== null && valor !== "") return valor;
  }

  return (
    item?.modelo?.id ||
    item?.modelo?.modeloId ||
    item?.modelo?.id_modelo ||
    item?.modelo?.producto_base_id ||
    item?.productoBase?.id ||
    item?.producto_base?.id ||
    null
  );
};

const buscarIdEnCatalogo = (item, catalogoMapa, nivel = 0, visitados = new Set()) => {
  if (!item || typeof item !== "object" || nivel > 2 || visitados.has(item)) return null;
  visitados.add(item);

  for (const [clave, valor] of Object.entries(item)) {
    if (valor === null || valor === undefined) continue;

    if (typeof valor === "object") {
      const encontrado = buscarIdEnCatalogo(valor, catalogoMapa, nivel + 1, visitados);
      if (encontrado !== null) return encontrado;
      continue;
    }

    if (/id|modelo|producto|base|nivel|categoria|color/i.test(clave) && catalogoMapa.has(String(valor))) {
      return valor;
    }
  }

  return null;
};

export default function ProductosCompletosPage({ iniciarCreacion = false }) {
  const tamanoPagina = useFilasPorPantalla({ altoFila: 70, onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const puedeCorregirSkus = hasPermission(getUser(), "ACTION_PRODUCTS_EDIT");
  const [modoCreacion, setModoCreacion] = useState(iniciarCreacion);
  const [productos, setProductos] = useState([]);
  const [pageInfo, setPageInfo] = useState(PAGE_INFO_DEFAULT);
  const [modelosCatalogo, setModelosCatalogo] = useState([]);
  const [categoriasCatalogo, setCategoriasCatalogo] = useState([]);
  const [materialesCatalogo, setMaterialesCatalogo] = useState([]);
  const [coloresCatalogo, setColoresCatalogo] = useState([]);
  const [lineasCatalogo, setLineasCatalogo] = useState([]);
  const [familiasCatalogo, setFamiliasCatalogo] = useState([]);
  const [loadingLista, setLoadingLista] = useState(false);
  const [errorLista, setErrorLista] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("productos-completos"));
  usePersistedPagination("productos-completos", page);
  const [filtros, setFiltros] = usePersistedState("productos-completos:filtros", FILTROS_DEFAULT);
  const {
    busqueda: busquedaInput,
    filtroEstatus,
    filtroLinea = "",
    filtroFamilia = "",
    filtroModelo,
    filtroNivel,
    filtroColor,
    sortField,
    sortDirection
  } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [exportandoExcel, setExportandoExcel] = useState(false);
  const [mostrarValidacionSkus, setMostrarValidacionSkus] = useState(false);

  const actualizarFiltros = useCallback((cambios) => {
    setFiltros((actuales) => ({ ...actuales, ...cambios }));
    setPage(0);
  }, [setFiltros]);

  const cargarProductos = useCallback(async () => {
    // Limpiar cache legado del modulo cuando existia en modo local.
    localStorage.removeItem("productos_completos_cache");
    localStorage.removeItem("productos_prueba");

    try {
      setLoadingLista(true);
      setErrorLista("");
      const data = await obtenerProductos({
        page,
        size: tamanoPagina,
        busqueda,
        activo: filtroEstatus === "TODOS" ? undefined : filtroEstatus === "ACTIVO",
        lineaId: filtroLinea,
        familiaId: filtroFamilia,
        modeloId: filtroModelo,
        nivelId: filtroNivel,
        colorId: filtroColor,
        sortBy: sortField,
        direction: sortDirection
      });
      setProductos(getLista(data));
      setPageInfo(data?.content ? {
        page: data.page ?? page,
        size: data.size ?? tamanoPagina,
        totalElements: data.totalElements ?? 0,
        totalPages: data.totalPages ?? 0
      } : PAGE_INFO_DEFAULT);
    } catch (error) {
      setErrorLista(error?.message || "No se pudieron cargar los productos.");
      setPageInfo(PAGE_INFO_DEFAULT);
    } finally {
      setLoadingLista(false);
    }
  }, [busqueda, filtroColor, filtroEstatus, filtroFamilia, filtroLinea, filtroModelo, filtroNivel, page, sortDirection, sortField, tamanoPagina]);

  const cargarCatalogos = async () => {
    try {
      const [modelosResp, categoriasResp, materialesResp, coloresResp, lineasResp, familiasResp] = await Promise.all([
        obtenerModelos(),
        obtenerNiveles(),
        obtenerMaterialesActivos(),
        obtenerColores(),
        obtenerLineasActivas().catch(() => []),
        obtenerFamiliasActivas().catch(() => [])
      ]);

      setLineasCatalogo(getLista(lineasResp));
      setFamiliasCatalogo(getLista(familiasResp));

      setModelosCatalogo(getLista(modelosResp));
      setCategoriasCatalogo(getLista(categoriasResp));
      setMaterialesCatalogo(getLista(materialesResp));
      setColoresCatalogo(getLista(coloresResp));
    } catch (error) {
      console.error("No se pudieron cargar los catalogos de productos:", error);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const exportarExcel = async () => {
    try {
      setExportandoExcel(true);

      const blob = await exportarProductosExcel({
        activo: filtroEstatus === "TODOS" ? undefined : filtroEstatus === "ACTIVO",
        busqueda: busquedaInput.trim() || undefined,
        sortBy: sortField,
        direction: sortDirection
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "productos.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setTipoMensaje("success");
      setMensaje("Reporte de Excel generado correctamente");
    } catch (error) {
      setTipoMensaje("danger");
      setMensaje(error?.message || "No se pudo generar el reporte de Excel");
    } finally {
      setExportandoExcel(false);
    }
  };

  const obtenerIdModelo = (modeloGuardado) =>
    modeloGuardado?.id ||
    modeloGuardado?.modeloId ||
    modeloGuardado?.id_producto_base ||
    modeloGuardado?.productoBaseId ||
    null;

  const obtenerIdVariante = (varianteGuardada) =>
    varianteGuardada?.id ||
    varianteGuardada?.varianteId ||
    varianteGuardada?.id_variante ||
    null;

  const modelosPorId = useMemo(
    () => new Map(modelosCatalogo.map((modelo) => [String(modelo?.id), modelo?.nombre || ""])),
    [modelosCatalogo]
  );

  const categoriasPorId = useMemo(
    () => new Map(categoriasCatalogo.map((categoria) => [String(categoria?.id), categoria?.nombre || ""])),
    [categoriasCatalogo]
  );

  const coloresPorId = useMemo(
    () => new Map(coloresCatalogo.map((color) => [String(color?.id), color?.nombre || ""])),
    [coloresCatalogo]
  );

  const materialesPorId = useMemo(
    () => new Map(materialesCatalogo.map((material) => [String(material?.id), material?.nombre || ""])),
    [materialesCatalogo]
  );

  const enriquecerProducto = useCallback((producto) => {
    const modeloNombre =
      producto?.nombre_modelo ||
      getNombrePorCatalogo(
        producto,
        modelosCatalogo,
        ["productoBaseId", "modeloId", "id_producto_base", "id_modelo", "producto_base_id", "modelo_id"],
        ["productoBaseNombre", "modeloNombre"]
      ) ||
      modelosPorId.get(
        String(
          getRelacionadoId(producto, [
            "productoBaseId",
            "modeloId",
            "id_producto_base",
            "id_modelo",
            "producto_base_id",
            "modelo_id"
          ])
        )
      ) ||
      modelosPorId.get(String(buscarIdEnCatalogo(producto, modelosPorId))) ||
      "";

    const categoriaNombre =
      producto?.nombre_nivel ||
      getNombrePorCatalogo(
        producto,
        categoriasCatalogo,
        ["id_nivel", "nivelId", "categoriaId", "nivel_id", "categoria_id"],
        ["nivelNombre", "categoriaNombre"]
      ) ||
      categoriasPorId.get(
        String(getRelacionadoId(producto, ["id_nivel", "nivelId", "categoriaId", "nivel_id", "categoria_id"]))
      ) ||
      "";

    const colorNombre =
      producto?.nombre_color ||
      getNombrePorCatalogo(
        producto,
        coloresCatalogo,
        ["id_color", "colorId", "color_id"],
        ["colorNombre"]
      ) ||
      coloresPorId.get(String(getRelacionadoId(producto, ["id_color", "colorId", "color_id"]))) ||
      "";

    const materialNombre =
      producto?.nombre_material ||
      getNombrePorCatalogo(
        producto,
        materialesCatalogo,
        ["id_material", "materialId", "material_id"],
        ["materialNombre"]
      ) ||
      materialesPorId.get(String(getRelacionadoId(producto, ["id_material", "materialId", "material_id"]))) ||
      "";

    return {
      ...producto,
      lineaNombre: producto?.lineaNombre || producto?.linea?.nombre || producto?.modelo?.familia?.linea?.nombre || "",
      familiaNombre: producto?.familiaNombre || producto?.familia?.nombre || producto?.modelo?.familia?.nombre || "",
      nombre_modelo: modeloNombre || producto?.nombre_modelo || "",
      nombre_nivel: categoriaNombre || producto?.nombre_nivel || "",
      nombre_color: colorNombre || producto?.nombre_color || "",
      modeloNombre: modeloNombre || producto?.modeloNombre || producto?.productoBaseNombre || "",
      nivelNombre: categoriaNombre || producto?.nivelNombre || producto?.categoriaNombre || "",
      categoriaNombre: categoriaNombre || producto?.categoriaNombre || producto?.nivelNombre || "",
      materialNombre: materialNombre || producto?.materialNombre || "",
      nombre_material: materialNombre || producto?.nombre_material || "",
      colorNombre: colorNombre || producto?.colorNombre || "",
      productoBaseNombre: modeloNombre || producto?.productoBaseNombre || ""
    };
  }, [
    categoriasCatalogo,
    categoriasPorId,
    coloresCatalogo,
    coloresPorId,
    materialesCatalogo,
    materialesPorId,
    modelosCatalogo,
    modelosPorId
  ]);

  const normalizarImagenes = (imagenes) => {
    if (Array.isArray(imagenes)) {
      return {
        modelo: imagenes.find((img) => img?.principal) || imagenes[0] || null,
        variantes: {}
      };
    }

    return {
      modelo: imagenes?.modelo || null,
      variantes: imagenes?.variantes || {}
    };
  };

  const construirUrlPersistible = (imagen) => {
    const url = imagen?.url?.toString().trim();
    if (!url) return "";
    return /^https?:\/\//i.test(url) ? url : "";
  };

  const guardarImagenVariante = async ({ imagen, varianteId, esPrincipal, orden, altTexto }) => {
    if (imagen?.file instanceof File) {
      return subirImagenArchivo({
        archivo: imagen.file,
        productoId: varianteId,
        esPrincipal,
        orden,
        altTexto
      });
    }

    const url = construirUrlPersistible(imagen);
    if (!url) return null;

    return crearImagen({
      url,
      esPrincipal,
      orden,
      altTexto,
      productoId: varianteId
    });
  };

  const cerrarModoCreacion = () => {
    setModoCreacion(false);
    if (iniciarCreacion) {
      navigate("/productos", { replace: true });
    }
  };

  const handleSaveComplete = async (nuevoProducto) => {
    try {
      const variantes = Array.isArray(nuevoProducto?.variantes) ? nuevoProducto.variantes : [];
      const variantesNuevas = variantes.filter((variante) => !variante?._existing);
      const borradores = nuevoProducto?.borradores || {};
      const modelo = nuevoProducto?.modelo || {};
      const esRef = (valor) => String(valor || "").startsWith("draft-");
      const refsCategoria = new Set(variantesNuevas.map((item) => item?.categoriaId).filter(esRef).map(String));
      const refsMaterial = new Set(variantesNuevas.map((item) => item?.materialId).filter(esRef).map(String));
      const refsColor = new Set(variantesNuevas.map((item) => item?.colorId).filter(esRef).map(String));
      const familiaBorrador = (borradores?.familias || []).find((item) => String(item.ref) === String(modelo?.familiaRef));
      const subfamiliaBorrador = (borradores?.subfamilias || []).find((item) => String(item.ref) === String(modelo?.subfamiliaRef));
      const familiaRefNecesaria = modelo?.familiaRef || subfamiliaBorrador?.familiaRef;
      const familiaNecesaria = familiaBorrador || (borradores?.familias || []).find((item) => String(item.ref) === String(familiaRefNecesaria));
      const refsLinea = new Set(familiaNecesaria?.lineaRef ? [String(familiaNecesaria.lineaRef)] : []);
      const refsFamilia = new Set(familiaRefNecesaria ? [String(familiaRefNecesaria)] : []);
      const refsSubfamilia = new Set(modelo?.subfamiliaRef ? [String(modelo.subfamiliaRef)] : []);

      if (variantesNuevas.length === 0) {
        throw new Error("Las combinaciones marcadas ya existen. Agrega al menos una variante nueva para guardar.");
      }

      const payload = {
        lineas: (borradores?.lineas || [])
          .filter((item) => refsLinea.has(String(item.ref)))
          .map((item) => ({ ref: item.ref, codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion, orden: item.orden || 0 })),
        familias: (borradores?.familias || [])
          .filter((item) => refsFamilia.has(String(item.ref)))
          .map((item) => ({
            ref: item.ref,
            codigo: item.codigo,
            nombre: item.nombre,
            descripcion: item.descripcion,
            lineaId: item.lineaId || undefined,
            lineaRef: item.lineaRef || undefined
          })),
        subfamilias: (borradores?.subfamilias || [])
          .filter((item) => refsSubfamilia.has(String(item.ref)))
          .map((item) => ({
            ref: item.ref,
            codigo: item.codigo,
            nombre: item.nombre,
            descripcion: item.descripcion,
            familiaId: item.familiaId || undefined,
            familiaRef: item.familiaRef || undefined
          })),
        modelo: modelo?._pending
          ? {
              ref: modelo.ref,
              codigo: modelo.codigo,
              nombre: modelo.nombre,
              descripcion: modelo.descripcion,
              descripcionCorta: modelo.descripcionCorta,
              activo: modelo.activo !== false,
              familiaId: modelo.familiaId || undefined,
              familiaRef: modelo.familiaRef || undefined,
              subfamiliaId: modelo.subfamiliaId || undefined,
              subfamiliaRef: modelo.subfamiliaRef || undefined,
              insumos: (modelo.insumos || []).map((item) => Number(item?.id ?? item?.insumoId ?? item)).filter(Number.isFinite),
              operaciones: (modelo.operaciones || []).map((item) => Number(item?.id ?? item?.operacionId ?? item)).filter(Number.isFinite),
              categorias: [...(modelo.categorias || [])].sort(ordenarCategoriasPorCodigo).map((item) => ({
                ref: item.ref || item.id,
                categoriaId: item.categoriaId || undefined,
                codigo: item.codigo,
                nombre: item.nombre,
                descripcion: item.descripcion,
                activo: item.activo !== false
              }))
            }
          : undefined,
        categorias: modelo?._pending
          ? []
          : (borradores?.categorias || [])
              .filter((item) => refsCategoria.has(String(item.ref)))
              .sort(ordenarCategoriasPorCodigo)
              .map((item) => ({
                ref: item.ref,
                categoriaId: item.categoriaId || undefined,
                codigo: item.codigo,
                nombre: item.nombre,
                descripcion: item.descripcion,
                activo: item.activo !== false,
                modeloId: Number(modelo.id)
              })),
        materiales: (borradores?.materiales || [])
          .filter((item) => refsMaterial.has(String(item.ref)))
          .map((item) => ({ ref: item.ref, codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion })),
        colores: (borradores?.colores || [])
          .filter((item) => refsColor.has(String(item.ref)))
          .map((item) => ({ ref: item.ref, codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion, hex: item.hex })),
        variantes: variantesNuevas.map((variante) => ({
          clientRef: String(variante.id),
          nombre: `${modelo?.nombre || "Modelo"} ${variante?.categoriaNombre || ""} ${variante?.materialNombre || ""} ${variante?.colorNombre || ""}`
            .trim()
            .replace(/\s+/g, " ")
            .toLocaleUpperCase("es-MX"),
          descripcion: modelo?.descripcion?.trim() || "",
          descripcionCorta: variante.descripcionCorta?.trim() || modelo?.descripcionCorta?.trim() || null,
          pesoVolumetrico: toOptionalNumber(variante.pesoVolumetrico),
          ancho: toOptionalNumber(variante.ancho),
          alto: toOptionalNumber(variante.alto),
          fondo: toOptionalNumber(variante.fondo),
          pesoKg: variante.pesoKg === "" || variante.pesoKg === undefined ? undefined : Number(variante.pesoKg),
          activo: true,
          modeloId: modelo?._pending ? undefined : Number(modelo.id),
          modeloRef: modelo?._pending ? modelo.ref : undefined,
          categoriaId: esRef(variante.categoriaId) ? undefined : Number(variante.categoriaId),
          categoriaRef: esRef(variante.categoriaId) ? String(variante.categoriaId) : undefined,
          materialId: esRef(variante.materialId) ? undefined : Number(variante.materialId),
          materialRef: esRef(variante.materialId) ? String(variante.materialId) : undefined,
          colorId: esRef(variante.colorId) ? undefined : Number(variante.colorId),
          colorRef: esRef(variante.colorId) ? String(variante.colorId) : undefined
        }))
      };

      const resultado = await crearProductoCompleto(payload);
      const modeloId = obtenerIdModelo(resultado?.modelo) || Number(modelo.id);
      const { modelo: imagenModelo, variantes: imagenesPorVariante } = normalizarImagenes(
        nuevoProducto?.imagenes
      );

      const mapaVariantes = new Map(
        (resultado?.productos || []).map((item) => [String(item.clientRef), Number(obtenerIdVariante(item.producto))])
      );
      const erroresImagen = [];

      try {
        if (imagenModelo?.file instanceof File) {
          await subirImagenModelo(Number(modeloId), imagenModelo.file);
        } else {
          const urlModelo = construirUrlPersistible(imagenModelo);
          if (urlModelo) await actualizarModelo(Number(modeloId), { url_imagen: urlModelo });
        }
      } catch (error) {
        erroresImagen.push(error?.message || "No se pudo guardar la portada del modelo.");
      }

      for (const variante of variantes) {
        const varianteIdBd = mapaVariantes.get(String(variante.id));
        if (!varianteIdBd) continue;

        const listaImagenes = Array.isArray(imagenesPorVariante?.[String(variante.id)])
          ? imagenesPorVariante[String(variante.id)]
          : [];

        for (let idx = 0; idx < listaImagenes.length; idx += 1) {
          const imagen = listaImagenes[idx];
          if (imagen?.persisted || imagen?.readonly) continue;
          try {
            await guardarImagenVariante({
              imagen,
              varianteId: varianteIdBd,
              esPrincipal: Boolean(imagen?.principal),
              orden: idx + 1,
              altTexto: imagen?.nombre || `Imagen ${idx + 1}`
            });
          } catch (error) {
            erroresImagen.push(error?.message || `No se pudo guardar una imagen de ${variante?.colorNombre || "producto"}.`);
          }
        }

      }

      setTipoMensaje(erroresImagen.length ? "warning" : "success");
      setMensaje(erroresImagen.length
        ? `Producto guardado. ${erroresImagen.length} imagenes no pudieron cargarse.`
        : "Producto y catalogos relacionados guardados correctamente.");
      cerrarModoCreacion();
      await cargarProductos();
    } catch (error) {
      setTipoMensaje("danger");
      setMensaje(error?.message || "No se pudo guardar el producto en la base de datos.");
      throw error;
    }
  };

  const manejarCambiarEstado = async (producto) => {
    const id = producto?.id;
    const estaActivo = Boolean(producto?.activo);
    const accion = estaActivo ? "desactivar" : "activar";
    const confirmar = window.confirm(`¿Seguro que deseas ${accion} este producto?`);
    if (!confirmar) return;

    try {
      if (estaActivo) {
        await eliminarProducto(id);
      } else {
        await activarProducto(id);
      }
      setTipoMensaje("success");
      setMensaje(estaActivo ? "Producto desactivado correctamente." : "Producto activado correctamente.");
      await cargarProductos();
    } catch (error) {
      setTipoMensaje("danger");
      setMensaje(error?.message || `No se pudo ${accion} el producto.`);
    }
  };

  const productosEnriquecidos = useMemo(
    () => productos.map((producto) => enriquecerProducto(producto)),
    [productos, enriquecerProducto]
  );

  const lineasDisponibles = useMemo(() => lineasCatalogo
    .filter((linea) => linea?.id && linea?.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")), [lineasCatalogo]);

  // La familia y el modelo se acotan a la línea/familia elegida para no ofrecer combinaciones vacías.
  const familiasDisponibles = useMemo(() => familiasCatalogo
    .filter((familia) => familia?.id && familia?.nombre)
    .filter((familia) => !filtroLinea || String(familia.lineaId) === String(filtroLinea))
    .map((familia) => ({
      id: familia.id,
      nombre: !filtroLinea && familia.lineaNombre ? `${familia.nombre} · ${familia.lineaNombre}` : familia.nombre
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")), [familiasCatalogo, filtroLinea]);

  const modelosDisponibles = useMemo(() => {
    const opciones = modelosCatalogo
      .filter((modelo) => !filtroLinea || String(modelo?.lineaId) === String(filtroLinea))
      .filter((modelo) => !filtroFamilia || String(modelo?.familiaId) === String(filtroFamilia))
      .map((modelo) => ({ id: modelo?.id, nombre: modelo?.nombre }))
      .filter((modelo) => modelo.id && modelo.nombre);

    return uniqueOptionsByLabel(opciones, (modelo) => modelo.nombre)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [filtroFamilia, filtroLinea, modelosCatalogo]);

  const nivelesDisponibles = useMemo(() => {
    const opciones = categoriasCatalogo
      .map((nivel) => ({ id: nivel?.id, nombre: nivel?.nombre }))
      .filter((nivel) => nivel.id && nivel.nombre);

    return uniqueOptionsByLabel(opciones, (nivel) => nivel.nombre)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [categoriasCatalogo]);

  const coloresDisponibles = useMemo(() => {
    const opciones = coloresCatalogo
      .map((color) => ({ id: color?.id, nombre: color?.nombre }))
      .filter((color) => color.id && color.nombre);

    return uniqueOptionsByLabel(opciones, (color) => color.nombre)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [coloresCatalogo]);

  const totalElements = pageInfo.totalElements || 0;
  const totalPages = pageInfo.totalPages || 0;
  const paginaActual = totalPages > 0 ? Math.min(page, totalPages - 1) : 0;
  const productosPaginados = productosEnriquecidos;
  const hayFiltrosActivos = Boolean(busquedaInput.trim()) || filtroEstatus !== "TODOS" || Boolean(filtroLinea) || Boolean(filtroFamilia) || Boolean(filtroModelo) || Boolean(filtroNivel) || Boolean(filtroColor);
  const mostrarVacio = !loadingLista && !errorLista && productos.length === 0 && !hayFiltrosActivos;
  const mostrarSinCoincidencias = !loadingLista && !errorLista && productos.length === 0 && hayFiltrosActivos;

  useEffect(() => {
    if (!loadingLista && totalPages > 0 && page >= totalPages) {
      setPage(totalPages - 1);
    }
  }, [loadingLista, page, totalPages]);

  const manejarOrden = (campo) => {
    setFiltros((actuales) => ({
      ...actuales,
      sortField: campo,
      sortDirection: actuales.sortField === campo && actuales.sortDirection === "asc" ? "desc" : "asc"
    }));
    setPage(0);
  };

  if (modoCreacion) {
    return (
      <ProductoWizard onComplete={handleSaveComplete} onCancel={cerrarModoCreacion} />
    );
  }

  return (
    <>
      <Toast message={mensaje} type={tipoMensaje} onClose={() => setMensaje("")} />

      <PageHeader
        title="Productos"
        subtitle="Catalogo paginado de productos, colores e imagenes"
        actions={
          <div className="productos-header-actions">
            <button
              className="btn productos-brand-outline me-2"
              onClick={() => navigate("/productos/catalogo")}
            >
              <i className="bi bi-images me-1"></i>
              Catalogo visual
            </button>
            <button
              className="btn productos-brand-outline me-2"
              onClick={exportarExcel}
              disabled={exportandoExcel}
            >
              <i className="bi bi-file-earmark-excel me-1"></i>
              {exportandoExcel ? "Generando..." : "Reporte Excel"}
            </button>
            <button
              className="btn productos-brand-outline me-2"
              onClick={() => setMostrarValidacionSkus(true)}
            >
              <i className="bi bi-upc-scan me-1"></i>
              Validar códigos
            </button>
            <button className="btn productos-brand-primary" onClick={() => navigate("/productos/nuevo")}>
              <i className="bi bi-plus-circle me-2"></i>
              Nuevo Producto
            </button>
          </div>
        }
      />

      <SkuRevalidationModal
        show={mostrarValidacionSkus}
        puedeCorregir={puedeCorregirSkus}
        onClose={() => setMostrarValidacionSkus(false)}
        onCorrected={cargarProductos}
      />

      {errorLista && <div className="alert alert-danger">{errorLista}</div>}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroLinea || filtroFamilia || filtroModelo || filtroNivel || filtroColor || filtroEstatus !== "TODOS")} onLimpiar={() => actualizarFiltros(FILTROS_DEFAULT)}>
        <FiltroBusqueda etiqueta="Buscar producto" placeholder="SKU, producto, modelo, nivel o color" value={busquedaInput} onChange={(v) => actualizarFiltros({ busqueda: v })} />
        <FiltroOpciones etiqueta="Línea" icono={Rows3} value={filtroLinea} opciones={lineasDisponibles.map((l) => ({ value: String(l.id), label: l.nombre }))} onChange={(v) => actualizarFiltros({ filtroLinea: v, filtroFamilia: "", filtroModelo: "" })} />
        <FiltroOpciones etiqueta="Familia" icono={FolderTree} value={filtroFamilia} opciones={familiasDisponibles.map((f) => ({ value: String(f.id), label: f.nombre }))} onChange={(v) => actualizarFiltros({ filtroFamilia: v, filtroModelo: "" })} />
        <FiltroOpciones etiqueta="Modelo" icono={Boxes} value={filtroModelo} opciones={modelosDisponibles.map((m) => ({ value: String(m.id), label: m.nombre }))} onChange={(v) => actualizarFiltros({ filtroModelo: v })} />
        <FiltroOpciones etiqueta="Nivel/Tamaño" icono={Layers} value={filtroNivel} opciones={nivelesDisponibles.map((n) => ({ value: String(n.id), label: n.nombre }))} onChange={(v) => actualizarFiltros({ filtroNivel: v })} />
        <FiltroOpciones etiqueta="Color" icono={Palette} value={filtroColor} opciones={coloresDisponibles.map((c) => ({ value: String(c.id), label: c.nombre }))} onChange={(v) => actualizarFiltros({ filtroColor: v })} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => actualizarFiltros({ filtroEstatus: v })} />
      </FiltrosBarra>
      </div>

      {mostrarVacio ? (
        <div className="card shadow-sm border-0 productos-empty-card">
          <div className="text-center text-muted py-5">
            <i className="bi bi-box-seam fs-1 d-block mb-3 text-secondary"></i>
            <span className="fs-5 d-block">No hay productos registrados</span>
            <p className="text-secondary mt-2 mb-0">
              Crea el primer producto para comenzar el catalogo
            </p>
          </div>
        </div>
      ) : (
        <div className="productos-page-shell">
          {mostrarSinCoincidencias ? (
            <div className="card shadow-sm border-0 productos-empty-card">
              <div className="text-center text-muted py-5">
                <i className="bi bi-funnel fs-1 d-block mb-3 text-secondary"></i>
                <span className="fs-5 d-block">No hay coincidencias</span>
                <p className="text-secondary mt-2 mb-0">
                  Ajusta los filtros para ver productos en esta pagina
                </p>
              </div>
            </div>
          ) : (
            <ProductosListadoTable
              data={productosPaginados}
              onEditar={(variante) => navigate(`/productos/${variante.id}`)}
              onCambiarEstado={manejarCambiarEstado}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={manejarOrden}
            />
          )}

          {totalElements > 0 && (
            <CatalogPagination
              currentPage={paginaActual}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={tamanoPagina}
              currentCount={productosPaginados.length}
              itemLabel="productos"
              summary={
                hayFiltrosActivos
                  ? `Mostrando ${productosPaginados.length} de ${totalElements} coincidencias`
                  : undefined
              }
              ariaLabel="Paginacion de productos"
              onPageChange={setPage}
              className="productos-pagination-panel"
            />
          )}
        </div>
      )}
    </>
  );
}
