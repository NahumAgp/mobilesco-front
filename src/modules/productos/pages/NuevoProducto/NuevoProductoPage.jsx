import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { obtenerFamiliasActivas } from "../../../familias/services/familias.js";
import { obtenerLineasActivas } from "../../../lineas-producto/services/lineaProducto.js";
import { obtenerModeloPorId, obtenerModelosActivos, obtenerModelosBuscador } from "../../../modelos/services/modelos.js";
import { obtenerMaterialesActivos } from "../../../materiales/services/materiales.js";
import { obtenerColores } from "../../../colores/services/color.js";
import { obtenerComplementosActivos, obtenerTiposComplemento } from "../../../complementos-producto/services/complementos.js";
import { crearProductoCompleto, obtenerProductosPorModelo } from "../../services/productos";
import { SimpleDraftModal } from "../ProductosCompletos/components/WizardDraftModal.jsx";
import PasoModelo from "./PasoModelo.jsx";
import PasoVariantes from "./PasoVariantes.jsx";
import NuevoColorModal from "./NuevoColorModal.jsx";
import PasoRevisar from "./PasoRevisar.jsx";
import ImagenesStep from "../ProductosCompletos/components/steps/ImagenesStep.jsx";
import { claveFotoVersion, contarImagenes, subirFotosVersiones, subirImagenesCreadas, variantesParaImagenes } from "./subirImagenes.js";
import { claveVersion } from "../../../../utils/fondoColor.js";
import useUrlsDeArchivos from "../../../../hooks/useUrlsDeArchivos.js";
import {
  construirCombinaciones,
  construirOpcionesCatalogo,
  construirOpcionesCategoria,
  construirOpcionesClasificacion,
  construirSolicitud,
  getLista,
  leerClasificacion,
  materialDeProducto,
  complementosDeProductos,
  rutaClasificacion,
  valorClasificacion
} from "./nuevoProducto.js";

const PASOS = ["Modelo", "Combinaciones", "Imágenes", "Revisar"];
const PASO_IMAGENES = 2;
const PASO_REVISAR = 3;

// coloresPorMaterial: { [materialKey]: [colorKeys] } — cada material con sus colores.
// complementos: { [tipoId]: { activo, modelos: [keys], colores: [keys] } }
// versionColor: { "materialKey|colorKey": "Nombre" } — versión del color (foto con nombre libre:
// "FORMAICA", "Tela lisa"…) que lleva ese material del producto; sin entrada, color sólido.
const SELECCION_VACIA = { categorias: [], materiales: [], coloresPorMaterial: {}, versionColor: {}, complementos: {} };
const GRUPO_VACIO = { activo: false, modelos: [], colores: [] };
const BORRADORES_VACIOS = { lineas: [], familias: [], categorias: [], materiales: [], colores: [], complementos: [] };
const MODELO_NUEVO_VACIO = { nombre: "", clasificacion: "", descripcionCorta: "" };
const IMAGENES_VACIAS = { modelo: null, variantes: {} };

const cargarLista = (promesa) => promesa.then(getLista).catch((error) => {
  console.error("No se pudo cargar un catálogo del asistente:", error);
  return [];
});

export default function NuevoProductoPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const modeloInicial = searchParams.get("modeloId") || "";

  const [paso, setPaso] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});

  const [catalogos, setCatalogos] = useState({
    lineas: [], familias: [], modelos: [], categorias: [], materiales: [], colores: [], tiposComplemento: [], complementos: []
  });
  const [borradores, setBorradores] = useState(BORRADORES_VACIOS);

  const [modo, setModo] = useState(modeloInicial ? "existente" : "nuevo");
  const [modeloNuevo, setModeloNuevo] = useState(MODELO_NUEVO_VACIO);
  const [modeloId, setModeloId] = useState(modeloInicial);
  const [modelo, setModelo] = useState(null);
  const [productosExistentes, setProductosExistentes] = useState([]);
  const [cargandoModelo, setCargandoModelo] = useState(false);

  const [seleccion, setSeleccion] = useState(SELECCION_VACIA);
  const [excluidas, setExcluidas] = useState(() => new Set());
  const [modal, setModal] = useState("");
  const [modalLinea, setModalLinea] = useState(false);
  const [lineaParaFamilia, setLineaParaFamilia] = useState("");
  const [imagenes, setImagenes] = useState(IMAGENES_VACIAS);
  // Fotos de color por material elegidas aquí: { "colorKey|materialKey": File }; se suben al crear.
  const [fotosColorMaterial, setFotosColorMaterial] = useState({});
  // Material de la caja donde se pidió «+ Nuevo color»: el color nuevo queda ahí.
  const [materialParaColor, setMaterialParaColor] = useState("");
  const previasFotos = useUrlsDeArchivos(fotosColorMaterial);

  useEffect(() => {
    let activo = true;
    Promise.all([
      cargarLista(obtenerLineasActivas()),
      cargarLista(obtenerFamiliasActivas()),
      // Con SKU y foto para buscar el modelo; si el servidor aún no lo ofrece, la lista simple.
      cargarLista(obtenerModelosBuscador().catch(() => obtenerModelosActivos())),
      cargarLista(obtenerMaterialesActivos()),
      cargarLista(obtenerColores()),
      cargarLista(obtenerTiposComplemento()),
      cargarLista(obtenerComplementosActivos())
    ]).then(([lineas, familias, modelos, materiales, colores, tiposComplemento, complementos]) => {
      if (!activo) return;
      setCatalogos({
        lineas,
        familias,
        modelos,
        materiales,
        colores: colores.filter((color) => color.activo !== false),
        tiposComplemento: tiposComplemento.filter((tipo) => tipo.activo !== false),
        complementos
      });
      setCargando(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  // Las familias se cargan al abrir el asistente; si se dan de alta en otra pestaña
  // (catálogo de Familias) se vuelven a pedir al regresar, para que aparezcan sin recargar.
  // Si la consulta falla se conserva la lista que ya había.
  const recargarFamilias = useCallback(() => obtenerFamiliasActivas()
    .then((respuesta) => {
      const familias = getLista(respuesta);
      setCatalogos((prev) => ({ ...prev, familias }));
    })
    .catch((err) => console.error("No se pudieron actualizar las familias:", err)), []);

  useEffect(() => {
    if (cargando) return undefined;
    const alVolver = () => {
      if (document.visibilityState === "visible") recargarFamilias();
    };
    window.addEventListener("focus", alVolver);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.removeEventListener("focus", alVolver);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [cargando, recargarFamilias]);

  // Al elegir un modelo existente se cargan sus categorías y productos, y se
  // preseleccionan sus categorías y materiales: lo común es agregar colores.
  useEffect(() => {
    if (modo !== "existente" || !modeloId) {
      setModelo(null);
      setProductosExistentes([]);
      return undefined;
    }
    let activo = true;
    setCargandoModelo(true);
    Promise.all([obtenerModeloPorId(modeloId), obtenerProductosPorModelo(modeloId).then(getLista)])
      .then(([detalle, productos]) => {
        if (!activo) return;
        setModelo(detalle);
        setProductosExistentes(productos);
        // Si el modelo ya tiene productos con complementos, se preseleccionan los que usan.
        const usados = complementosDeProductos(productos);
        setSeleccion({
          categorias: (detalle?.categorias || []).map((nivel) => `nivel-${nivel.id}`),
          materiales: [...new Set([
            ...(detalle?.materiales || []).map((material) => material.id),
            ...productos.map(materialDeProducto)
          ].filter(Boolean))].map((id) => `mat-${id}`),
          coloresPorMaterial: {},
          versionColor: {},
          complementos: Object.fromEntries(Object.entries(usados).map(([tipoId, grupo]) => [tipoId, {
            activo: true,
            modelos: grupo.modelos.map((id) => `comp-${id}`),
            colores: grupo.colores.map((id) => `col-${id}`)
          }]))
        });
        setExcluidas(new Set());
      })
      .catch((err) => {
        if (!activo) return;
        setModelo(null);
        setError(err?.message || "No se pudo cargar el modelo.");
      })
      .finally(() => {
        if (activo) setCargandoModelo(false);
      });
    return () => {
      activo = false;
    };
  }, [modo, modeloId]);

  const opcionesClasificacion = useMemo(
    () => construirOpcionesClasificacion([...catalogos.familias, ...borradores.familias]),
    [catalogos.familias, borradores.familias]
  );

  const opcionesCategoria = useMemo(
    () => construirOpcionesCategoria({
      categoriasModelo: modo === "existente" ? modelo?.categorias || [] : [],
      // Cada modelo tiene sus propios niveles/tamaños: no se ofrecen los de otros modelos.
      borradores: borradores.categorias
    }),
    [modo, modelo, borradores.categorias]
  );
  const opcionesMaterial = useMemo(
    () => construirOpcionesCatalogo("mat", catalogos.materiales, borradores.materiales),
    [catalogos.materiales, borradores.materiales]
  );
  const opcionesColor = useMemo(
    () => construirOpcionesCatalogo("col", catalogos.colores, borradores.colores),
    [catalogos.colores, borradores.colores]
  );

  // Opciones de complemento agrupadas por tipo, con los borradores nuevos de cada tipo.
  const tiposComplemento = useMemo(
    () => catalogos.tiposComplemento.map((tipo) => ({
      ...tipo,
      opciones: construirOpcionesCatalogo(
        "comp",
        catalogos.complementos.filter((item) => String(item.tipoId) === String(tipo.id)),
        borradores.complementos.filter((item) => String(item.tipoId) === String(tipo.id))
      )
    })),
    [catalogos.tiposComplemento, catalogos.complementos, borradores.complementos]
  );
  const grupoDe = (tipoId) => seleccion.complementos[tipoId] || GRUPO_VACIO;

  const modeloNombre = modo === "nuevo" ? modeloNuevo.nombre.trim() : modelo?.nombre || "";
  const rutaModelo = useMemo(() => {
    if (modo === "nuevo") {
      return rutaClasificacion(opcionesClasificacion.find((opcion) => opcion.value === modeloNuevo.clasificacion) || {});
    }
    return rutaClasificacion(modelo || {});
  }, [modo, modelo, modeloNuevo.clasificacion, opcionesClasificacion]);

  const combinaciones = useMemo(() => {
    const elegir = (opciones, claves) => opciones.filter((opcion) => claves.includes(opcion.key));
    return construirCombinaciones({
      categorias: elegir(opcionesCategoria, seleccion.categorias),
      materiales: elegir(opcionesMaterial, seleccion.materiales),
      coloresPorMaterial: Object.fromEntries(Object.entries(seleccion.coloresPorMaterial || {})
        .map(([materialKey, claves]) => [materialKey, elegir(opcionesColor, claves)])),
      versionDe: (material, color) => seleccion.versionColor?.[`${material.key}|${color.key}`] || undefined,
      gruposComplemento: tiposComplemento
        .filter((tipo) => seleccion.complementos[tipo.id]?.activo)
        .map((tipo) => ({
          tipo,
          modelos: elegir(tipo.opciones, seleccion.complementos[tipo.id].modelos),
          colores: elegir(opcionesColor, seleccion.complementos[tipo.id].colores)
        })),
      productosExistentes,
      modeloNombre
    }).map((combinacion) => ({ ...combinacion, incluir: !excluidas.has(combinacion.key) }));
  }, [opcionesCategoria, opcionesMaterial, opcionesColor, tiposComplemento, seleccion, productosExistentes, modeloNombre, excluidas]);

  const aCrear = combinaciones.filter((combinacion) => !combinacion.existe && combinacion.incluir);
  const variantesImagenes = useMemo(() => variantesParaImagenes(aCrear, previasFotos), [aCrear, previasFotos]);
  const totalImagenes = contarImagenes(imagenes, aCrear.map((combinacion) => combinacion.key));

  const cambiarModo = (siguiente) => {
    setModo(siguiente);
    setSeleccion(SELECCION_VACIA);
    setExcluidas(new Set());
    setImagenes(IMAGENES_VACIAS);
    setFotosColorMaterial({});
    setErrores({});
    setError("");
  };

  const alternarCombinacion = useCallback((key) => {
    setExcluidas((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(key)) siguiente.delete(key);
      else siguiente.add(key);
      return siguiente;
    });
  }, []);

  const validarPaso = () => {
    if (paso === 0) {
      const siguientes = {};
      if (modo === "nuevo") {
        if (!modeloNuevo.nombre.trim()) siguientes.nombre = "Escribe el nombre del modelo.";
        if (!leerClasificacion(modeloNuevo.clasificacion).familiaId) siguientes.clasificacion = "Elige dónde se clasifica el modelo.";
      } else if (!modeloId) {
        siguientes.modelo = "Elige el modelo.";
      } else if (!modelo) {
        siguientes.modelo = "Espera a que cargue el modelo.";
      }
      setErrores(siguientes);
      return Object.keys(siguientes).length === 0;
    }
    const incompleto = paso === 1 && tiposComplemento.find((tipo) => {
      const grupo = seleccion.complementos[tipo.id];
      return grupo?.activo && (grupo.modelos.length === 0 || grupo.colores.length === 0);
    });
    if (incompleto) {
      setError(`Elige al menos un modelo y un color de ${incompleto.nombre.toLowerCase()}, o quita «Lleva ${incompleto.nombre.toLowerCase()}».`);
      return false;
    }
    const sinColores = paso === 1 && opcionesMaterial.find((material) =>
      seleccion.materiales.includes(material.key) && (seleccion.coloresPorMaterial[material.key] || []).length === 0);
    if (sinColores) {
      setError(`Agrega al menos un color a ${sinColores.nombre} (márcalos y da Guardar), o quita ${sinColores.nombre} de los materiales.`);
      return false;
    }
    if (paso === 1 && aCrear.length === 0) {
      setError("Elige al menos un nivel/tamaño, un material y un color que formen un producto nuevo.");
      return false;
    }
    return true;
  };

  const siguiente = () => {
    setError("");
    if (!validarPaso()) return;
    setPaso((prev) => Math.min(prev + 1, PASOS.length - 1));
  };

  const anterior = () => {
    setError("");
    setPaso((prev) => Math.max(prev - 1, 0));
  };

  const guardar = async () => {
    if (guardando) return;
    setError("");
    try {
      setGuardando(true);
      const solicitud = construirSolicitud({ modo, modelo: modelo || {}, modeloNuevo, combinaciones, borradores });
      const resultado = await crearProductoCompleto(solicitud);
      const destino = resultado?.modelo?.id || modelo?.id;
      const total = resultado?.productos?.length ?? aCrear.length;
      const fallidas = await subirImagenesCreadas({ imagenes, modeloId: destino, productos: resultado?.productos || [] })
        + await subirFotosVersiones({
          fotos: fotosColorMaterial,
          combinaciones,
          productos: resultado?.productos || [],
          colores: opcionesColor
        });
      const avisoImagenes = fallidas > 0
        ? ` ${fallidas === 1 ? "Una imagen no se pudo subir" : `${fallidas} imágenes no se pudieron subir`}; cárgalas desde el producto.`
        : "";
      navigate(destino ? `/modelos/${destino}` : "/productos", {
        state: {
          mensaje: `Se ${total === 1 ? "creó 1 producto" : `crearon ${total} productos`}. Completa lo que falta para poder cotizarlos.${avisoImagenes}`
        }
      });
    } catch (err) {
      setError(err?.message || "No se pudieron crear los productos.");
    } finally {
      setGuardando(false);
    }
  };

  const agregarBorrador = (seccion, borrador) => {
    setBorradores((prev) => ({
      ...prev,
      [seccion]: [...prev[seccion].filter((item) => item.ref !== borrador.ref), borrador]
    }));
  };

  const guardarBorrador = (borrador) => {
    if (modal === "familia") {
      agregarBorrador("familias", borrador);
      setModeloNuevo((prev) => ({ ...prev, clasificacion: valorClasificacion(borrador.ref) }));
    } else {
      const [tipoModal, tipoComplementoId] = modal.split(":");
      if (tipoComplementoId) {
        // Complemento nuevo de un tipo, o color nuevo que se marca en ese complemento (el color va al catálogo general).
        const esModelo = tipoModal === "complemento";
        agregarBorrador(esModelo ? "complementos" : "colores", esModelo ? { ...borrador, tipoId: tipoComplementoId } : borrador);
        const campo = esModelo ? "modelos" : "colores";
        setSeleccion((prev) => {
          const grupo = prev.complementos[tipoComplementoId] || GRUPO_VACIO;
          return {
            ...prev,
            complementos: { ...prev.complementos, [tipoComplementoId]: { ...grupo, activo: true, [campo]: [...grupo[campo], borrador.ref] } }
          };
        });
      } else {
        const seccion = { categoria: "categorias", material: "materiales", color: "colores" }[modal];
        agregarBorrador(seccion, borrador);
        if (seccion === "colores") {
          if (materialParaColor) alternarVariante(borrador.ref, materialParaColor, true);
          setMaterialParaColor("");
        } else {
          setSeleccion((prev) => ({ ...prev, [seccion]: [...prev[seccion], borrador.ref] }));
        }
      }
    }
    setModal("");
    setLineaParaFamilia("");
  };

  // Pone o quita el color en un material del producto (BLANCO en los productos de FORMAICA).
  const alternarVariante = (colorKey, materialKey, forzar = false) => setSeleccion((prev) => {
    const actuales = prev.coloresPorMaterial[materialKey] || [];
    const quitar = !forzar && actuales.includes(colorKey);
    return {
      ...prev,
      coloresPorMaterial: {
        ...prev.coloresPorMaterial,
        [materialKey]: quitar ? actuales.filter((key) => key !== colorKey) : [...new Set([...actuales, colorKey])]
      }
    };
  });

  // Deja exactamente esos colores en el material (lo que se guarda en el selector «Colores para X»).
  // versiones: { colorKey: "Nombre" } — versión de cada color; vacío, color sólido.
  const fijarColores = (materialKey, claves, versiones = {}) => setSeleccion((prev) => {
    const versionColor = Object.fromEntries(Object.entries(prev.versionColor || {})
      .filter(([clave]) => !clave.startsWith(`${materialKey}|`)));
    Object.entries(versiones).forEach(([colorKey, nombre]) => {
      if (nombre) versionColor[`${materialKey}|${colorKey}`] = nombre;
    });
    return { ...prev, versionColor, coloresPorMaterial: { ...prev.coloresPorMaterial, [materialKey]: claves } };
  });

  // Versión nueva de un color (nombre libre + foto) desde el selector; se sube al crear los productos.
  // Una con el mismo nombre (sin distinguir mayúsculas) reemplaza la foto.
  const agregarFotoColor = (colorKey, nombre, archivo) => setFotosColorMaterial((prev) => {
    const prefijo = `${colorKey}|`;
    const sinRepetida = Object.fromEntries(Object.entries(prev).filter(([clave]) =>
      !(clave.startsWith(prefijo) && claveVersion(clave.slice(prefijo.length)) === claveVersion(nombre))));
    return { ...sinRepetida, [claveFotoVersion({ key: colorKey }, nombre)]: archivo };
  });

  // Qué versión del color lleva ese material del producto; vacío, color sólido.
  const elegirVersion = (colorKey, materialKey, nombre) => setSeleccion((prev) => {
    const versionColor = { ...(prev.versionColor || {}) };
    const clave = `${materialKey}|${colorKey}`;
    if (!nombre) delete versionColor[clave];
    else versionColor[clave] = nombre;
    const actuales = prev.coloresPorMaterial[materialKey] || [];
    return {
      ...prev,
      versionColor,
      coloresPorMaterial: { ...prev.coloresPorMaterial, [materialKey]: [...new Set([...actuales, colorKey])] }
    };
  });

  // Color nuevo (hex y versiones con foto) desde el asistente. En el material donde se pidió lleva
  // la versión con el nombre de ese material o, si tiene una sola, esa; si no, color sólido.
  const guardarColorNuevo = ({ borrador, fotos = {}, enMateriales = [] }) => {
    agregarBorrador("colores", borrador);
    setFotosColorMaterial((prev) => ({
      ...prev,
      ...Object.fromEntries(Object.entries(fotos).map(([nombre, archivo]) => [claveFotoVersion({ key: borrador.ref }, nombre), archivo]))
    }));
    const nombres = Object.keys(fotos);
    enMateriales.forEach((materialKey) => {
      alternarVariante(borrador.ref, materialKey, true);
      const material = opcionesMaterial.find((item) => item.key === materialKey);
      const version = nombres.find((nombre) => claveVersion(nombre) === claveVersion(material?.nombre))
        || (nombres.length === 1 ? nombres[0] : "");
      if (version) elegirVersion(borrador.ref, materialKey, version);
    });
    cerrarModal();
  };

  const cerrarModal = () => {
    setModal("");
    setMaterialParaColor("");
    setModalLinea(false);
    setLineaParaFamilia("");
  };

  const guardarLineaBorrador = (borrador) => {
    agregarBorrador("lineas", borrador);
    setLineaParaFamilia(borrador.ref);
    setModalLinea(false);
  };

  const catalogosNuevos = useMemo(() => {
    const usados = (campo) => new Set(aCrear.map((combinacion) => combinacion[campo]?.key).filter(Boolean));
    const nombres = [];
    if (modo === "nuevo") {
      const { familiaId } = leerClasificacion(modeloNuevo.clasificacion);
      const familiasNuevas = borradores.familias.filter((item) => item.ref === familiaId);
      borradores.lineas
        .filter((linea) => familiasNuevas.some((familia) => familia.lineaRef === linea.ref))
        .forEach((item) => nombres.push(`línea ${item.nombre}`));
      borradores.familias.filter((item) => item.ref === familiaId).forEach((item) => nombres.push(`familia ${item.nombre}`));
    }
    const categorias = usados("categoria");
    const materiales = new Set(usados("material"));
    const deComplementos = aCrear.flatMap((combinacion) => combinacion.complementos || []);
    const colores = new Set([...usados("color"), ...deComplementos.map((item) => item.color.key)]);
    const complementos = new Set(deComplementos.map((item) => item.modelo.key));
    borradores.categorias.filter((item) => categorias.has(item.ref)).forEach((item) => nombres.push(`nivel/tamaño ${item.nombre}`));
    borradores.materiales.filter((item) => materiales.has(item.ref)).forEach((item) => nombres.push(`material ${item.nombre}`));
    borradores.colores.filter((item) => colores.has(item.ref)).forEach((item) => nombres.push(`color ${item.nombre}`));
    borradores.complementos.filter((item) => complementos.has(item.ref)).forEach((item) => nombres.push(`complemento ${item.nombre}`));
    // Versiones nuevas de colores (foto con nombre) que se suben al crear.
    Object.keys(fotosColorMaterial).forEach((clave) => {
      const separador = clave.indexOf("|");
      const color = opcionesColor.find((item) => item.key === clave.slice(0, separador));
      if (color) nombres.push(`foto ${clave.slice(separador + 1)} de ${color.nombre}`);
    });
    return nombres;
  }, [aCrear, borradores, modo, modeloNuevo.clasificacion, fotosColorMaterial, opcionesColor]);

  const propsModal = (() => {
    const [tipoModal] = modal.split(":");
    switch (tipoModal) {
      case "familia":
        return {
          lineas: [...catalogos.lineas, ...borradores.lineas],
          existingItems: [...catalogos.familias, ...borradores.familias],
          forcedLineaId: lineaParaFamilia,
          onCreateLinea: () => setModalLinea(true)
        };
      case "categoria":
        return { existingItems: opcionesCategoria };
      case "material":
        return { existingItems: opcionesMaterial };
      case "color":
      case "colorComplemento":
        return { existingItems: opcionesColor };
      case "complemento":
        // El código del complemento es único entre todos los tipos.
        return { existingItems: tiposComplemento.flatMap((tipo) => tipo.opciones) };
      default:
        return {};
    }
  })();

  if (cargando) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status"><span className="visually-hidden">Cargando...</span></div>
        <p className="mt-2 mb-0">Preparando el asistente...</p>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: "1100px" }}>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="m-0">Nuevo producto</h3>
        <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)} disabled={guardando}>
          Cancelar
        </button>
      </div>

      <ol className="nav nav-pills nav-justified mb-4 gap-2" aria-label="Pasos">
        {PASOS.map((nombre, index) => (
          <li key={nombre} className="nav-item">
            <span
              className={`nav-link ${index === paso ? "active" : index < paso ? "text-success" : "text-muted"}`}
              aria-current={index === paso ? "step" : undefined}
            >
              {index < paso ? <i className="bi bi-check-circle me-2"></i> : <span className="me-2">{index + 1}.</span>}
              {nombre}
            </span>
          </li>
        ))}
      </ol>

      <div className="card shadow-sm">
        <div className="card-body p-4">
          {paso === 0 && (
            <PasoModelo
              modo={modo}
              onCambiarModo={cambiarModo}
              modeloNuevo={modeloNuevo}
              onCambiarModeloNuevo={(cambios) => setModeloNuevo((prev) => ({ ...prev, ...cambios }))}
              opcionesClasificacion={opcionesClasificacion}
              modelos={catalogos.modelos}
              modeloId={modeloId}
              onElegirModelo={setModeloId}
              cargandoModelo={cargandoModelo}
              errores={errores}
              onNuevaFamilia={() => {
                // Lista al día para que el aviso de duplicados y el código propuesto sean correctos.
                recargarFamilias();
                setModal("familia");
              }}
            />
          )}
          {paso === 1 && (
            <PasoVariantes
              opcionesCategoria={opcionesCategoria}
              opcionesMaterial={opcionesMaterial}
              opcionesColor={opcionesColor}
              tiposComplemento={tiposComplemento}
              grupoComplemento={grupoDe}
              onCambiarComplemento={(tipoId, cambios) => setSeleccion((prev) => ({
                ...prev,
                complementos: { ...prev.complementos, [tipoId]: { ...(prev.complementos[tipoId] || GRUPO_VACIO), ...cambios } }
              }))}
              seleccion={seleccion}
              onCambiarSeleccion={(cambios) => setSeleccion((prev) => ({ ...prev, ...cambios }))}
              combinaciones={combinaciones}
              excluidas={excluidas}
              onAlternarCombinacion={alternarCombinacion}
              onNuevo={setModal}
              coloresPorMaterial={seleccion.coloresPorMaterial}
              onNuevoColorEn={(materialKey) => { setMaterialParaColor(materialKey); setModal("color"); }}
              onAlternarVariante={alternarVariante}
              onFijarColores={fijarColores}
              onAgregarFoto={agregarFotoColor}
              onElegirVersion={elegirVersion}
              versionColor={seleccion.versionColor}
              previasFotos={previasFotos}
              modeloExistente={modo === "existente"}
            />
          )}
          {paso === PASO_IMAGENES && (
            <>
              <p className="text-muted">
                Opcional: puedes cargar las fotos ahora o después desde cada producto.
              </p>
              <ImagenesStep
                data={{ variantes: variantesImagenes, imagenes }}
                onUpdate={(_seccion, valor) => setImagenes(valor)}
              />
            </>
          )}
          {paso === PASO_REVISAR && (
            <PasoRevisar
              modeloNombre={modeloNombre}
              rutaModelo={rutaModelo}
              esModeloNuevo={modo === "nuevo"}
              aCrear={aCrear}
              catalogosNuevos={catalogosNuevos}
              totalImagenes={totalImagenes}
            />
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger mt-3 mb-0" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mt-4">
        <div>
          {paso > 0 && (
            <button type="button" className="btn btn-light" onClick={anterior} disabled={guardando}>
              <i className="bi bi-arrow-left me-2"></i>Anterior
            </button>
          )}
        </div>
        <div className="d-flex align-items-center gap-3">
          {paso === 1 && <span className="text-muted small">{aCrear.length} por crear</span>}
          {paso === PASO_IMAGENES && totalImagenes === 0 && <span className="text-muted small">Puedes saltar este paso</span>}
          {paso < PASOS.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={siguiente}>
              Siguiente<i className="bi bi-arrow-right ms-2"></i>
            </button>
          ) : (
            <button type="button" className="btn btn-success" onClick={guardar} disabled={guardando || aCrear.length === 0}>
              {guardando ? "Creando..." : `Crear ${aCrear.length} ${aCrear.length === 1 ? "producto" : "productos"}`}
            </button>
          )}
        </div>
      </div>

      <NuevoColorModal
        show={modal === "color"}
        colores={opcionesColor}
        materiales={opcionesMaterial}
        materialesDelProducto={seleccion.materiales}
        materialInicial={materialParaColor}
        onClose={cerrarModal}
        onSave={guardarColorNuevo}
      />
      <SimpleDraftModal
        show={Boolean(modal) && modal !== "color"}
        tipo={{ complemento: "complemento", colorComplemento: "color" }[modal.split(":")[0]] || modal || "material"}
        onClose={cerrarModal}
        onSave={guardarBorrador}
        {...propsModal}
      />
      <SimpleDraftModal
        show={modal === "familia" && modalLinea}
        tipo="linea"
        depth={1}
        existingItems={[...catalogos.lineas, ...borradores.lineas]}
        onClose={() => setModalLinea(false)}
        onSave={guardarLineaBorrador}
      />
    </div>
  );
}
