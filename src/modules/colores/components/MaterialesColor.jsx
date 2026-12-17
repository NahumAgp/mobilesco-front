import { useRef, useState } from "react";
import { fondoColor } from "../../../utils/fondoColor.js";
import { TIPOS_FOTO, validarFoto } from "../utils/fotoColor.js";

/**
 * Materiales a los que pertenece el color: en cada uno lleva su foto o va en color sólido (hex).
 * Se agregan materiales del catálogo (con foto opcional), se cambia o quita la foto y se quita el
 * material. Los cambios quedan pendientes hasta que se guarda el color.
 */
export default function MaterialesColor({
  filas = [],
  disponibles = [],
  hex = "#FFFFFF",
  errorMateriales = "",
  onAgregar,
  onFoto,
  onQuitarFoto,
  onQuitar,
}) {
  const [materialId, setMaterialId] = useState("");
  const [errorLocal, setErrorLocal] = useState("");
  const [destino, setDestino] = useState(null);
  const inputRef = useRef(null);

  function abrirSelector(id) {
    setDestino(id);
    inputRef.current?.click();
  }

  function alElegirArchivo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo || !destino) return;
    const problema = validarFoto(archivo);
    setErrorLocal(problema);
    if (problema) return;
    if (destino === "nuevo") {
      onAgregar(materialId, archivo);
      setMaterialId("");
    } else {
      onFoto(destino, archivo);
    }
    setDestino(null);
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={TIPOS_FOTO.join(",")}
        className="d-none"
        onChange={alElegirArchivo}
        aria-label="Foto del color en el material"
      />

      <div className="cf-materiales">
        {filas.map((fila) => (
          <div key={fila.materialId} className="cf-mat" role="group" aria-label={`Color en ${fila.nombre}`}>
            <div
              className="cf-mat-foto"
              style={fondoColor({ hex, urlImagen: fila.url })}
              role="img"
              aria-label={fila.url ? `Foto en ${fila.nombre}` : `Color sólido en ${fila.nombre}`}
            />
            {(fila.nuevo || fila.fotoNueva || fila.fotoQuitada) && (
              <span className="cf-mat-badge">Pendiente · se guarda al guardar</span>
            )}
            <div className="cf-mat-pie">
              <span className="cf-mat-nombre" title={fila.nombre}>
                {fila.nombre}
                <small className="d-block text-muted fw-normal">{fila.url ? "Con foto" : "Color sólido"}</small>
              </span>
              <button
                type="button"
                className="cf-icon-btn"
                onClick={() => abrirSelector(fila.materialId)}
                aria-label={`${fila.url ? "Cambiar" : "Poner"} foto en ${fila.nombre}`}
                title={fila.url ? "Cambiar foto" : "Poner foto"}
              >
                <i className="bi bi-camera" aria-hidden="true"></i>
              </button>
              {fila.url && (
                <button
                  type="button"
                  className="cf-icon-btn"
                  onClick={() => onQuitarFoto(fila.materialId)}
                  aria-label={`Quitar foto en ${fila.nombre}`}
                  title="Quitar foto (queda en color sólido)"
                >
                  <i className="bi bi-image" aria-hidden="true"></i>
                </button>
              )}
              <button
                type="button"
                className="cf-icon-btn is-danger"
                onClick={() => onQuitar(fila.materialId)}
                aria-label={`Quitar ${fila.nombre}`}
                title="Quitar del material"
              >
                <i className="bi bi-trash3" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        ))}

        <div className="cf-mat cf-mat-nuevo">
          <div className="cf-mat-nuevo-icono"><i className="bi bi-plus-lg" aria-hidden="true"></i></div>
          <select
            className="form-select form-select-sm"
            value={materialId}
            aria-label="Material para agregar"
            onChange={(e) => { setMaterialId(e.target.value); setErrorLocal(""); }}
          >
            <option value="">Elige un material…</option>
            {disponibles.map((material) => (
              <option key={material.id} value={String(material.id)}>{material.nombre}</option>
            ))}
          </select>
          <div className="d-flex gap-1">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={!materialId}
              onClick={() => { onAgregar(materialId, null); setMaterialId(""); }}
            >
              Sólido
            </button>
            <button
              type="button"
              className="btn btn-sm colores-brand-primary"
              disabled={!materialId}
              onClick={() => abrirSelector("nuevo")}
            >
              <i className="bi bi-camera me-1" aria-hidden="true"></i>Con foto
            </button>
          </div>
        </div>
      </div>

      {(errorLocal || errorMateriales) && <div className="cf-error">{errorLocal || errorMateriales}</div>}
    </>
  );
}
