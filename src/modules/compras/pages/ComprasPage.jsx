import React, { useEffect, useState } from "react";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import { useCompras } from "../hooks/useCompras";
import { exportarComprasExcel, obtenerDatosReporteCompras } from "../services/compras.js";
import { crearPdfReporteCompras } from "../utils/reporteComprasPdf.js";
import ComprasTable from "./ComprasTable.jsx";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import ConfirmationDialog from "../../../components/ui/ConfirmationDialog.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { uniqueOptionsByValue } from "../../../utils/uniqueOptions.js";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import { FiltroBusqueda, FiltroFechas, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { Building2, CircleDot } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";
const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstado: "TODOS",
  filtroProveedor: "",
  fechaInicio: "",
  fechaFin: ""
};

export default function ComprasPage() {
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const user = getUser();
  const puedeGestionarCompra = hasPermission(user, "ACTION_PURCHASES_CREATE");
  const puedeEliminarCompra = hasPermission(user, "ACTION_PURCHASES_DELETE");
  const puedeVerAbastecimiento = hasPermission(user, "VIEW_ASSISTED_PROCUREMENT");
  const puedeVerFacturasXml = hasPermission(user, "VIEW_CFDI_INVOICES");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [filtros, setFiltros] = usePersistedState("compras:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstado, filtroProveedor, fechaInicio, fechaFin } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [page, setPage] = useState(() => getInitialPaginationPage("compras"));
  usePersistedPagination("compras", page);
  const [compraPorEliminar, setCompraPorEliminar] = useState(null);
  const [compraPorConfirmar, setCompraPorConfirmar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [exportando, setExportando] = useState("");

  const { compras, pageInfo, error, eliminarCompra, confirmarBorrador } = useCompras({
    page,
    size: tamanoPagina,
    busqueda,
    estado: filtroEstado,
    proveedor: filtroProveedor,
    fechaInicio,
    fechaFin
  });

  const abrirVer = (compra) => {
    if (!compra?.id) return;
    const link = document.createElement("a");
    link.href = `/compras/${compra.id}/ver`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  };

  const confirmarEliminacion = async () => {
    if (!compraPorEliminar) return;
    try {
      setEliminando(true);
      await eliminarCompra(compraPorEliminar.id);
      setToastType("success");
      setToastMessage("Compra eliminada correctamente");
      setCompraPorEliminar(null);
    } catch (caughtError) {
      setToastType("danger");
      setToastMessage(caughtError.message || "Error al eliminar la compra");
    } finally {
      setEliminando(false);
    }
  };

  const confirmarCompraBorrador = async () => {
    if (!compraPorConfirmar) return;
    try {
      setConfirmando(true);
      await confirmarBorrador(compraPorConfirmar.id);
      setToastType("success");
      setToastMessage("Borrador confirmado. La compra ahora está pendiente.");
      setCompraPorConfirmar(null);
    } catch (caughtError) {
      setToastType("danger");
      setToastMessage(caughtError.message || "Error al confirmar el borrador");
    } finally {
      setConfirmando(false);
    }
  };

  const limpiarFiltros = () => {
    setFiltros(FILTROS_DEFAULT);
  };

  const proveedoresUnicos = uniqueOptionsByValue(
    compras.map((compra) => compra.proveedorRazonSocial).filter(Boolean),
    (proveedor) => proveedor
  );

  const filtrosReporte = {
    busqueda: busquedaInput.trim(),
    estado: filtroEstado,
    proveedor: filtroProveedor,
    fechaInicio,
    fechaFin
  };

  const descargar = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportarReporte = async (formato) => {
    try {
      setExportando(formato);
      const blob = formato === "pdf"
        ? await crearPdfReporteCompras(await obtenerDatosReporteCompras(filtrosReporte))
        : await exportarComprasExcel(filtrosReporte);
      descargar(blob, `reporte-compras.${formato === "pdf" ? "pdf" : "xlsx"}`);
      setToastType("success");
      setToastMessage(`Reporte ${formato.toUpperCase()} generado correctamente`);
    } catch (caughtError) {
      setToastType("danger");
      setToastMessage(caughtError.message || `No se pudo generar el reporte ${formato.toUpperCase()}`);
    } finally {
      setExportando("");
    }
  };

  useEffect(() => {
    setPage(0);
  }, [busqueda, filtroEstado, filtroProveedor, fechaInicio, fechaFin, tamanoPagina]);

  const totalPages = Math.max(pageInfo.totalPages || 0, 1);
  const safePage = Math.min(page, totalPages - 1);
  const filtrosVacios =
    !busquedaInput && filtroEstado === "TODOS" && !filtroProveedor && !fechaInicio && !fechaFin;

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />
      <ConfirmationDialog
        open={Boolean(compraPorEliminar)}
        title="Eliminar compra"
        message={`¿Deseas eliminar la compra “${compraPorEliminar?.folio || ""}”? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar compra"
        loading={eliminando}
        onCancel={() => setCompraPorEliminar(null)}
        onConfirm={confirmarEliminacion}
      />
      <ConfirmationDialog
        open={Boolean(compraPorConfirmar)}
        title="Confirmar compra en borrador"
        message={`¿Deseas confirmar la compra “${compraPorConfirmar?.folio || ""}”? Se convertirá en una compra pendiente.`}
        confirmLabel="Confirmar compra"
        variant="primary"
        loading={confirmando}
        onCancel={() => setCompraPorConfirmar(null)}
        onConfirm={confirmarCompraBorrador}
      />

      <PageHeader
        eyebrow="Abastecimiento"
        title="Compras"
        subtitle="Gestión de compras de insumos"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <button
              className="btn btn-outline-danger"
              onClick={() => exportarReporte("pdf")}
              disabled={Boolean(exportando)}
            >
              <i className="bi bi-file-earmark-pdf me-2" aria-hidden="true"></i>
              {exportando === "pdf" ? "Generando PDF..." : "Exportar PDF"}
            </button>
            <button
              className="btn btn-outline-success"
              onClick={() => exportarReporte("excel")}
              disabled={Boolean(exportando)}
            >
              <i className="bi bi-file-earmark-excel me-2" aria-hidden="true"></i>
              {exportando === "excel" ? "Generando Excel..." : "Exportar Excel"}
            </button>
            {puedeVerAbastecimiento && (
              <button
                className="btn btn-outline-primary"
                onClick={() => navigate("/compras/abastecimiento")}
              >
                <i className="bi bi-stars me-2" aria-hidden="true"></i>
                Abastecimiento asistido
              </button>
            )}
            {puedeVerFacturasXml && (
              <button
                className="btn btn-outline-primary"
                onClick={() => navigate("/compras/facturas")}
              >
                <i className="bi bi-filetype-xml me-2" aria-hidden="true"></i>
                Facturas XML
              </button>
            )}
            <button
              className="btn btn-outline-primary"
              onClick={() => navigate("/compras/cuentas-por-pagar")}
            >
              <i className="bi bi-cash-stack me-2" aria-hidden="true"></i>
              Cuentas por pagar
            </button>
            {puedeGestionarCompra && (
              <button className="btn btn-success" onClick={() => navigate("/compras/nueva")}>
                <i className="bi bi-plus-circle me-2" aria-hidden="true"></i>
                Nueva compra
              </button>
            )}
          </div>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={!filtrosVacios} onLimpiar={limpiarFiltros}>
        <FiltroBusqueda etiqueta="Buscar compra" placeholder="Folio, método de pago o proveedor" value={busquedaInput} onChange={(v) => setFiltros((a) => ({ ...a, busqueda: v }))} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstado} vacio="TODOS"
          opciones={[{ value: "BORRADOR", label: "Borradores" }, { value: "PENDIENTE", label: "Pendientes" }, { value: "RECIBIDA_PARCIAL", label: "Parciales" }, { value: "RECIBIDA", label: "Recibidas" }, { value: "CANCELADA", label: "Canceladas" }]}
          onChange={(v) => setFiltros((a) => ({ ...a, filtroEstado: v }))} />
        <FiltroOpciones etiqueta="Proveedor" icono={Building2} value={filtroProveedor} opciones={proveedoresUnicos.map((p) => ({ value: p, label: p }))} onChange={(v) => setFiltros((a) => ({ ...a, filtroProveedor: v }))} />
        <FiltroFechas etiqueta="Fecha" desde={fechaInicio} hasta={fechaFin} onChange={({ desde, hasta }) => setFiltros((a) => ({ ...a, fechaInicio: desde, fechaFin: hasta }))} />
      </FiltrosBarra>
      </div>

      <ComprasTable
        data={compras}
        onVer={abrirVer}
        onEliminar={setCompraPorEliminar}
        onConfirmar={setCompraPorConfirmar}
        puedeEliminar={puedeEliminarCompra}
        puedeConfirmar={puedeGestionarCompra}
      />

      <CatalogPagination
        currentPage={safePage}
        totalPages={totalPages}
        totalElements={pageInfo.totalElements || 0}
        pageSize={tamanoPagina}
        currentCount={compras.length}
        itemLabel="compras"
        ariaLabel="Paginación de compras"
        onPageChange={setPage}
        className="mt-3"
      />
    </>
  );
}
