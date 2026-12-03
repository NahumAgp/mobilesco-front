import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleDot, Factory, GitBranch, Plus, Search, TriangleAlert } from "lucide-react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import useActualizacionEnVivo from "../../../hooks/useActualizacionEnVivo";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { getUser, hasPermission } from "../../auth/services/authService";
import { listarOrdenesProduccion } from "../services/ordenesProduccion";
import ProduccionTabs from "../components/ProduccionTabs.jsx";
import "./ordenesProduccion.css";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";

const ESTADOS = { BORRADOR: "Borrador", LIBERADA: "Liberada", EN_PROCESO: "En proceso", TERMINADA: "Terminada", CANCELADA: "Cancelada" };
const FILTROS_DEFAULT = { busqueda: "", estado: "", origen: "" };

export default function OrdenesProduccionPage() {
  const navigate = useNavigate();
  const puedeCrear = hasPermission(getUser(), "ACTION_PRODUCTION_ORDERS_CREATE");
  const [items, setItems] = useState([]);
  const [filtros, setFiltros] = usePersistedState("ordenes-produccion:filtros", FILTROS_DEFAULT);
  const busquedaDebounced = useDebouncedValue(filtros.busqueda, 350);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useActualizacionEnVivo(() => setVersion((actual) => actual + 1));

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setCargando(true);
        const data = await listarOrdenesProduccion({
          busqueda: busquedaDebounced,
          estado: filtros.estado,
          origen: filtros.origen,
          size: 50
        });
        setItems(data.content || []);
        setError("");
      } catch (err) { setError(err.message || "No fue posible cargar las órdenes"); }
      finally { setCargando(false); }
    }, 150);
    return () => clearTimeout(timer);
  }, [busquedaDebounced, filtros.estado, filtros.origen, version]);

  const set = (key, value) => setFiltros((current) => ({ ...current, [key]: value }));
  return <div className="op-page">
    <header className="op-header"><div><h1><Factory size={30} /> Órdenes de producción</h1><p>Planea materiales, operaciones y avances de fabricación.</p></div>
      {puedeCrear && <button className="btn btn-primary" onClick={() => navigate("/ordenes-produccion/nueva")}><Plus size={18} /> Nueva orden</button>}
    </header>
    <ProduccionTabs />
    <FiltrosBarra hayFiltros={Boolean(filtros.busqueda || filtros.estado || filtros.origen)} onLimpiar={() => { set("busqueda", ""); set("estado", ""); set("origen", ""); }}>
      <FiltroBusqueda etiqueta="Buscar orden" placeholder="Buscar folio, producto o cliente" value={filtros.busqueda} onChange={(v) => set("busqueda", v)} />
      <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtros.estado} opciones={Object.entries(ESTADOS).map(([value, label]) => ({ value, label }))} onChange={(v) => set("estado", v)} />
      <FiltroOpciones etiqueta="Origen" icono={GitBranch} value={filtros.origen} opciones={[{ value: "MANUAL", label: "Manual" }, { value: "PEDIDO_VENTA", label: "Pedido de venta" }, { value: "COTIZACION", label: "Cotización (flujo anterior)" }]} onChange={(v) => set("origen", v)} />
    </FiltrosBarra>
    {error && <div className="alert alert-danger">{error}</div>}
    <section className="op-card table-responsive"><table className="table align-middle mb-0"><thead><tr><th>Folio</th><th>Origen</th><th>Cliente</th><th>Inicio</th><th>Compromiso</th><th>Avance</th><th>Estado</th></tr></thead>
      <tbody>{items.map((item) => <tr key={item.id} className="op-row" onClick={() => navigate(`/ordenes-produccion/${item.id}`)}>
        <td><strong>{item.folio}</strong>{item.tieneFaltantes && <TriangleAlert className="text-warning ms-2" size={17} aria-label="Tiene faltantes" />}</td>
        <td>{item.origen === "PEDIDO_VENTA" ? "Pedido de venta" : item.origen === "COTIZACION" ? "Cotización" : "Manual"}</td><td>{item.clienteNombre || "Sin cliente"}</td><td>{item.fechaInicioProgramada || "—"}</td><td>{item.fechaCompromiso || "—"}</td>
        <td><div className="progress" title={`${item.porcentajeFabricacion || 0}% fabricado`}><div className="progress-bar" style={{ width: `${Math.min(100, item.porcentajeFabricacion || 0)}%` }} /></div><small>{item.porcentajeFabricacion || 0}% fabricación · {item.porcentajeAvance || 0}% producto terminado</small></td>
        <td><span className={`op-status op-status-${item.estado.toLowerCase()}`}>{ESTADOS[item.estado]}</span></td>
      </tr>)}</tbody></table>
      {!cargando && !items.length && <div className="op-empty">No hay órdenes con estos filtros.</div>}
    </section>
  </div>;
}
