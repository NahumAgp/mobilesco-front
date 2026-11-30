import { Package, Search } from "lucide-react";
import { FiltroFechas, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";

export default function KardexFiltros({
  insumos,
  insumoSeleccionado,
  onInsumoChange,
  fechaInicio,
  fechaFin,
  onFechaInicioChange,
  onFechaFinChange,
  usarFiltroFechas,
  onUsarFiltroFechasChange,
  onConsultar,
  onLimpiar,
  loading
}) {
  const cambiarFechas = ({ desde, hasta }) => {
    onFechaInicioChange(desde);
    onFechaFinChange(hasta);
    onUsarFiltroFechasChange(Boolean(desde || hasta));
  };

  return (
    <FiltrosBarra hayFiltros={Boolean(insumoSeleccionado || usarFiltroFechas)} onLimpiar={onLimpiar}>
      <FiltroOpciones
        etiqueta="Insumo"
        icono={Package}
        value={insumoSeleccionado}
        opciones={insumos.map((ins) => ({ value: String(ins.id), label: `${ins.nombre} (${ins.unidadMedida?.simbolo || "?"})` }))}
        onChange={onInsumoChange}
      />
      <FiltroFechas
        etiqueta="Fechas"
        desde={usarFiltroFechas ? fechaInicio : ""}
        hasta={usarFiltroFechas ? fechaFin : ""}
        onChange={cambiarFechas}
      />
      <button type="button" className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2" onClick={onConsultar} disabled={loading}>
        {loading ? <span className="spinner-border spinner-border-sm" /> : <Search size={15} />}
        {loading ? "Consultando..." : "Consultar"}
      </button>
    </FiltrosBarra>
  );
}
