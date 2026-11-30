import { useEffect, useState } from "react";
import { Boxes, Search } from "lucide-react";
import useDebouncedValue from "../../../hooks/useDebouncedValue";
import usePersistedState from "../../../hooks/usePersistedState";
import { listarProductoTerminado } from "../services/productoTerminado";
import "../../pedidos-venta/pages/pedidosVenta.css";
import { FiltroBusqueda, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";

const cantidad = (value) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(value || 0);

export default function ProductoTerminadoPage() {
  const [busqueda, setBusqueda] = usePersistedState("producto-terminado:busqueda", "");
  const texto = useDebouncedValue(busqueda, 350);
  // Resultado ligado a la busqueda que lo produjo: "cargando" se deriva sin setState en el efecto.
  const [resultado, setResultado] = useState({ texto: null, items: [], error: "" });
  const { items, error } = resultado;
  const cargando = resultado.texto !== texto;
  useEffect(() => {
    let activa = true;
    listarProductoTerminado({ busqueda: texto, size: 100 })
      .then((data) => { if (activa) setResultado({ texto, items: data.content || [], error: "" }); })
      .catch((e) => { if (activa) setResultado((r) => ({ texto, items: r.items, error: e.message || "No fue posible cargar el inventario" })); });
    return () => { activa = false; };
  }, [texto]);
  const totales = items.reduce((a, i) => ({ existencia: a.existencia + Number(i.existencia || 0), reservado: a.reservado + Number(i.reservado || 0), disponible: a.disponible + Number(i.disponible || 0) }), { existencia: 0, reservado: 0, disponible: 0 });
  return <div className="pv-page">
    <header className="pv-header"><div><h1><Boxes size={30} /> Producto terminado</h1><p>Existencias generadas por producción y reservas comprometidas con pedidos.</p></div></header>
    <section className="pv-summary"><article><span>Existencia</span><strong>{cantidad(totales.existencia)}</strong></article><article><span>Reservado</span><strong>{cantidad(totales.reservado)}</strong></article><article><span>Disponible</span><strong>{cantidad(totales.disponible)}</strong></article></section>
    <FiltrosBarra resultados={cargando ? null : `${items.length} ${items.length === 1 ? "producto" : "productos"}`}>
      <FiltroBusqueda etiqueta="Buscar producto" placeholder="Buscar SKU o producto" value={busqueda} onChange={setBusqueda} />
    </FiltrosBarra>
    {error && <div className="alert alert-danger">{error}</div>}
    <section className="pv-card table-responsive"><table className="table align-middle mb-0"><thead><tr><th>SKU</th><th>Producto</th><th>Existencia</th><th>Reservado</th><th>Disponible</th><th>Actualización</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><strong>{item.sku}</strong></td><td>{item.nombre}</td><td>{cantidad(item.existencia)}</td><td>{cantidad(item.reservado)}</td><td><strong>{cantidad(item.disponible)}</strong></td><td>{item.fechaActualizacion ? new Date(item.fechaActualizacion).toLocaleString("es-MX") : "—"}</td></tr>)}</tbody></table>{!cargando && !items.length && <div className="pv-empty">Todavía no hay producto terminado registrado.</div>}</section>
  </div>;
}
