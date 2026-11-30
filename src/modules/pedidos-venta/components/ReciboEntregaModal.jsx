import { useState } from "react";
import { FileDown, Truck } from "lucide-react";
import { descargarPdfReciboEntrega, partidasRecibo } from "../utils/reciboEntregaPdf.js";

const hoy = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
};
const pendiente = (d) => Math.max(0, Number(d.cantidadSolicitada || 0) - Number(d.cantidadEntregada || 0));

/** Captura lo que sale y genera el recibo (original y copia) para que lo firme el cliente. */
export default function ReciboEntregaModal({ pedido, factura = "", onClose }) {
  const [form, setForm] = useState({ folio: pedido.folio, fecha: hoy(), factura, entrego: "", recibe: "" });
  const [cantidades, setCantidades] = useState(() => Object.fromEntries((pedido.detalles || []).map((d) => [d.id, String(pendiente(d))])));
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState("");
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm((v) => ({ ...v, [k]: e.target.value })) });
  const totalPartidas = partidasRecibo(pedido, cantidades).length;

  const generar = async () => {
    if (!totalPartidas) { setError("Captura al menos una cantidad a entregar."); return; }
    try {
      setGenerando(true); setError("");
      await descargarPdfReciboEntrega(pedido, { ...form, cantidades });
      onClose();
    } catch (e) { setError(e.message || "No fue posible generar el recibo"); }
    finally { setGenerando(false); }
  };

  return <div className="pv-modal-backdrop" onClick={onClose}>
    <article className="pv-modal" role="dialog" aria-modal="true" aria-labelledby="pv-recibo-titulo" onClick={(e) => e.stopPropagation()}>
      <button className="pv-close" onClick={onClose} aria-label="Cerrar">×</button>
      <h2 id="pv-recibo-titulo"><Truck size={22} /> Recibo de entrega</h2>
      <p>{pedido.folio} · {pedido.clienteNombre}. Se imprime original y copia en la misma hoja.</p>
      <div className="pv-recibo-partidas">
        <span>Producto</span><span>Pedido</span><span>Entregado</span><span>Entregar ahora</span>
        {(pedido.detalles || []).map((d) => <div className="pv-recibo-fila" key={d.id}>
          <strong>{d.sku}<small>{d.nombre}</small></strong>
          <span>{Number(d.cantidadSolicitada || 0)}</span>
          <span>{Number(d.cantidadEntregada || 0)}</span>
          <input type="number" min="0" step="1" className="form-control form-control-sm" aria-label={`Cantidad a entregar de ${d.nombre}`}
            value={cantidades[d.id] ?? ""} onChange={(e) => setCantidades((c) => ({ ...c, [d.id]: e.target.value }))} />
        </div>)}
      </div>
      <div className="pv-pdf-grid mt-3">
        <label>Folio del recibo<input {...campo("folio")} /></label>
        <label>Fecha<input type="date" {...campo("fecha")} /></label>
        <label>Factura no.<input {...campo("factura")} /></label>
        <label>Entregó<input {...campo("entrego")} placeholder="Nombre de quien entrega" /></label>
        <label>Recibe (opcional)<input {...campo("recibe")} placeholder="Se puede llenar a mano" /></label>
      </div>
      {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
      <div className="pv-actions">
        <button className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" disabled={generando} onClick={generar}><FileDown size={17} /> {generando ? "Generando…" : "Generar recibo"}</button>
      </div>
    </article>
  </div>;
}
