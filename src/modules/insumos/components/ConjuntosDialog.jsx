import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { obtenerUnidadesMedida } from "../../unidades-medida/services/unidadMedidas.js";
import { obtenerOperacionesActivas } from "../../operaciones/services/operaciones.js";
import { obtenerConjuntos } from "../services/conjuntos.js";
import SearchableSelect from "../../../components/ui/SearchableSelect.jsx";
import ComplementoEditor from "./ComplementoEditor.jsx";
import { complementoAFormulario, complementoNuevo } from "../utils/complementos.js";

const lista = (data) => Array.isArray(data) ? data : data?.content || [];
const moneda = (valor) => Number(valor).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

/**
 * Alta y edicion rapida de complementos sin salir de la pantalla (plantilla del modelo, hoja de costos).
 * Abre directo en un complemento nuevo; los existentes se buscan en la barra superior.
 * Con `onSelect`, un complemento recien creado se asigna solo. La administracion completa esta en /insumos/complementos.
 */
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
      else if (puedeCrear) setForm(complementoNuevo());
    }).catch((e) => { if (vigente) setError(e.message || "No se pudieron cargar los complementos"); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [conjuntoId, puedeCrear]);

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
    const eraNuevo = !form?.id;
    setConjuntos((actual) => [...actual.filter((c) => c.id !== saved.id), saved].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    onSaved?.(saved);
    if (eraNuevo && onSelect) onSelect(saved);
  };

  const visibles = conjuntos.filter((c) => c.activo !== false);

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
            {cargando ? <p role="status">Cargando complementos...</p> : <>
              <div className="d-flex gap-2 align-items-end flex-wrap pb-3 mb-3 border-bottom">
                <div className="flex-grow-1" style={{ minWidth: 260 }}>
                  <SearchableSelect
                    label="Editar un complemento existente"
                    value={form?.id ?? ""}
                    options={visibles}
                    placeholder={visibles.length ? "Buscar complemento..." : "No hay complementos registrados"}
                    emptyText="No hay complementos con ese nombre"
                    getOptionValue={(c) => c.id}
                    getOptionLabel={(c) => c.nombre}
                    renderOptionLabel={(c) => <>
                      <span className="fw-semibold">{c.nombre}</span>
                      <small className="text-muted ms-2">{c.componentes.length} insumos{c.operaciones?.length ? ` · ${c.operaciones.length} operaciones` : ""}{c.costoCotizacion > 0 ? ` · ${moneda(c.costoCotizacion)} por pieza` : ""}</small>
                    </>}
                    onChange={(_id, c) => { setForm(c ? complementoAFormulario(c) : (puedeCrear ? complementoNuevo() : null)); setError(""); }}
                  />
                </div>
                {puedeCrear && (
                  <button type="button" className="btn btn-outline-primary" onClick={() => { setForm(complementoNuevo()); setError(""); }}>
                    <i className="bi bi-plus-lg me-1" aria-hidden="true" />Nuevo complemento
                  </button>
                )}
              </div>
              {form ? <ComplementoEditor
                valor={form}
                onChange={setForm}
                unidades={unidades}
                operacionesCatalogo={operacionesCatalogo}
                puedeGuardar={form.id ? puedeEditar : puedeCrear}
                onSaved={guardado}
                acciones={onSelect && form.id && <button type="button" className="btn btn-outline-primary" onClick={() => onSelect(conjuntos.find((c) => c.id === form.id))}><i className="bi bi-plus-lg me-1" />Asignar complemento</button>}
              /> : <div className="text-muted">Busca un complemento arriba para consultarlo.</div>}
            </>}
          </div>
        </div>
      </div>
    </div>, document.body
  );
}
