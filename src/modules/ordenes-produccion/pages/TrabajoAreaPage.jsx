import { useState } from "react";
import { CircleDot, Factory, Hammer } from "lucide-react";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import ProduccionTabs from "../components/ProduccionTabs.jsx";
import TareaArea from "../components/TareaArea.jsx";
import useTrabajoArea from "../hooks/useTrabajoArea";
import { nombreArea } from "../utils/trabajoArea";
import "./ordenesProduccion.css";
import "./trabajoArea.css";

const FILTROS = { busqueda: "", estado: "", area: "" };
const ESTADOS = [
  { value: "LISTAS", label: "Con piezas listas" },
  { value: "TERMINADAS", label: "Terminadas" },
];

const cumpleEstado = (tarea, estado) => {
  const terminada = tarea.estado === "TERMINADA";
  if (estado === "TERMINADAS") return terminada;
  return !terminada && (estado !== "LISTAS" || Number(tarea.cantidadDisponible) > 0);
};

export default function TrabajoAreaPage() {
  const { tareas, resumen, error, cargando, cargar } = useTrabajoArea();
  const [filtros, setFiltros] = useState(FILTROS);
  const set = (clave) => (valor) => setFiltros((actual) => ({ ...actual, [clave]: valor }));
  const areas = [...new Set(tareas.map((tarea) => tarea.area))].sort();
  const texto = filtros.busqueda.trim().toLowerCase();
  const visibles = tareas.filter((tarea) => cumpleEstado(tarea, filtros.estado)
    && (!filtros.area || tarea.area === filtros.area)
    && (!texto || `${tarea.ordenFolio} ${tarea.pedidoFolio || ""} ${tarea.producto} ${tarea.sku} ${tarea.operacion}`.toLowerCase().includes(texto)));

  return (
    <div className="op-page">
      <header className="op-header">
        <div>
          <h1><Factory size={30} /> {resumen.area ? `Avances: ${nombreArea(resumen.area)}` : "Órdenes de producción"}</h1>
          <p>Registra las piezas terminadas en cada operación.</p>
        </div>
      </header>
      <ProduccionTabs />
      <FiltrosBarra hayFiltros={Object.values(filtros).some(Boolean)} onLimpiar={() => setFiltros(FILTROS)}
        resultados={`${visibles.length} ${visibles.length === 1 ? "tarea" : "tareas"}`}>
        <FiltroBusqueda etiqueta="Buscar tarea" placeholder="Buscar orden, producto u operación" value={filtros.busqueda} onChange={set("busqueda")} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtros.estado} opciones={ESTADOS} onChange={set("estado")} />
        {areas.length > 1 && <FiltroOpciones etiqueta="Área" icono={Hammer} value={filtros.area}
          opciones={areas.map((area) => ({ value: area, label: area }))} onChange={set("area")} />}
      </FiltrosBarra>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {cargando ? <p role="status">Cargando avances…</p> : !error && !visibles.length
        ? <div className="op-card op-empty">No hay tareas con estos filtros. Aparecen cuando se libera una orden.</div>
        : <div className="tareas-area">{visibles.map((tarea) => (
          <TareaArea key={tarea.operacionId} tarea={tarea} mostrarArea={areas.length > 1} onRegistrado={cargar} />
        ))}</div>}
    </div>
  );
}
