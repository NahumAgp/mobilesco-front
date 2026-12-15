import React, { useEffect, useMemo, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useOperaciones } from "../hooks/useOperaciones";
import OperacionesTable from "./OperacionesTable.jsx";

import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import ConfirmationDialog from "../../../components/ui/ConfirmationDialog.jsx";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { uniqueOptionsByValue } from "../../../utils/uniqueOptions.js";
import { getUser, hasPermission } from "../../auth/services/authService";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, Factory, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  soloActivos: false,
  filtroCentroTrabajo: ""
};

export default function OperacionesPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_OPERATIONS_CREATE");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [filtros, setFiltros] = usePersistedState("operaciones:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstatus, soloActivos, filtroCentroTrabajo } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [page, setPage] = useState(() => getInitialPaginationPage("operaciones"));
  usePersistedPagination("operaciones", page);
  const [operacionPorEliminar, setOperacionPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const activo = filtroEstatus === "TODOS" && !soloActivos
    ? undefined
    : filtroEstatus === "INACTIVO"
      ? false
      : true;

  const {
    operaciones,
    pageInfo,
    error,
    eliminarOperacion
  } = useOperaciones({
    page,
    size: tamanoPagina,
    busqueda,
    activo,
    centroTrabajo: filtroCentroTrabajo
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

  const centrosUnicos = useMemo(
    () => uniqueOptionsByValue(
      operaciones.map((op) => op.centroTrabajoNombre).filter(Boolean),
      (centro) => centro
    ).sort(),
    [operaciones]
  );

  const abrirEditar = (operacion) => {
    navigate(`/operaciones/${operacion.id}`);
  };

  const confirmarEliminacion = async () => {
    if (!operacionPorEliminar) return;
    try {
      setEliminando(true);
      await eliminarOperacion(operacionPorEliminar.id);
      setToastType("success");
      setToastMessage("Operación desactivada correctamente");
      setOperacionPorEliminar(null);
    } catch {
      setToastType("danger");
      setToastMessage("Error al desactivar la operación");
    } finally {
      setEliminando(false);
    }
  };

  const resetPage = (callback) => {
    callback();
    setPage(0);
  };

  return (
    <>
      <Toast
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage("")}
      />
      <ConfirmationDialog
        open={Boolean(operacionPorEliminar)}
        title="Desactivar operación"
        message={`¿Deseas desactivar la operación “${operacionPorEliminar?.nombre || ""}”? Podrás reactivarla desde su ficha.`}
        confirmLabel="Desactivar operación"
        loading={eliminando}
        onCancel={() => setOperacionPorEliminar(null)}
        onConfirm={confirmarEliminacion}
      />

      <PageHeader
        title="Operaciones"
        eyebrow="Producción"
        subtitle="Catálogo de operaciones de fabricación (mano de obra directa)"
        actions={
          canCreate && <button
            className="btn btn-success"
            onClick={() => navigate("/operaciones/nuevo")}
          >
            Nueva operación
          </button>
        }
      />

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroEstatus !== "TODOS" || filtroCentroTrabajo || soloActivos)} onLimpiar={() => resetPage(() => setFiltros(FILTROS_DEFAULT))}>
        <FiltroBusqueda etiqueta="Buscar operación" placeholder="Código, nombre o descripción" value={busquedaInput} onChange={(v) => resetPage(() => setFiltros((a) => ({ ...a, busqueda: v })))} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => resetPage(() => setFiltros((a) => ({ ...a, filtroEstatus: v })))} />
        <FiltroOpciones etiqueta="Centro de trabajo" icono={Factory} value={filtroCentroTrabajo} opciones={centrosUnicos.map((centro) => ({ value: centro, label: centro }))} onChange={(v) => resetPage(() => setFiltros((a) => ({ ...a, filtroCentroTrabajo: v })))} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => resetPage(() => setFiltros((a) => ({ ...a, soloActivos: v })))} />
      </FiltrosBarra>
      </div>

      <OperacionesTable
        data={operaciones}
        onEditar={abrirEditar}
        onEliminar={setOperacionPorEliminar}
      />

      {totalElements > 0 && (
        <CatalogPagination
          currentPage={paginaActual}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={tamanoPagina}
          currentCount={operaciones.length}
          itemLabel="operaciones"
          ariaLabel="Paginación de operaciones"
          onPageChange={setPage}
          className="mt-3"
        />
      )}
    </>
  );
}
