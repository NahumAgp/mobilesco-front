import React, { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useColor } from "../hooks/useColor.js";
import ColorTable from "./ColorTable.jsx";
import { colorGateway } from "../services/colorGateway.js";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import "./ColorPage.css";
import { FiltroBusqueda, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: ""
};

export default function ColorPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const canCreate = hasPermission(getUser(), "ACTION_COLORS_CREATE");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("colores"));
  usePersistedPagination("colores", page);

  const [filtros, setFiltros] = usePersistedState("colores:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const { colores, pageInfo, error, recargar } = useColor({
    page,
    size: tamanoPagina,
    busqueda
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
    setFiltros({ busqueda: e.target.value });
    setPage(0);
  };

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      <PageHeader
        title="Colores"
        subtitle="Catalogo de colores"
        actions={
          canCreate && <button className="btn colores-brand-primary" onClick={() => navigate("/colores/nuevo")}>
            Nuevo Color
          </button>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
      <FiltrosBarra>
        <FiltroBusqueda etiqueta="Buscar color" placeholder="Código, nombre o hex" value={busquedaInput} onChange={(v) => handleBusquedaChange({ target: { value: v } })} />
      </FiltrosBarra>
      </div>

      <ColorTable
        data={colores}
        onEditar={abrirEditar}
        onCambiarEstado={manejarCambioEstado}
      />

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

