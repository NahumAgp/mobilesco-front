import { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { obtenerAreasTrabajo } from "../../areas-trabajo/services/areasTrabajo.js";
import { areasDisponibles, descargarPdfOrdenProduccion } from "../utils/ordenProduccionPdf.js";

/** Elige qué áreas reciben su hoja de la orden de producción y genera el PDF. */
export default function ImprimirOrdenModal({ orden, onClose }) {
  const [catalogo, setCatalogo] = useState([]);
  const [seleccion, setSeleccion] = useState(null);
  const [lugarEntrega, setLugarEntrega] = useState("PLANTA");
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    obtenerAreasTrabajo({ activo: true, size: 100 })
      .then((data) => setCatalogo(Array.isArray(data) ? data : data?.content || []))
      .catch(() => setCatalogo([]));
  }, []);

  const areas = useMemo(() => areasDisponibles(orden, catalogo), [orden, catalogo]);
  const marcadas = seleccion ?? new Set(areas);
  const alternar = (area) => {
    const siguiente = new Set(marcadas);
    if (siguiente.has(area)) siguiente.delete(area); else siguiente.add(area);
    setSeleccion(siguiente);
  };

  const generar = async () => {
    const elegidas = areas.filter((a) => marcadas.has(a));
    if (!elegidas.length) { setError("Selecciona al menos un área."); return; }
    try {
      setGenerando(true); setError("");
      await descargarPdfOrdenProduccion(orden, { areas: elegidas, lugarEntrega });
      onClose();
    } catch (e) { setError(e.message || "No fue posible generar el PDF"); }
    finally { setGenerando(false); }
  };

  return <div className="op-modal-backdrop" onClick={onClose}>
    <div className="op-modal op-card" role="dialog" aria-modal="true" aria-labelledby="op-imprimir-titulo" onClick={(e) => e.stopPropagation()}>
      <h4 id="op-imprimir-titulo"><Printer size={20} /> Imprimir orden {orden.folio}</h4>
      <p className="text-muted mb-3">Se genera una hoja por cada área seleccionada, con firma del coordinador y del jefe del área.</p>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <strong>Áreas</strong>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setSeleccion(new Set(areas))}>Todas</button>
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setSeleccion(new Set())}>Ninguna</button>
        </div>
      </div>
      <div className="op-areas-lista">
        {areas.map((area) => <label key={area} className="form-check">
          <input className="form-check-input" type="checkbox" checked={marcadas.has(area)} onChange={() => alternar(area)} />
          <span className="form-check-label">{area}</span>
        </label>)}
      </div>
      <label className="form-label mt-3">Lugar de entrega</label>
      <input className="form-control" maxLength={40} value={lugarEntrega} onChange={(e) => setLugarEntrega(e.target.value)} />
      {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn btn-primary" disabled={generando} onClick={generar}>
          <Printer size={17} /> {generando ? "Generando…" : `Generar PDF (${areas.filter((a) => marcadas.has(a)).length} hojas)`}
        </button>
      </div>
    </div>
  </div>;
}
