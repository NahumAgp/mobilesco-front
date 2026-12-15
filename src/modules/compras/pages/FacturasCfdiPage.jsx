import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleDot, ShieldCheck } from "lucide-react";

import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import usePersistedState from "../../../hooks/usePersistedState.js";
import useFilasPorPantalla, { paginaEquivalente } from "../../../hooks/useFilasPorPantalla.js";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import { importarFacturasXml, obtenerFacturasCfdi } from "../services/cfdi.js";
import { ESTADOS_FACTURA, ESTADOS_SAT, folioFactura, formatoMoneda } from "../utils/cfdi.js";

const FILTROS_DEFAULT = { busqueda: "", estado: "", estadoSat: "" };

export default function FacturasCfdiPage() {
  const navigate = useNavigate();
  const user = getUser();
  const puedeImportar = hasPermission(user, "ACTION_CFDI_IMPORT");
  const inputArchivos = useRef(null);
  const [filtros, setFiltros] = usePersistedState("compras-facturas:filtros", FILTROS_DEFAULT);
  const busqueda = useDebouncedValue(filtros.busqueda, 350);
  const [page, setPage] = useState(0);
  const tamanoPagina = useFilasPorPantalla({ onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const [resultado, setResultado] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [importando, setImportando] = useState(false);
  const [resultadosImportacion, setResultadosImportacion] = useState([]);
  const [arrastrando, setArrastrando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      setError("");
      const data = await obtenerFacturasCfdi({
        page,
        size: tamanoPagina,
        busqueda: busqueda.trim(),
        estado: filtros.estado,
        estadoSat: filtros.estadoSat
      });
      setResultado(data || { content: [] });
    } catch (err) {
      setError(err?.message || "No fue posible cargar las facturas");
    } finally {
      setCargando(false);
    }
  }, [busqueda, filtros.estado, filtros.estadoSat, page, tamanoPagina]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarFiltro = (name, value) => {
    setFiltros((actual) => ({ ...actual, [name]: value }));
    setPage(0);
  };

  const importar = async (archivos) => {
    const lista = Array.from(archivos || []).filter((a) => a.name.toLowerCase().endsWith(".xml"));
    if (lista.length === 0) {
      setResultadosImportacion([{ nombreArchivo: "—", exito: false, mensaje: "Selecciona archivos con extensión .xml" }]);
      return;
    }
    try {
      setImportando(true);
      setResultadosImportacion(await importarFacturasXml(lista));
      setPage(0);
      await cargar();
    } catch (err) {
      setResultadosImportacion([{ nombreArchivo: "—", exito: false, mensaje: err?.message || "No se pudo importar" }]);
    } finally {
      setImportando(false);
      if (inputArchivos.current) inputArchivos.current.value = "";
    }
  };

  return (
    <div className="container-fluid py-4">
      <PageHeader
        eyebrow="Compras"
        title="Facturas XML (CFDI)"
        subtitle="Importa facturas, concilia sus conceptos con los insumos internos y genera la compra. El inventario sólo cambia cuando almacén recibe la mercancía."
        actions={
          <button className="btn btn-outline-secondary" onClick={() => navigate("/compras/facturas/equivalencias")}>
            <i className="bi bi-link-45deg me-2"></i>Equivalencias
          </button>
        }
      />

      {puedeImportar && (
        <div
          className={`card border-2 mb-4 ${arrastrando ? "border-primary bg-primary-subtle" : "border-dashed"}`}
          style={{ borderStyle: "dashed" }}
          onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastrando(false); importar(e.dataTransfer.files); }}
          data-testid="zona-importacion"
        >
          <div className="card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <div className="fw-semibold"><i className="bi bi-filetype-xml me-2"></i>Importar CFDI 4.0</div>
              <small className="text-muted">Arrastra hasta 20 archivos XML o selecciónalos. Un UUID ya importado no se duplica.</small>
            </div>
            <div>
              <input
                ref={inputArchivos}
                type="file"
                accept=".xml,text/xml,application/xml"
                multiple
                className="d-none"
                id="cfdi-archivos"
                aria-label="Archivos XML"
                onChange={(e) => importar(e.target.files)}
              />
              <button className="btn btn-primary" disabled={importando} onClick={() => inputArchivos.current?.click()}>
                {importando ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-upload me-2"></i>}
                {importando ? "Importando..." : "Seleccionar XML"}
              </button>
            </div>
          </div>
          {resultadosImportacion.length > 0 && (
            <ul className="list-group list-group-flush" aria-label="Resultado de la importación">
              {resultadosImportacion.map((r, i) => (
                <li key={`${r.nombreArchivo}-${i}`} className="list-group-item d-flex justify-content-between align-items-start gap-3">
                  <div>
                    <i className={`bi me-2 ${!r.exito ? "bi-x-circle text-danger" : r.duplicada ? "bi-info-circle text-secondary" : "bi-check-circle text-success"}`}></i>
                    <span className="fw-semibold">{r.nombreArchivo}</span>
                    <span className="ms-2">{r.mensaje}</span>
                    {r.exito && (
                      <small className="text-muted ms-2">
                        {r.emisorNombre || r.emisorRfc} · {r.conceptosConciliados}/{r.conceptos} conceptos reconocidos
                      </small>
                    )}
                    {(r.advertencias || []).map((a) => (
                      <div key={a} className="small text-warning-emphasis"><i className="bi bi-exclamation-triangle me-1"></i>{a}</div>
                    ))}
                  </div>
                  {r.facturaId && (
                    <button className="btn btn-sm btn-outline-primary text-nowrap" onClick={() => navigate(`/compras/facturas/${r.facturaId}`)}>
                      Conciliar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mb-4">
        <FiltrosBarra
          hayFiltros={Boolean(filtros.busqueda || filtros.estado || filtros.estadoSat)}
          onLimpiar={() => { setFiltros(FILTROS_DEFAULT); setPage(0); }}
        >
          <FiltroBusqueda etiqueta="Buscar factura" placeholder="UUID, folio, RFC o emisor" value={filtros.busqueda} onChange={(v) => cambiarFiltro("busqueda", v)} />
          <FiltroOpciones etiqueta="Estatus" icono={CircleDot} value={filtros.estado}
            opciones={Object.entries(ESTADOS_FACTURA).map(([value, e]) => ({ value, label: e.label }))}
            onChange={(v) => cambiarFiltro("estado", v)} />
          <FiltroOpciones etiqueta="SAT" icono={ShieldCheck} value={filtros.estadoSat}
            opciones={Object.entries(ESTADOS_SAT).map(([value, e]) => ({ value, label: e.label }))}
            onChange={(v) => cambiarFiltro("estadoSat", v)} />
        </FiltrosBarra>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr><th>Folio</th><th>Emisor</th><th>Fecha</th><th className="text-end">Total</th><th>Estatus</th><th>Compra</th><th></th></tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr><td colSpan="7" className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : (resultado.content || []).length === 0 ? (
                <tr><td colSpan="7" className="text-center text-muted py-5"><i className="bi bi-inbox fs-1 d-block mb-2"></i>No hay facturas importadas</td></tr>
              ) : resultado.content.map((f) => (
                <tr key={f.id} role="button" onClick={() => navigate(`/compras/facturas/${f.id}`)}>
                  <td>
                    <div className="fw-semibold">{folioFactura(f)}</div>
                    <small className="text-muted font-monospace">{f.uuid}</small>
                  </td>
                  <td>
                    <div>{f.proveedorNombre || f.emisorNombre}</div>
                    <small className="text-muted">{f.emisorRfc}</small>
                  </td>
                  <td>{f.fechaEmision ? new Date(f.fechaEmision).toLocaleDateString("es-MX") : "—"}</td>
                  <td className="text-end">{formatoMoneda(f.total, f.moneda)}</td>
                  <td>
                    <span className={`badge ${ESTADOS_FACTURA[f.estado]?.clase || "text-bg-light"}`}>{ESTADOS_FACTURA[f.estado]?.label || f.estado}</span>
                    {f.estadoSat !== "NO_VERIFICADO" && (
                      <span className={`badge ms-1 ${ESTADOS_SAT[f.estadoSat]?.clase || ""}`}>{ESTADOS_SAT[f.estadoSat]?.label}</span>
                    )}
                  </td>
                  <td>{f.compra ? <span>{f.compra.folio} <small className="text-muted">({f.compra.estado})</small></span> : <span className="text-muted">—</span>}</td>
                  <td className="text-end"><i className="bi bi-chevron-right"></i></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer bg-white d-flex justify-content-between align-items-center">
          <small className="text-muted">{resultado.totalElements || 0} facturas</small>
          <div className="btn-group">
            <button className="btn btn-outline-secondary btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Anterior</button>
            <span className="btn btn-outline-secondary btn-sm disabled">{page + 1} / {Math.max(resultado.totalPages || 0, 1)}</span>
            <button className="btn btn-outline-secondary btn-sm" disabled={page + 1 >= (resultado.totalPages || 0)} onClick={() => setPage((p) => p + 1)}>Siguiente</button>
          </div>
        </div>
      </div>
    </div>
  );
}
