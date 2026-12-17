import React, { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useColor } from "../hooks/useColor.js";
import ColorTable from "./ColorTable.jsx";
import ColorGrid from "./ColorGrid.jsx";
import { colorGateway } from "../services/colorGateway.js";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import "./ColorPage.css";
import { CircleDot } from "lucide-react";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  estatus: "TODOS"
};
const TARJETAS_POR_PAGINA = 24;

export default function ColorPage() {
  const filasTabla = useFilasPorPantalla({ onCambio: (nuevo, anterior) => vista === "tabla" && setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_COLORS_CREATE");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("colores"));
  usePersistedPagination("colores", page);

  const [filtros, setFiltros] = usePersistedState("colores:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput = "", estatus = "TODOS" } = filtros;
  const [vista, setVista] = usePersistedState("colores:vista", "tarjetas");
  const tamanoPagina = vista === "tarjetas" ? TARJETAS_POR_PAGINA : filasTabla;
  const activo = estatus === "ACTIVO" ? true : estatus === "INACTIVO" ? false : undefined;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const { colores, pageInfo, error, recargar } = useColor({
    page,
    size: tamanoPagina,
    busqueda,
    activo
  });

  const abrirEditar = (color) => {
    navigate(`/colores/${color.id}`);
  };

  const manejarCambioEstado = async (color) => {
    try {
      const nuevoEstado = !color.activo;
      if (nuevoEstado) {
        await colorGateway.activarColor(color.id);
      } else {
        await colorGateway.desactivarColor(color.id);
      }

      setToastType("success");
      setToastMessage(
        nuevoEstado ? "Color activado correctamente" : "Color desactivado correctamente"
      );
      await recargar({ page });
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado del color");
    }
  };

  const totalElements = pageInfo.totalElements || 0;
  const totalPages = pageInfo.totalPages || 0;
  const paginaActual = totalPages > 0 ? Math.min(page, totalPages - 1) : 0;
  useEffect(() => {
    if (totalPages > 0 && page >= totalPages) {
      const timer = window.setTimeout(() => setPage(totalPages - 1), 0);
      return () => window.clearTimeout(timer);
    }
  }, [page, totalPages, tamanoPagina]);

  const handleBusquedaChange = (e) => {
    setFiltros((actuales) => ({ ...actuales, busqueda: e.target.value }));
    setPage(0);
  };

  const cambiarEstatus = (valor) => {
    setFiltros((actuales) => ({ ...actuales, estatus: valor }));
    setPage(0);
  };

  const cambiarVista = (nueva) => {
    setVista(nueva);
    setPage(0);
  };

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      <PageHeader
        title="Colores"
        subtitle="Color sólido o con foto, y cómo se ve en cada material"
        actions={
          <div className="d-flex align-items-center gap-2">
            <div className="colores-vista" role="group" aria-label="Vista">
              <button type="button" aria-pressed={vista === "tarjetas"} onClick={() => cambiarVista("tarjetas")}>
                <i className="bi bi-grid-3x3-gap me-1" aria-hidden="true"></i>Tarjetas
              </button>
              <button type="button" aria-pressed={vista === "tabla"} onClick={() => cambiarVista("tabla")}>
                <i className="bi bi-list-ul me-1" aria-hidden="true"></i>Tabla
              </button>
            </div>
            {canCreate && (
              <button className="btn colores-brand-primary" onClick={() => navigate("/colores/nuevo")}>
                <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>Nuevo color
              </button>
            )}
          </div>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
      <FiltrosBarra
        hayFiltros={Boolean(busquedaInput || estatus !== "TODOS")}
        onLimpiar={() => { setFiltros(FILTROS_DEFAULT); setPage(0); }}
      >
        <FiltroBusqueda etiqueta="Buscar color" placeholder="Código, nombre o hex" value={busquedaInput} onChange={(v) => handleBusquedaChange({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Estatus" icono={CircleDot} value={estatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={cambiarEstatus} />
      </FiltrosBarra>
      </div>

      {vista === "tarjetas" ? (
        <ColorGrid data={colores} onEditar={abrirEditar} onCambiarEstado={manejarCambioEstado} />
      ) : (
        <ColorTable data={colores} onEditar={abrirEditar} onCambiarEstado={manejarCambioEstado} />
      )}

      {totalElements > 0 && (
        <CatalogPagination
          currentPage={paginaActual}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={tamanoPagina}
          currentCount={colores.length}
          itemLabel="colores"
          ariaLabel="Paginacion de colores"
          onPageChange={setPage}
          className="colores-pagination-panel mt-3"
        />
      )}
    </>
  );
}

