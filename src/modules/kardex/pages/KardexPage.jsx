import React, { useCallback, useState, useEffect, useRef } from "react";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../hooks/usePersistedPagination.js";
import { useLocation, useNavigate } from "react-router-dom";
import { obtenerInsumos } from "../../insumos/services/insumos.js";
import { obtenerCompraPorId } from "../../compras/services/compras.js";
import { obtenerHistorialInsumo, obtenerCostoPromedio, obtenerHistorialPreciosInsumo } from "../services/kardex.js";
import KardexTable from "./KardexTable.jsx";
import PriceHistoryChart from "./PriceHistoryChart.jsx";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import Card from "../../../components/ui/Card.jsx";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";

const PAGE_SIZE = 10;
const PAGE_INFO_DEFAULT = {
  page: 0,
  size: PAGE_SIZE,
  totalElements: 0,
  totalPages: 0
};

const getDefaultFechaInicio = () =>
  new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split("T")[0];

const getDefaultFechaFin = () => new Date().toISOString().split("T")[0];

function obtenerNombreProveedorCompra(compra) {
  if (!compra) return "";
  if (compra.proveedorRazonSocial) return compra.proveedorRazonSocial;
  if (compra.proveedorNombreCompleto) return compra.proveedorNombreCompleto;
  return [compra.proveedorNombre, compra.proveedorApellidoPaterno, compra.proveedorApellidoMaterno]
    .filter(Boolean)
    .join(" ");
}

function obtenerCantidadEsperadaCompra(compra, insumoId) {
  const detalle = compra?.detalles?.find((item) => String(item.insumoId) === String(insumoId));
  if (!detalle) return null;

  const cantidad = Number(detalle.cantidad || 0);
  const factorConversion = Number(detalle.factorConversion || 1);
  return cantidad * factorConversion;
}

export default function KardexPage() {
  const tamanoPagina = useFilasPorPantalla({ reservado: 520, onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const location = useLocation();
  const navigate = useNavigate();
  const insumoIdParam = new URLSearchParams(location.search).get("insumoId");
  const esConsultaEspecifica = Boolean(insumoIdParam);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  
  const [insumos, setInsumos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [insumoSeleccionado, setInsumoSeleccionado] = usePersistedState("kardex:insumo", "");
  const [costoPromedio, setCostoPromedio] = useState(0);
  const [page, setPage] = useState(() => getInitialPaginationPage("kardex"));
  usePersistedPagination("kardex", page);
  const [pageInfo, setPageInfo] = useState(PAGE_INFO_DEFAULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [historialPrecios, setHistorialPrecios] = useState({ insumoId: "", prices: [], loading: false, error: "" });
  const priceRequestRef = useRef(0);
  
  // Filtros de fecha
  const [fechaInicio, setFechaInicio] = usePersistedState("kardex:fecha-inicio", getDefaultFechaInicio());
  const [fechaFin, setFechaFin] = usePersistedState("kardex:fecha-fin", getDefaultFechaFin());
  const [usarFiltroFechas, setUsarFiltroFechas] = usePersistedState("kardex:usar-fechas", false);

  const completarDatosCompras = useCallback(async (movimientosBase) => {
    const compraIds = [...new Set(
      (movimientosBase || [])
        .map((movimiento) => movimiento.compraId)
        .filter(Boolean)
    )];

    if (compraIds.length === 0) {
      return movimientosBase || [];
    }

    const compras = await Promise.all(
      compraIds.map(async (compraId) => {
        try {
          const compra = await obtenerCompraPorId(compraId);
          return [String(compraId), compra];
        } catch (error) {
          console.error(`Error cargando datos de compra ${compraId}:`, error);
          return [String(compraId), null];
        }
      })
    );
    const comprasPorId = Object.fromEntries(compras);

    return (movimientosBase || []).map((movimiento) => ({
      ...movimiento,
      proveedorNombre: movimiento.proveedorNombre || obtenerNombreProveedorCompra(comprasPorId[String(movimiento.compraId)]) || "",
      cantidadEsperadaCompra: obtenerCantidadEsperadaCompra(comprasPorId[String(movimiento.compraId)], movimiento.insumoId)
    }));
  }, []);

  const cargarInsumos = useCallback(async () => {
    try {
      const data = await obtenerInsumos();
      const lista = data.content || data || [];
      setInsumos(lista);
    } catch (error) {
      console.error("Error cargando insumos:", error);
      setToastType("danger");
      setToastMessage("Error al cargar insumos");
    }
  }, []);

  // Cargar insumos al montar
  useEffect(() => {
    cargarInsumos();
  }, [cargarInsumos]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const insumoIdParam = params.get("insumoId");

    if (insumoIdParam) {
      setInsumoSeleccionado(insumoIdParam);
    }
  }, [location.search, setInsumoSeleccionado]);

  const consultarPrecios = useCallback(async (insumoId) => {
    const requestId = ++priceRequestRef.current;
    setHistorialPrecios({ insumoId: String(insumoId), prices: [], loading: true, error: "" });
    try {
      const prices = await obtenerHistorialPreciosInsumo(insumoId);
      if (requestId === priceRequestRef.current) {
        setHistorialPrecios({ insumoId: String(insumoId), prices: Array.isArray(prices) ? prices : [], loading: false, error: "" });
      }
    } catch {
      if (requestId === priceRequestRef.current) {
        setHistorialPrecios({ insumoId: String(insumoId), prices: [], loading: false, error: "No se pudo cargar el historial de precios." });
      }
    }
  }, []);

  const handleConsultar = useCallback(async ({ mostrarAviso = true, pageOverride = 0, refreshPrices = true } = {}) => {
    if (!insumoSeleccionado) {
      if (mostrarAviso) {
        setToastType("warning");
        setToastMessage("Selecciona un insumo");
      }
      return;
    }

    setLoading(true);
    setError("");
    if (refreshPrices) consultarPrecios(insumoSeleccionado);

    try {
      let data;
      const pageToLoad = Math.max(Number(pageOverride) || 0, 0);
      const paramsConsulta = {
        page: pageToLoad,
        size: tamanoPagina
      };
      if (usarFiltroFechas && fechaInicio && fechaFin) {
        // Convertir fechas a LocalDateTime (inicio y fin del día)
        const inicio = new Date(fechaInicio);
        inicio.setHours(0, 0, 0, 0);
        const fin = new Date(fechaFin);
        fin.setHours(23, 59, 59, 999);
        
        data = await obtenerHistorialInsumo(insumoSeleccionado, {
          ...paramsConsulta,
          fechaInicio: inicio.toISOString(),
          fechaFin: fin.toISOString()
        });
        // Filtrar por insumo (el endpoint de período trae todos)
      } else {
        data = await obtenerHistorialInsumo(insumoSeleccionado, paramsConsulta);
      }
      
      const movimientosBase = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [];
      setMovimientos(await completarDatosCompras(movimientosBase));
      setPageInfo(data?.content ? {
        page: data.page ?? pageToLoad,
        size: data.size ?? tamanoPagina,
        totalElements: data.totalElements ?? 0,
        totalPages: data.totalPages ?? 0
      } : PAGE_INFO_DEFAULT);
      // Obtener costo promedio
      const promedio = await obtenerCostoPromedio(insumoSeleccionado);
      setCostoPromedio(promedio);
      
    } catch (error) {
      console.error("Error consultando kardex:", error);
      setError("Error al consultar el kardex");
      setMovimientos([]);
      setPageInfo(PAGE_INFO_DEFAULT);
    } finally {
      setLoading(false);
    }
  }, [completarDatosCompras, consultarPrecios, fechaFin, fechaInicio, insumoSeleccionado, usarFiltroFechas, tamanoPagina]);

  useEffect(() => {
    setPage(0);
    setPageInfo(PAGE_INFO_DEFAULT);
  }, [fechaFin, fechaInicio, insumoSeleccionado, usarFiltroFechas]);

  useEffect(() => {
    if (!esConsultaEspecifica || !insumoSeleccionado) {
      return;
    }

    handleConsultar({ mostrarAviso: false, pageOverride: 0 });
  }, [esConsultaEspecifica, fechaFin, fechaInicio, handleConsultar, insumoSeleccionado, usarFiltroFechas]);

  const consultarPrimeraPagina = () => {
    setPage(0);
    handleConsultar({ pageOverride: 0 });
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    handleConsultar({ mostrarAviso: false, pageOverride: nextPage, refreshPrices: false });
  };

  const insumoInfo = insumos.find(i => i.id === parseInt(insumoSeleccionado));
  const totalMovimientos = pageInfo.totalElements || 0;
  const totalPages = pageInfo.totalPages || 0;
  const paginaActual = totalPages > 0 ? Math.min(page, totalPages - 1) : 0;
  const abrirEdicion = () => {
    if (!insumoSeleccionado) return;
    navigate(`/insumos/${insumoSeleccionado}`);
  };

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      <PageHeader
        title="Kardex de Insumos"
        subtitle="Historial de movimientos y control de inventarios"
      />

      <div className="row mb-4">
        <div className="col-md-12">
          <Card>
            {esConsultaEspecifica ? (
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 bg-light rounded border p-3">
                <div className="d-flex flex-wrap align-items-end gap-3">
                  <div className="form-check form-switch mb-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={usarFiltroFechas}
                      onChange={(e) => setUsarFiltroFechas(e.target.checked)}
                      id="filtrarFechas"
                    />
                    <label className="form-check-label fw-semibold" htmlFor="filtrarFechas">
                      Filtrar por fechas
                    </label>
                  </div>

                  {usarFiltroFechas && (
                    <>
                      <div>
                        <label className="form-label fw-semibold small mb-1">Desde</label>
                        <input
                          type="date"
                          className="form-control"
                          value={fechaInicio}
                          onChange={(e) => setFechaInicio(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="form-label fw-semibold small mb-1">Hasta</label>
                        <input
                          type="date"
                          className="form-control"
                          value={fechaFin}
                          onChange={(e) => setFechaFin(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={abrirEdicion}
                  disabled={!insumoSeleccionado}
                >
                  <i className="bi bi-pencil me-2"></i>
                  Editar insumo
                </button>
              </div>
            ) : (
              <>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                  <div>
                    <h5 className="mb-1">Consulta del Kardex</h5>
                    <p className="text-muted mb-0">
                      {insumoInfo ? `Viendo ${insumoInfo.nombre}` : "Selecciona un insumo para consultar sus movimientos"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={abrirEdicion}
                    disabled={!insumoSeleccionado}
                  >
                    <i className="bi bi-pencil me-2"></i>
                    Editar insumo
                  </button>
                </div>

                <div className="row g-3 align-items-end">
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Insumo</label>
                    <select
                      className="form-select"
                      value={insumoSeleccionado}
                      onChange={(e) => setInsumoSeleccionado(e.target.value)}
                    >
                      <option value="">Seleccionar insumo...</option>
                      {insumos.map(ins => (
                        <option key={ins.id} value={ins.id}>
                          {ins.nombre} ({ins.unidadMedida?.simbolo || '?'})
                        </option>
                      ))}
                    </select>
                  </div>

              <div className="col-md-2">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={usarFiltroFechas}
                    onChange={(e) => setUsarFiltroFechas(e.target.checked)}
                    id="filtrarFechas"
                  />
                  <label className="form-check-label" htmlFor="filtrarFechas">
                    Filtrar por fechas
                  </label>
                </div>
              </div>

              {usarFiltroFechas && (
                <>
                  <div className="col-md-2">
                    <label className="form-label fw-semibold">Fecha Inicio</label>
                    <input
                      type="date"
                      className="form-control"
                      value={fechaInicio}
                      onChange={(e) => setFechaInicio(e.target.value)}
                    />
                  </div>

                  <div className="col-md-2">
                    <label className="form-label fw-semibold">Fecha Fin</label>
                    <input
                      type="date"
                      className="form-control"
                      value={fechaFin}
                      onChange={(e) => setFechaFin(e.target.value)}
                    />
                  </div>
                </>
              )}

                  <div className="col-md-2">
                    <button
                      className="btn btn-primary w-100"
                      onClick={consultarPrimeraPagina}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Consultando...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-search me-2"></i>
                          Consultar
                        </>
                      )}
                    </button>
                  </div>

                  <div className="col-md-1">
                    <button
                      className="btn btn-outline-secondary w-100"
                      onClick={() => {
                        setInsumoSeleccionado("");
                        setMovimientos([]);
                        setCostoPromedio(0);
                        setError("");
                      }}
                      title="Limpiar"
                    >
                      <i className="bi bi-eraser"></i>
                    </button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>

      {insumoSeleccionado && insumoInfo && (
        <div className="row mb-4">
          <div className="col-md-3">
            <Card>
              <div className="text-center">
                <h6 className="text-muted mb-2">Stock Actual</h6>
                <h3 className="mb-0">
                  {insumoInfo.stockActual?.toFixed(2) || '0.00'}
                  <small className="text-muted fs-6 ms-1">{insumoInfo.unidadMedida?.simbolo}</small>
                </h3>
              </div>
            </Card>
          </div>

          <div className="col-md-3">
            <Card>
              <div className="text-center">
                <h6 className="text-muted mb-2">Stock Mínimo</h6>
                <h3 className="mb-0">
                  {insumoInfo.stockMinimo?.toFixed(2) || '0.00'}
                  <small className="text-muted fs-6 ms-1">{insumoInfo.unidadMedida?.simbolo}</small>
                </h3>
              </div>
            </Card>
          </div>

          <div className="col-md-3">
            <Card>
              <div className="text-center">
                <h6 className="text-muted mb-2">Costo Promedio</h6>
                <h3 className="mb-0 text-primary">
                  ${costoPromedio.toFixed(2)}
                  <small className="text-muted fs-6 ms-1">por {insumoInfo.unidadMedida?.simbolo}</small>
                </h3>
              </div>
            </Card>
          </div>

          <div className="col-md-3">
            <Card>
              <div className="text-center">
                <h6 className="text-muted mb-2">Valor Inventario</h6>
                <h3 className="mb-0 text-success">
                  ${((insumoInfo.stockActual || 0) * costoPromedio).toFixed(2)}
                </h3>
              </div>
            </Card>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {insumoSeleccionado && historialPrecios.insumoId === String(insumoSeleccionado) && (
        <PriceHistoryChart
          prices={historialPrecios.prices}
          loading={historialPrecios.loading}
          error={historialPrecios.error}
          unit={insumoInfo?.unidadMedida?.simbolo}
        />
      )}

      <KardexTable 
        movimientos={movimientos}
        loading={loading}
        insumoNombre={insumoInfo?.nombre}
        pagination={{
          currentPage: paginaActual,
          totalPages,
          totalElements: totalMovimientos,
          pageSize: tamanoPagina,
          currentCount: movimientos.length,
          onPageChange: handlePageChange
        }}
      />
    </>
  );
}

