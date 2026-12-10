import { useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { pegarInsumos, pegarOperaciones } from "../../services/productos.js";
import { cuerposPegar } from "../../utils/portapapelesCostos.js";

const numero = (v) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 4 }).format(Number(v || 0));

/** Pega en la variante abierta los insumos y/o operaciones copiados de cualquier hoja de costos. */
export default function PegarEstructuraModal({ producto, copia, onClose, onPegado }) {
  const [conInsumos, setConInsumos] = useState(copia.insumos.length > 0);
  const [conOperaciones, setConOperaciones] = useState(copia.operaciones.length > 0);
  const [reemplazar, setReemplazar] = useState(false);
  const [pegando, setPegando] = useState(false);
  const [error, setError] = useState("");

  const pegar = async () => {
    if (!conInsumos && !conOperaciones) { setError("Elige qué quieres pegar."); return; }
    if (reemplazar && !window.confirm(`Se quitarán de ${producto.sku} los renglones que no vengan en lo copiado. ¿Continuar?`)) return;
    const cuerpos = cuerposPegar(copia);
    try {
      setPegando(true);
      setError("");
      const resumen = [];
      const describir = (tipo, r) => {
        const partes = [`${r.renglonesAgregados} agregados`, `${r.renglonesActualizados} actualizados`];
        if (r.renglonesQuitados) partes.push(`${r.renglonesQuitados} quitados`);
        return `${tipo}: ${partes.join(", ")}`;
      };
      if (conInsumos) resumen.push(describir("insumos", await pegarInsumos(producto.id, { insumos: cuerpos.insumos, reemplazar })));
      if (conOperaciones) resumen.push(describir("operaciones", await pegarOperaciones(producto.id, { operaciones: cuerpos.operaciones, reemplazar })));
      onPegado(`Pegado desde ${copia.origen.sku}. ${resumen.join(" · ")}.`);
    } catch (e) {
      setError(e.message || "No fue posible pegar.");
    } finally {
      setPegando(false);
    }
  };

  return (
    <div className="hc-modal-backdrop" onClick={onClose}>
      <div className="hc-modal" role="dialog" aria-modal="true" aria-labelledby="hc-pegar-titulo" onClick={(e) => e.stopPropagation()}>
        <h4 id="hc-pegar-titulo"><ClipboardPaste size={19} /> Pegar en {producto.sku}</h4>
        <p className="text-muted small mb-3">
          Copiado de <strong>{copia.origen.sku}</strong>{copia.origen.nombre ? ` · ${copia.origen.nombre}` : ""}.
          Se pegan cantidades y desperdicio; el precio de cada insumo sigue siendo su costo de cotización.
        </p>

        <div className="hc-modal-columnas">
          <section>
            <label className="form-check mb-1">
              <input className="form-check-input" type="checkbox" disabled={!copia.insumos.length} checked={conInsumos} onChange={(e) => setConInsumos(e.target.checked)} />
              <span className="form-check-label fw-semibold">Insumos ({copia.insumos.length})</span>
            </label>
            {copia.insumos.length > 0 && (
              <div className="hc-modal-lista hc-modal-lista-corta mb-3">
                {copia.insumos.map((f) => (
                  <div key={f.insumoId} className="small">
                    {f.nombre} <span className="text-muted">· {numero(f.cantidad)} {f.unidad}{f.desperdicio ? ` · ${numero(f.desperdicio)}% desp.` : ""}</span>
                  </div>
                ))}
              </div>
            )}
            <label className="form-check mb-1">
              <input className="form-check-input" type="checkbox" disabled={!copia.operaciones.length} checked={conOperaciones} onChange={(e) => setConOperaciones(e.target.checked)} />
              <span className="form-check-label fw-semibold">Operaciones ({copia.operaciones.length}), con su orden</span>
            </label>
            {copia.operaciones.length > 0 && (
              <div className="hc-modal-lista hc-modal-lista-corta">
                {copia.operaciones.map((f) => (
                  <div key={f.operacionId} className="small">{f.nombre} <span className="text-muted">· {f.cantidad}</span></div>
                ))}
              </div>
            )}
          </section>

          <section>
            <strong className="d-block mb-2">¿Qué hacer con lo que ya tiene {producto.sku}?</strong>
            <label className="form-check mb-2">
              <input className="form-check-input" type="radio" name="hc-modo-pegar" checked={!reemplazar} onChange={() => setReemplazar(false)} />
              <span className="form-check-label">
                Combinar
                <span className="d-block text-muted small">Agrega lo que falte y actualiza las cantidades de lo que ya tiene. No quita nada.</span>
              </span>
            </label>
            <label className="form-check">
              <input className="form-check-input" type="radio" name="hc-modo-pegar" checked={reemplazar} onChange={() => setReemplazar(true)} />
              <span className="form-check-label">
                Reemplazar
                <span className="d-block text-muted small">Deja solo lo copiado: quita los insumos u operaciones elegidos que no vengan en la copia.</span>
              </span>
            </label>
          </section>
        </div>

        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
        <div className="d-flex justify-content-end gap-2 mt-4">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn hc-btn-primario" disabled={pegando || (!conInsumos && !conOperaciones)} onClick={pegar}>
            <ClipboardPaste size={16} /> {pegando ? "Pegando…" : "Pegar"}
          </button>
        </div>
      </div>
    </div>
  );
}
