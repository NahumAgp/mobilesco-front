import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ClipboardCopy, ClipboardPaste, Copy, Layers, Pencil, Plus, Printer, RotateCcw, Save, Trash2 } from "lucide-react";
import {
  actualizarInsumoDeProducto,
  actualizarOperacionDeProducto,
  agregarInsumoAProducto,
  agregarOperacionesMasivo,
  aplicarInsumosAVariantes,
  aplicarOperacionesAVariantes,
  eliminarInsumoDeProducto,
  eliminarOperacionDeProducto,
  obtenerEstructuraCostos,
  obtenerProductoPorId,
  obtenerProductosPorModelo,
  reordenarOperaciones,
} from "../../services/productos.js";
import { actualizarCostoCotizacionInsumo, obtenerInsumosActivos } from "../../../insumos/services/insumos.js";
import InsumoForm from "../../../insumos/pages/InsumoForm.jsx";
import ConjuntosDialog from "../../../insumos/components/ConjuntosDialog.jsx";
import { conjuntoComoInsumo } from "../../../insumos/services/conjuntos.js";
import { puedeGestionarCatalogoInsumos, puedeGestionarCostosInsumos } from "../../../insumos/utils/costosPermisos.js";
import OperacionModal from "../../../operaciones/pages/OperacionModal.jsx";
import { EXPLICACION_COSTO_COTIZACION, EXPLICACION_COSTO_MANUAL } from "../../../insumos/utils/costosAlertas.js";
import ComplementoDesglose from "../../../insumos/components/ComplementoDesglose.jsx";
import { obtenerOperacionesActivas } from "../../../operaciones/services/operaciones.js";
import { obtenerTiposInsumo } from "../../../insumos/services/tiposInsumo.js";
import { obtenerConfiguracionSistema } from "../../../configuracion/services/configuracionSistema.js";
import { getUser, hasPermission } from "../../../auth/services/authService";
import SearchableSelect from "../../../../components/ui/SearchableSelect.jsx";
import {
  agruparVariantes,
  calcularHoja,
  cambiosPendientes,
  filasDesdeEstructura,
  mapaTiposInsumo,
  moverOperacion,
  normalizarProducto,
  validarFilas,
} from "../../utils/hojaCostos.js";
import { imprimirPdfHojaCostos } from "../../utils/hojaCostosPdf.js";
import {
  crearCopia,
  describirCopia,
  EVENTO_PORTAPAPELES,
  guardarPortapapeles,
  leerPortapapeles,
  limpiarPortapapeles,
  variantesMismoMaterial,
} from "../../utils/portapapelesCostos.js";
import CopiarVariantesModal from "./CopiarVariantesModal.jsx";
import PegarEstructuraModal from "./PegarEstructuraModal.jsx";
import "./HojaCostosPage.css";
import { fondoColor } from "../../../../utils/fondoColor.js";

const VACIO = { insumos: [], operaciones: [] };
const CLAVE_FIRMAS = "hojaCostos.firmas";

const moneda = (v) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 2 }).format(Number(v || 0));
const numero = (v, max = 3) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: max }).format(Number(v || 0));
const listaDe = (respuesta) => (Array.isArray(respuesta) ? respuesta : respuesta?.content || []);

function leerFirmas() {
  try {
    return { elaboro: "", autorizo: "", ...JSON.parse(localStorage.getItem(CLAVE_FIRMAS) || "{}") };
  } catch {
    return { elaboro: "", autorizo: "" };
  }
}

function SelectorVariantes({ producto, variantes, onCambiar }) {
  const grupos = useMemo(() => agruparVariantes(variantes), [variantes]);
  if (variantes.length <= 1) return null;
  return (
    <div className="hc-variantes" aria-label="Variantes del modelo">
      {grupos.map((grupo) => (
        <div key={grupo.nombre} className="hc-variantes-grupo">
          <span className="hc-variantes-titulo">{grupo.nombre}</span>
          <div className="hc-variantes-chips">
            {grupo.variantes.map((v) => {
              const activa = String(v.id) === String(producto.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`hc-chip ${activa ? "is-active" : ""} ${v.activo === false ? "is-inactiva" : ""}`}
                  aria-pressed={activa}
                  title={`${v.sku}${v.activo === false ? " (inactiva)" : ""}`}
                  onClick={() => !activa && onCambiar(v.id)}
                >
                  <span className="hc-color-punto" style={fondoColor({ hex: v.colorHex, urlImagen: v.colorImagen }, "#ccc")} />
                  {v.colorNombre || v.sku}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Resumen({ hoja }) {
  const filas = [
    ["Mano de obra", moneda(hoja.manoObra)],
    ...(hoja.manoObraComplementos > 0 ? [["  · dentro de complementos", `${moneda(hoja.manoObraComplementos)} · ${numero(hoja.minutosComplementos, 2)} min`]] : []),
    ["Materia prima", moneda(hoja.materiaPrima)],
    ["Costo primo", moneda(hoja.costoPrimo), "fuerte"],
    ["Indirectos por minuto (factor)", moneda(hoja.tasaCifMinuto)],
    ["Minutos de elaboración", numero(hoja.minutos, 2)],
    ["Costos indirectos", moneda(hoja.indirectos)],
    ["Costo de fabricación", moneda(hoja.costoFabricacion), "total"],
  ];
  return (
    <table className="hc-resumen">
      <tbody>
        {filas.map(([etiqueta, valor, tono]) => (
          <tr key={etiqueta} className={tono ? `is-${tono}` : ""}>
            <th scope="row">{etiqueta}</th>
            <td>{valor}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CampoNumero({ value, onChange, disabled, step = "any", min = 0, ariaLabel, entero = false }) {
  return (
    <input
      type="number"
      className="form-control form-control-sm hc-input"
      inputMode={entero ? "numeric" : "decimal"}
      value={value}
      min={min}
      step={entero ? 1 : step}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function ImprimirModal({ onClose, onImprimir }) {
  const [firmas, setFirmas] = useState(leerFirmas);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState("");
  const imprimir = async () => {
    try {
      setGenerando(true);
      setError("");
      localStorage.setItem(CLAVE_FIRMAS, JSON.stringify(firmas));
      await onImprimir(firmas);
      onClose();
    } catch (e) {
      setError(e.message || "No fue posible generar la hoja.");
    } finally {
      setGenerando(false);
    }
  };
  return (
    <div className="hc-modal-backdrop" onClick={onClose}>
      <div className="hc-modal hc-modal-chico" role="dialog" aria-modal="true" aria-labelledby="hc-imprimir-titulo" onClick={(e) => e.stopPropagation()}>
        <h4 id="hc-imprimir-titulo"><Printer size={19} /> Imprimir hoja de costos</h4>
        <p className="text-muted small">Se imprime lo guardado de esta variante. Los nombres se recuerdan para la próxima vez.</p>
        <label className="form-label" htmlFor="hc-elaboro">Elaboró</label>
        <input id="hc-elaboro" className="form-control mb-3" maxLength={60} value={firmas.elaboro} onChange={(e) => setFirmas({ ...firmas, elaboro: e.target.value })} />
        <label className="form-label" htmlFor="hc-autorizo">Autorizó</label>
        <input id="hc-autorizo" className="form-control" maxLength={60} value={firmas.autorizo} onChange={(e) => setFirmas({ ...firmas, autorizo: e.target.value })} />
        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
        <div className="d-flex justify-content-end gap-2 mt-4">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn hc-btn-primario" disabled={generando} onClick={imprimir}>
            <Printer size={16} /> {generando ? "Generando…" : "Abrir PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HojaCostosPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const puedeEditar = hasPermission(getUser(), "ACTION_PRODUCTS_BOM");
  const puedeCrearInsumo = puedeGestionarCatalogoInsumos(getUser());
  const puedeCrearOperacion = hasPermission(getUser(), "ACTION_OPERATIONS_CREATE");
  const puedeEditarCosto = puedeGestionarCostosInsumos(getUser());
  const puedeVerComplementos = hasPermission(getUser(), "VIEW_INPUT_SETS");
  const puedeCrearComplemento = hasPermission(getUser(), "ACTION_INPUT_SETS_CREATE");
  const puedeEditarComplemento = hasPermission(getUser(), "ACTION_INPUT_SETS_EDIT");

  const [producto, setProducto] = useState(null);
  const [variantes, setVariantes] = useState([]);
  const [estructura, setEstructura] = useState(null);
  const [original, setOriginal] = useState(VACIO);
  const [filas, setFilas] = useState(VACIO);
  const [config, setConfig] = useState(null);
  const [nombresTipo, setNombresTipo] = useState({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [modal, setModal] = useState(null);
  const [catalogoInsumos, setCatalogoInsumos] = useState(null);
  const [catalogoOperaciones, setCatalogoOperaciones] = useState(null);
  const [nuevoInsumo, setNuevoInsumo] = useState({ insumoId: "", cantidad: "1" });
  const [nuevaOperacion, setNuevaOperacion] = useState({ operacionId: "", cantidad: "1" });
  const [agregando, setAgregando] = useState(null);
  const [editandoCosto, setEditandoCosto] = useState(null);
  const [portapapeles, setPortapapeles] = useState(() => leerPortapapeles());
  const [menuCopiar, setMenuCopiar] = useState(false);

  useEffect(() => {
    const refrescar = () => setPortapapeles(leerPortapapeles());
    window.addEventListener(EVENTO_PORTAPAPELES, refrescar);
    window.addEventListener("storage", refrescar);
    return () => {
      window.removeEventListener(EVENTO_PORTAPAPELES, refrescar);
      window.removeEventListener("storage", refrescar);
    };
  }, []);

  const cargarEstructura = useCallback(async () => {
    const data = await obtenerEstructuraCostos(id);
    const filasNuevas = filasDesdeEstructura(data);
    setEstructura(data);
    setOriginal(filasNuevas);
    setFilas(filasNuevas);
  }, [id]);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError("");
    setMensaje("");
    setErrorAccion("");
    (async () => {
      try {
        const prod = normalizarProducto(await obtenerProductoPorId(id));
        if (!vigente) return;
        setProducto(prod);
        const [lista] = await Promise.all([
          prod?.modeloId ? obtenerProductosPorModelo(prod.modeloId).catch(() => [prod]) : Promise.resolve([prod]),
          cargarEstructura(),
        ]);
        const otras = listaDe(lista).map(normalizarProducto);
        if (vigente) setVariantes(otras.length ? otras : [prod]);
      } catch (e) {
        if (vigente) setError(e.message || "No fue posible cargar la hoja de costos.");
      } finally {
        if (vigente) setCargando(false);
      }
    })();
    return () => { vigente = false; };
  }, [id, cargarEstructura]);

  useEffect(() => {
    obtenerConfiguracionSistema().then(setConfig).catch(() => setConfig(null));
    obtenerTiposInsumo({ size: 500 })
      .then((r) => setNombresTipo(mapaTiposInsumo(listaDe(r))))
      .catch(() => setNombresTipo({}));
  }, []);

  const hoja = useMemo(() => calcularHoja(filas, estructura?.tasaCifMinuto, nombresTipo), [filas, estructura?.tasaCifMinuto, nombresTipo]);
  const cambios = useMemo(() => cambiosPendientes(original, filas), [original, filas]);

  useEffect(() => {
    if (!cambios.hayCambios) return undefined;
    const avisar = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [cambios.hayCambios]);

  const confirmarSalir = () => !cambios.hayCambios || window.confirm("Tienes cambios sin guardar en esta variante. ¿Quieres descartarlos?");
  const cambiarVariante = (otroId) => { if (confirmarSalir()) navigate(`/productos/${otroId}/hoja-costos`); };

  const editarInsumo = (insumoId, campo, valor) => setFilas((actual) => ({
    ...actual,
    insumos: actual.insumos.map((f) => (f.insumoId === insumoId ? { ...f, [campo]: valor } : f)),
  }));
  const editarOperacion = (operacionId, valor) => setFilas((actual) => ({
    ...actual,
    operaciones: actual.operaciones.map((f) => (f.operacionId === operacionId ? { ...f, cantidad: valor } : f)),
  }));
  const mover = (operacionId, direccion) => setFilas((actual) => ({
    ...actual,
    operaciones: moverOperacion(actual.operaciones, operacionId, direccion),
  }));

  const notificar = () => window.dispatchEvent(new CustomEvent("producto-costos-actualizados", { detail: { productoId: id } }));

  const mismoMaterial = useMemo(() => variantesMismoMaterial(producto, variantes), [producto, variantes]);

  /** Copia a las variantes del mismo material solo los renglones que cambiaron (no agrega renglones). */
  const aplicarCambiosAMismoMaterial = async () => {
    const productosDestinoIds = mismoMaterial.map((v) => v.id);
    const insumos = cambios.insumos.map((f) => ({ insumoId: f.insumoId, cantidad: Number(f.cantidad), desperdicioPorcentaje: Number(f.desperdicio || 0) }));
    const operacionesCambiadas = cambios.orden ? filas.operaciones : cambios.operaciones;
    const operaciones = operacionesCambiadas.map((f) => ({
      operacionId: f.operacionId,
      cantidad: Number(f.cantidad),
      orden: filas.operaciones.findIndex((op) => op.operacionId === f.operacionId) + 1,
    }));
    let omitidos = 0;
    if (insumos.length) omitidos += (await aplicarInsumosAVariantes(id, { productosDestinoIds, insumos })).renglonesOmitidos || 0;
    if (operaciones.length) omitidos += (await aplicarOperacionesAVariantes(id, { productosDestinoIds, operaciones })).renglonesOmitidos || 0;
    const total = productosDestinoIds.length;
    return ` También se aplicaron a ${total} variante${total === 1 ? "" : "s"} de ${producto?.materialNombre || "este material"}.`
      + (omitidos ? ` ${omitidos} renglón(es) no se aplicaron porque esa variante no los tiene.` : "");
  };

  const guardar = async (aplicarAVariantes = false) => {
    const errorValidacion = validarFilas(filas);
    if (errorValidacion) { setErrorAccion(errorValidacion); return; }
    try {
      setGuardando(true);
      setErrorAccion("");
      setMensaje("");
      await Promise.all([
        ...cambios.insumos.map((f) => actualizarInsumoDeProducto(id, f.insumoId, {
          insumoId: f.insumoId,
          cantidad: Number(f.cantidad),
          desperdicioPorcentaje: Number(f.desperdicio || 0),
          observaciones: f.observaciones,
        })),
        ...cambios.operaciones.map((f) => actualizarOperacionDeProducto(id, f.operacionId, {
          operacionId: f.operacionId,
          cantidad: Number(f.cantidad),
          orden: filas.operaciones.findIndex((op) => op.operacionId === f.operacionId) + 1,
          observaciones: f.observaciones,
        })),
      ]);
      if (cambios.orden) await reordenarOperaciones(id, filas.operaciones.map((f) => f.operacionId));
      let extra = "";
      if (aplicarAVariantes && mismoMaterial.length) {
        try {
          extra = await aplicarCambiosAMismoMaterial();
        } catch (e) {
          extra = ` Pero no se pudieron aplicar a las variantes: ${e.message || "error desconocido"}.`;
        }
      }
      await cargarEstructura();
      notificar();
      setMensaje(`Cambios guardados.${extra}`);
    } catch (e) {
      setErrorAccion(e.message || "No fue posible guardar los cambios.");
    } finally {
      setGuardando(false);
    }
  };

  const conBloqueo = async (accion, exito) => {
    if (cambios.hayCambios) { setErrorAccion("Guarda o descarta los cambios antes de agregar o quitar renglones."); return; }
    try {
      setGuardando(true);
      setErrorAccion("");
      setMensaje("");
      await accion();
      await cargarEstructura();
      notificar();
      setMensaje(exito);
    } catch (e) {
      setErrorAccion(e.message || "No fue posible completar la acción.");
    } finally {
      setGuardando(false);
    }
  };

  const quitarInsumo = (f) => {
    if (!window.confirm(`¿Quitar ${f.nombre} de ${producto?.sku}?`)) return;
    conBloqueo(() => eliminarInsumoDeProducto(id, f.insumoId), `${f.nombre} quitado.`);
  };
  const quitarOperacion = (f) => {
    if (!window.confirm(`¿Quitar la operación ${f.nombre} de ${producto?.sku}?`)) return;
    conBloqueo(() => eliminarOperacionDeProducto(id, f.operacionId), `${f.nombre} quitada.`);
  };

  const abrirAgregar = async (tipo) => {
    setAgregando(tipo);
    try {
      if (tipo === "insumo" && !catalogoInsumos) setCatalogoInsumos(listaDe(await obtenerInsumosActivos()));
      if (tipo === "operacion" && !catalogoOperaciones) setCatalogoOperaciones(listaDe(await obtenerOperacionesActivas()));
    } catch (e) {
      setErrorAccion(e.message || "No fue posible cargar el catálogo.");
    }
  };

  const agregarInsumo = () => {
    const cantidad = Number(nuevoInsumo.cantidad);
    if (!nuevoInsumo.insumoId || !(cantidad > 0)) { setErrorAccion("Elige un insumo y una cantidad mayor a 0."); return; }
    conBloqueo(async () => {
      await agregarInsumoAProducto(id, { insumoId: Number(nuevoInsumo.insumoId), cantidad, desperdicioPorcentaje: 0 });
      setNuevoInsumo({ insumoId: "", cantidad: "1" });
      setAgregando(null);
    }, "Insumo agregado.");
  };
  const agregarOperacion = () => {
    const cantidad = Number(nuevaOperacion.cantidad);
    if (!nuevaOperacion.operacionId || !Number.isInteger(cantidad) || cantidad < 1) {
      setErrorAccion("Elige una operación y una cantidad entera mayor a 0.");
      return;
    }
    conBloqueo(async () => {
      await agregarOperacionesMasivo(id, [{ operacionId: Number(nuevaOperacion.operacionId), cantidad, orden: filas.operaciones.length + 1 }]);
      setNuevaOperacion({ operacionId: "", cantidad: "1" });
      setAgregando(null);
    }, "Operación agregada.");
  };

  // El costo es del insumo: se guarda al momento y solo se actualiza el precio en pantalla,
  // sin tocar cantidades o desperdicios que aún no se guardan.
  const guardarCosto = async () => {
    const costo = Number(editandoCosto?.valor);
    if (!(costo > 0)) { setErrorAccion("Escribe un costo mayor a 0."); return; }
    const { insumoId, nombre } = editandoCosto;
    try {
      setGuardando(true);
      setErrorAccion("");
      setMensaje("");
      await actualizarCostoCotizacionInsumo(insumoId, costo);
      const aplicar = (lista) => lista.map((f) => (
        String(f.insumoId) === String(insumoId) ? { ...f, costo: String(costo), costoOriginal: costo } : f
      ));
      setFilas((prev) => ({ ...prev, insumos: aplicar(prev.insumos) }));
      setOriginal((prev) => ({ ...prev, insumos: aplicar(prev.insumos) }));
      setEditandoCosto(null);
      notificar();
      setMensaje(`Costo de ${nombre} guardado como última compra. Aplica en todos los productos que lo usan.`);
    } catch (e) {
      setErrorAccion(e.message || "No fue posible guardar el costo.");
    } finally {
      setGuardando(false);
    }
  };

  const insumoCreado = (creado) => {
    setModal(null);
    if (!creado?.id) return;
    setCatalogoInsumos((prev) => [creado, ...(prev || []).filter((i) => String(i.id) !== String(creado.id))]);
    setNuevoInsumo((prev) => ({ ...prev, insumoId: String(creado.id) }));
    setErrorAccion("");
    setMensaje(`Insumo ${creado.nombre} creado. Captura la cantidad y presiona «Agregar».`);
  };
  // Un complemento guardado se refleja en el catálogo; al asignarlo queda seleccionado para «Agregar».
  const complementoGuardado = (saved) => {
    if (!saved?.id) return;
    const item = conjuntoComoInsumo(saved);
    setCatalogoInsumos((prev) => [item, ...(prev || []).filter((i) => String(i.id) !== String(saved.id))]);
  };
  const complementoAsignado = (saved) => {
    setModal(null);
    if (!saved?.id) return;
    complementoGuardado(saved);
    setNuevoInsumo((prev) => ({ ...prev, insumoId: String(saved.id) }));
    setErrorAccion("");
    setMensaje(`Complemento ${saved.nombre} seleccionado. Captura la cantidad y presiona «Agregar».`);
  };

  const operacionCreada = (creada) => {
    setModal(null);
    if (!creada?.id) return;
    setCatalogoOperaciones((prev) => [creada, ...(prev || []).filter((o) => String(o.id) !== String(creada.id))]);
    setNuevaOperacion((prev) => ({ ...prev, operacionId: String(creada.id) }));
    setErrorAccion("");
    setMensaje(`Operación ${creada.nombre} creada. Captura la cantidad y presiona «Agregar».`);
  };

  const insumosDisponibles = useMemo(() => {
    const usados = new Set(filas.insumos.map((f) => String(f.insumoId)));
    return (catalogoInsumos || []).filter((i) => !usados.has(String(i.id)));
  }, [catalogoInsumos, filas.insumos]);
  const operacionesDisponibles = useMemo(() => {
    const usadas = new Set(filas.operaciones.map((f) => String(f.operacionId)));
    return (catalogoOperaciones || []).filter((o) => !usadas.has(String(o.id)));
  }, [catalogoOperaciones, filas.operaciones]);

  const copiar = (tipo) => {
    const copia = crearCopia(producto, original, tipo);
    setMenuCopiar(false);
    if (!copia.insumos.length && !copia.operaciones.length) { setErrorAccion("No hay renglones guardados para copiar."); return; }
    guardarPortapapeles(copia);
    setErrorAccion("");
    setMensaje(`Copiado: ${describirCopia(copia)} de ${producto?.sku}. Abre la hoja de costos de otro producto y usa «Pegar».`);
  };
  const puedePegar = puedeEditar && portapapeles && String(portapapeles.origen?.id) !== String(id);

  const imprimir = (firmas) => imprimirPdfHojaCostos({
    producto,
    hoja: calcularHoja(original, estructura?.tasaCifMinuto, nombresTipo),
    config,
    ...firmas,
  });

  if (cargando && !producto) {
    return <div className="hc-page"><div className="hc-card text-muted">Cargando hoja de costos…</div></div>;
  }
  if (error) {
    return (
      <div className="hc-page">
        <div className="alert alert-danger">{error}</div>
        <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Volver</button>
      </div>
    );
  }

  const bloqueado = !puedeEditar || guardando;

  return (
    <div className="hc-page">
      <header className="hc-encabezado">
        <div>
          <button type="button" className="btn btn-link hc-volver" onClick={() => confirmarSalir() && navigate(-1)}>
            <ArrowLeft size={16} /> Volver
          </button>
          <div className="hc-eyebrow">Hoja de costos</div>
          <h1 className="hc-titulo">{producto?.nombre}</h1>
          <div className="hc-subtitulo">
            <span className="hc-sku">{producto?.sku}</span>
            {producto?.modeloNombre && <span>Modelo {producto.modeloNombre}</span>}
            {producto?.activo === false && <span className="badge text-bg-secondary">Inactivo</span>}
          </div>
        </div>
        <div className="hc-acciones">
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(`/productos/${id}`)}>Ficha del producto</button>
          <div className="hc-menu-contenedor">
            <button type="button" className="btn btn-outline-secondary" aria-haspopup="menu" aria-expanded={menuCopiar}
              disabled={cambios.hayCambios} title={cambios.hayCambios ? "Guarda los cambios antes de copiar" : "Copiar para pegar en otro producto"}
              onClick={() => setMenuCopiar((v) => !v)}>
              <ClipboardCopy size={16} /> Copiar <ChevronDown size={14} />
            </button>
            {menuCopiar && (
              <div className="hc-menu" role="menu" onMouseLeave={() => setMenuCopiar(false)}>
                <button type="button" role="menuitem" onClick={() => copiar("ambos")}>Insumos y operaciones</button>
                <button type="button" role="menuitem" onClick={() => copiar("insumos")}>Solo insumos ({original.insumos.length})</button>
                <button type="button" role="menuitem" onClick={() => copiar("operaciones")}>Solo operaciones ({original.operaciones.length})</button>
              </div>
            )}
          </div>
          {puedePegar && (
            <button type="button" className="btn btn-outline-secondary" disabled={cambios.hayCambios || guardando}
              title={cambios.hayCambios ? "Guarda los cambios antes de pegar" : `Pegar ${describirCopia(portapapeles)} de ${portapapeles.origen.sku}`}
              onClick={() => setModal("pegar")}>
              <ClipboardPaste size={16} /> Pegar
            </button>
          )}
          {puedeEditar && variantes.length > 1 && (
            <button type="button" className="btn btn-outline-secondary" disabled={cambios.hayCambios || guardando}
              title={cambios.hayCambios ? "Guarda los cambios antes de copiar" : ""} onClick={() => setModal("copiar")}>
              <Copy size={16} /> Copiar a variantes
            </button>
          )}
          <button type="button" className="btn hc-btn-primario" disabled={cambios.hayCambios}
            title={cambios.hayCambios ? "Guarda los cambios antes de imprimir" : ""} onClick={() => setModal("imprimir")}>
            <Printer size={16} /> Imprimir
          </button>
        </div>
      </header>

      <SelectorVariantes producto={producto} variantes={variantes} onCambiar={cambiarVariante} />

      {portapapeles && (
        <div className="hc-portapapeles" role="status">
          <ClipboardCopy size={15} />
          <span>
            En el portapapeles: {describirCopia(portapapeles)} de <strong>{portapapeles.origen.sku}</strong>
            {String(portapapeles.origen?.id) === String(id) ? " (esta variante). Abre otro producto para pegar." : "."}
          </span>
          <button type="button" className="btn btn-link btn-sm p-0" onClick={limpiarPortapapeles}>Vaciar</button>
        </div>
      )}

      <section className="hc-card hc-cabecera">
        <dl className="hc-datos">
          <div><dt>Artículo</dt><dd>{[producto?.modeloNombre, producto?.nombre].filter(Boolean).join(" — ")}</dd></div>
          <div><dt>Clave</dt><dd>{producto?.sku}</dd></div>
          <div><dt>Material</dt><dd>{producto?.materialNombre || "—"}</dd></div>
          <div><dt>Color</dt><dd>{producto?.colorNombre || "—"}</dd></div>
          <div><dt>Nivel/Tamaño</dt><dd>{producto?.nivelNombre || "—"}</dd></div>
          <div className="hc-datos-ancho"><dt>Descripción</dt><dd>{producto?.descripcion || producto?.descripcionCorta || "—"}</dd></div>
        </dl>
        <Resumen hoja={hoja} />
      </section>

      {mensaje && <div className="alert alert-success py-2" role="status">{mensaje}</div>}
      {errorAccion && <div className="alert alert-danger py-2" role="alert">{errorAccion}</div>}
      {!puedeEditar && <div className="alert alert-info py-2">Solo lectura: tu usuario no tiene permiso para editar la estructura de productos.</div>}

      <section className="hc-card">
        <div className="hc-seccion-encabezado">
          <h2>Materiales directos</h2>
          {puedeEditar && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={guardando} onClick={() => abrirAgregar("insumo")}><Plus size={15} /> Agregar insumo</button>}
        </div>
        <p className="text-muted small mb-2">Precio = costo de cotización del insumo. {EXPLICACION_COSTO_COTIZACION}{puedeEditarCosto && puedeEditar ? ` ${EXPLICACION_COSTO_MANUAL}` : ""}</p>
        {agregando === "insumo" && (
          <div className="hc-agregar">
            <div className="hc-agregar-select">
              <SearchableSelect
                label="Insumo"
                value={nuevoInsumo.insumoId}
                options={insumosDisponibles}
                loading={!catalogoInsumos}
                onChange={(valor) => setNuevoInsumo({ ...nuevoInsumo, insumoId: valor })}
                getOptionLabel={(i) => `${i.nombre}${i.unidadMedida?.simbolo ? ` (${i.unidadMedida.simbolo})` : ""}`}
                placeholder="Buscar insumo…"
                emptyText="No existe. Usa «Nuevo» para un insumo o «Complemento» para uno fabricado."
                actionNode={(puedeCrearInsumo || puedeVerComplementos) && (
                  <>
                    {puedeCrearInsumo && (
                      <button type="button" className="btn btn-sm btn-outline-secondary text-nowrap" onClick={() => setModal("nuevoInsumo")}>
                        <Plus size={15} /> Nuevo
                      </button>
                    )}
                    {puedeVerComplementos && (
                      <button type="button" className="btn btn-sm btn-outline-secondary text-nowrap" title="Crear o elegir un complemento (asiento, respaldo, paleta…)"
                        onClick={() => setModal("complementos")}>
                        <Layers size={15} /> Complemento
                      </button>
                    )}
                  </>
                )}
              />
            </div>
            <label className="hc-agregar-cantidad">
              <span className="form-label">Cantidad</span>
              <CampoNumero value={nuevoInsumo.cantidad} onChange={(v) => setNuevoInsumo({ ...nuevoInsumo, cantidad: v })} ariaLabel="Cantidad del insumo nuevo" />
            </label>
            <button type="button" className="btn btn-sm hc-btn-primario" disabled={guardando} onClick={agregarInsumo}>Agregar</button>
            <button type="button" className="btn btn-sm btn-link" onClick={() => setAgregando(null)}>Cancelar</button>
          </div>
        )}
        <div className="table-responsive">
          <table className="table hc-tabla">
            <thead>
              <tr>
                <th>Descripción</th><th>Unidad</th><th className="text-end">Cantidad</th><th className="text-end">Desp. %</th>
                <th className="text-end">Total</th><th className="text-end" title={`Costo de cotización del insumo. ${EXPLICACION_COSTO_COTIZACION}`}>Precio</th><th className="text-end">Importe</th>{puedeEditar && <th aria-label="Acciones" />}
              </tr>
            </thead>
            {hoja.gruposInsumos.map((grupo) => (
              <tbody key={grupo.nombre}>
                <tr className="hc-grupo"><th colSpan={puedeEditar ? 8 : 7}>{grupo.nombre}</th></tr>
                {grupo.filas.map((f) => (
                  <tr key={f.insumoId}>
                    <td>{f.nombre}{f.codigo && <div className="hc-codigo">{f.codigo}</div>}<ComplementoDesglose item={f.complemento} /></td>
                    <td>{f.unidad}</td>
                    <td className="hc-num"><CampoNumero value={f.cantidad} disabled={bloqueado} ariaLabel={`Cantidad de ${f.nombre}`} onChange={(v) => editarInsumo(f.insumoId, "cantidad", v)} /></td>
                    <td className="hc-num"><CampoNumero value={f.desperdicio} disabled={bloqueado} ariaLabel={`Desperdicio de ${f.nombre}`} onChange={(v) => editarInsumo(f.insumoId, "desperdicio", v)} /></td>
                    <td className="text-end">{numero(f.cantidadTotal)}</td>
                    <td className="text-end" aria-label={`Precio de ${f.nombre}`}>
                      {editandoCosto && String(editandoCosto.insumoId) === String(f.insumoId) ? (
                        <div className="hc-costo-edicion">
                          <CampoNumero value={editandoCosto.valor} disabled={guardando} ariaLabel={`Nuevo costo de ${f.nombre}`}
                            onChange={(v) => setEditandoCosto({ ...editandoCosto, valor: v })} />
                          <button type="button" className="btn btn-sm hc-btn-primario" disabled={guardando} onClick={guardarCosto}>Guardar</button>
                          <button type="button" className="btn btn-sm btn-link" disabled={guardando} onClick={() => setEditandoCosto(null)}>Cancelar</button>
                        </div>
                      ) : (
                        <>
                          {Number(f.costo) > 0 ? moneda(f.costo) : <span className="text-danger">Sin costo</span>}
                          {puedeEditar && puedeEditarCosto && !f.complemento && (
                            <button type="button" className="btn btn-sm btn-link px-1" disabled={guardando}
                              aria-label={`Editar costo de ${f.nombre}`} title="Capturar el precio de la última compra"
                              onClick={() => setEditandoCosto({ insumoId: f.insumoId, nombre: f.nombre, valor: Number(f.costo) > 0 ? String(f.costo) : "" })}>
                              <Pencil size={14} />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                    <td className="text-end fw-semibold">{moneda(f.importe)}</td>
                    {puedeEditar && (
                      <td className="hc-fila-acciones">
                        <button type="button" className="btn btn-sm btn-link text-danger" disabled={guardando} aria-label={`Quitar ${f.nombre}`} onClick={() => quitarInsumo(f)}><Trash2 size={15} /></button>
                      </td>
                    )}
                  </tr>
                ))}
                <tr className="hc-subtotal"><td colSpan={6}>Total {grupo.nombre}</td><td className="text-end">{moneda(grupo.subtotal)}</td>{puedeEditar && <td />}</tr>
              </tbody>
            ))}
            <tfoot>
              <tr className="hc-total"><td colSpan={6}>Total materiales</td><td className="text-end">{moneda(hoja.materiaPrima)}</td>{puedeEditar && <td />}</tr>
            </tfoot>
          </table>
          {!filas.insumos.length && <div className="text-muted small px-2 pb-2">Esta variante no tiene insumos.</div>}
        </div>
      </section>

      <section className="hc-card">
        <div className="hc-seccion-encabezado">
          <h2>Mano de obra</h2>
          {puedeEditar && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={guardando} onClick={() => abrirAgregar("operacion")}><Plus size={15} /> Agregar operación</button>}
        </div>
        {agregando === "operacion" && (
          <div className="hc-agregar">
            <div className="hc-agregar-select">
              <SearchableSelect
                label="Operación"
                value={nuevaOperacion.operacionId}
                options={operacionesDisponibles}
                loading={!catalogoOperaciones}
                onChange={(valor) => setNuevaOperacion({ ...nuevaOperacion, operacionId: valor })}
                getOptionLabel={(o) => `${o.nombre}${o.tiempoOperacion ? ` · ${o.tiempoOperacion} min` : ""}`}
                placeholder="Buscar operación…"
                emptyText="No existe esa operación. Usa «Nueva» para darla de alta."
                actionNode={puedeCrearOperacion && (
                  <button type="button" className="btn btn-sm btn-outline-secondary text-nowrap" onClick={() => setModal("nuevaOperacion")}>
                    <Plus size={15} /> Nueva
                  </button>
                )}
              />
            </div>
            <label className="hc-agregar-cantidad">
              <span className="form-label">Cantidad</span>
              <CampoNumero entero min={1} value={nuevaOperacion.cantidad} onChange={(v) => setNuevaOperacion({ ...nuevaOperacion, cantidad: v })} ariaLabel="Cantidad de la operación nueva" />
            </label>
            <button type="button" className="btn btn-sm hc-btn-primario" disabled={guardando} onClick={agregarOperacion}>Agregar</button>
            <button type="button" className="btn btn-sm btn-link" onClick={() => setAgregando(null)}>Cancelar</button>
          </div>
        )}
        <div className="table-responsive">
          <table className="table hc-tabla">
            <thead>
              <tr>
                <th>Actividad</th><th className="text-end">Cantidad</th><th className="text-end">Tiempo (min)</th><th className="text-end">Costo / min</th>
                <th className="text-end">Importe</th><th className="text-end">Tiempo total</th>{puedeEditar && <th aria-label="Acciones" />}
              </tr>
            </thead>
            {hoja.gruposOperaciones.map((grupo) => (
              <tbody key={grupo.nombre}>
                <tr className="hc-grupo"><th colSpan={puedeEditar ? 7 : 6}>{grupo.nombre}</th></tr>
                {grupo.filas.map((f, i) => (
                  <tr key={f.operacionId}>
                    <td>{f.nombre}{f.centro && <div className="hc-codigo">{f.centro}</div>}</td>
                    <td className="hc-num"><CampoNumero entero min={1} value={f.cantidad} disabled={bloqueado} ariaLabel={`Cantidad de ${f.nombre}`} onChange={(v) => editarOperacion(f.operacionId, v)} /></td>
                    <td className="text-end">{numero(f.tiempo)}</td>
                    <td className="text-end">{moneda(f.costoMinuto)}</td>
                    <td className="text-end fw-semibold">{moneda(f.importe)}</td>
                    <td className="text-end">{numero(f.minutos, 2)}</td>
                    {puedeEditar && (
                      <td className="hc-fila-acciones">
                        <button type="button" className="btn btn-sm btn-link" disabled={bloqueado || i === 0} aria-label={`Subir ${f.nombre}`} onClick={() => mover(f.operacionId, -1)}><ArrowUp size={15} /></button>
                        <button type="button" className="btn btn-sm btn-link" disabled={bloqueado || i === grupo.filas.length - 1} aria-label={`Bajar ${f.nombre}`} onClick={() => mover(f.operacionId, 1)}><ArrowDown size={15} /></button>
                        <button type="button" className="btn btn-sm btn-link text-danger" disabled={guardando} aria-label={`Quitar ${f.nombre}`} onClick={() => quitarOperacion(f)}><Trash2 size={15} /></button>
                      </td>
                    )}
                  </tr>
                ))}
                <tr className="hc-subtotal"><td colSpan={4}>Mano de obra directa · {grupo.nombre}</td><td className="text-end">{moneda(grupo.subtotal)}</td><td className="text-end">{numero(grupo.minutos, 2)}</td>{puedeEditar && <td />}</tr>
              </tbody>
            ))}
            <tfoot>
              <tr className="hc-total"><td colSpan={4}>Total mano de obra</td><td className="text-end">{moneda(hoja.manoObra)}</td><td className="text-end">{numero(hoja.minutos, 2)}</td>{puedeEditar && <td />}</tr>
            </tfoot>
          </table>
          {!filas.operaciones.length && <div className="text-muted small px-2 pb-2">Esta variante no tiene operaciones.</div>}
        </div>
      </section>

      {puedeEditar && cambios.hayCambios && (
        <div className="hc-barra-guardar" role="region" aria-label="Cambios sin guardar">
          <span>Cambios sin guardar · Costo de fabricación {moneda(hoja.costoFabricacion)}</span>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-light" disabled={guardando} onClick={() => { setFilas(original); setErrorAccion(""); }}>
              <RotateCcw size={16} /> Descartar
            </button>
            {mismoMaterial.length > 0 && (
              <button type="button" className="btn btn-outline-light" disabled={guardando} onClick={() => guardar(true)}
                title={`Guarda y copia estos cambios a todas las variantes de ${producto?.materialNombre || "este material"} (cualquier color y nivel). Solo actualiza renglones que esas variantes ya tienen.`}>
                <Layers size={16} /> Guardar y aplicar a {mismoMaterial.length} variante{mismoMaterial.length === 1 ? "" : "s"} de {producto?.materialNombre || "este material"}
              </button>
            )}
            <button type="button" className="btn btn-light" disabled={guardando} onClick={() => guardar()}>
              <Save size={16} /> {guardando ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </div>
      )}

      {modal === "copiar" && (
        <CopiarVariantesModal
          producto={producto}
          variantes={variantes}
          filas={original}
          onClose={() => setModal(null)}
          onCopiado={(texto) => { setModal(null); setMensaje(texto); }}
        />
      )}
      {modal === "pegar" && portapapeles && (
        <PegarEstructuraModal
          producto={producto}
          copia={portapapeles}
          onClose={() => setModal(null)}
          onPegado={async (texto) => {
            setModal(null);
            setErrorAccion("");
            try {
              await cargarEstructura();
              notificar();
              setMensaje(texto);
            } catch (e) {
              setErrorAccion(e.message || "Se pegó, pero no fue posible recargar la hoja.");
            }
          }}
        />
      )}
      {modal === "imprimir" && <ImprimirModal onClose={() => setModal(null)} onImprimir={imprimir} />}
      {modal === "nuevoInsumo" && (
        <>
          <div className="modal-backdrop fade show"></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-label="Nuevo insumo">
            <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content border-0 shadow-lg">
                <div className="modal-header bg-white">
                  <div>
                    <h5 className="modal-title mb-0">Nuevo insumo</h5>
                    <small className="text-muted">Se da de alta en el catálogo y queda seleccionado para esta hoja de costos.</small>
                  </div>
                  <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => setModal(null)}></button>
                </div>
                <div className="modal-body">
                  <InsumoForm onSave={insumoCreado} onCancel={() => setModal(null)} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {modal === "complementos" && (
        <ConjuntosDialog
          onClose={() => setModal(null)}
          onSaved={complementoGuardado}
          onSelect={complementoAsignado}
          puedeCrear={puedeCrearComplemento}
          puedeEditar={puedeEditarComplemento}
        />
      )}
      <OperacionModal show={modal === "nuevaOperacion"} onClose={() => setModal(null)} onSave={operacionCreada} />
    </div>
  );
}
