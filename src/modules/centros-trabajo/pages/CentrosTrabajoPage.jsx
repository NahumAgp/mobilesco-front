import React, { useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useCentrosTrabajo } from "../hooks/useCentrosTrabajo";
import CentrosTrabajoTable from "./CentrosTrabajoTable.jsx";

import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  soloActivos: false
};

export default function CentrosTrabajoPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });

  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_WORK_CENTERS_CREATE");
  const canEdit = hasPermission(getUser(), "ACTION_WORK_CENTERS_EDIT");
  const canDelete = hasPermission(getUser(), "ACTION_WORK_CENTERS_DELETE");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");

  const [filtros, setFiltros] = usePersistedState("centros-trabajo:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstatus, soloActivos } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [page, setPage] = useState(() => getInitialPaginationPage("centros-trabajo"));
  usePersistedPagination("centros-trabajo", page);

  const {
    centrosTrabajo,
    pageInfo,
    error,
    eliminarCentroTrabajo
  } = useCentrosTrabajo({
    page,
    size: tamanoPagina,
    busqueda,
    estatus: filtroEstatus,
    soloActivos
  });

  const abrirEditar = (centro) => {
    navigate(`/centros-trabajo/${centro.id}`);
  };

  const manejarEliminar = async (id) => {

    const confirmacion = window.confirm("¿Seguro que deseas desactivar este centro de trabajo? Podrás reactivarlo desde su ficha.");
    if (!confirmacion) return;

    try {

      await eliminarCentroTrabajo(id);

      setToastType("success");
      setToastMessage("Centro de trabajo desactivado correctamente");

    } catch {

      setToastType("danger");
      setToastMessage("Error al desactivar centro de trabajo");
    }
  };

  const totalPages = Math.max(pageInfo.totalPages || 0, 1);
  const safePage = Math.min(page, totalPages - 1);
  
  return (
    <>
      <Toast
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage("")}
      />

      <PageHeader
        title="Centros de Trabajo"
        subtitle="Catálogo de máquinas y estaciones de trabajo"
        actions={
          canCreate && <button
            className="btn btn-success"
            onClick={() => navigate("/centros-trabajo/nuevo")}
          >
            Nuevo Centro
          </button>
        }
      />

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroEstatus !== "TODOS" || soloActivos)} onLimpiar={() => { setFiltros(FILTROS_DEFAULT); setPage(0); }}>
        <FiltroBusqueda etiqueta="Buscar centro" placeholder="Código, nombre o descripción" value={busquedaInput} onChange={(v) => { setFiltros((a) => ({ ...a, busqueda: v })); setPage(0); }} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => { setFiltros((a) => ({ ...a, filtroEstatus: v })); setPage(0); }} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => { setFiltros((a) => ({ ...a, soloActivos: v })); setPage(0); }} />
      </FiltrosBarra>
      </div>

      <CentrosTrabajoTable
        data={centrosTrabajo}
        onEditar={abrirEditar}
        onEliminar={manejarEliminar}
        canEdit={canEdit}
        canDelete={canDelete}
      />

      <CatalogPagination
        currentPage={safePage}
        totalPages={totalPages}
        totalElements={pageInfo.totalElements || 0}
        pageSize={tamanoPagina}
        currentCount={centrosTrabajo.length}
        itemLabel="centros"
        ariaLabel="Paginacion de centros de trabajo"
        onPageChange={setPage}
        className="mt-3"
      />
    </>
  );
}
