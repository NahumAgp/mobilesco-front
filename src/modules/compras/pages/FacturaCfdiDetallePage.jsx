import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import SearchableSelect from "../../../components/ui/SearchableSelect.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import { obtenerProveedores } from "../../proveedores/services/proveedores.js";
import { obtenerUnidadesMedida } from "../../unidades-medida/services/unidadMedidas.js";
import ConceptoCfdiFila from "../components/ConceptoCfdiFila.jsx";
import {
  asignarProveedorFactura,
  conciliarConceptoFactura,
  descargarXmlFactura,
  generarCompraDesdeFactura,
  obtenerFacturaCfdi,
  registrarEstadoSatFactura,
  sugerirConceptosFactura,
  vincularFacturaACompra
} from "../services/cfdi.js";
import {
  ESTADOS_FACTURA,
  ESTADOS_SAT,
  METODOS_PAGO,
  folioFactura,
  formatoMoneda,
  metodoPagoSugerido,
  resumenConciliacion
} from "../utils/cfdi.js";

const comoLista = (data) => (Array.isArray(data) ? data : data?.content || []);

export default function FacturaCfdiDetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = getUser();
  const puedeConciliar = hasPermission(user, "ACTION_CFDI_RECONCILE");
  const puedeCrearCompra = puedeConciliar && hasPermission(user, "ACTION_PURCHASES_CREATE");
  const puedeVincular = puedeConciliar && hasPermission(user, "ACTION_PURCHASES_EDIT");

  const [factura, setFactura] = useState(null);
  const [unidades, setUnidades] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [proveedorId, setProveedorId] = useState("");
  const [ordenId, setOrdenId] = useState("");
  const [metodoPago, setMetodoPago] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [motivoSat, setMotivoSat] = useState("");
  const [diferencias, setDiferencias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const cerrarToast = useCallback(() => setToast({ message: "", type: "success" }), []);

  const cargar = useCallback(async () => {
    try {
      setError("");
      const data = await obtenerFacturaCfdi(id);
      setFactura(data);
      setMetodoPago((actual) => actual || metodoPagoSugerido(data));
    } catch (err) {
      setError(err?.message || "No fue posible cargar la factura");
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargar();
    obtenerUnidadesMedida().then((data) => setUnidades(comoLista(data).filter((u) => u.estado !== false))).catch(() => setUnidades([]));
  }, [cargar]);

  const resumen = factura?.resumen;
  const sinProveedor = resumen && !resumen.proveedorId;
  useEffect(() => {
    if (sinProveedor && puedeConciliar && proveedores.length === 0) {
      obtenerProveedores({ activo: true }).then((data) => setProveedores(comoLista(data))).catch(() => setProveedores([]));
    }
  }, [sinProveedor, puedeConciliar, proveedores.length]);

  const cancelada = resumen?.estadoSat === "CANCELADO";
  const cerrada = Boolean(resumen?.compra);
  const editable = puedeConciliar && !cancelada && !cerrada && !sinProveedor;
  const progreso = useMemo(() => resumenConciliacion(factura?.conceptos), [factura]);
  const todosResueltos = progreso.total > 0 && progreso.resueltos === progreso.total;

  const ejecutar = async (accion, mensaje) => {
    try {
      setProcesando(true);
      const resultado = await accion();
      if (mensaje) setToast({ message: mensaje, type: "success" });
      return resultado;
    } catch (err) {
      setToast({ message: err?.message || "No se pudo completar la operación", type: "danger" });
      return null;
    } finally {
      setProcesando(false);
    }
  };

  const conciliar = async (concepto, datos) => {
    const actualizado = await ejecutar(() => conciliarConceptoFactura(id, concepto.id, datos));
    if (actualizado) await cargar();
  };

  const asignarProveedor = async () => {
    const data = await ejecutar(() => asignarProveedorFactura(id, Number(proveedorId)), "Proveedor asignado");
    if (data) setFactura(data);
  };

  const sugerir = async () => {
    const data = await ejecutar(() => sugerirConceptosFactura(id, ordenId ? Number(ordenId) : null),
      ordenId ? "Sugerencias calculadas con la compra seleccionada" : "Sugerencias recalculadas");
    if (data) setFactura(data);
  };

  const generarCompra = async () => {
    const resultado = await ejecutar(() => generarCompraDesdeFactura(id, { metodoPago, observaciones }),
      "Compra generada; queda pendiente de recepción en almacén");
    if (resultado) await cargar();
  };

  const vincular = async () => {
    const resultado = await ejecutar(() => vincularFacturaACompra(id, Number(ordenId)), "Factura vinculada con la compra");
    if (resultado) {
      setDiferencias(resultado.diferencias || []);
      await cargar();
    }
  };

  const estadoSat = async (estado) => {
    const data = await ejecutar(() => registrarEstadoSatFactura(id, estado, motivoSat), "Estado SAT registrado");
    if (data) {
      setFactura(data);
      setMotivoSat("");
    }
  };

  const descargarXml = async () => {
    const blob = await ejecutar(() => descargarXmlFactura(id));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `${resumen.uuid}.xml`;
    enlace.click();
    URL.revokeObjectURL(url);
  };

  if (cargando) {
    return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>;
  }
  if (!factura) {
    return <div className="container-fluid py-4"><div className="alert alert-danger">{error || "Factura no encontrada"}</div></div>;
  }

  const estadoFactura = ESTADOS_FACTURA[resumen.estado] || { label: resumen.estado, clase: "text-bg-light" };
  const estadoSatInfo = ESTADOS_SAT[resumen.estadoSat] || { label: resumen.estadoSat, clase: "" };

  return (
    <div className="container-fluid py-4">
      {toast.message && <Toast message={toast.message} type={toast.type} onClose={cerrarToast} />}
      <PageHeader
        eyebrow="Facturas XML"
        title={`Factura ${folioFactura(resumen)}`}
        subtitle={`${resumen.emisorNombre || ""} · RFC ${resumen.emisorRfc}`}
        actions={
          <>
            <button className="btn btn-outline-secondary" onClick={() => navigate("/compras/facturas")}>
              <i className="bi bi-arrow-left me-2"></i>Facturas
            </button>
            <button className="btn btn-outline-secondary" onClick={descargarXml} disabled={procesando}>
              <i className="bi bi-download me-2"></i>XML
            </button>
          </>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}
      {cancelada && (
        <div className="alert alert-danger">
          <i className="bi bi-x-octagon me-2"></i>La factura está cancelada ante el SAT. No se puede conciliar ni generar compras.
          {resumen.compra && <> La compra <strong>{resumen.compra.folio}</strong> requiere revisión; las entradas de almacén no se modifican automáticamente.</>}
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex flex-wrap gap-2 mb-3">
                <span className={`badge ${estadoFactura.clase}`}>{estadoFactura.label}</span>
                <span className={`badge ${estadoSatInfo.clase}`}>{estadoSatInfo.label}</span>
                <span className="badge text-bg-light border font-monospace">{resumen.uuid}</span>
              </div>
              <dl className="row mb-0 small">
                <dt className="col-sm-3">Emisión</dt><dd className="col-sm-3">{new Date(resumen.fechaEmision).toLocaleString("es-MX")}</dd>
                <dt className="col-sm-3">Receptor</dt><dd className="col-sm-3">{factura.receptorRfc}</dd>
                <dt className="col-sm-3">Subtotal</dt><dd className="col-sm-3">{formatoMoneda(factura.subtotal, resumen.moneda)}</dd>
                <dt className="col-sm-3">IVA trasladado</dt><dd className="col-sm-3">{formatoMoneda(factura.totalImpuestosTrasladados || 0, resumen.moneda)}</dd>
                <dt className="col-sm-3">Total</dt><dd className="col-sm-3 fw-semibold">{formatoMoneda(resumen.total, resumen.moneda)}</dd>
                <dt className="col-sm-3">Pago SAT</dt><dd className="col-sm-3">{factura.metodoPago || "—"} / forma {factura.formaPago || "—"}</dd>
                <dt className="col-sm-3">Proveedor</dt><dd className="col-sm-3">{resumen.proveedorNombre || <span className="text-warning-emphasis">Sin asignar</span>}</dd>
                <dt className="col-sm-3">Importó</dt><dd className="col-sm-3">{resumen.importadoPor}</dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <h6 className="fw-semibold">Estado ante el SAT</h6>
              <p className="small text-muted mb-2">
                La lectura del XML no demuestra que siga vigente. Verifica el UUID en el portal del SAT y registra el resultado.
              </p>
              {puedeConciliar && (
                <>
                  <input className="form-control form-control-sm mb-2" placeholder="Nota de la verificación (opcional)" value={motivoSat}
                    maxLength={500} onChange={(e) => setMotivoSat(e.target.value)} />
                  <div className="btn-group btn-group-sm">
                    <button className="btn btn-outline-success" disabled={procesando} onClick={() => estadoSat("VIGENTE")}>Vigente</button>
                    <button className="btn btn-outline-danger" disabled={procesando} onClick={() => estadoSat("CANCELADO")}>Cancelada</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {sinProveedor && puedeConciliar && !cancelada && (
        <div className="card border-warning mb-4">
          <div className="card-body">
            <h6 className="fw-semibold"><i className="bi bi-person-exclamation me-2"></i>Asigna el proveedor</h6>
            <p className="small text-muted">No hay un proveedor activo con RFC {resumen.emisorRfc}. Selecciona el correcto o dalo de alta en Proveedores; el sistema no lo crea automáticamente.</p>
            <div className="d-flex gap-2 align-items-start flex-wrap">
              <div style={{ minWidth: 320 }}>
                <SearchableSelect
                  value={proveedorId}
                  options={proveedores}
                  onChange={(valor) => setProveedorId(valor)}
                  placeholder="Seleccionar proveedor"
                  getOptionLabel={(p) => `${p?.razonSocial || [p?.nombre, p?.apellidoPaterno].filter(Boolean).join(" ")}${p?.rfc ? ` · ${p.rfc}` : ""}`}
                  getOptionSearchText={(p) => `${p?.razonSocial || ""} ${p?.nombre || ""} ${p?.rfc || ""}`.toLowerCase()}
                />
              </div>
              <button className="btn btn-primary" disabled={!proveedorId || procesando} onClick={asignarProveedor}>Asignar</button>
              <button className="btn btn-outline-secondary" onClick={() => navigate("/proveedores")}>Ir a proveedores</button>
            </div>
          </div>
        </div>
      )}

      {editable && factura.ordenesAbiertas?.length > 0 && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body d-flex flex-wrap gap-2 align-items-center">
            <div className="me-auto">
              <h6 className="fw-semibold mb-1"><i className="bi bi-clipboard-check me-2"></i>¿Esta factura corresponde a una compra ya registrada?</h6>
              <small className="text-muted">Selecciónala para sugerir insumos desde sus partidas y vincular la factura en lugar de crear otra compra.</small>
            </div>
            <select className="form-select" style={{ maxWidth: 340 }} aria-label="Compra abierta del proveedor" value={ordenId} onChange={(e) => setOrdenId(e.target.value)}>
              <option value="">Compra directa (sin orden previa)</option>
              {factura.ordenesAbiertas.map((o) => (
                <option key={o.id} value={o.id}>{o.folio} · {o.estado} · {formatoMoneda(o.total)}</option>
              ))}
            </select>
            <button className="btn btn-outline-primary" disabled={procesando} onClick={sugerir}>
              <i className="bi bi-magic me-2"></i>Sugerir
            </button>
          </div>
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Conceptos</span>
          <small className="text-muted">{progreso.resueltos} de {progreso.total} resueltos</small>
        </div>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr><th>#</th><th>Concepto facturado</th><th>Cantidad</th><th>Insumo interno</th><th>Presentación · factor</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              {factura.conceptos.map((c) => (
                <ConceptoCfdiFila key={c.id} concepto={c} unidades={unidades} moneda={resumen.moneda}
                  editable={editable} procesando={procesando} onConciliar={conciliar} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {resumen.compra ? (
        <div className="card border-success mb-4">
          <div className="card-body d-flex flex-wrap gap-2 align-items-center">
            <div className="me-auto">
              <h6 className="fw-semibold mb-1"><i className="bi bi-check2-circle text-success me-2"></i>Compra {resumen.compra.folio} · {resumen.compra.estado}</h6>
              <small className="text-muted">El stock aumentará cuando almacén confirme la recepción física (se permiten recepciones parciales).</small>
              {diferencias.length > 0 && (
                <ul className="small text-warning-emphasis mb-0 mt-2">{diferencias.map((d) => <li key={d}>{d}</li>)}</ul>
              )}
            </div>
            <button className="btn btn-outline-secondary" onClick={() => navigate(`/compras/${resumen.compra.id}/ver`)}>Ver compra</button>
            <button className="btn btn-primary" onClick={() => navigate(`/almacen/entradas/${resumen.compra.id}`)}>
              <i className="bi bi-box-arrow-in-down me-2"></i>Recibir en almacén
            </button>
          </div>
        </div>
      ) : editable && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            {!todosResueltos && (
              <div className="alert alert-light border small mb-3">
                Confirma cada concepto con su insumo interno o márcalo como no inventariable para continuar.
              </div>
            )}
            {ordenId ? (
              <div className="d-flex gap-2 align-items-center flex-wrap">
                <span className="me-auto">Vincular con la compra seleccionada. Se reportarán diferencias de cantidades.</span>
                <button className="btn btn-primary" disabled={!todosResueltos || !puedeVincular || procesando} onClick={vincular}>
                  <i className="bi bi-link me-2"></i>Vincular factura
                </button>
              </div>
            ) : (
              <div className="row g-2 align-items-end">
                <div className="col-md-3">
                  <label className="form-label small fw-semibold" htmlFor="cfdi-metodo-pago">Método de pago</label>
                  <select id="cfdi-metodo-pago" className="form-select" value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                    {METODOS_PAGO.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold" htmlFor="cfdi-observaciones">Observaciones</label>
                  <input id="cfdi-observaciones" className="form-control" maxLength={300} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
                </div>
                <div className="col-md-3 d-grid">
                  <button className="btn btn-primary" disabled={!todosResueltos || !puedeCrearCompra || !metodoPago || procesando} onClick={generarCompra}>
                    <i className="bi bi-cart-plus me-2"></i>Generar compra
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white fw-semibold">Historial</div>
        <ul className="list-group list-group-flush small">
          {factura.eventos.map((e) => (
            <li key={e.id} className="list-group-item d-flex gap-3">
              <span className="text-muted text-nowrap">{new Date(e.fecha).toLocaleString("es-MX")}</span>
              <span className="badge text-bg-light border align-self-start">{e.tipo}</span>
              <span className="flex-grow-1">{e.detalle}</span>
              <span className="text-muted text-nowrap">{e.usuario}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
