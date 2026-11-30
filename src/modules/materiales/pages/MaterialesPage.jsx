// pages/Materiales/MaterialesPage.jsx
import React, { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useMateriales } from "../hooks/useMateriales";
import MaterialesTable from "./MaterialesTable.jsx";

import { materialGateway } from "../services/materialGateway.js";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import "./MaterialesPage.css";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  soloActivos: false
};

export default function MaterialesPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_MATERIALS_CREATE");
  const canExport = hasPermission(getUser(), "ACTION_MATERIALS_EXPORT");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("materiales"));
  usePersistedPagination("materiales", page);
  const [filtros, setFiltros] = usePersistedState("materiales:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstatus, soloActivos } = filtros;
  const [sortField] = useState("nombre");
  const [sortDirection] = useState("asc");
  const [exportandoExcel, setExportandoExcel] = useState(false);
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const terminoBusqueda = busqueda.toLowerCase().trim().replace(/\s+/g, " ");
  const filtroActivo = soloActivos
    ? true
    : filtroEstatus === "ACTIVO"
      ? true
      : filtroEstatus === "INACTIVO"
        ? false
        : null;

  const {
    materiales,
    pageInfo,
    loadingLista,
    error,
    cambiarEstadoMaterial
  } = useMateriales({
    page,
    size: tamanoPagina,
    sortBy: sortField,
    direction: sortDirection,
    busqueda: terminoBusqueda,
    activo: filtroActivo
  });

  const totalElements = pageInfo.totalElements ?? 0;
  const totalPages = pageInfo.totalPages ?? 0;

  const hayFiltrosActivos = Boolean(busquedaInput.trim()) || filtroEstatus !== "TODOS" || soloActivos;
  const mostrarVacio = !loadingLista && !error && !hayFiltrosActivos && totalElements === 0;
  const mostrarSinCoincidencias = !loadingLista && !error && hayFiltrosActivos && totalElements === 0;

  useEffect(() => {
    if (!loadingLista && totalPages > 0 && page >= totalPages) {
      const nextPage = totalPages - 1;
      const timer = window.setTimeout(() => {
        setPage(nextPage);
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [loadingLista, page, totalPages, tamanoPagina]);

  const abrirEditar = (material) => {
    navigate(`/materiales/${material.id}`);
  };

  const manejarCambioEstado = async (material) => {
    try {
      const nuevoEstado = !material.activo;
      await cambiarEstadoMaterial(material.id, nuevoEstado);
      setToastType("success");
      setToastMessage(
        nuevoEstado ? "Material activado correctamente" : "Material desactivado correctamente"
      );
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado del material");
    }
  };

  const exportarExcel = async () => {
    try {
      setExportandoExcel(true);

      const blob = await materialGateway.exportarMaterialesExcel({
        activo: filtroActivo ?? undefined,
        busqueda: busquedaInput.toLowerCase().trim().replace(/\s+/g, " ") || undefined,
        sortBy: sortField,
        direction: sortDirection
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "materiales.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setToastType("success");
      setToastMessage("Reporte de Excel generado correctamente");
    } catch {
      setToastType("danger");
      setToastMessage("No se pudo generar el reporte de Excel");
    } finally {
      setExportandoExcel(false);
    }
  };

  const cambiarBusqueda = (e) => {
    setFiltros((actuales) => ({ ...actuales, busqueda: e.target.value }));
    setPage(0);
  };

  const cambiarEstatus = (e) => {
    setFiltros((actuales) => ({ ...actuales, filtroEstatus: e.target.value }));
    setPage(0);
  };

  const cambiarSoloActivos = (e) => {
    setFiltros((actuales) => ({ ...actuales, soloActivos: e.target.checked }));
    setPage(0);
  };

  return (
    <>
      <Toast
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage("")}
      />

      <PageHeader
        title="Materiales"
        subtitle="Catálogo de materiales e insumos"
        actions={
          <div className="materiales-header-actions">
            {canExport && <button
              className="btn btn-outline-success me-2"
              onClick={exportarExcel}
              disabled={exportandoExcel}
            >
              <i className="bi bi-file-earmark-excel me-1"></i>
              {exportandoExcel ? "Generando..." : "Reporte Excel"}
            </button>}
            {canCreate && <button
              className="btn materiales-brand-primary"
              onClick={() => navigate("/materiales/nuevo")}
            >
              Nuevo Material
            </button>}
          </div>
        }
      />

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroEstatus !== "TODOS")} onLimpiar={() => { cambiarBusqueda({ target: { value: "" } }); cambiarEstatus({ target: { value: "TODOS" } }); }}>
        <FiltroBusqueda etiqueta="Buscar" placeholder="Buscar nombre, código o descripción" value={busquedaInput} onChange={(v) => cambiarBusqueda({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Estatus" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => cambiarEstatus({ target: { value: v } })} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => cambiarSoloActivos({ target: { checked: v } })} />
      </FiltrosBarra>
      </div>

      {mostrarVacio ? (
        <div className="card shadow-sm border-0 materiales-empty-card">
          <div className="text-center text-muted py-5">
            <i className="bi bi-box-seam fs-1 d-block mb-3 text-secondary"></i>
            <span className="fs-5 d-block">No hay materiales registrados</span>
            <p className="text-secondary mt-2 mb-0">
              Comienza creando un nuevo material
            </p>
          </div>
        </div>
      ) : (
        <div className="materiales-page-shell">
          {mostrarSinCoincidencias ? (
            <div className="card shadow-sm border-0 materiales-empty-card">
              <div className="text-center text-muted py-5">
                <i className="bi bi-funnel fs-1 d-block mb-3 text-secondary"></i>
                <span className="fs-5 d-block">No hay coincidencias</span>
                <p className="text-secondary mt-2 mb-0">
                  Ajusta los filtros para ver materiales
                </p>
              </div>
            </div>
          ) : (
            <MaterialesTable
              data={materiales}
              onEditar={abrirEditar}
              onCambiarEstado={manejarCambioEstado}
            />
          )}

          {totalElements > 0 && (
            <CatalogPagination
              currentPage={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={tamanoPagina}
              currentCount={materiales.length}
              itemLabel="materiales"
              summary={
                hayFiltrosActivos
                  ? `Mostrando ${materiales.length} de ${totalElements} coincidencias`
                  : undefined
              }
              ariaLabel="Paginacion de materiales"
              onPageChange={setPage}
              className="materiales-pagination-panel"
            />
          )}
        </div>
      )}
    </>
  );
}
