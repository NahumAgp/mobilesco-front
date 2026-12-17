import { useEffect, useMemo, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useModelos } from "../hooks/useModelos.js";
import { exportarModelosExcel } from "../services/modelos.js";
import { familiaGateway } from "../../familias/services/familiaGateway.js";
import ModelosTable from "./ModelosTable.jsx";
import EliminarModeloDialog from "../components/EliminarModeloDialog.jsx";

import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import { normalizeOptionText } from "../../../utils/uniqueOptions.js";
import "./ModelosPage.css";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, FolderTree, Layers, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroLinea: "",
  filtroFamilia: "",
  filtroEstatus: "TODOS",
  soloActivos: false
};

const getLineaNombre = (modelo = {}) =>
  modelo.lineaNombre || modelo.linea?.nombre || modelo.familia?.lineaNombre || modelo.familia?.linea?.nombre || "";

const getLineaId = (modelo = {}) =>
  modelo.lineaId || modelo.linea_id || modelo.linea?.id || modelo.familia?.lineaId || modelo.familia?.linea?.id || "";

const getFamiliaId = (familia = {}) =>
  familia.id || familia.familiaId || familia.familia_id || familia.familia?.id || "";

const getFamiliaNombre = (familia = {}) =>
  familia.nombre || familia.familiaNombre || familia.familia?.nombre || "";

export default function ModelosPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  // El modelo se crea junto con sus productos, así que también se necesita poder crear productos.
  const canCreate = hasPermission(getUser(), "ACTION_MODELS_CREATE") && hasPermission(getUser(), "ACTION_PRODUCTS_CREATE");
  const canExport = hasPermission(getUser(), "ACTION_MODELS_EXPORT");
  const canDelete = hasPermission(getUser(), "ACTION_MODELS_DELETE");
  const [modeloAEliminar, setModeloAEliminar] = useState(null);

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [page, setPage] = useState(() => getInitialPaginationPage("modelos"));
  usePersistedPagination("modelos", page);
  const [filtros, setFiltros] = usePersistedState("modelos:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroLinea, filtroFamilia, filtroEstatus, soloActivos } = filtros;
  const [exportandoExcel, setExportandoExcel] = useState(false);
  const [lineasDisponibles, setLineasDisponibles] = useState([]);
  const [familiasDisponibles, setFamiliasDisponibles] = useState([]);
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
    modelos,
    pageInfo,
    loadingLista,
    error,
    cambiarEstadoModelo,
    recargarModelos
  } = useModelos({
    page,
    size: tamanoPagina,
    busqueda: terminoBusqueda,
    activo: filtroActivo,
    familiaId: filtroFamilia,
    lineaId: filtroLinea
  });

  const totalElements = pageInfo.totalElements ?? 0;
  const totalPages = pageInfo.totalPages ?? 0;

  const familiasFiltradas = useMemo(
    () => familiasDisponibles.filter((familia) => !filtroLinea || String(familia.lineaId) === String(filtroLinea)),
    [familiasDisponibles, filtroLinea]
  );

  const hayFiltrosActivos = Boolean(busquedaInput.trim()) || Boolean(filtroLinea) || Boolean(filtroFamilia) || filtroEstatus !== "TODOS" || soloActivos;
  const mostrarVacio = !loadingLista && !error && !hayFiltrosActivos && totalElements === 0;
  const mostrarSinCoincidencias = !loadingLista && !error && hayFiltrosActivos && totalElements === 0;

  useEffect(() => {
    let activo = true;

    const cargarLineas = async () => {
      try {
        const data = await familiaGateway.obtenerFamiliasActivas();
        const lista = Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : [];
        const opcionesMap = new Map();

        lista.forEach((familia) => {
          const lineaId = getLineaId(familia);
          const lineaNombre = getLineaNombre(familia);

          if (lineaId && lineaNombre && !opcionesMap.has(String(lineaId))) {
            opcionesMap.set(String(lineaId), {
              id: lineaId,
              label: lineaNombre
            });
          }
        });

        const nombresFamilia = new Map();
        lista.forEach((familia) => {
          const nombre = getFamiliaNombre(familia);
          const key = normalizeOptionText(nombre);

          if (key) {
            nombresFamilia.set(key, (nombresFamilia.get(key) || 0) + 1);
          }
        });

        const opcionesLineas = Array.from(opcionesMap.values())
          .sort((a, b) => a.label.localeCompare(b.label, "es"));
        const opcionesFamiliasMap = new Map();
        lista.forEach((familia) => {
          const id = getFamiliaId(familia);
          const nombre = getFamiliaNombre(familia);
          const lineaId = getLineaId(familia);
          const lineaNombre = getLineaNombre(familia);
          const repetirNombre = nombresFamilia.get(normalizeOptionText(nombre)) > 1;
          const label = repetirNombre && lineaNombre ? `${lineaNombre} / ${nombre}` : nombre;

          if (id && label && !opcionesFamiliasMap.has(String(id))) {
            opcionesFamiliasMap.set(String(id), {
              id,
              label,
              lineaId
            });
          }
        });

        const opcionesFamilias = Array.from(opcionesFamiliasMap.values())
          .sort((a, b) => a.label.localeCompare(b.label, "es"));

        if (activo) {
          setLineasDisponibles(opcionesLineas);
          setFamiliasDisponibles(opcionesFamilias);
        }
      } catch {
        if (activo) {
          setLineasDisponibles([]);
          setFamiliasDisponibles([]);
        }
      }
    };

    cargarLineas();

    return () => {
      activo = false;
    };
  }, [tamanoPagina]);

  useEffect(() => {
    if (!filtroFamilia || !filtroLinea || familiasDisponibles.length === 0) return;

    const familiaValida = familiasDisponibles.some(
      (familia) => String(familia.id) === String(filtroFamilia) && String(familia.lineaId) === String(filtroLinea)
    );

    if (!familiaValida) {
      setFiltros((actuales) => ({ ...actuales, filtroFamilia: "" }));
      setPage(0);
    }
  }, [familiasDisponibles, filtroFamilia, filtroLinea, setFiltros]);

  useEffect(() => {
    if (!loadingLista && totalPages > 0 && page >= totalPages) {
      const nextPage = totalPages - 1;
      const timer = window.setTimeout(() => {
        setPage(nextPage);
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [loadingLista, page, totalPages]);

  const abrirEditar = (modelo) => {
    navigate(`/modelos/${modelo.id}`);
  };

  const manejarCambioEstado = async (modelo) => {
    try {
      const nuevoEstado = !modelo.activo;
      await cambiarEstadoModelo(modelo.id, nuevoEstado);
      setToastType("success");
      setToastMessage(
        nuevoEstado ? "Modelo activado correctamente" : "Modelo desactivado correctamente"
      );
    } catch {
      setToastType("danger");
      setToastMessage("Error al cambiar el estado del modelo");
    }
  };

  const alEliminarModelo = async (mensaje) => {
    setModeloAEliminar(null);
    setToastType("success");
    setToastMessage(mensaje);
    await recargarModelos();
  };

  const alFallarEliminacion = (mensaje) => {
    setToastType("danger");
    setToastMessage(mensaje);
  };

  const exportarExcel = async () => {
    try {
      setExportandoExcel(true);

      const blob = await exportarModelosExcel({
        activo: filtroActivo ?? undefined,
        busqueda: busquedaInput.toLowerCase().trim().replace(/\s+/g, " ") || undefined,
        lineaId: filtroLinea || undefined,
        familiaId: filtroFamilia || undefined,
        sortBy: "nombre",
        direction: "asc"
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "modelos.xlsx";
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

  const cambiarLinea = (e) => {
    const lineaId = e.target.value;
    setFiltros((actuales) => {
      const familiaActual = familiasDisponibles.find((familia) => String(familia.id) === String(actuales.filtroFamilia));
      const conservarFamilia = !lineaId || !familiaActual || String(familiaActual.lineaId) === String(lineaId);

      return {
        ...actuales,
        filtroLinea: lineaId,
        filtroFamilia: conservarFamilia ? actuales.filtroFamilia : ""
      };
    });
    setPage(0);
  };

  const cambiarFamilia = (e) => {
    setFiltros((actuales) => ({ ...actuales, filtroFamilia: e.target.value }));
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
      <EliminarModeloDialog
        modelo={modeloAEliminar}
        onCerrar={() => setModeloAEliminar(null)}
        onEliminado={alEliminarModelo}
        onError={alFallarEliminacion}
      />

      <PageHeader
        title="Modelos"
        subtitle="Catalogo de modelos"
        actions={
          <div className="d-flex gap-2">
            {canExport && <button
              className="btn btn-outline-success"
              onClick={exportarExcel}
              disabled={exportandoExcel}
            >
              <i className="bi bi-file-earmark-excel me-1"></i>
              {exportandoExcel ? "Generando..." : "Reporte Excel"}
            </button>}
            {canCreate && <button
              className="btn modelos-brand-primary"
              onClick={() => navigate("/productos/nuevo")}
            >
              Nuevo Modelo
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
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroLinea || filtroFamilia || filtroEstatus !== "TODOS")}
        onLimpiar={() => { cambiarBusqueda({ target: { value: "" } }); cambiarLinea({ target: { value: "" } }); cambiarFamilia({ target: { value: "" } }); cambiarEstatus({ target: { value: "TODOS" } }); }}>
        <FiltroBusqueda etiqueta="Buscar modelo" placeholder="Nombre, descripción, línea o familia" value={busquedaInput} onChange={(v) => cambiarBusqueda({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Línea" icono={Layers} value={filtroLinea} opciones={lineasDisponibles.map((l) => ({ value: String(l.id), label: l.label }))} onChange={(v) => cambiarLinea({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Familia" icono={FolderTree} value={filtroFamilia} opciones={familiasFiltradas.map((f) => ({ value: String(f.id), label: f.label }))} onChange={(v) => cambiarFamilia({ target: { value: v } })} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => cambiarEstatus({ target: { value: v } })} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => cambiarSoloActivos({ target: { checked: v } })} />
      </FiltrosBarra>
      </div>

      {mostrarVacio ? (
        <div className="card shadow-sm border-0 modelos-empty-card">
          <div className="text-center text-muted py-5">
            <i className="bi bi-box-seam fs-1 d-block mb-3 text-secondary"></i>
            <span className="fs-5 d-block">No hay modelos registrados</span>
            <p className="text-secondary mt-2 mb-0">
              Comienza creando un nuevo modelo
            </p>
          </div>
        </div>
      ) : (
        <>
          {mostrarSinCoincidencias ? (
            <div className="card shadow-sm border-0 mb-3 modelos-empty-card">
              <div className="text-center text-muted py-5">
                <i className="bi bi-funnel fs-1 d-block mb-3 text-secondary"></i>
                <span className="fs-5 d-block">No hay coincidencias</span>
                <p className="text-secondary mt-2 mb-0">
                  Ajusta los filtros para ver modelos
                </p>
              </div>
            </div>
          ) : (
            <ModelosTable
              data={modelos}
              onEditar={abrirEditar}
              onCambiarEstado={manejarCambioEstado}
              onEliminar={canDelete ? setModeloAEliminar : undefined}
            />
          )}

          {totalElements > 0 && (
            <CatalogPagination
              currentPage={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={tamanoPagina}
              currentCount={modelos.length}
              itemLabel="modelos"
              summary={
                hayFiltrosActivos
                  ? `Mostrando ${modelos.length} de ${totalElements} coincidencias`
                  : undefined
              }
              ariaLabel="Paginacion de modelos"
              onPageChange={setPage}
              className="modelos-pagination-panel"
            />
          )}
        </>
      )}
    </>
  );
}
