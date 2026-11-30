import React, { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useCategorias } from "../hooks/useCategorias";
import { categoriaGateway } from "../services/categoriaGateway.js";

import CategoriaTable from "./CategoriaTable.jsx";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import "./CategoriaPage.css";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  soloActivos: false
};

export default function CategoriaPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("categorias"));
  usePersistedPagination("categorias", page);
  const [exportandoExcel, setExportandoExcel] = useState(false);

  const [filtros, setFiltros] = usePersistedState("categorias:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstatus, soloActivos } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const activo = filtroEstatus === "TODOS" && !soloActivos
    ? undefined
    : filtroEstatus === "INACTIVO"
      ? false
      : true;

  const { categorias, pageInfo, error, recargar } = useCategorias({
    page,
    size: tamanoPagina,
    busqueda,
    activo
  });

  const abrirEditar = (categoria) => {
    navigate(`/categorias/${categoria.id}`);
  };

  const manejarCambioEstado = async (categoria) => {
    try {
      const nuevoEstado = !categoria.activo;
      if (nuevoEstado) {
        await categoriaGateway.activarCategoria(categoria.id);
      } else {
        await categoriaGateway.desactivarCategoria(categoria.id);
      }

      setToastType("success");
      setToastMessage(
        nuevoEstado ? "Categoria activada con exito" : "Categoria desactivada con exito"
      );
      await recargar({ page });
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado de la categoria");
    }
  };

  const exportarExcel = async () => {
    try {
      setExportandoExcel(true);

      const blob = await categoriaGateway.exportarCategoriasExcel({
        activo: filtroEstatus === "TODOS" ? undefined : filtroEstatus === "ACTIVO",
        busqueda: busquedaInput.trim() || undefined
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "categorias.xlsx";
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

  const totalElements = pageInfo.totalElements || 0;
  const totalPages = pageInfo.totalPages || 0;
  const paginaActual = totalPages > 0 ? Math.min(page, totalPages - 1) : 0;
  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      setPage(totalPages - 1);
    }
  }, [page, totalPages, tamanoPagina]);

  useEffect(() => {
    setPage(0);
  }, [busqueda, filtroEstatus, soloActivos]);

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      <PageHeader
        eyebrow="Catálogos"
        title="Categorías"
        subtitle="Catálogo de categorías de productos"
        actions={
          <div className="d-flex gap-2">
            <button
              className="btn btn-outline-success"
              onClick={exportarExcel}
              disabled={exportandoExcel}
            >
              <i className="bi bi-file-earmark-excel me-1"></i>
              {exportandoExcel ? "Generando…" : "Exportar a Excel"}
            </button>
            <button className="btn categorias-brand-primary" onClick={() => navigate("/categorias/nuevo")}>
              Nueva categoría
            </button>
          </div>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroEstatus !== "TODOS" || soloActivos)} onLimpiar={() => { setFiltros(FILTROS_DEFAULT); setPage(0); }}>
        <FiltroBusqueda etiqueta="Buscar categoría" placeholder="Código, nombre o descripción" value={busquedaInput} onChange={(v) => { setFiltros((a) => ({ ...a, busqueda: v })); setPage(0); }} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => { setFiltros((a) => ({ ...a, filtroEstatus: v })); setPage(0); }} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => { setFiltros((a) => ({ ...a, soloActivos: v })); setPage(0); }} />
      </FiltrosBarra>
      </div>

      <CategoriaTable
        data={categorias}
        onEditar={abrirEditar}
        onCambiarEstado={manejarCambioEstado}
      />

      {totalElements > 0 && (
        <CatalogPagination
          currentPage={paginaActual}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={tamanoPagina}
          currentCount={categorias.length}
          itemLabel="categorías"
          ariaLabel="Paginación de categorías"
          onPageChange={setPage}
          className="categorias-pagination-panel"
        />
      )}
    </>
  );
}

