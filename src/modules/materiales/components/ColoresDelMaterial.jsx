import { useEffect, useRef, useState } from "react";
import { colorGateway } from "../../colores/services/colorGateway.js";
import { colorEnMaterial, fondoColor } from "../../../utils/fondoColor.js";
import { TIPOS_FOTO, validarFoto } from "../../colores/utils/fotoColor.js";

const listaDe = (respuesta) => (Array.isArray(respuesta) ? respuesta : respuesta?.content || []);

/**
 * Colores que se ofrecen en el material: cada uno con su foto en él o en color sólido (hex).
 * Los cambios se guardan al momento (agregar, poner o quitar foto, quitar del material).
 */
export default function ColoresDelMaterial({ materialId, nombreMaterial = "" }) {
  const [colores, setColores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [colorId, setColorId] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [destino, setDestino] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let vigente = true;
    colorGateway.obtenerColores()
      .then((respuesta) => vigente && setColores(listaDe(respuesta)))
      .catch(() => vigente && setError("No se pudieron cargar los colores."))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, []);

  const delMaterial = colores
    .filter((color) => colorEnMaterial(color, materialId))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));
  const disponibles = colores
    .filter((color) => color.activo !== false && !colorEnMaterial(color, materialId))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));

  async function aplicar(accion) {
    setOcupado(true);
    setError("");
    try {
      const actualizado = await accion();
      if (actualizado?.id) setColores((prev) => prev.map((color) => (color.id === actualizado.id ? actualizado : color)));
    } catch (e) {
      setError(e?.message || "No se pudo guardar el cambio.");
    } finally {
      setOcupado(false);
    }
  }

  function abrirSelector(id) {
    setDestino(id);
    inputRef.current?.click();
  }

  function alElegirArchivo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo || !destino) return;
    const problema = validarFoto(archivo);
    if (problema) { setError(problema); return; }
    const id = destino;
    setDestino(null);
    if (id === colorId) setColorId("");
    aplicar(() => colorGateway.subirFotoColorMaterial(id, materialId, archivo));
  }

  return (
    <section className="cf-card" aria-labelledby="mf-colores">
      <div className="cf-card-head">
        <div>
          <h2 className="cf-card-title" id="mf-colores"><i className="bi bi-palette" aria-hidden="true"></i>Colores del material</h2>
          <p className="cf-card-sub">
            Los colores que se ofrecen en {nombreMaterial || "este material"}. Cada uno va con su foto en él o, si no tiene, en color sólido.
          </p>
        </div>
      </div>

      <input ref={inputRef} type="file" accept={TIPOS_FOTO.join(",")} className="d-none"
        onChange={alElegirArchivo} aria-label="Foto del color en el material" />

      {cargando ? (
        <div className="text-muted small">Cargando colores…</div>
      ) : (
        <div className="cf-materiales">
          {delMaterial.map((color) => {
            const url = colorEnMaterial(color, materialId)?.urlImagen || "";
            return (
              <div key={color.id} className="cf-mat" role="group" aria-label={`${color.nombre} en ${nombreMaterial}`}>
                <div className="cf-mat-foto" style={fondoColor({ hex: color.hex, urlImagen: url })} />
                <div className="cf-mat-pie">
                  <span className="cf-mat-nombre" title={color.nombre}>
                    {color.nombre}
                    <small className="d-block text-muted fw-normal">{url ? "Con foto" : "Color sólido"}</small>
                  </span>
                  <button type="button" className="cf-icon-btn" disabled={ocupado}
                    onClick={() => abrirSelector(color.id)}
                    aria-label={`${url ? "Cambiar" : "Poner"} foto de ${color.nombre}`} title={url ? "Cambiar foto" : "Poner foto"}>
                    <i className="bi bi-camera" aria-hidden="true"></i>
                  </button>
                  {url && (
                    <button type="button" className="cf-icon-btn" disabled={ocupado}
                      onClick={() => aplicar(() => colorGateway.quitarFotoColorMaterial(color.id, materialId))}
                      aria-label={`Quitar foto de ${color.nombre}`} title="Quitar foto (queda en color sólido)">
                      <i className="bi bi-image" aria-hidden="true"></i>
                    </button>
                  )}
                  <button type="button" className="cf-icon-btn is-danger" disabled={ocupado}
                    onClick={() => aplicar(() => colorGateway.quitarColorDeMaterial(color.id, materialId))}
                    aria-label={`Quitar ${color.nombre} del material`} title="Quitar del material">
                    <i className="bi bi-trash3" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            );
          })}

          <div className="cf-mat cf-mat-nuevo">
            <div className="cf-mat-nuevo-icono"><i className="bi bi-plus-lg" aria-hidden="true"></i></div>
            <select className="form-select form-select-sm" value={colorId} aria-label="Color para agregar"
              onChange={(e) => { setColorId(e.target.value); setError(""); }}>
              <option value="">Elige un color…</option>
              {disponibles.map((color) => <option key={color.id} value={color.id}>{color.nombre}</option>)}
            </select>
            <div className="d-flex gap-1">
              <button type="button" className="btn btn-sm btn-outline-secondary" disabled={!colorId || ocupado}
                onClick={() => { const id = colorId; setColorId(""); aplicar(() => colorGateway.agregarColorAMaterial(id, materialId)); }}>
                Sólido
              </button>
              <button type="button" className="btn btn-sm btn-primary" disabled={!colorId || ocupado}
                onClick={() => abrirSelector(colorId)}>
                <i className="bi bi-camera me-1" aria-hidden="true"></i>Con foto
              </button>
            </div>
          </div>
        </div>
      )}
      {delMaterial.length === 0 && !cargando && <div className="text-muted small mt-2">Aún no tiene colores.</div>}
      {error && <div className="cf-error">{error}</div>}
    </section>
  );
}
