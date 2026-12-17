import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Boxes, History, PackageOpen, SlidersHorizontal } from "lucide-react";
import useDebouncedValue from "../../../hooks/useDebouncedValue";
import usePersistedState from "../../../hooks/usePersistedState";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import { listarProductoTerminado } from "../services/productoTerminado";
import AjusteProductoTerminadoModal from "../components/AjusteProductoTerminadoModal";
import MovimientosProductoTerminadoModal from "../components/MovimientosProductoTerminadoModal";
import "../../pedidos-venta/pages/pedidosVenta.css";
import "./productoTerminado.css";
import { antiguedad } from "../utils/antiguedad";
import { FiltroBusqueda, FiltroInterruptor, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";

const cantidad = (value) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(value || 0);

export default function ProductoTerminadoPage() {
  const puedeAjustar = hasPermission(getUser(), "ACTION_FINISHED_GOODS_ADJUST");
  const [busqueda, setBusqueda] = usePersistedState("producto-terminado:busqueda", "");
  const [soloLibres, setSoloLibres] = usePersistedState("producto-terminado:solo-libres", false);
  const [recarga, setRecarga] = useState(0);
  const [ajuste, setAjuste] = useState(null);
  const [historial, setHistorial] = useState(null);
  const texto = useDebouncedValue(busqueda, 350);
  const clave = `${texto}|${soloLibres}|${recarga}`;
  // Resultado ligado a la consulta que lo produjo: "cargando" se deriva sin setState en el efecto.
  const [resultado, setResultado] = useState({ clave: null, items: [], error: "" });
  const { items, error } = resultado;
  const cargando = resultado.clave !== clave;
  useEffect(() => {
    let activa = true;
    listarProductoTerminado({ busqueda: texto, soloLibres, size: 100 })
      .then((data) => { if (activa) setResultado({ clave, items: data.content || [], error: "" }); })
      .catch((e) => { if (activa) setResultado((r) => ({ clave, items: r.items, error: e.message || "No fue posible cargar el inventario" })); });
    return () => { activa = false; };
  }, [texto, soloLibres, clave]);

  const totales = items.reduce((a, i) => {
    const n = Number(i.cantidad || 0);
    return i.estado === "LIBRE" ? { ...a, libre: a.libre + n } : { ...a, conDueno: a.conDueno + n };
  }, { conDueno: 0, libre: 0 });
  const sinColor = items.some((i) => i.color === "SIN COLOR");

  return <div className="pv-page">
    <header className="pv-header"><div><h1><Boxes size={30} /> Producto terminado</h1><p>Cada pieza con su dueño: cliente, venta y orden. Lo libre puede ofrecerse a una venta nueva.</p></div>
      {puedeAjustar && <div className="pv-actions"><button type="button" className="btn btn-success" onClick={() => setAjuste({})}><SlidersHorizontal size={17} /> Ajustar existencia</button></div>}
    </header>
    <section className="pv-summary"><article><span>Por entregar</span><strong>{cantidad(totales.conDueno)}</strong></article><article><span>Libres</span><strong>{cantidad(totales.libre)}</strong></article><article><span>Total</span><strong>{cantidad(totales.conDueno + totales.libre)}</strong></article></section>
    {sinColor && <div className="alert alert-warning mb-0">Hay piezas «SIN COLOR» de antes de separar por color. Registra una salida de ese renglón y una entrada con su color real.</div>}
    <FiltrosBarra resultados={cargando ? null : `${items.length} ${items.length === 1 ? "renglón" : "renglones"}`}>
      <FiltroBusqueda etiqueta="Buscar" placeholder="Producto, color, cliente, venta u orden" value={busqueda} onChange={setBusqueda} />
      <FiltroInterruptor etiqueta="Solo libres" icono={PackageOpen} activo={soloLibres} onChange={setSoloLibres} />
    </FiltrosBarra>
    {error && <div className="alert alert-danger">{error}</div>}
    <section className="pv-card table-responsive"><table className="table align-middle mb-0">
      <thead><tr><th>Producto</th><th>Color</th><th className="text-end">Cantidad</th><th>Cliente</th><th>Venta</th><th>Orden</th><th>Desde</th><th>Estado</th><th aria-label="Opciones" /></tr></thead>
      <tbody>{items.map((item) => <tr key={`${item.productoId}-${item.color}-${item.pedidoId ?? "libre"}`}>
        <td><strong>{item.nombre}</strong><small className="pt-sku">{item.sku}</small></td>
        <td>{item.color}</td>
        <td className="text-end"><strong>{cantidad(item.cantidad)}</strong></td>
        <td>{item.clienteNombre || "—"}</td>
        <td>{item.pedidoId ? <Link to={`/ventas/${item.pedidoId}`}>{item.pedidoFolio}</Link> : "—"}{item.fechaCompromiso && <small className="pt-sku">Compromiso {new Date(`${item.fechaCompromiso}T00:00:00`).toLocaleDateString("es-MX")}</small>}</td>
        <td>{item.ordenId ? <Link to={`/ordenes-produccion/${item.ordenId}`}>{item.ordenFolio}</Link> : "—"}</td>
        <td title={item.desde ? new Date(item.desde).toLocaleString("es-MX") : undefined}>{antiguedad(item.desde)}</td>
        <td>{item.estado === "LIBRE" ? <span className="pv-status pt-libre">Libre</span> : <span className="pv-status pv-status-listo">Por entregar</span>}</td>
        <td className="text-end"><span className="pt-acciones">
          <button type="button" className="btn btn-sm btn-outline-secondary" title="Movimientos" aria-label={`Movimientos de ${item.sku} ${item.color}`} onClick={() => setHistorial(item)}><History size={15} /></button>
          {puedeAjustar && item.estado === "LIBRE" && <button type="button" className="btn btn-sm btn-outline-success" title="Ajustar" aria-label={`Ajustar ${item.sku} ${item.color}`} onClick={() => setAjuste(item)}><SlidersHorizontal size={15} /></button>}
        </span></td>
      </tr>)}</tbody>
    </table>{!cargando && !items.length && <div className="pv-empty">{soloLibres ? "No hay piezas libres." : "Todavía no hay producto terminado registrado."}</div>}</section>
    {ajuste && <AjusteProductoTerminadoModal inicial={ajuste} onClose={() => setAjuste(null)} onGuardado={() => { setAjuste(null); setRecarga((n) => n + 1); }} />}
    {historial && <MovimientosProductoTerminadoModal renglon={historial} onClose={() => setHistorial(null)} />}
  </div>;
}
