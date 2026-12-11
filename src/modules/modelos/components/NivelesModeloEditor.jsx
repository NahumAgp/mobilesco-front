import { useState } from "react";
import { claveNivel, moverNivel } from "../utils/niveles.js";

const numero = (index) => String(index + 1).padStart(2, "0");
const normalizar = (texto) => String(texto || "").trim().toLowerCase();
let consecutivo = 0;

/**
 * Niveles o tamaños propios del modelo. El orden define el número (01, 02...) que entra en el SKU:
 * al arrastrar uno, los números se recalculan y, al guardar el modelo, los SKU de sus productos se actualizan.
 */
export default function NivelesModeloEditor({ niveles, onChange }) {
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [arrastrando, setArrastrando] = useState(null);
  const [destino, setDestino] = useState(null);

  const repetido = (texto, excepto = -1) =>
    niveles.some((nivel, index) => index !== excepto && normalizar(nivel.nombre) === normalizar(texto));

  const agregar = () => {
    const limpio = nombre.trim();
    if (!limpio) { setError("Escribe el nombre del nivel o tamaño."); return; }
    if (repetido(limpio)) { setError(`Ya existe «${limpio}» en este modelo.`); return; }
    consecutivo += 1;
    onChange([...niveles, {
      clave: `nuevo-${Date.now()}-${consecutivo}`, id: null, categoriaId: null, codigo: "", nombre: limpio,
      descripcion: "", activo: true, costoInicialPendiente: false, insumos: [], operaciones: []
    }]);
    setNombre("");
    setError("");
  };

  const renombrar = (index, texto) => {
    setError(repetido(texto, index) ? `Ya existe «${texto.trim()}» en este modelo.` : "");
    onChange(niveles.map((nivel, i) => (i === index ? { ...nivel, nombre: texto } : nivel)));
  };

  const soltar = (index) => {
    if (arrastrando !== null) onChange(moverNivel(niveles, arrastrando, index));
    setArrastrando(null);
    setDestino(null);
  };

  return (
    <div>
      <div className="d-flex gap-2 mb-2" data-modelo-categorias-search>
        <input
          className="form-control"
          aria-label="Nombre del nuevo nivel o tamaño"
          placeholder="Ej. Primaria, Secundaria, Chica, Grande..."
          maxLength={50}
          value={nombre}
          onChange={(e) => { setNombre(e.target.value); setError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregar(); } }}
        />
        <button type="button" className="btn btn-outline-primary text-nowrap" onClick={agregar}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />Agregar
        </button>
      </div>
      {error && <div className="text-danger small mb-2" role="alert">{error}</div>}

      {niveles.length > 0 ? (
        <>
          <small className="text-muted d-block mb-2">
            Arrastra para cambiar el orden. El número forma parte del SKU; al guardar, los SKU de los productos se actualizan.
          </small>
          <ul className="list-group" aria-label="Niveles o tamaños del modelo">
            {niveles.map((nivel, index) => (
              <li
                key={claveNivel(nivel, index)}
                className={`list-group-item d-flex align-items-center gap-2 flex-wrap ${destino === index && arrastrando !== index ? "border-primary border-2" : ""} ${arrastrando === index ? "opacity-50" : ""}`}
                draggable
                onDragStart={(e) => { setArrastrando(index); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(index)); }}
                onDragOver={(e) => { e.preventDefault(); setDestino(index); }}
                onDragLeave={() => setDestino((actual) => (actual === index ? null : actual))}
                onDrop={(e) => { e.preventDefault(); soltar(index); }}
                onDragEnd={() => { setArrastrando(null); setDestino(null); }}
              >
                <span className="text-muted" style={{ cursor: "grab" }} title="Arrastrar para ordenar" aria-hidden="true">
                  <i className="bi bi-grip-vertical" />
                </span>
                <span className="badge text-bg-light border fw-semibold" aria-label={`Número ${numero(index)}`}>{numero(index)}</span>
                <input
                  className="form-control form-control-sm flex-grow-1"
                  style={{ minWidth: 160, maxWidth: 360 }}
                  aria-label={`Nombre del nivel ${numero(index)}`}
                  maxLength={50}
                  value={nivel.nombre}
                  onChange={(e) => renombrar(index, e.target.value)}
                />
                {nivel.codigo && nivel.codigo !== numero(index) && (
                  <small className="text-warning" title="Al guardar cambia el número y el SKU de sus productos">antes {nivel.codigo}</small>
                )}
                <label className="d-inline-flex align-items-center gap-1 small ms-auto">
                  <input
                    type="checkbox"
                    className="form-check-input m-0"
                    checked={Boolean(nivel.costoInicialPendiente)}
                    onChange={(e) => onChange(niveles.map((item, i) => (i === index ? { ...item, costoInicialPendiente: e.target.checked } : item)))}
                  />
                  Costo inicial pendiente
                </label>
                <div className="btn-group btn-group-sm">
                  <button type="button" className="btn btn-outline-secondary" disabled={index === 0}
                    aria-label={`Subir ${nivel.nombre}`} title="Subir" onClick={() => onChange(moverNivel(niveles, index, index - 1))}>
                    <i className="bi bi-arrow-up" />
                  </button>
                  <button type="button" className="btn btn-outline-secondary" disabled={index === niveles.length - 1}
                    aria-label={`Bajar ${nivel.nombre}`} title="Bajar" onClick={() => onChange(moverNivel(niveles, index, index + 1))}>
                    <i className="bi bi-arrow-down" />
                  </button>
                  <button type="button" className="btn btn-outline-danger" aria-label={`Quitar ${nivel.nombre}`} title="Quitar"
                    onClick={() => onChange(niveles.filter((_, i) => i !== index))}>
                    <i className="bi bi-x-lg" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="form-text text-muted">Aún no hay niveles o tamaños en este modelo.</div>
      )}
    </div>
  );
}
