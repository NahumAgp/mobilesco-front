import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ChevronDown, CircleDot, ClipboardList, Clock, Download, Eye, FileSpreadsheet, FileText, MessageCircle, Pencil, Plus, Trash2, Truck, X } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { asociarClienteParaPedido, cambiarEstadoCotizacion, eliminarCotizacion, exportarExcelCotizaciones, listarCotizaciones, obtenerCotizacion } from "../services/cotizaciones";
import { descargarPdfCotizacion, enviarCotizacionWhatsApp, prepararVentanaWhatsApp, resultadoWhatsAppTexto } from "../utils/cotizacionPdf";
import { descargarExcelCotizaciones, descargarReporteCotizaciones } from "../utils/reporteCotizaciones";
import CotizacionHoja from "../components/CotizacionHoja.jsx";
import TabuladorFleteModal from "../components/TabuladorFleteForm.jsx";
import EstadoSelector from "../../../components/ui/EstadoSelector.jsx";
import { FiltroBusqueda, FiltroFechas, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { fechaCorta } from "../../../utils/formatoDocumentoMobilesco.js";
import "./cotizaciones.css";
import "./cotizaciones-status.css";
import "./cotizaciones-lista.css";
import { getUser, hasPermission } from "../../auth/services/authService";
import { crearPedidoDesdeCotizacion } from "../../pedidos-venta/services/pedidosVenta";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const estados = {
  BORRADOR: "Borrador", PENDIENTE: "Pendiente", ENVIADA: "Enviada", ACEPTADA: "Aceptada",
  RECHAZADA: "Rechazada", VENCIDA: "Vencida", COMPLETADA: "Completada", CANCELADA: "Cancelada",
};
const moneda = (value) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value || 0);
const DIAS_ALERTA_VIGENCIA = 3;
const COLOR_ESTADO = {
  BORRADOR: "#9aa5a1", PENDIENTE: "#e0a800", ENVIADA: "#2f80c9", ACEPTADA: "#1f9d61",
  RECHAZADA: "#d04545", VENCIDA: "#c0702a", COMPLETADA: "#147447", CANCELADA: "#7a7a7a",
};
const FILTROS_DEFAULT = {
  busqueda: "",
  estado: "",
  vigencia: "",
  desde: "",
  hasta: "",
};
const fechaLocal = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const sumarDias = (date, dias) => { const result = new Date(date); result.setDate(result.getDate() + dias); return fechaLocal(result); };
const opcionesEstado = (actual) => Object.entries(estados).filter(([value]) =>
  value === actual || (value !== "COMPLETADA" && (value !== "BORRADOR" || actual === "BORRADOR")));
const opcionesSelector = (actual) => opcionesEstado(actual).map(([value, label]) => ({ value, label, color: COLOR_ESTADO[value] }));
const avisoVigencia = (item) => {
  if (["COMPLETADA", "CANCELADA", "RECHAZADA"].includes(item.estado)) return null;
  if (item.estado === "VENCIDA") return "Vencida";
  const hoy = fechaLocal();
  if (item.fechaVencimiento < hoy) return "Vencida";
  if (item.fechaVencimiento <= sumarDias(new Date(), DIAS_ALERTA_VIGENCIA)) return "Por vencer";
  return null;
};

export default function Cotizaciones() {
  const navigate = useNavigate();
  const puedeCrear = hasPermission(getUser(), "ACTION_QUOTES_CREATE");
  const puedeEditar = hasPermission(getUser(), "ACTION_QUOTES_EDIT");
  const puedeCrearPedido = hasPermission(getUser(), "VIEW_SALES_ORDERS") && hasPermission(getUser(), "ACTION_SALES_ORDERS_CREATE");
  const puedeCrearCliente = hasPermission(getUser(), "VIEW_CUSTOMERS") && hasPermission(getUser(), "ACTION_CUSTOMERS_CREATE");
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [pagina, setPagina] = useState(0);
  const tamanoPagina = useFilasPorPantalla({ reservado: 380, altoFila: 66, onCambio: (nuevo, anterior) => setPagina((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalResultados, setTotalResultados] = useState(null);
  const [menuExportar, setMenuExportar] = useState(false);
  const [mostrarTabulador, setMostrarTabulador] = useState(false);
  const [versionListado, setVersionListado] = useState(0);
  const [filtros, setFiltros] = usePersistedState("cotizaciones:filtros", FILTROS_DEFAULT);
  const actualizarFiltro = (campo, valor) => { setPagina(0); setFiltros((actual) => ({ ...actual, [campo]: valor })); };
  const busquedaDebounced = useDebouncedValue(filtros.busqueda, 350);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [guardandoEstado, setGuardandoEstado] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [enviandoWhatsApp, setEnviandoWhatsApp] = useState(false);
  const [enlaceWhatsApp, setEnlaceWhatsApp] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [creandoPedido, setCreandoPedido] = useState(false);
  const creandoPedidoRef = useRef(false);
  const cotizacionInicial = searchParams.get("cotizacion");
  const clienteCreado = searchParams.get("clienteCreado");

  useEffect(() => {
    const timer = setTimeout(async () => {
      setCargando(true);
      try {
        const hoy = fechaLocal();
        const vigencia = filtros.vigencia;
        const data = await listarCotizaciones({ busqueda: busquedaDebounced, estado: filtros.estado,
          desde: filtros.desde, hasta: filtros.hasta,
          venceDesde: vigencia === "proxima" ? hoy : undefined,
          venceHasta: vigencia === "proxima" ? sumarDias(new Date(), DIAS_ALERTA_VIGENCIA) : vigencia === "vencida" ? sumarDias(new Date(), -1) : undefined,
          page: pagina, size: tamanoPagina });
        setItems(data.content || []);
        setTotalPaginas(data.totalPages || 1);
        setTotalResultados(data.totalElements ?? (data.content || []).length);
        setError("");
      } catch (e) {
        setError(e.message);
      } finally {
        setCargando(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [busquedaDebounced, filtros.estado, filtros.vigencia, filtros.desde, filtros.hasta, pagina, versionListado, tamanoPagina]);

  useEffect(() => {
    if (!cotizacionInicial || clienteCreado) return;
    obtenerCotizacion(cotizacionInicial)
      .then((data) => { setDetalle(data); })
      .catch((e) => setError(e.message));
  }, [cotizacionInicial, clienteCreado]);

  useEffect(() => {
    if (!cotizacionInicial || !clienteCreado || creandoPedidoRef.current) return;
    creandoPedidoRef.current = true;
    setCreandoPedido(true);
    asociarClienteParaPedido(cotizacionInicial, clienteCreado)
      .then((actualizada) => { setDetalle(actualizada); return crearPedidoDesdeCotizacion(cotizacionInicial, {}); })
      .then((pedido) => navigate(`/pedidos-venta?pedido=${pedido.id}`, { replace: true }))
      .catch((e) => { setError(e.message || "El cliente se registró, pero no se pudo crear el pedido."); navigate(`/cotizaciones?cotizacion=${cotizacionInicial}`, { replace: true }); })
      .finally(() => { creandoPedidoRef.current = false; setCreandoPedido(false); });
  }, [cotizacionInicial, clienteCreado, navigate]);

  useEffect(() => {
    if (!detalle) return undefined;
    const cerrar = (e) => { if (e.key === "Escape") setDetalle(null); };
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [detalle]);

  const cargarDetalle = async (id) => {
    const data = await obtenerCotizacion(id);
    setDetalle(data);
   
  };
  const abrirHoja = (id) => cargarDetalle(id).catch((e) => setError(e.message || "No fue posible abrir la cotización"));
  const conCotizacion = async (id, accion) => accion(await obtenerCotizacion(id));
  const enviarWhatsApp = async (cotizacion, ventana) => {
    try {
      setEnviandoWhatsApp(true); setError(""); setMensaje(""); setEnlaceWhatsApp("");
      const resultado = await enviarCotizacionWhatsApp(cotizacion, ventana);
      setMensaje(resultadoWhatsAppTexto(resultado, cotizacion.folio));
      if (resultado?.modo === "chat" && !resultado.abierto) setEnlaceWhatsApp(resultado.url);
    } catch (e) { setError(e.message || "No fue posible enviar la cotización por WhatsApp."); }
    finally { setEnviandoWhatsApp(false); }
  };
  const eliminar = async (item) => {
    if (item.estado !== "BORRADOR") return;
    if (!window.confirm(`¿Eliminar el borrador ${item.folio}? Esta acción no se puede deshacer.`)) return;
    if (!window.confirm(`Segunda confirmación: ¿eliminar definitivamente ${item.folio}?`)) return;
    try {
      setError("");
      await eliminarCotizacion(item.id);
      setItems((actual) => actual.filter((row) => row.id !== item.id));
      setVersionListado((actual) => actual + 1);
      if (detalle?.id === item.id) setDetalle(null);
      if (cotizacionInicial === String(item.id)) navigate("/cotizaciones", { replace: true });
    } catch (e) { setError(e.message || "No fue posible eliminar la cotización"); }
  };
  const cambiarEstadoFila = async (item, estado) => {
    if (estado === item.estado) return;
    if (estado === "CANCELADA" && !window.confirm(`¿Cancelar ${item.folio}?`)) return;
    if (estado === "ACEPTADA" && !window.confirm(`¿Aceptar ${item.folio}? Se creará su pedido de venta y, si falta producto, la orden de producción.`)) return;
    try {
      setGuardandoEstado(true); setError("");
      const actualizada = await cambiarEstadoCotizacion(item.id, estado);
      setItems((actual) => actual.map((row) => row.id === item.id ? { ...row, ...actualizada } : row));
      setVersionListado((actual) => actual + 1);
      if (detalle?.id === item.id) setDetalle(actualizada);
      if (estado === "ACEPTADA") setMensaje(`Se aceptó ${item.folio} y se creó su pedido de venta.`);
    } catch (e) { setError(e.message || "No fue posible cambiar el estado"); }
    finally { setGuardandoEstado(false); }
  };
  const exportar = async (formato) => {
    try {
      setExportando(true); setError("");
      const hoy = fechaLocal();
      const params = { busqueda: filtros.busqueda, estado: filtros.estado, desde: filtros.desde, hasta: filtros.hasta,
        venceDesde: filtros.vigencia === "proxima" ? hoy : undefined,
        venceHasta: filtros.vigencia === "proxima" ? sumarDias(new Date(), DIAS_ALERTA_VIGENCIA) : filtros.vigencia === "vencida" ? sumarDias(new Date(), -1) : undefined };
      if (formato === "excel") {
        descargarExcelCotizaciones(await exportarExcelCotizaciones(params));
        return;
      }
      params.size = 100;
      const first = await listarCotizaciones({ ...params, page: 0 });
      const rows = [...(first.content || [])];
      for (let page = 1; page < (first.totalPages || 1); page += 1) {
        const next = await listarCotizaciones({ ...params, page });
        rows.push(...(next.content || []));
      }
      await descargarReporteCotizaciones(rows);
    } catch (e) { setError(e.message || "No fue posible exportar el reporte"); }
    finally { setExportando(false); }
  };
  const crearPedido = async (cotizacionId) => {
    if (creandoPedidoRef.current) return;
    if (!window.confirm("Se creará el pedido de venta y, si falta producto, la orden de producción. ¿Continuar?")) return;
    creandoPedidoRef.current = true;
    setCreandoPedido(true);
    try {
      setError("");
      const cotizacion = await obtenerCotizacion(cotizacionId);
      if (!cotizacion.clienteId) {
        if (!puedeCrearCliente) {
          setError("La cotización no tiene cliente. Solicita permiso para registrar clientes antes de crear el pedido.");
          return;
        }
        navigate(`/clientes/nuevo?cotizacionPedidoId=${cotizacionId}`, { state: { cotizacionPedidoId: cotizacionId, cotizacionFolio: cotizacion.folio } });
        return;
      }
      await crearPedidoDesdeCotizacion(cotizacionId, {});
      navigate("/pedidos-venta");
    } catch (e) { setError(e.message || "No fue posible crear el pedido de venta"); }
    finally { creandoPedidoRef.current = false; setCreandoPedido(false); }
  };

  return (
    <div className="cot-page">
      <header className="cot-header">
        <div><h1>Cotizaciones</h1><p>Consulta, da seguimiento y comparte propuestas comerciales.</p></div>
        <div className="cot-header-actions">
          <div className="cot-exportar" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setMenuExportar(false); }}>
            <button disabled={exportando} aria-haspopup="true" aria-expanded={menuExportar} onClick={() => setMenuExportar((v) => !v)}><Download size={18} /> {exportando ? "Exportando..." : "Exportar"} <ChevronDown size={15} /></button>
            {menuExportar && <div className="cot-exportar-menu" role="menu">
              <button role="menuitem" onClick={() => { setMenuExportar(false); exportar("pdf"); }}><FileText size={16} /> Reporte PDF</button>
              <button role="menuitem" onClick={() => { setMenuExportar(false); exportar("excel"); }}><FileSpreadsheet size={16} /> Reporte Excel</button>
            </div>}
          </div>
          {puedeEditar && <button onClick={() => setMostrarTabulador(true)}><Truck size={18} /> Tabulador de flete</button>}
          {puedeCrear && <button className="cot-primary cot-new-button" onClick={() => navigate("/productos/catalogo")}><span className="cot-new-button-icon"><Plus size={20} /></span><span>Nueva cotización</span></button>}
        </div>
      </header>
      <FiltrosBarra
        hayFiltros={Boolean(filtros.busqueda || filtros.estado || filtros.vigencia || filtros.desde || filtros.hasta)}
        onLimpiar={() => { setPagina(0); setFiltros(FILTROS_DEFAULT); }}
        resultados={totalResultados == null ? null : `${totalResultados} ${totalResultados === 1 ? "cotización" : "cotizaciones"}`}>
        <FiltroBusqueda etiqueta="Buscar cotización" placeholder="Buscar folio o cliente" value={filtros.busqueda} onChange={(v) => actualizarFiltro("busqueda", v)} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtros.estado}
          opciones={Object.entries(estados).map(([value, label]) => ({ value, label, color: COLOR_ESTADO[value] }))}
          onChange={(v) => actualizarFiltro("estado", v)} />
        <FiltroOpciones etiqueta="Vigencia" icono={Clock} value={filtros.vigencia || ""}
          opciones={[{ value: "proxima", label: `Por vencer (${DIAS_ALERTA_VIGENCIA} días)`, color: "#e0a800" }, { value: "vencida", label: "Vencidas", color: "#d04545" }]}
          onChange={(v) => actualizarFiltro("vigencia", v)} />
        <FiltroFechas etiqueta="Emisión" desde={filtros.desde} hasta={filtros.hasta}
          onChange={({ desde, hasta }) => { setPagina(0); setFiltros((actual) => ({ ...actual, desde, hasta })); }} />
      </FiltrosBarra>
      {error && <div className="cot-alert cot-alert-error">{error}</div>}
      {mensaje && <div className="cot-alert cot-alert-success" role="status">{mensaje}{enlaceWhatsApp && <> <a href={enlaceWhatsApp} target="_blank" rel="noreferrer">Abrir chat de WhatsApp</a></>}</div>}
      <section className="cot-card cot-table-wrap">
        <table className="cot-table">
          <thead><tr><th>Folio</th><th>Cliente</th><th>Emisión</th><th>Vigencia</th><th className="cot-col-total">Total</th><th>Estado</th><th className="cot-col-acciones">Acciones</th></tr></thead>
          <tbody>
            {!cargando && items.map((item) => (
              <tr key={item.id} className="cot-row-link" tabIndex={0} aria-label={`Abrir ${item.folio}`}
                onClick={() => abrirHoja(item.id)}
                onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrirHoja(item.id); } }}>
                <td className="cot-col-folio" data-label="Folio"><strong>{item.folio}</strong></td>
                <td className="cot-col-cliente" data-label="Cliente"><span title={item.clienteNombre}>{item.clienteNombre || "Público general"}</span></td>
                <td className="cot-col-fecha" data-label="Emisión">{fechaCorta(item.fechaEmision)}</td>
                <td className="cot-col-fecha" data-label="Vigencia">{fechaCorta(item.fechaVencimiento)}{avisoVigencia(item) && <span className={`cot-vigencia-alert ${avisoVigencia(item) === "Vencida" ? "is-expired" : ""}`}><AlertTriangle size={13} /> {avisoVigencia(item)}</span>}</td>
                <td className="cot-col-total" data-label="Total"><strong>{moneda(item.total)}</strong></td>
                <td className="cot-col-estado" data-label="Estado" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}><EstadoSelector etiqueta={`Estado de ${item.folio}`} value={item.estado} opciones={opcionesSelector(item.estado)}
                  disabled={!puedeEditar || guardandoEstado || ["COMPLETADA", "CANCELADA"].includes(item.estado)} onChange={(v) => cambiarEstadoFila(item, v)} /></td>
                <td className="cot-col-acciones" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}><div className="cot-actions">
                  <button title="Ver cotización" aria-label={`Ver ${item.folio}`} onClick={() => abrirHoja(item.id)}><Eye size={17} /></button>
                  {puedeEditar && !["ACEPTADA", "COMPLETADA", "CANCELADA"].includes(item.estado) && <button title="Editar cotización" onClick={() => navigate(`/cotizaciones/${item.id}/editar`)}><Pencil size={17} /></button>}
                  <button title="Descargar PDF" onClick={() => conCotizacion(item.id, descargarPdfCotizacion)}><Download size={17} /></button>
                  <button title="Enviar por WhatsApp" disabled={enviandoWhatsApp} onClick={() => { const ventana = prepararVentanaWhatsApp(); conCotizacion(item.id, (c) => enviarWhatsApp(c, ventana)).catch((e) => { ventana?.close(); setError(e.message); }); }}><MessageCircle size={17} /></button>
                  {puedeCrearPedido && item.estado === "ACEPTADA" && <button title="Crear pedido de venta" disabled={creandoPedido} onClick={() => crearPedido(item.id)}><ClipboardList size={17} /></button>}
                  {puedeEditar && item.estado === "BORRADOR" && <button title="Eliminar borrador" aria-label={`Eliminar ${item.folio}`} onClick={() => eliminar(item)}><Trash2 size={17} /></button>}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!cargando && !items.length && <div className="cot-empty">No hay cotizaciones con estos filtros.</div>}
        {totalPaginas > 1 && <nav className="cot-pagination" aria-label="Páginas de cotizaciones"><button disabled={pagina === 0 || cargando} onClick={() => setPagina((actual) => actual - 1)}>Anterior</button><span>Página {pagina + 1} de {totalPaginas}</span><button disabled={pagina + 1 >= totalPaginas || cargando} onClick={() => setPagina((actual) => actual + 1)}>Siguiente</button></nav>}
      </section>
      {mostrarTabulador && <TabuladorFleteModal onClose={() => setMostrarTabulador(false)} />}
      {detalle && <div className="cot-visor-backdrop" onClick={() => setDetalle(null)}>
        <div className="cot-visor" role="dialog" aria-modal="true" aria-label={`Cotización ${detalle.folio}`} onClick={(e) => e.stopPropagation()}>
          <div className="cot-visor-bar">
            <div className="cot-visor-title">
              <strong>{detalle.folio}</strong>
              <EstadoSelector etiqueta="Estado de la cotización" value={detalle.estado} opciones={opcionesSelector(detalle.estado)}
                disabled={!puedeEditar || guardandoEstado || ["COMPLETADA", "CANCELADA"].includes(detalle.estado)} onChange={(v) => cambiarEstadoFila(detalle, v)} />
            </div>
            <div className="cot-visor-actions">
              <button onClick={() => descargarPdfCotizacion(detalle)}><Download size={17} /> PDF</button>
              <button className="cot-primary" disabled={enviandoWhatsApp} onClick={() => enviarWhatsApp(detalle, prepararVentanaWhatsApp())}><MessageCircle size={17} /> {enviandoWhatsApp ? "Preparando..." : "WhatsApp"}</button>
              {puedeEditar && !["ACEPTADA", "COMPLETADA", "CANCELADA"].includes(detalle.estado) && <button onClick={() => navigate(`/cotizaciones/${detalle.id}/editar`)}><Pencil size={17} /> Editar</button>}
              {puedeCrearPedido && detalle.estado === "ACEPTADA" && <button className="cot-primary" disabled={creandoPedido} onClick={() => crearPedido(detalle.id)}><ClipboardList size={17} /> Crear pedido</button>}
              {puedeEditar && detalle.estado === "BORRADOR" && <button className="cot-danger" onClick={() => eliminar(detalle)}><Trash2 size={17} /> Eliminar</button>}
              <button className="cot-visor-close" aria-label="Cerrar" onClick={() => setDetalle(null)}><X size={20} /></button>
            </div>
          </div>
          {mensaje && <div className="cot-alert cot-alert-success cot-visor-msg" role="status">{mensaje}{enlaceWhatsApp && <> <a href={enlaceWhatsApp} target="_blank" rel="noreferrer">Abrir chat de WhatsApp</a></>}</div>}
          {error && <div className="cot-alert cot-alert-error cot-visor-msg">{error}</div>}
          <div className="cot-visor-body">
            <CotizacionHoja cotizacion={detalle} />
            <details className="cot-interno">
              <summary>Solo uso interno: costos y margen</summary>
              <div className="cot-detail-list">{detalle.detalles.map((d) => <div key={d.id}>
                <span>{d.cantidad} × {d.sku} · {d.nombre}
                  {d.cifTarifaVersionId && <small className="d-block text-muted">
                    Costo unitario: insumos {moneda(d.costoInsumos)}, operaciones {moneda(d.costoOperaciones)},
                    CIF {moneda(d.costoCif)} · tasa CIF {d.tasaCifMinuto}/min · {d.mesCif}/{d.anioCif}
                  </small>}
                </span><strong>{moneda(d.importe)}</strong>
              </div>)}</div>
              <p className="cot-cost-note">Flete: {detalle.unidadesFlete || 1} × {moneda(Number(detalle.flete || 0) / (detalle.unidadesFlete || 1))} = {moneda(detalle.flete)}</p>
              <p className="cot-cost-note">Margen real después del descuento: {Number(detalle.margenRealPorcentaje || 0).toFixed(2)}%</p>
            </details>
          </div>
        </div>
      </div>}
    </div>
  );
}
