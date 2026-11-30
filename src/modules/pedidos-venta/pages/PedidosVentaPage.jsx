import { useCallback, useEffect, useState } from "react";
import { CircleDot, ClipboardList, Eye, Factory, FileDown, Search, ShieldCheck, Truck, XCircle } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useDebouncedValue from "../../../hooks/useDebouncedValue";
import usePersistedState from "../../../hooks/usePersistedState";
import { getUser, hasPermission } from "../../auth/services/authService";
import { crearOrdenDesdePedido } from "../../ordenes-produccion/services/ordenesProduccion";
import { cancelarPedidoVenta, confirmarPedidoVenta, listarPedidosVenta, obtenerPedidoVenta } from "../services/pedidosVenta";
import { descargarPdfPedido } from "../utils/pedidoPdf";
import ReciboEntregaModal from "../components/ReciboEntregaModal.jsx";
import "./pedidosVenta.css";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";

const FORMATO_PDF = { anticipo: "", lugarEntrega: "MISMO", factura: "", condiciones: "", representante: "", observaciones: "" };

const ESTADOS = {
  BORRADOR: "Borrador", CONFIRMADO: "Confirmado", EN_PRODUCCION: "En producción", LISTO: "Listo",
  PARCIALMENTE_ENTREGADO: "Entrega parcial", ENTREGADO: "Entregado", CANCELADO: "Cancelado"
};
const FILTROS = { busqueda: "", estado: "" };
const moneda = (value) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value || 0);
const cantidad = (value) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(value || 0);

export default function PedidosVentaPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pedidoInicial = searchParams.get("pedido");
  const puedeEditar = hasPermission(getUser(), "ACTION_SALES_ORDERS_EDIT");
  const puedeCrearOrden = hasPermission(getUser(), "VIEW_PRODUCTION_ORDERS") && hasPermission(getUser(), "ACTION_PRODUCTION_ORDERS_CREATE");
  const [filtros, setFiltros] = usePersistedState("pedidos-venta:filtros", FILTROS);
  const busqueda = useDebouncedValue(filtros.busqueda, 350);
  const [items, setItems] = useState([]);
  const [detalle, setDetalle] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const [formatoPdf, setFormatoPdf] = useState(FORMATO_PDF);
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [reciboAbierto, setReciboAbierto] = useState(false);
  const campoPdf = (campo) => ({ value: formatoPdf[campo], onChange: (e) => setFormatoPdf((v) => ({ ...v, [campo]: e.target.value })) });
  const generarPdf = async () => {
    try { setGenerandoPdf(true); await descargarPdfPedido(detalle, { ...formatoPdf, anticipo: Number(formatoPdf.anticipo || 0) }); }
    catch (e) { setError(e.message || "No fue posible generar el PDF del pedido"); }
    finally { setGenerandoPdf(false); }
  };

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      const data = await listarPedidosVenta({ busqueda, estado: filtros.estado, size: 50 });
      setItems(data.content || []); setError("");
    } catch (e) { setError(e.message || "No fue posible cargar los pedidos"); }
    finally { setCargando(false); }
  }, [busqueda, filtros.estado]);
  useEffect(() => { cargar(); }, [cargar]);

  const abrir = async (id) => {
    try { const pedido = await obtenerPedidoVenta(id); setDetalle(pedido); setFormatoPdf({ ...FORMATO_PDF, representante: pedido.creadoPor || "" }); setError(""); }
    catch (e) { setError(e.message || "No fue posible abrir el pedido"); }
  };
  useEffect(() => { if (pedidoInicial) abrir(pedidoInicial); }, [pedidoInicial]);
  const ejecutar = async (accion) => {
    try { setProcesando(true); const actualizado = await accion(); setDetalle(actualizado); await cargar(); }
    catch (e) { setError(e.message || "No fue posible actualizar el pedido"); }
    finally { setProcesando(false); }
  };
  const crearOrden = async () => {
    if (!window.confirm("Se creará una orden por las cantidades que aún no están reservadas. ¿Continuar?")) return;
    try { setProcesando(true); const orden = await crearOrdenDesdePedido(detalle.id, {}); navigate(`/ordenes-produccion/${orden.id}`); }
    catch (e) { setError(e.message || "No fue posible crear la orden de producción"); }
    finally { setProcesando(false); }
  };

  return <div className="pv-page">
    <header className="pv-header"><div><h1><ClipboardList size={30} /> Pedidos de venta</h1><p>Da seguimiento desde la aceptación comercial hasta producción y entrega.</p></div></header>
    <FiltrosBarra hayFiltros={Boolean(filtros.busqueda || filtros.estado)} onLimpiar={() => setFiltros(FILTROS)}
      resultados={cargando ? null : `${items.length} ${items.length === 1 ? "pedido" : "pedidos"}`}>
      <FiltroBusqueda etiqueta="Buscar pedido" placeholder="Buscar folio, cliente o producto" value={filtros.busqueda} onChange={(v) => setFiltros((f) => ({ ...f, busqueda: v }))} />
      <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtros.estado} opciones={Object.entries(ESTADOS).map(([value, label]) => ({ value, label }))} onChange={(v) => setFiltros((f) => ({ ...f, estado: v }))} />
    </FiltrosBarra>
    {error && <div className="alert alert-danger">{error}</div>}
    <section className="pv-card table-responsive"><table className="table align-middle mb-0"><thead><tr><th>Pedido</th><th>Cotización</th><th>Cliente</th><th>Fecha</th><th>Compromiso</th><th>Fabricación</th><th>Total</th><th>Estado</th><th></th></tr></thead>
      <tbody>{items.map((item) => <tr key={item.id}><td><strong>{item.folio}</strong></td><td>{item.cotizacionFolio || "—"}</td><td>{item.clienteNombre || "—"}</td><td>{item.fechaPedido}</td><td>{item.fechaCompromiso || "Por definir"}</td><td>{item.ordenProduccionId ? <><div className="progress" style={{ minWidth: 90 }}><div className="progress-bar" style={{ width: `${Math.min(100, Number(item.porcentajeFabricacion || 0))}%` }} /></div><small>{cantidad(item.porcentajeFabricacion)}%</small></> : "—"}</td><td>{moneda(item.total)}</td><td><span className={`pv-status pv-status-${item.estado.toLowerCase()}`}>{ESTADOS[item.estado]}</span></td><td><button className="btn btn-sm btn-outline-primary" onClick={() => abrir(item.id)}><Eye size={16} /> Ver</button></td></tr>)}</tbody>
    </table>{!cargando && !items.length && <div className="pv-empty">No hay pedidos con estos filtros.</div>}</section>
    {detalle && <div className="pv-modal-backdrop" onClick={() => setDetalle(null)}><article className="pv-modal" onClick={(e) => e.stopPropagation()}>
      <button className="pv-close" onClick={() => setDetalle(null)}>×</button><span className={`pv-status pv-status-${detalle.estado.toLowerCase()}`}>{ESTADOS[detalle.estado]}</span>
      <h2>{detalle.folio}</h2><p>{detalle.clienteNombre} · {detalle.cotizacionFolio}</p>
      {detalle.ordenProduccionId && <div className="mb-3"><strong>Avance de fabricación: {cantidad(detalle.porcentajeFabricacion)}%</strong><div className="progress mt-1"><div className="progress-bar" style={{ width: `${Math.min(100, Number(detalle.porcentajeFabricacion || 0))}%` }} /></div><small>Las piezas disponibles y entregadas se muestran por separado abajo.</small></div>}
      <div className="pv-progress-grid"><span>Producto</span><span>Pedido</span><span>Producido</span><span>Reservado</span><span>Entregado</span>{detalle.detalles.map((d) => <div className="pv-progress-row" key={d.id}><strong>{d.sku}<small>{d.nombre}</small></strong><span>{cantidad(d.cantidadSolicitada)}</span><span>{cantidad(d.cantidadProducida)}</span><span>{cantidad(d.cantidadReservada)}</span><span>{cantidad(d.cantidadEntregada)}</span></div>)}</div>
      <div className="pv-total"><span>Total</span><strong>{moneda(detalle.total)}</strong></div>
      <details className="pv-pdf"><summary>Datos para el formato PDF (opcional)</summary><div className="pv-pdf-grid">
        <label>Anticipo<input type="number" min="0" step="0.01" placeholder="0.00" {...campoPdf("anticipo")} /></label>
        <label>Lugar de entrega<input {...campoPdf("lugarEntrega")} /></label>
        <label>Factura no.<input {...campoPdf("factura")} /></label>
        <label>Condiciones de venta<input {...campoPdf("condiciones")} placeholder="Se toman de la cotización si se deja vacío" /></label>
        <label>Representante<input {...campoPdf("representante")} /></label>
        <label>Observaciones<input {...campoPdf("observaciones")} /></label>
      </div></details>
      <div className="pv-actions">
        <button disabled={generandoPdf} className="btn btn-outline-primary" onClick={generarPdf}><FileDown size={17} /> {generandoPdf ? "Generando…" : "Descargar PDF"}</button>
        {!["BORRADOR", "CANCELADO"].includes(detalle.estado) && <button className="btn btn-outline-primary" onClick={() => setReciboAbierto(true)}><Truck size={17} /> Recibo de entrega</button>}
        {puedeEditar && detalle.estado === "BORRADOR" && <button disabled={procesando} className="btn btn-primary" onClick={() => ejecutar(() => confirmarPedidoVenta(detalle.id))}><ShieldCheck size={17} /> Confirmar pedido</button>}
        {puedeCrearOrden && detalle.ordenProduccionId && <button className="btn btn-primary" onClick={() => navigate(`/ordenes-produccion/${detalle.ordenProduccionId}`)}><Factory size={17} /> Ver orden de producción</button>}
        {puedeCrearOrden && !detalle.ordenProduccionId && ["CONFIRMADO", "EN_PRODUCCION"].includes(detalle.estado) && detalle.detalles.some((d) => Number(d.pendienteProduccion) > 0) && <button disabled={procesando} className="btn btn-primary" onClick={crearOrden}><Factory size={17} /> Crear orden de producción</button>}
        {puedeEditar && !["CANCELADO", "ENTREGADO"].includes(detalle.estado) && <button disabled={procesando} className="btn btn-outline-danger" onClick={() => window.confirm("¿Cancelar este pedido y liberar sus reservas?") && ejecutar(() => cancelarPedidoVenta(detalle.id))}><XCircle size={17} /> Cancelar</button>}
      </div>
    </article></div>}
    {detalle && reciboAbierto && <ReciboEntregaModal pedido={detalle} factura={formatoPdf.factura} onClose={() => setReciboAbierto(false)} />}
  </div>;
}
