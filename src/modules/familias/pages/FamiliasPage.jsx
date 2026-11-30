import { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useFamilias } from "../hooks/useFamilias";
import { lineaProductoGateway } from "../../lineas-producto/services/lineaProductoGateway.js";
import { familiaGateway } from "../services/familiaGateway.js";

import FamiliasTable from "./FamiliasTable";
import PageHeader from "../../../components/Sistema/PageHeader";
import CatalogPagination from "../../../components/ui/CatalogPagination";
import Toast from "../../../components/ui/Toast";
import { uniqueOptionsByLabel } from "../../../utils/uniqueOptions.js";
import { getUser, hasPermission } from "../../auth/services/authService";
import "./FamiliasPage.css";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { Layers, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  lineaFiltroId: "",
  soloActivos: false
};

export default function FamiliasPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_FAMILIES_CREATE");
  const canExport = hasPermission(getUser(), "ACTION_FAMILIES_EXPORT");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("familias"));
  usePersistedPagination("familias", page);
  const [filtros, setFiltros] = usePersistedState("familias:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, lineaFiltroId, soloActivos } = filtros;
  const [sortField, setSortField] = useState("nombre");
  const [sortDirection, setSortDirection] = useState("asc");
  const [lineasDisponibles, setLineasDisponibles] = useState([]);
  const [exportandoExcel, setExportandoExcel] = useState(false);
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const terminoBusqueda = busqueda.toLowerCase().trim().replace(/\s+/g, " ");
  const lineaFiltroNormalizado = lineaFiltroId ? String(lineaFiltroId) : "";

  const {
    familias,
    pageInfo,
    loadingLista,
    error,
    cambiarEstadoFamilia
  } = useFamilias({
    page,
    size: tamanoPagina,
    sortBy: sortField,
    direction: sortDirection,
    busqueda: terminoBusqueda,
    activo: soloActivos ? true : null,
    lineaId: lineaFiltroNormalizado || ""
  });

  const totalElements = pageInfo.totalElements ?? 0;
  const totalPages = pageInfo.totalPages ?? 0;

  useEffect(() => {
    let activo = true;

    const cargarLineas = async () => {
      try {
        const data = await lineaProductoGateway.obtenerLineasProducto();
        const lista = Array.isArray(data)
          ? data
          : Array.isArray(data?.content)
            ? data.content
            : [];

        if (activo) {
          setLineasDisponibles(uniqueOptionsByLabel(lista, (linea) => linea?.nombre || linea?.codigo));
        }
      } catch {
        if (activo) {
          setLineasDisponibles([]);
        }
      }
    };

    cargarLineas();

    return () => {
      activo = false;
    };
  }, [tamanoPagina]);

  const hayFiltrosActivos = Boolean(busquedaInput.trim()) || Boolean(lineaFiltroNormalizado) || soloActivos;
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
  }, [loadingLista, page, totalPages]);

  const abrirEditar = (familia) => {
    navigate(`/familias/${familia.id}`);
  };

  const manejarCambioEstado = async (familia) => {
    try {
      const nuevoEstado = !familia.activo;
      await cambiarEstadoFamilia(familia.id, nuevoEstado);
      setToastType("success");
      setToastMessage(
        nuevoEstado ? "Familia activada correctamente" : "Familia desactivada correctamente"
      );
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado de la familia");
    }
  };

  const exportarExcel = async () => {
    try {
      setExportandoExcel(true);

      const blob = await familiaGateway.exportarFamiliasExcel({
        activo: soloActivos ? true : undefined,
        busqueda: busquedaInput.toLowerCase().trim().replace(/\s+/g, " ") || undefined,
        lineaId: lineaFiltroId || undefined,
        sortBy: sortField,
        direction: sortDirection
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "familias.xlsx";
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

  const cambiarLineaFiltro = (e) => {
    setFiltros((actuales) => ({ ...actuales, lineaFiltroId: e.target.value }));
    setPage(0);
  };

  const cambiarSoloActivos = (e) => {
    setFiltros((actuales) => ({ ...actuales, soloActivos: e.target.checked }));
    setPage(0);
  };

  const manejarOrden = (campo) => {
    if (sortField === campo) {
      setSortDirection((direccionActual) => (direccionActual === "asc" ? "desc" : "asc"));
    } else {
      setSortDirection("asc");
      setSortField(campo);
    }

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
        title="Catálogo de Familias"
        subtitle="Administración paginada de familias de productos"
        actions={
          <div className="familias-header-actions">
            {canExport && <button
              className="btn btn-outline-success me-2"
              onClick={exportarExcel}
              disabled={exportandoExcel}
            >
              <i className="bi bi-file-earmark-excel me-1"></i>
              {exportandoExcel ? "Generando..." : "Reporte Excel"}
            </button>}
            {canCreate && <button
              className="btn familias-brand-primary"
              onClick={() => navigate("/familias/nuevo")}
            >
              Nueva familia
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
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || lineaFiltroId)} onLimpiar={() => { cambiarBusqueda({ target: { value: "" } }); cambiarLineaFiltro({ target: { value: "" } }); }}>
        <FiltroBusqueda etiqueta="Buscar" placeholder="Buscar código, nombre o línea" value={busquedaInput} onChange={(v) => cambiarBusqueda({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Línea" icono={Layers} value={lineaFiltroId} opciones={lineasDisponibles.map((linea) => ({ value: String(linea.id ?? linea.lineaId), label: linea.nombre || linea.codigo || `Linea ${linea.id ?? linea.lineaId}` }))} onChange={(v) => cambiarLineaFiltro({ target: { value: v } })} />
        <FiltroInterruptor etiqueta="Solo activas" icono={ToggleRight} activo={soloActivos} onChange={(v) => cambiarSoloActivos({ target: { checked: v } })} />
      </FiltrosBarra>
      </div>

      {mostrarVacio ? (
        <div className="card shadow-sm border-0 familias-empty-card">
          <div className="text-center text-muted py-5">
            <i className="bi bi-box-seam fs-1 d-block mb-3 text-secondary"></i>
            <span className="fs-5 d-block">No hay familias registradas</span>
            <p className="text-secondary mt-2 mb-0">
              Crea la primera familia para empezar a organizar tu catálogo
            </p>
          </div>
        </div>
      ) : (
        <div className="familias-page-shell">
          {mostrarSinCoincidencias ? (
            <div className="card shadow-sm border-0 familias-empty-card">
              <div className="text-center text-muted py-5">
                <i className="bi bi-funnel fs-1 d-block mb-3 text-secondary"></i>
                <span className="fs-5 d-block">No hay coincidencias</span>
                <p className="text-secondary mt-2 mb-0">
                  Ajusta los filtros para ver familias
                </p>
              </div>
            </div>
          ) : (
            <FamiliasTable
              data={familias}
              onEditar={abrirEditar}
              onCambiarEstado={manejarCambioEstado}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={manejarOrden}
            />
          )}

          {totalElements > 0 && (
            <CatalogPagination
              currentPage={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={tamanoPagina}
              currentCount={familias.length}
              itemLabel="familias"
              summary={
                hayFiltrosActivos
                  ? `Mostrando ${familias.length} de ${totalElements} coincidencias`
                  : undefined
              }
              ariaLabel="Paginacion de familias"
              onPageChange={setPage}
              className="familias-pagination-panel"
            />
          )}
        </div>
      )}
    </>
  );
}
