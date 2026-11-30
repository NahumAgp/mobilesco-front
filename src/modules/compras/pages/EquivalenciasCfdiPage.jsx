import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleDot } from "lucide-react";

import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import ConfirmationDialog from "../../../components/ui/ConfirmationDialog.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import { desactivarEquivalencia, obtenerEquivalencias } from "../services/cfdi.js";
import { formatoNumero } from "../utils/cfdi.js";

const ESTADOS = {
  ACTIVA: { label: "Activa", clase: "text-bg-success" },
  REEMPLAZADA: { label: "Reemplazada", clase: "text-bg-secondary" },
  INACTIVA: { label: "Inactiva", clase: "text-bg-light border" }
};

export default function EquivalenciasCfdiPage() {
  const navigate = useNavigate();
  const puedeEditar = hasPermission(getUser(), "ACTION_CFDI_RECONCILE");
  const [busquedaInput, setBusquedaInput] = useState("");
  const [estado, setEstado] = useState("ACTIVA");
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [page, setPage] = useState(0);
  const [resultado, setResultado] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [cargando, setCargando] = useState(true);
  const [porDesactivar, setPorDesactivar] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });
  const cerrarToast = useCallback(() => setToast({ message: "", type: "success" }), []);

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      setResultado(await obtenerEquivalencias({ page, size: 25, busqueda: busqueda.trim(), estado }));
    } catch (err) {
      setToast({ message: err?.message || "No fue posible cargar las equivalencias", type: "danger" });
    } finally {
      setCargando(false);
    }
  }, [busqueda, estado, page]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const confirmarDesactivar = async () => {
    try {
      setProcesando(true);
      await desactivarEquivalencia(porDesactivar.id);
      setToast({ message: "Equivalencia desactivada; las próximas facturas pedirán revisión", type: "success" });
      setPorDesactivar(null);
      await cargar();
    } catch (err) {
      setToast({ message: err?.message || "No se pudo desactivar", type: "danger" });
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="container-fluid py-4">
      {toast.message && <Toast message={toast.message} type={toast.type} onClose={cerrarToast} />}
      <PageHeader
        eyebrow="Facturas XML"
        title="Equivalencias de proveedores"
        subtitle="Relación aprobada entre el código o descripción del proveedor y el insumo interno. El código interno nunca se reemplaza."
        actions={<button className="btn btn-outline-secondary" onClick={() => navigate("/compras/facturas")}><i className="bi bi-arrow-left me-2"></i>Facturas</button>}
      />

      <div className="mb-4">
        <FiltrosBarra hayFiltros={Boolean(busquedaInput || estado)} onLimpiar={() => { setBusquedaInput(""); setEstado(""); setPage(0); }}>
          <FiltroBusqueda etiqueta="Buscar" placeholder="Código del proveedor, descripción o insumo" value={busquedaInput}
            onChange={(v) => { setBusquedaInput(v); setPage(0); }} />
          <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={estado}
            opciones={Object.entries(ESTADOS).map(([value, e]) => ({ value, label: e.label }))}
            onChange={(v) => { setEstado(v); setPage(0); }} />
        </FiltrosBarra>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr><th>Proveedor</th><th>Código / descripción del proveedor</th><th>Insumo interno</th><th>Presentación</th><th>Estado</th><th>Aprobó</th><th></th></tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr><td colSpan="7" className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : (resultado.content || []).length === 0 ? (
                <tr><td colSpan="7" className="text-center text-muted py-5">No hay equivalencias</td></tr>
              ) : resultado.content.map((e) => (
                <tr key={e.id}>
                  <td>{e.proveedorNombre}</td>
                  <td>
                    <div className="font-monospace">{e.codigoExterno || "(sin código)"}</div>
                    <small className="text-muted">{e.descripcionExterna}</small>
                  </td>
                  <td><span className="fw-semibold">{e.insumoCodigo}</span> · {e.insumoNombre}</td>
                  <td className="text-nowrap">{e.claveUnidad} → {formatoNumero(e.factorConversion, 6)} por {e.unidadCompraSimbolo}</td>
                  <td><span className={`badge ${ESTADOS[e.estado]?.clase || ""}`}>{ESTADOS[e.estado]?.label || e.estado}</span></td>
                  <td>
                    <div>{e.aprobadoPor}</div>
                    <small className="text-muted">{e.fechaAprobacion ? new Date(e.fechaAprobacion).toLocaleDateString("es-MX") : ""}</small>
                  </td>
                  <td className="text-end">
                    {puedeEditar && e.estado === "ACTIVA" && (
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setPorDesactivar(e)}>Desactivar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer bg-white d-flex justify-content-between align-items-center">
          <small className="text-muted">{resultado.totalElements || 0} equivalencias</small>
          <div className="btn-group">
            <button className="btn btn-outline-secondary btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Anterior</button>
            <span className="btn btn-outline-secondary btn-sm disabled">{page + 1} / {Math.max(resultado.totalPages || 0, 1)}</span>
            <button className="btn btn-outline-secondary btn-sm" disabled={page + 1 >= (resultado.totalPages || 0)} onClick={() => setPage((p) => p + 1)}>Siguiente</button>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={Boolean(porDesactivar)}
        title="Desactivar equivalencia"
        message={porDesactivar ? `Las próximas facturas con "${porDesactivar.codigoExterno || porDesactivar.descripcionExterna}" ya no se asignarán automáticamente a ${porDesactivar.insumoNombre}. Se conserva en el historial.` : ""}
        confirmLabel="Desactivar"
        loading={procesando}
        onConfirm={confirmarDesactivar}
        onCancel={() => setPorDesactivar(null)}
      />
    </div>
  );
}
