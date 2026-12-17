import { useMemo, useRef, useState } from "react";
import useUrlsDeArchivos from "../../../hooks/useUrlsDeArchivos.js";
import { TIPOS_FOTO, filasFotosMaterial, validarFoto } from "../utils/fotoColor.js";
import NuevoMaterialModal from "./NuevoMaterialModal.jsx";

/**
 * Fotos del color en cada material: BLANCO en formaica, en panelart, en polipropileno...
 * La variante en ese material muestra su foto; las demás usan la foto general o el hex.
 * Los cambios quedan pendientes hasta que se guarda el color.
 */
export default function FotosPorMaterial({
  materiales = [],
  guardadas = [],
  nuevas = {},
  quitadas = [],
  hex = "#FFFFFF",
  onElegir,
  onQuitar,
  onMaterialCreado,
  puedeCrearMaterial = false,
  puedeVerMateriales = false,
  errorMateriales = "",
}) {
  const [materialElegido, setMaterialElegido] = useState("");
  const [errorLocal, setErrorLocal] = useState("");
  const [cambiando, setCambiando] = useState(null);
  const [sobre, setSobre] = useState(null);
  const [crearMaterial, setCrearMaterial] = useState(false);
  const inputRef = useRef(null);
  const previas = useUrlsDeArchivos(nuevas);

  const filas = useMemo(
    () => filasFotosMaterial({ guardadas, nuevas, quitadas, materiales, previas }),
    [guardadas, nuevas, quitadas, materiales, previas]
  );
  const ocupados = new Set(filas.map((fila) => fila.materialId));
  const disponibles = materiales.filter((m) => !ocupados.has(String(m.id)));

  function recibir(materialId, archivo) {
    if (!archivo || !materialId) return;
    const problema = validarFoto(archivo);
    setErrorLocal(problema);
    if (problema) return;
    onElegir(materialId, archivo);
    if (materialId === materialElegido) setMaterialElegido("");
  }

  function abrirSelector(materialId) {
    setCambiando(materialId);
    inputRef.current?.click();
  }

  function alElegirArchivo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    // Si el archivo llega sin pasar por un botón, va al material elegido en la lista.
    const materialId = cambiando || materialElegido;
    setCambiando(null);
    recibir(materialId, archivo);
  }

  const soltarEn = (materialId) => ({
    onDragOver: (e) => { e.preventDefault(); setSobre(materialId || "nuevo"); },
    onDragLeave: () => setSobre(null),
    onDrop: (e) => {
      e.preventDefault();
      setSobre(null);
      const destino = materialId || materialElegido;
      if (!destino) {
        setErrorLocal("Primero elige el material de la foto.");
        return;
      }
      recibir(destino, e.dataTransfer.files?.[0]);
    },
  });

  function alCrearMaterial(material) {
    setCrearMaterial(false);
    if (!material?.id) return;
    onMaterialCreado?.(material);
    setMaterialElegido(String(material.id));
    setErrorLocal("");
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={TIPOS_FOTO.join(",")}
        className="d-none"
        onChange={alElegirArchivo}
        aria-label="Foto del material"
      />

      <div className="cf-materiales">
        {filas.map((fila) => (
          <div
            key={fila.materialId}
            className={`cf-mat${sobre === fila.materialId ? " is-over" : ""}`}
            {...soltarEn(fila.materialId)}
          >
            {fila.url ? (
              <img src={fila.url} alt={`Foto en ${fila.nombre}`} className="cf-mat-foto" />
            ) : (
              <div className="cf-mat-foto" style={{ background: hex }} />
            )}
            {fila.pendiente && <span className="cf-mat-badge">Nueva · se sube al guardar</span>}
            <div className="cf-mat-pie">
              <span className="cf-mat-nombre" title={fila.nombre}>{fila.nombre}</span>
              <button
                type="button"
                className="cf-icon-btn"
                onClick={() => abrirSelector(fila.materialId)}
                aria-label={`Cambiar foto en ${fila.nombre}`}
                title="Cambiar foto"
              >
                <i className="bi bi-arrow-repeat" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                className="cf-icon-btn is-danger"
                onClick={() => onQuitar(fila.materialId)}
                aria-label={`Quitar foto en ${fila.nombre}`}
                title="Quitar foto"
              >
                <i className="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        ))}

        <div className={`cf-mat cf-mat-nuevo${sobre === "nuevo" ? " is-over" : ""}`} {...soltarEn(null)}>
          <div className="cf-mat-nuevo-icono"><i className="bi bi-camera" aria-hidden="true"></i></div>
          <select
            className="form-select form-select-sm"
            value={materialElegido}
            onChange={(e) => { setMaterialElegido(e.target.value); setErrorLocal(""); }}
            aria-label="Material para la foto"
            disabled={disponibles.length === 0}
          >
            <option value="">
              {disponibles.length === 0 ? "Todos tienen foto" : "Elige un material…"}
            </option>
            {disponibles.map((material) => (
              <option key={material.id} value={String(material.id)}>{material.nombre}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-sm colores-brand-primary"
            disabled={!materialElegido}
            onClick={() => abrirSelector(materialElegido)}
          >
            <i className="bi bi-upload me-1" aria-hidden="true"></i>Agregar foto
          </button>
          <small className="text-muted text-center">o arrastra la foto aquí</small>
          {puedeCrearMaterial && (
            <button type="button" className="cf-link-btn text-center" onClick={() => setCrearMaterial(true)}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>Nuevo material
            </button>
          )}
        </div>
      </div>

      {(errorLocal || errorMateriales) && <div className="cf-error">{errorLocal || errorMateriales}</div>}

      {puedeVerMateriales && (
        <div className="mt-3 small text-muted">
          Los materiales son los mismos en todo el sistema.{" "}
          <a href="/materiales" target="_blank" rel="noreferrer" className="cf-link-btn">
            Administrar materiales <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
          </a>
        </div>
      )}

      <NuevoMaterialModal show={crearMaterial} onClose={() => setCrearMaterial(false)} onSave={alCrearMaterial} />
    </>
  );
}
