import { useState } from "react";
import { CircleDot, Factory, Hammer } from "lucide-react";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import ProduccionTabs from "../components/ProduccionTabs.jsx";
import CapturaAvances from "../components/CapturaAvances.jsx";
import useTrabajoArea from "../hooks/useTrabajoArea";
import { agruparRutas, nombreArea } from "../utils/trabajoArea";
import "./ordenesProduccion.css";
import "./trabajoArea.css";

const FILTROS = { busqueda: "", estado: "", area: "" };
const ESTADOS = [
  { value: "LISTAS", label: "Con piezas listas" },
  { value: "TERMINADAS", label: "Terminadas" },
];

const cumpleEstado = (tareas, estado) => {
  const abiertas = tareas.filter((tarea) => tarea.estado !== "TERMINADA");
  if (estado === "TERMINADAS") return tareas.length > 0 && !abiertas.length;
  return estado === "LISTAS" ? abiertas.some((tarea) => Number(tarea.cantidadDisponible) > 0) : abiertas.length > 0;
};

export default function TrabajoAreaPage() {
  const { tareas, resumen, error, cargando, cargar } = useTrabajoArea();
  const [filtros, setFiltros] = useState(FILTROS);
  const set = (clave) => (valor) => setFiltros((actual) => ({ ...actual, [clave]: valor }));
  const areas = [...new Set(tareas.filter((tarea) => tarea.propia).map((tarea) => tarea.area))].sort();
  const texto = filtros.busqueda.trim().toLowerCase();
  const visibles = agruparRutas(tareas).filter(({ operaciones }) =>
    cumpleEstado(operaciones.filter((tarea) => tarea.propia && (!filtros.area || tarea.area === filtros.area)), filtros.estado)
    && (!texto || operaciones.some((tarea) => `${tarea.ordenFolio} ${tarea.pedidoFolio || ""} ${tarea.producto} ${tarea.sku} ${tarea.operacion}`.toLowerCase().includes(texto))));

  return (
    <div className="op-page">
      <header className="op-header">
        <div>
          <h1><Factory size={30} /> {resumen.area ? `Avances: ${nombreArea(resumen.area)}` : "Órdenes de producción"}</h1>
          <p>Anota cuántas piezas se hicieron en cada operación y guárdalas juntas.</p>
        </div>
      </header>
      <ProduccionTabs />
      <FiltrosBarra hayFiltros={Object.values(filtros).some(Boolean)} onLimpiar={() => setFiltros(FILTROS)}
        resultados={`${visibles.length} ${visibles.length === 1 ? "producto" : "productos"}`}>
        <FiltroBusqueda etiqueta="Buscar trabajo" placeholder="Buscar orden, producto u operación" value={filtros.busqueda} onChange={set("busqueda")} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtros.estado} opciones={ESTADOS} onChange={set("estado")} />
        {areas.length > 1 && <FiltroOpciones etiqueta="Área" icono={Hammer} value={filtros.area}
          opciones={areas.map((area) => ({ value: area, label: area }))} onChange={set("area")} />}
      </FiltrosBarra>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {cargando ? <p role="status">Cargando avances…</p> : !error && !visibles.length
        ? <div className="op-card op-empty">No hay trabajo con estos filtros. Aparecen cuando se libera una orden.</div>
        : <CapturaAvances rutas={visibles} onRegistrado={cargar} />}
    </div>
  );
}
