import { useEffect, useState } from "react";
import { Plus, Trash2, Truck, X } from "lucide-react";
import { guardarTabuladorFlete, obtenerTabuladorFlete } from "../services/cotizaciones";
import "../pages/tabulador-flete.css";

const DESCRIPCION = "Captura el precio fijo para cada límite de distancia. El primer rango va de 0 km al primer límite; los siguientes comienzan justo después del límite anterior.";

/** Formulario del tabulador de flete (se usa en la página y en la ventana emergente). */
export function TabuladorFleteForm({ onGuardado, onCancelar }) {
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    obtenerTabuladorFlete().then((data) => setFilas(data || []))
      .catch((e) => setError(e.message || "No se pudo cargar el tabulador."))
      .finally(() => setCargando(false));
  }, []);

  const cambiar = (indice, campo, valor) => {
    setFilas((actual) => actual.map((fila, i) => i === indice ? { ...fila, [campo]: valor } : fila));
    setMensaje("");
  };

  const guardar = async (event) => {
    event.preventDefault();
    const datos = filas.map((fila) => ({ hastaKm: Number(fila.hastaKm), precio: Number(fila.precio) }));
    if (datos.some((fila) => !Number.isFinite(fila.hastaKm) || fila.hastaKm <= 0 ||
      !Number.isFinite(fila.precio) || fila.precio < 0 ||
      Math.abs(Math.round(fila.hastaKm * 100) - fila.hastaKm * 100) > 1e-7 ||
      Math.abs(Math.round(fila.precio * 100) - fila.precio * 100) > 1e-7) ||
      datos.some((fila, i) => i > 0 && fila.hastaKm <= datos[i - 1].hastaKm)) {
      setError("Captura límites crecientes y precios válidos con hasta dos decimales.");
      return;
    }
    setGuardando(true); setError(""); setMensaje("");
    try {
      const guardadas = await guardarTabuladorFlete(datos);
      setFilas(guardadas);
      setMensaje("Tabulador guardado.");
      onGuardado?.(guardadas);
    } catch (e) {
      setError(e.message || "No se pudo guardar el tabulador.");
    } finally {
      setGuardando(false);
    }
  };

  return <>
    {error && <div className="cot-alert cot-alert-error" role="alert">{error}</div>}
    {mensaje && <div className="cot-alert cot-alert-success" role="status">{mensaje}</div>}
    <form className="cot-tabulador" onSubmit={guardar}>
      {cargando ? <p>Cargando tabulador...</p> : <>
        <div className="cot-tabulador-heading"><strong>Hasta (km)</strong><strong>Precio (MXN)</strong></div>
        {filas.map((fila, indice) => <div className="cot-tabulador-row" key={indice}>
          <input type="number" min="0.01" step="0.01" required aria-label={`Límite de kilómetros del rango ${indice + 1}`} value={fila.hastaKm} onChange={(e) => cambiar(indice, "hastaKm", e.target.value)} />
          <input type="number" min="0" step="0.01" required aria-label={`Precio del rango ${indice + 1}`} value={fila.precio} onChange={(e) => cambiar(indice, "precio", e.target.value)} />
          <button type="button" aria-label={`Eliminar rango ${indice + 1}`} onClick={() => setFilas((actual) => actual.filter((_, i) => i !== indice))}><Trash2 size={18} /></button>
        </div>)}
        {!filas.length && <p>Agrega el primer rango para habilitar el cálculo automático.</p>}
        <div className="cot-tabulador-actions">
          <button type="button" onClick={() => setFilas((actual) => [...actual, { hastaKm: "", precio: "" }])}><Plus size={18} /> Agregar rango</button>
          <span className="cot-tabulador-spacer" />
          {onCancelar && <button type="button" onClick={onCancelar}>Cerrar</button>}
          <button className="cot-primary" type="submit" disabled={guardando}>{guardando ? "Guardando..." : "Guardar tabulador"}</button>
        </div>
      </>}
    </form>
  </>;
}

/** Ventana emergente con el tabulador de flete. */
export default function TabuladorFleteModal({ onClose, onGuardado }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onClose]);

  return <div className="cot-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className="cot-modal cot-tabulador-modal" role="dialog" aria-modal="true" aria-label="Tabulador de flete">
      <button type="button" className="cot-modal-close" aria-label="Cerrar" onClick={onClose}><X size={22} /></button>
      <div className="cot-tabulador-modal-heading">
        <span><Truck size={22} /></span>
        <div><h2>Tabulador de flete</h2><p>{DESCRIPCION}</p></div>
      </div>
      <TabuladorFleteForm onGuardado={onGuardado} onCancelar={onClose} />
    </div>
  </div>;
}
