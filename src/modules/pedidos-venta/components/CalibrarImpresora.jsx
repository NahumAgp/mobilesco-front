import { useState } from "react";
import { Printer } from "lucide-react";
import { CALIBRACION, TITULOS_FORMATO, ajusteDeCalibracion, guardarAjuste, htmlCalibracion, imprimirHtml, leerAjuste } from "../utils/formatosMembretados.js";

const VACIAS = { izquierda: "", arriba: "", largo: "" };

/** Corrige lo que recorre la impresora de este equipo, sin tocar el acomodo que usan todos. */
export default function CalibrarImpresora({ tipo }) {
  const [ajuste, setAjuste] = useState(() => leerAjuste(tipo));
  const [medidas, setMedidas] = useState(VACIAS);
  const [mensaje, setMensaje] = useState(null);
  const guardar = (nuevo) => { guardarAjuste(tipo, nuevo); setAjuste(nuevo); };
  const medida = (k) => ({ type: "number", step: "0.5", min: 0, value: medidas[k], onChange: (e) => setMedidas((m) => ({ ...m, [k]: e.target.value })) });
  const directo = (k, paso) => ({ type: "number", step: paso, value: ajuste[k], onChange: (e) => guardar({ ...ajuste, [k]: e.target.value }) });

  const calcular = (e) => {
    e.preventDefault();
    const nuevo = ajusteDeCalibracion(medidas);
    if (!nuevo) { setMensaje({ error: true, texto: "Revisa las medidas: van en milímetros y deben ser cercanas a las esperadas." }); return; }
    guardar(nuevo);
    setMedidas(VACIAS);
    setMensaje({ texto: `Impresora calibrada para ${TITULOS_FORMATO[tipo].toLowerCase()}.` });
  };
  const imprimir = () => imprimirHtml(htmlCalibracion(TITULOS_FORMATO[tipo]), "Hoja de calibración")
    .catch(() => setMensaje({ error: true, texto: "No fue posible imprimir la hoja." }));

  return <details className="fe-seccion"><summary>Impresora de este equipo</summary>
    <p>Úsalo si en pantalla se ve bien pero en el papel sale corrido. Sólo afecta a este equipo.</p>
    <button type="button" className="btn btn-sm btn-outline-primary" onClick={imprimir}><Printer size={14} /> Imprimir hoja de calibración</button>
    <form className="fe-grid3" onSubmit={calcular}>
      <label>A ({CALIBRACION.margen} mm)<input required {...medida("izquierda")} /></label>
      <label>B ({CALIBRACION.margen} mm)<input required {...medida("arriba")} /></label>
      <label>C ({CALIBRACION.largo} mm)<input required {...medida("largo")} /></label>
      <button className="btn btn-sm btn-primary fe-completo">Calcular ajuste</button>
    </form>
    {mensaje && <p role={mensaje.error ? "alert" : "status"} className={mensaje.error ? "text-danger" : "text-success"}>{mensaje.texto}</p>}
    <p>Ajuste actual, también se puede escribir directo:</p>
    <div className="fe-grid3">
      <label>Derecha (mm)<input {...directo("x", "0.01")} /></label>
      <label>Abajo (mm)<input {...directo("y", "0.01")} /></label>
      <label>Escala (%)<input {...directo("escala", "0.01")} min="80" max="125" /></label>
    </div>
    <button type="button" className="btn btn-link btn-sm p-0" onClick={() => guardar({ x: 0, y: 0, escala: 100 })}>Quitar ajuste</button>
  </details>;
}
