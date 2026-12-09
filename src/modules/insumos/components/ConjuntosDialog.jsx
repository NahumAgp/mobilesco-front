import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { obtenerUnidadesMedida } from "../../unidades-medida/services/unidadMedidas.js";
import { obtenerOperacionesActivas } from "../../operaciones/services/operaciones.js";
import { obtenerConjuntos } from "../services/conjuntos.js";
import ComplementoEditor from "./ComplementoEditor.jsx";
import { complementoAFormulario, complementoNuevo } from "../utils/complementos.js";

const lista = (data) => Array.isArray(data) ? data : data?.content || [];
const moneda = (valor) => Number(valor).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

/** Selector rapido de complementos (desde la plantilla del modelo). La administracion completa esta en /insumos/complementos. */
export default function ConjuntosDialog({
  onClose,
  onSaved,
  onSelect,
  conjuntoId,
  puedeCrear = true,
  puedeEditar = true
}) {
  const [conjuntos, setConjuntos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [operacionesCatalogo, setOperacionesCatalogo] = useState([]);
  const [form, setForm] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const dialog = useRef(null);

  useEffect(() => {
    let vigente = true;
    Promise.all([obtenerConjuntos(), obtenerUnidadesMedida(), obtenerOperacionesActivas().catch(() => [])]).then(([items, uds, ops]) => {
      if (!vigente) return;
      setConjuntos(items);
      setUnidades(lista(uds).filter((u) => u.estado !== false));
      setOperacionesCatalogo(lista(ops));
      if (conjuntoId) setForm(complementoAFormulario(items.find((c) => String(c.id) === String(conjuntoId))) || null);
    }).catch((e) => { if (vigente) setError(e.message || "No se pudieron cargar los complementos"); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [conjuntoId]);

  useEffect(() => {
    const previo = document.activeElement;
    dialog.current?.focus();
    return () => previo?.focus?.();
  }, []);

  const teclado = (event) => {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); }
    if (event.key !== "Tab") return;
    const focusables = [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')]
      .filter((el) => el.getClientRects().length);
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  const guardado = (saved) => {
    setConjuntos((actual) => [...actual.filter((c) => c.id !== saved.id), saved].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    onSaved?.(saved);
  };

  const visibles = conjuntos.filter((c) => c.activo !== false && c.nombre.toLowerCase().includes(busqueda.toLowerCase()));

  return createPortal(
    <div className="modal show" style={{ display: "block", background: "rgba(0,0,0,.45)", zIndex: 1130 }}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="conjuntos-title" tabIndex={-1} ref={dialog} onKeyDown={teclado}>
          <div className="modal-header">
            <h5 className="modal-title" id="conjuntos-title">Complementos y conjuntos</h5>
            <button type="button" className="btn-close" aria-label="Cerrar complementos" onClick={onClose} />
          </div>
          <div className="modal-body">
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {!puedeCrear && !puedeEditar && (
              <div className="alert alert-info" role="status">
                Puedes consultar complementos, pero tu perfil no permite crearlos ni editarlos.
              </div>
            )}
            {cargando ? <p role="status">Cargando complementos...</p> : <div className="row g-3">
              <div className="col-lg-3">
                <div className="d-flex gap-2 mb-3">
                  <input className="form-control" aria-label="Buscar complementos" placeholder="Buscar..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
                  {puedeCrear && (
                    <button type="button" className="btn btn-outline-primary" title="Nuevo complemento" aria-label="Nuevo complemento" onClick={() => { setForm(complementoNuevo()); setError(""); }}><i className="bi bi-plus-lg" /></button>
                  )}
                </div>
                <div className="list-group">
                  {visibles.map((c) =>
                    <button type="button" key={c.id} className={`list-group-item list-group-item-action ${form?.id === c.id ? "active" : ""}`} onClick={() => { setForm(complementoAFormulario(c)); setError(""); }}>
                      <span className="d-block fw-semibold text-break">{c.nombre}</span>
                      <small>{c.componentes.length} insumos{c.operaciones?.length ? ` · ${c.operaciones.length} operaciones` : ""}</small>
                      {c.costoCotizacion > 0 && <small className="d-block">{moneda(c.costoCotizacion)} por pieza</small>}
                    </button>)}
                  {!visibles.length && <div className="text-muted">No hay complementos registrados.</div>}
                </div>
              </div>
              <div className="col-lg-9">
                {form ? <ComplementoEditor
                  valor={form}
                  onChange={setForm}
                  unidades={unidades}
                  operacionesCatalogo={operacionesCatalogo}
                  puedeGuardar={form.id ? puedeEditar : puedeCrear}
                  onSaved={guardado}
                  acciones={onSelect && form.id && <button type="button" className="btn btn-outline-primary" onClick={() => onSelect(conjuntos.find((c) => c.id === form.id))}><i className="bi bi-plus-lg me-1" />Asignar complemento guardado</button>}
                /> : <div className="text-muted">Selecciona un complemento o crea uno nuevo.</div>}
              </div>
            </div>}
          </div>
        </div>
      </div>
    </div>, document.body
  );
}
