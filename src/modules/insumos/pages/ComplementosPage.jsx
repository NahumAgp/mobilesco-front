import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import Toast from "../../../components/ui/Toast.jsx";
import { obtenerUnidadesMedida } from "../../unidades-medida/services/unidadMedidas.js";
import { obtenerOperacionesActivas } from "../../operaciones/services/operaciones.js";
import { cambiarEstadoConjunto, obtenerConjuntos } from "../services/conjuntos.js";
import ComplementoEditor from "../components/ComplementoEditor.jsx";
import {
  complementoAFormulario,
  complementoNuevo,
  duplicarComplemento,
  filtrarComplementos,
} from "../utils/complementos.js";
import "./InsumosPage.css";

const lista = (data) => Array.isArray(data) ? data : data?.content || [];
const moneda = (valor) => Number(valor || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN" });
const decimal = (valor, max = 2) => Number(valor || 0).toLocaleString("es-MX", { maximumFractionDigits: max });

function EditorModal({ titulo, onClose, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const previo = document.activeElement;
    dialog.current?.focus();
    return () => previo?.focus?.();
  }, []);
  return createPortal(
    <div className="modal show" style={{ display: "block", background: "rgba(0,0,0,.45)", zIndex: 1130 }}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="complemento-editor-title" tabIndex={-1} ref={dialog}
          onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
          <div className="modal-header">
            <h5 className="modal-title" id="complemento-editor-title">{titulo}</h5>
            <button type="button" className="btn-close" aria-label="Cerrar editor" onClick={onClose} />
          </div>
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>, document.body
  );
}

export default function ComplementosPage() {
  const user = getUser();
  const puedeCrear = hasPermission(user, "ACTION_INPUT_SETS_CREATE");
  const puedeEditar = hasPermission(user, "ACTION_INPUT_SETS_EDIT");

  const [complementos, setComplementos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [operacionesCatalogo, setOperacionesCatalogo] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtros, setFiltros] = useState({ busqueda: "", estado: "ACTIVOS", tipo: "TODOS" });
  const [form, setForm] = useState(null);
  const [cambiando, setCambiando] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    let vigente = true;
    Promise.all([obtenerConjuntos(), obtenerUnidadesMedida(), obtenerOperacionesActivas().catch(() => [])])
      .then(([items, uds, ops]) => {
        if (!vigente) return;
        setComplementos(items);
        setUnidades(lista(uds).filter((u) => u.estado !== false));
        setOperacionesCatalogo(lista(ops));
      })
      .catch((e) => { if (vigente) setError(e.message || "No se pudieron cargar los complementos"); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  const visibles = useMemo(() => filtrarComplementos(complementos, filtros), [complementos, filtros]);

  // Al guardar, el API no recalcula el uso: se conserva el conteo que ya tenia la fila.
  const reemplazar = (saved) => setComplementos((actual) => {
    const previo = actual.find((c) => c.id === saved.id);
    const fila = { ...saved, productos: saved.productos ?? previo?.productos ?? 0, plantillas: saved.plantillas ?? previo?.plantillas ?? 0 };
    return [...actual.filter((c) => c.id !== saved.id), fila].sort((a, b) => a.nombre.localeCompare(b.nombre));
  });

  const cambiarEstado = async (c) => {
    setCambiando(c.id);
    try {
      const saved = await cambiarEstadoConjunto(c.id, c.activo === false);
      reemplazar(saved);
      setToast({ message: `${c.nombre} ${saved.activo ? "activado" : "desactivado"}`, type: "success" });
    } catch (e) {
      setToast({ message: e.message || "No se pudo cambiar el estado", type: "danger" });
    } finally { setCambiando(null); }
  };

  const totales = useMemo(() => ({
    activos: complementos.filter((c) => c.activo !== false).length,
    conManoObra: complementos.filter((c) => c.activo !== false && Number(c.costoManoObra) > 0).length,
    sinCosto: complementos.filter((c) => c.activo !== false && !(c.costoCotizacion > 0)).length,
  }), [complementos]);

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: "", type: "success" })} />
      <PageHeader
        title="Complementos y conjuntos"
        subtitle="Asientos, respaldos, paletas, cubiertas y otros armados: materiales por pieza, mano de obra y costo"
        actions={puedeCrear && (
          <button type="button" className="btn btn-primary" onClick={() => setForm(complementoNuevo())}>
            <i className="bi bi-plus-lg me-2" aria-hidden="true" />Nuevo complemento
          </button>
        )}
      />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="row g-2 mb-3">
        <div className="col-6 col-md-3"><div className="border rounded p-2 bg-white"><small className="text-muted d-block">Activos</small><strong>{totales.activos}</strong></div></div>
        <div className="col-6 col-md-3"><div className="border rounded p-2 bg-white"><small className="text-muted d-block">Con mano de obra</small><strong>{totales.conManoObra}</strong></div></div>
        <div className="col-6 col-md-3"><div className="border rounded p-2 bg-white"><small className="text-muted d-block">Sin costo completo</small><strong className={totales.sinCosto ? "text-danger" : ""}>{totales.sinCosto}</strong></div></div>
      </div>

      <div className="row g-2 mb-3 align-items-end">
        <div className="col-md-5">
          <input className="form-control" aria-label="Buscar complementos" placeholder="Buscar por nombre o material..."
            value={filtros.busqueda} onChange={(e) => setFiltros({ ...filtros, busqueda: e.target.value })} />
        </div>
        <div className="col-6 col-md-3">
          <select className="form-select" aria-label="Estado" value={filtros.estado} onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}>
            <option value="ACTIVOS">Activos</option>
            <option value="INACTIVOS">Inactivos</option>
            <option value="TODOS">Todos</option>
          </select>
        </div>
        <div className="col-6 col-md-4">
          <select className="form-select" aria-label="Tipo" value={filtros.tipo} onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value })}>
            <option value="TODOS">Todos</option>
            <option value="CON_MANO_OBRA">Con mano de obra</option>
            <option value="SIN_MANO_OBRA">Sin mano de obra</option>
            <option value="SIN_COSTO">Sin costo completo</option>
            <option value="SIN_USO">Sin usar en productos</option>
          </select>
        </div>
      </div>

      <div className="table-responsive bg-white border rounded">
        <table className="table table-hover align-middle mb-0" style={{ minWidth: 1000 }}>
          <thead className="table-light">
            <tr>
              <th>Complemento</th>
              <th className="text-end">Materiales</th>
              <th className="text-end">Mano de obra</th>
              <th className="text-end">Costo por pieza</th>
              <th className="text-center">Uso</th>
              <th>Estado</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && <tr><td colSpan={7} role="status">Cargando complementos...</td></tr>}
            {!cargando && !visibles.length && <tr><td colSpan={7} className="text-muted">No hay complementos con esos filtros.</td></tr>}
            {visibles.map((c) => {
              const enUso = Number(c.productos || 0) + Number(c.plantillas || 0) > 0;
              const inactivo = c.activo === false;
              return (
                <tr key={c.id} className={inactivo ? "text-muted" : undefined}>
                  <td>
                    <div className="fw-semibold">{c.nombre}</div>
                    <small className="text-muted d-block">
                      {c.componentes.map((m) => m.nombre).join(" · ")}
                    </small>
                  </td>
                  <td className="text-end text-nowrap">
                    {c.costoMateriales != null ? moneda(c.costoMateriales) : <span className="text-danger">Pendiente</span>}
                    <small className="d-block text-muted">{c.componentes.length} insumos</small>
                  </td>
                  <td className="text-end text-nowrap">
                    {Number(c.costoManoObra) > 0 ? moneda(c.costoManoObra) : <span className="text-muted">—</span>}
                    {c.operaciones?.length > 0 && <small className="d-block text-muted">{c.operaciones.length} op. · {decimal(c.minutosManoObra)} min</small>}
                  </td>
                  <td className="text-end text-nowrap fw-semibold">
                    {c.costoCotizacion > 0 ? moneda(c.costoCotizacion) : <span className="text-danger fw-normal">Pendiente</span>}
                  </td>
                  <td className="text-center text-nowrap">
                    <span title="Productos que lo usan">{c.productos ?? 0} prod.</span>
                    <small className="d-block text-muted" title="Plantillas por nivel que lo usan">{c.plantillas ?? 0} plantillas</small>
                  </td>
                  <td>{inactivo ? <span className="badge text-bg-secondary">Inactivo</span> : <span className="badge text-bg-success">Activo</span>}</td>
                  <td className="text-end text-nowrap">
                    <button type="button" className="btn btn-sm btn-outline-primary me-1" aria-label={`${puedeEditar ? "Editar" : "Ver"} ${c.nombre}`}
                      title={puedeEditar ? "Editar" : "Ver"} onClick={() => setForm(complementoAFormulario(c))}>
                      <i className={`bi ${puedeEditar ? "bi-pencil" : "bi-eye"}`} aria-hidden="true" />
                    </button>
                    {puedeCrear && (
                      <button type="button" className="btn btn-sm btn-outline-secondary me-1" aria-label={`Duplicar ${c.nombre}`}
                        title="Duplicar para otro nivel o acabado" onClick={() => setForm(duplicarComplemento(c))}>
                        <i className="bi bi-copy" aria-hidden="true" />
                      </button>
                    )}
                    {puedeEditar && (
                      <button type="button" className={`btn btn-sm ${inactivo ? "btn-outline-success" : "btn-outline-danger"}`}
                        aria-label={`${inactivo ? "Activar" : "Desactivar"} ${c.nombre}`}
                        title={!inactivo && enUso ? "Lo usan productos o plantillas: reemplázalo antes de desactivarlo" : inactivo ? "Activar" : "Desactivar"}
                        disabled={cambiando === c.id || (!inactivo && enUso)} onClick={() => cambiarEstado(c)}>
                        <i className={`bi ${inactivo ? "bi-check-circle" : "bi-slash-circle"}`} aria-hidden="true" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {form && (
        <EditorModal titulo={form.id ? form.nombre : "Nuevo complemento"} onClose={() => setForm(null)}>
          <ComplementoEditor
            valor={form}
            onChange={setForm}
            unidades={unidades}
            operacionesCatalogo={operacionesCatalogo}
            puedeGuardar={form.id ? puedeEditar : puedeCrear}
            onSaved={(saved) => { reemplazar(saved); setToast({ message: `${saved.nombre} guardado`, type: "success" }); }}
          />
        </EditorModal>
      )}
    </>
  );
}
