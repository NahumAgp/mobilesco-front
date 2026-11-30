import { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useEmpleado } from "../hooks/useEmpleado";
import EmpleadosTable from "./EmpleadosTable";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import "./EmpleadoPage.css";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  soloActivos: false
};

export default function EmpleadoPage() {
  const tamanoPagina = useFilasPorPantalla({ altoFila: 64, onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [filtros, setFiltros] = usePersistedState("empleados:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstatus, soloActivos } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [page, setPage] = useState(() => getInitialPaginationPage("empleados"));
  usePersistedPagination("empleados", page);
  const currentUser = getUser();
  const puedeEditarEmpleado = hasPermission(currentUser, "ACTION_EMPLOYEES_EDIT");
  const puedeCambiarEstadoEmpleado = hasPermission(currentUser, "ACTION_EMPLOYEES_STATUS");
  const puedeCrearEmpleado = hasPermission(currentUser, "ACTION_EMPLOYEES_CREATE");
  const activo = filtroEstatus === "TODOS" && !soloActivos
    ? undefined
    : filtroEstatus === "INACTIVO"
      ? false
      : true;

  const { empleados, pageInfo, loadingLista, error, cambiarEstadoEmpleado } = useEmpleado({
    page,
    size: tamanoPagina,
    busqueda,
    activo
  });

  const totalElements = pageInfo.totalElements || 0;
  const totalPages = pageInfo.totalPages || 0;
  const paginaActual = totalPages > 0 ? Math.min(page, totalPages - 1) : 0;

  useEffect(() => {
    if (totalPages > 0 && page >= totalPages) {
      const timer = window.setTimeout(() => setPage(totalPages - 1), 0);
      return () => window.clearTimeout(timer);
    }
  }, [page, totalPages, tamanoPagina]);

  const handleBusquedaChange = (event) => {
    setFiltros((actuales) => ({ ...actuales, busqueda: event.target.value }));
    setPage(0);
  };

  const handleFiltroEstatusChange = (event) => {
    setFiltros((actuales) => ({ ...actuales, filtroEstatus: event.target.value }));
    setPage(0);
  };

  const handleSoloActivosChange = (event) => {
    setFiltros((actuales) => ({ ...actuales, soloActivos: event.target.checked }));
    setPage(0);
  };

  const abrirEditar = (empleado) => {
    navigate(`/empleados/${empleado.id}`);
  };

  const manejarCambioEstado = async (empleado) => {
    const confirmacion = window.confirm(
      empleado.activo ? "Desactivar este empleado?" : "Activar este empleado?"
    );
    if (!confirmacion) return;

    try {
      const nuevoEstado = !empleado.activo;
      await cambiarEstadoEmpleado(empleado.id, nuevoEstado);
      setToastType("success");
      setToastMessage(nuevoEstado ? "Empleado activado correctamente" : "Empleado desactivado correctamente");
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado del empleado");
    }
  };

  const mostrarVacio = !loadingLista && !error && empleados.length === 0 && totalElements === 0 && !busqueda && activo === undefined;
  const mostrarSinCoincidencias = !loadingLista && !error && empleados.length === 0 && totalElements === 0 && !mostrarVacio;

  return (
    <>
      <Toast
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage("")}
      />

      <PageHeader
        title="Catalogo de Empleados"
        subtitle="Administracion de empleados y colaboradores"
        actions={puedeCrearEmpleado ? (
          <div className="d-flex flex-wrap gap-2">
            <button
              className="btn empleados-brand-primary"
              onClick={() => navigate("/empleados/nuevo")}
            >
              <i className="bi bi-person-plus me-1"></i>
              Nuevo Empleado
            </button>
          </div>
        ) : null}
      />

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroEstatus !== "TODOS")} onLimpiar={() => { handleBusquedaChange({ target: { value: "" } }); handleFiltroEstatusChange({ target: { value: "TODOS" } }); }}>
        <FiltroBusqueda etiqueta="Buscar" placeholder="Buscar nombre, teléfono, correo o ID" value={busquedaInput} onChange={(v) => handleBusquedaChange({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Estatus" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => handleFiltroEstatusChange({ target: { value: v } })} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => handleSoloActivosChange({ target: { checked: v } })} />
      </FiltrosBarra>
      </div>

      {mostrarVacio ? (
        <div className="card shadow-sm border-0 empleados-empty-card">
          <div className="text-center text-muted py-5">
            <i className="bi bi-people fs-1 d-block mb-3 text-secondary"></i>
            <span className="fs-5 d-block">No hay empleados registrados</span>
            <p className="text-secondary mt-2 mb-0">
              Crea el primer empleado para empezar a administrar el personal
            </p>
          </div>
        </div>
      ) : (
        <div className="empleados-page-shell">
          {mostrarSinCoincidencias ? (
            <div className="card shadow-sm border-0 empleados-empty-card">
              <div className="text-center text-muted py-5">
                <i className="bi bi-funnel fs-1 d-block mb-3 text-secondary"></i>
                <span className="fs-5 d-block">No hay coincidencias</span>
                <p className="text-secondary mt-2 mb-0">
                  Ajusta los filtros para ver empleados en esta pagina
                </p>
              </div>
            </div>
          ) : (
            <EmpleadosTable
              data={empleados}
              onEditar={puedeEditarEmpleado ? abrirEditar : undefined}
              onCambiarEstado={puedeCambiarEstadoEmpleado ? manejarCambioEstado : undefined}
            />
          )}

          {totalElements > 0 && (
            <CatalogPagination
              currentPage={paginaActual}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={tamanoPagina}
              currentCount={empleados.length}
              itemLabel="empleados"
              ariaLabel="Paginacion de empleados"
              onPageChange={setPage}
              className="empleados-pagination-panel"
            />
          )}
        </div>
      )}
    </>
  );
}
