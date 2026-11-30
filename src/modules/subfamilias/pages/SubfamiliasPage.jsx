import { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { uniqueOptionsByLabel } from "../../../utils/uniqueOptions.js";
import { obtenerFamiliasActivas } from "../../familias/services/familias.js";
import { useSubfamilias } from "../hooks/useSubfamilias.js";
import SubfamiliasTable from "./SubfamiliasTable.jsx";
import "../../familias/pages/FamiliasPage.css";
import { getUser, hasPermission } from "../../auth/services/authService";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { Layers, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  familiaFiltroId: "",
  soloActivos: false
};

const getLista = (respuesta) => {
  if (Array.isArray(respuesta)) return respuesta;
  if (Array.isArray(respuesta?.content)) return respuesta.content;
  return [];
};

const getFamiliaLabel = (familia = {}) =>
  [familia.lineaNombre || familia.linea?.nombre, familia.nombre].filter(Boolean).join(" / ")
  || familia.codigo
  || `Familia ${familia.id ?? familia.familiaId}`;

export default function SubfamiliasPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_SUBFAMILIES_CREATE");
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("subfamilias"));
  usePersistedPagination("subfamilias", page);
  const [filtros, setFiltros] = usePersistedState("subfamilias:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, familiaFiltroId, soloActivos } = filtros;
  const [sortField, setSortField] = useState("nombre");
  const [sortDirection, setSortDirection] = useState("asc");
  const [familiasDisponibles, setFamiliasDisponibles] = useState([]);

  const busqueda = useDebouncedValue(busquedaInput, 350);
  const terminoBusqueda = busqueda.toLowerCase().trim().replace(/\s+/g, " ");
  const {
    subfamilias,
    pageInfo,
    loadingLista,
    error,
    cambiarEstadoSubfamilia
  } = useSubfamilias({
    page,
    sortBy: sortField,
    direction: sortDirection,
    busqueda: terminoBusqueda,
    activo: soloActivos ? true : null,
    familiaId: familiaFiltroId || ""
  });

  const totalElements = pageInfo.totalElements ?? 0;
  const totalPages = pageInfo.totalPages ?? 0;
  const hayFiltrosActivos = Boolean(busquedaInput.trim()) || Boolean(familiaFiltroId) || soloActivos;

  useEffect(() => {
    obtenerFamiliasActivas()
      .then((respuesta) => setFamiliasDisponibles(uniqueOptionsByLabel(getLista(respuesta), getFamiliaLabel)))
      .catch(() => setFamiliasDisponibles([]));
  }, []);

  useEffect(() => {
    if (!loadingLista && totalPages > 0 && page >= totalPages) {
      const timer = window.setTimeout(() => setPage(totalPages - 1), 0);
      return () => window.clearTimeout(timer);
    }
  }, [loadingLista, page, totalPages]);

  const manejarCambioEstado = async (subfamilia) => {
    try {
      const nuevoEstado = !subfamilia.activo;
      await cambiarEstadoSubfamilia(subfamilia.id, nuevoEstado);
      setToastType("success");
      setToastMessage(nuevoEstado ? "Subfamilia activada correctamente" : "Subfamilia desactivada correctamente");
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado de la subfamilia");
    }
  };

  const manejarOrden = (campo) => {
    if (sortField === campo) {
      setSortDirection((actual) => (actual === "asc" ? "desc" : "asc"));
    } else {
      setSortField(campo);
      setSortDirection("asc");
    }
    setPage(0);
  };

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      <PageHeader
        title="Catálogo de Subfamilias"
        subtitle="Clasificación intermedia entre familia y modelo"
        actions={
          canCreate && <button className="btn familias-brand-primary" onClick={() => navigate("/subfamilias/nuevo")}>
            Nueva subfamilia
          </button>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || familiaFiltroId)} onLimpiar={() => { setFiltros((a) => ({ ...a, busqueda: "", familiaFiltroId: "" })); setPage(0); }}>
        <FiltroBusqueda etiqueta="Buscar" placeholder="Buscar código, nombre, familia o línea" value={busquedaInput} onChange={(v) => { setFiltros((a) => ({ ...a, busqueda: v })); setPage(0); }} />
        <FiltroOpciones etiqueta="Familia" icono={Layers} value={familiaFiltroId} opciones={familiasDisponibles.map((familia) => ({ value: String(familia.id ?? familia.familiaId), label: getFamiliaLabel(familia) }))} onChange={(v) => { setFiltros((a) => ({ ...a, familiaFiltroId: v })); setPage(0); }} />
        <FiltroInterruptor etiqueta="Solo activas" icono={ToggleRight} activo={soloActivos} onChange={(v) => { setFiltros((a) => ({ ...a, soloActivos: v })); setPage(0); }} />
      </FiltrosBarra>
      </div>

      <div className="familias-page-shell">
        <SubfamiliasTable
          data={subfamilias}
          onEditar={(subfamilia) => navigate(`/subfamilias/${subfamilia.id}`)}
          onCambiarEstado={manejarCambioEstado}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={manejarOrden}
        />

        {totalElements > 0 && (
          <CatalogPagination
            currentPage={page}
            totalPages={totalPages}
            totalElements={totalElements}
            pageSize={tamanoPagina}
            currentCount={subfamilias.length}
            itemLabel="subfamilias"
            summary={hayFiltrosActivos ? `Mostrando ${subfamilias.length} de ${totalElements} coincidencias` : undefined}
            ariaLabel="Paginacion de subfamilias"
            onPageChange={setPage}
            className="familias-pagination-panel"
          />
        )}
      </div>
    </>
  );
}
