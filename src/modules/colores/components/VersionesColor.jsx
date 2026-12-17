import { useMemo, useRef, useState } from "react";
import useUrlsDeArchivos from "../../../hooks/useUrlsDeArchivos.js";
import { claveVersion } from "../../../utils/fondoColor.js";
import { TIPOS_FOTO, filasVersiones, validarFoto } from "../utils/fotoColor.js";

/**
 * Versiones del color con su foto: BLANCO "FORMAICA", BLANCO "Tela lisa"... El nombre es libre,
 * solo identifica la foto (no es un material del catálogo). Un producto elige qué versión lleva;
 * sin versión va en color sólido. Los cambios quedan pendientes hasta que se guarda el color.
 */
export default function VersionesColor({
  guardadas = [],
  nuevas = {},
  quitadas = [],
  hex = "#FFFFFF",
  onElegir,
  onQuitar,
}) {
  const [nombre, setNombre] = useState("");
  const [errorLocal, setErrorLocal] = useState("");
  const [cambiando, setCambiando] = useState(null);
  const [sobre, setSobre] = useState(null);
  const inputRef = useRef(null);
  const previas = useUrlsDeArchivos(nuevas);

  const filas = useMemo(
    () => filasVersiones({ guardadas, nuevas, quitadas, previas }),
    [guardadas, nuevas, quitadas, previas]
  );

  function recibir(nombreVersion, archivo) {
    const limpio = String(nombreVersion || "").trim().replace(/\s+/g, " ");
    if (!archivo) return;
    if (!limpio) {
      setErrorLocal("Escribe primero el nombre de la versión.");
      return;
    }
    const problema = validarFoto(archivo);
    setErrorLocal(problema);
    if (problema) return;
    onElegir(limpio, archivo);
    if (claveVersion(limpio) === claveVersion(nombre)) setNombre("");
  }

  function abrirSelector(nombreVersion) {
    if (!String(nombreVersion || "").trim()) {
      setErrorLocal("Escribe primero el nombre de la versión.");
      return;
    }
    setCambiando(nombreVersion);
    inputRef.current?.click();
  }

  function alElegirArchivo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    const destino = cambiando || nombre;
    setCambiando(null);
    recibir(destino, archivo);
  }

  const soltarEn = (nombreVersion) => ({
    onDragOver: (e) => { e.preventDefault(); setSobre(nombreVersion || "nuevo"); },
    onDragLeave: () => setSobre(null),
    onDrop: (e) => {
      e.preventDefault();
      setSobre(null);
      recibir(nombreVersion || nombre, e.dataTransfer.files?.[0]);
    },
  });

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={TIPOS_FOTO.join(",")}
        className="d-none"
        onChange={alElegirArchivo}
        aria-label="Foto de la versión"
      />

      <div className="cf-materiales">
        {filas.map((fila) => (
          <div
            key={fila.clave}
            className={`cf-mat${sobre === fila.nombre ? " is-over" : ""}`}
            {...soltarEn(fila.nombre)}
          >
            {fila.url ? (
              <img src={fila.url} alt={`Foto ${fila.nombre}`} className="cf-mat-foto" />
            ) : (
              <div className="cf-mat-foto" style={{ background: hex }} />
            )}
            {fila.pendiente && <span className="cf-mat-badge">Nueva · se sube al guardar</span>}
            <div className="cf-mat-pie">
              <span className="cf-mat-nombre" title={fila.nombre}>{fila.nombre}</span>
              <button
                type="button"
                className="cf-icon-btn"
                onClick={() => abrirSelector(fila.nombre)}
                aria-label={`Cambiar foto de ${fila.nombre}`}
                title="Cambiar foto"
              >
                <i className="bi bi-arrow-repeat" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                className="cf-icon-btn is-danger"
                onClick={() => onQuitar(fila)}
                aria-label={`Quitar ${fila.nombre}`}
                title="Quitar"
              >
                <i className="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        ))}

        <div className={`cf-mat cf-mat-nuevo${sobre === "nuevo" ? " is-over" : ""}`} {...soltarEn(null)}>
          <div className="cf-mat-nuevo-icono"><i className="bi bi-camera" aria-hidden="true"></i></div>
          <input
            type="text"
            className="form-control form-control-sm"
            value={nombre}
            maxLength={120}
            placeholder="Nombre (ej. FORMAICA)"
            aria-label="Nombre de la versión"
            onChange={(e) => { setNombre(e.target.value); setErrorLocal(""); }}
          />
          <button
            type="button"
            className="btn btn-sm colores-brand-primary"
            disabled={!nombre.trim()}
            onClick={() => abrirSelector(nombre)}
          >
            <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>Foto
          </button>
          <small className="text-muted text-center">o arrastra la foto aquí</small>
        </div>
      </div>

      {errorLocal && <div className="cf-error">{errorLocal}</div>}
    </>
  );
}
