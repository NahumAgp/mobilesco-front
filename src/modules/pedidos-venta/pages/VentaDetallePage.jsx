import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Factory, FileDown, ShieldCheck, Truck, XCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useActualizacionEnVivo from "../../../hooks/useActualizacionEnVivo";
import { getUser, hasPermission } from "../../auth/services/authService";
import { crearOrdenDesdePedido } from "../../ordenes-produccion/services/ordenesProduccion";
import CobrosVenta from "../components/CobrosVenta.jsx";
import ReciboEntregaModal from "../components/ReciboEntregaModal.jsx";
import { cancelarPedidoVenta, confirmarPedidoVenta, listarEntregasVenta, obtenerCuentaVenta, obtenerPedidoVenta, registrarEntregaVenta } from "../services/pedidosVenta";
import { descargarPdfPedido } from "../utils/pedidoPdf";
import { avanceVenta, cantidad, ESTADOS_VENTA, fecha, fechaHora, moneda } from "../utils/ventas.js";
import "./pedidosVenta.css";
import "./ventas.css";

const FORMATO_PDF = { anticipo: "", lugarEntrega: "MISMO", factura: "", condiciones: "", representante: "", observaciones: "" };
const anticipos = (cuenta) => (cuenta?.pagos || []).filter((p) => p.tipo === "ANTICIPO" && !p.fechaAnulacion).reduce((s, p) => s + Number(p.monto), 0);

function Paso({ titulo, valor, porcentaje }) {
  return <li className={porcentaje >= 100 ? "is-completo" : ""}>
    <span>{titulo}</span><strong>{valor}</strong>
    <div className="progress" role="progressbar" aria-label={titulo} aria-valuenow={porcentaje} aria-valuemin="0" aria-valuemax="100"><div className="progress-bar" style={{ width: `${porcentaje}%` }} /></div>
  </li>;
}

export default function VentaDetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const usuario = getUser();
  const puedeEditar = hasPermission(usuario, "ACTION_SALES_ORDERS_EDIT");
  const puedeEntregar = hasPermission(usuario, "ACTION_SALES_DELIVERIES");
  const verCobros = hasPermission(usuario, "VIEW_ACCOUNTS_RECEIVABLE");
  const verOrden = hasPermission(usuario, "VIEW_PRODUCTION_ORDERS");
  const puedeCrearOrden = verOrden && hasPermission(usuario, "ACTION_PRODUCTION_ORDERS_CREATE");
  const [venta, setVenta] = useState(null);
  const [cuenta, setCuenta] = useState(null);
  const [entregas, setEntregas] = useState([]);
  const [porEntregar, setPorEntregar] = useState({});
  const [formatoPdf, setFormatoPdf] = useState(FORMATO_PDF);
  const [reciboAbierto, setReciboAbierto] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const campoPdf = (campo) => ({ value: formatoPdf[campo], onChange: (e) => setFormatoPdf((v) => ({ ...v, [campo]: e.target.value })) });

  const cargar = useCallback(async () => {
    const [v, c, e] = await Promise.all([obtenerPedidoVenta(id), verCobros ? obtenerCuentaVenta(id) : null, listarEntregasVenta(id)]);
    setVenta(v); setCuenta(c); setEntregas(e);
    return v;
  }, [id, verCobros]);

  useEffect(() => {
    setVenta(null); setError(""); setPorEntregar({});
    cargar().then((v) => setFormatoPdf({ ...FORMATO_PDF, representante: v.cerradoPor || "" }))
      .catch((e) => setError(e.message || "No fue posible abrir la venta"));
  }, [cargar]);

  useActualizacionEnVivo(() => { if (!procesando) cargar().catch(() => {}); });

  const ejecutar = async (accion) => {
    try { setProcesando(true); setError(""); await accion(); }
    catch (e) { setError(e.message || "No fue posible actualizar la venta"); }
    finally { setProcesando(false); }
  };
  const volver = <Link className="vt-volver" to="/ventas"><ArrowLeft size={16} /> Ventas</Link>;
  if (!venta) return <div className="pv-page">{volver}{error ? <div className="alert alert-danger" role="alert">{error}</div> : <p>Cargando venta…</p>}</div>;

  const avance = avanceVenta({ ...venta, cobro: cuenta?.cobro });
  const activa = !["BORRADOR", "CANCELADO", "ENTREGADO"].includes(venta.estado);
  const hayListas = puedeEntregar && activa && venta.detalles.some((d) => Number(d.cantidadReservada) > 0);
  // Se propone entregar todo lo listo, salvo que se haya escrito otra cantidad.
  const entregarAhora = (d) => porEntregar[d.id] ?? (Number(d.cantidadReservada) > 0 ? String(Number(d.cantidadReservada)) : "");
  const partidas = venta.detalles.map((d) => ({ detalleId: d.id, cantidad: Number(entregarAhora(d)) })).filter((p) => p.cantidad > 0);

  const entregar = (e) => {
    e.preventDefault();
    const piezas = partidas.reduce((s, p) => s + p.cantidad, 0);
    if (!window.confirm(`Se registrará la entrega de ${cantidad(piezas)} ${piezas === 1 ? "pieza" : "piezas"} y saldrán de la existencia. ¿Continuar?`)) return;
    ejecutar(async () => { await registrarEntregaVenta(id, { partidas }); setPorEntregar({}); await cargar(); });
  };
  const crearOrden = () => window.confirm("Se creará una orden por las piezas que faltan. ¿Continuar?")
    && ejecutar(async () => { const orden = await crearOrdenDesdePedido(venta.id, {}); navigate(`/ordenes-produccion/${orden.id}`); });
  const generarPdf = () => ejecutar(() => descargarPdfPedido(venta, {
    ...formatoPdf, anticipo: formatoPdf.anticipo === "" ? anticipos(cuenta) : Number(formatoPdf.anticipo)
  }));

  return <div className="pv-page">
    {volver}
    <header className="pv-header vt-encabezado"><div>
      <h1>{venta.folio} <span className={`pv-status pv-status-${venta.estado.toLowerCase()}`}>{ESTADOS_VENTA[venta.estado]}</span></h1>
      <p>{venta.clienteNombre || "Sin cliente"}</p>
    </div>
    <div className="pv-actions">
      <button disabled={procesando} className="btn btn-outline-primary" onClick={generarPdf}><FileDown size={17} /> Descargar PDF</button>
      {!["BORRADOR", "CANCELADO"].includes(venta.estado) && <button className="btn btn-outline-primary" onClick={() => setReciboAbierto(true)}><Truck size={17} /> Recibo de entrega</button>}
      {verOrden && venta.ordenProduccionId && <button className="btn btn-outline-primary" onClick={() => navigate(`/ordenes-produccion/${venta.ordenProduccionId}`)}><Factory size={17} /> Ver orden de producción</button>}
      {puedeCrearOrden && !venta.ordenProduccionId && ["CONFIRMADO", "EN_PRODUCCION", "PARCIALMENTE_ENTREGADO"].includes(venta.estado) && venta.detalles.some((d) => Number(d.pendienteProduccion) > 0)
        && <button disabled={procesando} className="btn btn-primary" onClick={crearOrden}><Factory size={17} /> Crear orden de producción</button>}
      {puedeEditar && venta.estado === "BORRADOR" && <button disabled={procesando} className="btn btn-primary" onClick={() => ejecutar(async () => { await confirmarPedidoVenta(id); await cargar(); })}><ShieldCheck size={17} /> Confirmar venta</button>}
      {puedeEditar && !["CANCELADO", "ENTREGADO"].includes(venta.estado) && !avance.entregadas && <button disabled={procesando} className="btn btn-outline-danger"
        onClick={() => window.confirm("¿Cancelar esta venta? También se cancela su producción.") && ejecutar(async () => { await cancelarPedidoVenta(id); await cargar(); })}><XCircle size={17} /> Cancelar venta</button>}
    </div></header>
    {error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}

    {!["BORRADOR", "CANCELADO"].includes(venta.estado) && <ol className="vt-pasos" aria-label="Avance de la venta">
      <Paso titulo="Venta cerrada" valor={fecha(venta.fechaPedido)} porcentaje={100} />
      <Paso titulo="Fabricación" valor={`${avance.fabricacion}%`} porcentaje={avance.fabricacion} />
      <Paso titulo="Entrega" valor={`${cantidad(avance.entregadas)} de ${cantidad(avance.pedidas)} piezas`} porcentaje={avance.entrega} />
      {avance.cobro !== null && <Paso titulo="Cobro" valor={`${avance.cobro}%`} porcentaje={avance.cobro} />}
    </ol>}

    <section className="pv-card vt-seccion"><h2>Datos de la venta</h2><dl className="vt-datos">
      <div><dt>Cerró la venta</dt><dd>{venta.cerradoPor}</dd></div>
      <div><dt>Fecha y hora</dt><dd>{fechaHora(venta.fechaCierre)}</dd></div>
      <div><dt>Cliente</dt><dd>{venta.clienteNombre || "Sin cliente"}</dd></div>
      {venta.cotizacionFolio && <div><dt>Cotización</dt><dd>{venta.cotizacionFolio}</dd></div>}
      <div><dt>Fecha compromiso</dt><dd>{fecha(venta.fechaCompromiso) || "Por definir"}</dd></div>
      <div><dt>Total</dt><dd>{moneda(venta.total)}</dd></div>
      {venta.canceladoPor && <div><dt>Canceló la venta</dt><dd>{venta.canceladoPor}, {fechaHora(venta.fechaCancelacion)}</dd></div>}
    </dl></section>

    <form className="pv-card vt-seccion" onSubmit={entregar}><h2>Productos y entregas</h2>
      <div className="table-responsive"><table className="table align-middle mb-0">
        <thead><tr><th>Producto</th><th className="text-end">Pedidas</th><th className="text-end">Listas</th><th className="text-end">Entregadas</th>{hayListas && <th>Entregar ahora</th>}</tr></thead>
        <tbody>{venta.detalles.map((d) => <tr key={d.id}>
          <td><strong>{d.nombre}</strong><small>{d.sku}</small></td>
          <td className="text-end">{cantidad(d.cantidadSolicitada)}</td><td className="text-end">{cantidad(d.cantidadReservada)}</td><td className="text-end">{cantidad(d.cantidadEntregada)}</td>
          {hayListas && <td>{Number(d.cantidadReservada) > 0 && <input type="number" className="form-control form-control-sm vt-cantidad" min="0" max={Number(d.cantidadReservada)} step="1"
            aria-label={`Piezas a entregar de ${d.nombre}`} value={entregarAhora(d)} onChange={(e) => setPorEntregar((c) => ({ ...c, [d.id]: e.target.value }))} />}</td>}
        </tr>)}</tbody>
      </table></div>
      {hayListas && <div className="vt-form-acciones"><button className="btn btn-primary" disabled={procesando || !partidas.length}><Truck size={17} /> Registrar entrega</button></div>}
      {entregas.length > 0 && <ul className="vt-lista">{entregas.map((e) => <li key={e.id}><div><strong>{cantidad(e.cantidad)} × {e.producto}</strong><small>Entregó {e.registradoPor}, {fechaHora(e.fechaRegistro)}</small></div></li>)}</ul>}
    </form>

    {cuenta && <CobrosVenta key={venta.id} venta={venta} cuenta={cuenta} onCambio={setCuenta} />}

    <details className="pv-pdf"><summary>Datos para el PDF (opcional)</summary><div className="pv-pdf-grid">
      <label>Anticipo<input type="number" min="0" step="0.01" placeholder={anticipos(cuenta).toFixed(2)} {...campoPdf("anticipo")} /></label>
      <label>Lugar de entrega<input {...campoPdf("lugarEntrega")} /></label>
      <label>Factura no.<input {...campoPdf("factura")} /></label>
      <label>Condiciones de venta<input {...campoPdf("condiciones")} placeholder="Se toman de la cotización si se deja vacío" /></label>
      <label>Representante<input {...campoPdf("representante")} /></label>
      <label>Observaciones<input {...campoPdf("observaciones")} /></label>
    </div></details>
    {reciboAbierto && <ReciboEntregaModal pedido={venta} factura={formatoPdf.factura} onClose={() => setReciboAbierto(false)} />}
  </div>;
}
