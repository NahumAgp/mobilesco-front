import { createPortal } from "react-dom";
import MaterialForm from "../../materiales/pages/MaterialForm.jsx";

/**
 * Alta rápida de un material desde el color. El material es global: queda en el catálogo
 * de Materiales igual que si se creara desde allá (mismo formulario y código automático).
 */
export default function NuevoMaterialModal({ show, onClose, onSave }) {
  if (!show) return null;

  // Portal: el modal tiene su propio <form>; en el DOM no puede quedar dentro del formulario del color.
  return createPortal(
    <div
      className="modal fade show"
      style={{ display: "block", backgroundColor: "rgba(22, 24, 23, 0.45)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nuevo-material-titulo"
      // En React los eventos del portal suben al formulario del color: sin esto, guardar el material guardaba el color.
      onSubmit={(e) => e.stopPropagation()}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content" style={{ borderRadius: "var(--ms-r-lg, 20px)" }}>
          <div className="modal-header border-0 pb-0">
            <div>
              <h5 className="modal-title fw-bold" id="nuevo-material-titulo">Nuevo material</h5>
              <small className="text-muted">Se agrega al catálogo de Materiales y queda disponible en todo el sistema.</small>
            </div>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Cerrar"></button>
          </div>
          <div className="modal-body">
            <MaterialForm onSave={onSave} onCancel={onClose} />
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
