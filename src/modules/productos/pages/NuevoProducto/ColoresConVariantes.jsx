import { useMemo, useState } from "react";
import { fondoColor, perteneceAMaterial } from "../../../../utils/fondoColor.js";
import { fotoDeCombinacion } from "./subirImagenes.js";
import { TIPOS_FOTO, validarFoto } from "../../../colores/utils/fotoColor.js";
import "./ColoresConVariantes.css";

const normalizar = (valor = "") =>
  valor.toString().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Colores por material con un solo selector: muestra el primer material marcado que aún no tiene
 * colores («Colores  PANELART») con SOLO los colores de ese material; se marcan y «Guardar» los
 * deja abajo en un renglón («Colores: PANELART» + sus colores + Editar). Luego el selector pasa al
 * siguiente material, hasta completarlos todos. «Editar» vuelve a abrir el selector con ese material.
 * Cada color se ve con su foto en ese material o, si no tiene, con su hex.
 * «+ Agregar color» suma al material un color del catálogo (con foto o sólido) y «+ Nuevo color» crea uno.
 */
export default function ColoresConVariantes({
  opcionesColor = [],
  opcionesMaterial = [],
  materialesElegidos = [],
  coloresPorMaterial = {},
  extrasPorMaterial = {},
  previasFotos = {},
  onFijarColores,
  onAlternarVariante,
  onAgregarColor,
  onNuevoColor,
}) {
  const [editando, setEditando] = useState("");
  const delProducto = materialesElegidos
    .map((key) => opcionesMaterial.find((material) => material.key === key))
    .filter(Boolean);
  const coloresDe = (material) => coloresPorMaterial[material.key] || [];
  const enEdicion = delProducto.find((material) => material.key === editando);
  const actual = enEdicion || delProducto.find((material) => coloresDe(material).length === 0);
  const guardados = delProducto.filter((material) => coloresDe(material).length > 0);

  // Colores del material: los que ya tiene en el catálogo y los agregados en este asistente.
  const delMaterial = (material) => {
    const extras = extrasPorMaterial[material.key] || [];
    return opcionesColor.filter((color) => extras.includes(color.key) || perteneceAMaterial(color, material.id));
  };

  return (
    <section className="ccv-seccion mb-3" aria-label="Colores">
      {delProducto.length === 0 && (
        <>
          <h5 className="mb-1">Colores</h5>
          <div className="text-muted small">Marca arriba los materiales del producto.</div>
        </>
      )}

      {actual && (
        <SelectorColores
          key={actual.key}
          material={actual}
          opcionesColor={opcionesColor}
          coloresDelMaterial={delMaterial(actual)}
          elegidos={coloresDe(actual)}
          previasFotos={previasFotos}
          puedeCancelar={Boolean(enEdicion) && coloresDe(actual).length > 0}
          onGuardar={(claves) => { onFijarColores(actual.key, claves); setEditando(""); }}
          onCancelar={() => setEditando("")}
          onAgregarColor={(colorKey, archivo) => { setEditando(actual.key); onAgregarColor?.(actual.key, colorKey, archivo); }}
          onNuevoColor={() => { setEditando(actual.key); onNuevoColor?.(actual.key); }}
        />
      )}

      {guardados.length > 0 && (
        <div className="ccv-guardados">
          {guardados.map((material) => (
            <div key={material.key} className="ccv-guardado" role="region" aria-label={`Colores para ${material.nombre}`}>
              <div className="ccv-guardado-titulo">Colores: {material.nombre}</div>
              <div className="ccv-guardado-fila">
                <div className="ccv-guardado-lista">
                  {coloresDe(material)
                    .map((key) => opcionesColor.find((color) => color.key === key))
                    .filter(Boolean)
                    .map((color) => (
                      <span key={color.key} className="ccv-pastilla ccv-pastilla-activa" role="group" aria-label={`${color.nombre} en ${material.nombre}`}>
                        <span className="ccv-punto" style={fondoColor({ hex: color.hex, urlImagen: fotoDeCombinacion(color, material, previasFotos) }, "#ccc")} />
                        {color.nombre}
                        <button
                          type="button"
                          className="ccv-pastilla-quitar"
                          aria-label={`Quitar ${color.nombre} de ${material.nombre}`}
                          title="Quitar"
                          onClick={() => onAlternarVariante?.(color.key, material.key)}
                        >
                          <i className="bi bi-x-lg" aria-hidden="true"></i>
                        </button>
                      </span>
                    ))}
                </div>
                <button
                  type="button"
                  className="ccv-editar"
                  aria-label={`Editar colores de ${material.nombre}`}
                  onClick={() => setEditando(material.key)}
                >
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Agrega al material un color que ya existe en el catálogo, con su foto en ese material (opcional:
// sin foto va en color sólido). Se guarda al crear los productos.
function AgregarColor({ material, disponibles, onGuardar, onCerrar }) {
  const [filtro, setFiltro] = useState("");
  const [colorKey, setColorKey] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [previa, setPrevia] = useState("");
  const [error, setError] = useState("");
  const color = disponibles.find((item) => item.key === colorKey);
  const visibles = useMemo(() => {
    const termino = normalizar(filtro.trim());
    return disponibles.filter((item) => !termino || normalizar(`${item.codigo || ""} ${item.nombre}`).includes(termino));
  }, [filtro, disponibles]);

  const tomarFoto = (event) => {
    const elegido = event.target.files?.[0];
    event.target.value = "";
    if (!elegido) return;
    const problema = validarFoto(elegido);
    setError(problema || "");
    if (problema) return;
    if (previa) URL.revokeObjectURL(previa);
    setArchivo(elegido);
    setPrevia(URL.createObjectURL(elegido));
  };

  const guardar = (event) => {
    event.preventDefault();
    if (!colorKey) { setError("Elige el color."); return; }
    if (previa) URL.revokeObjectURL(previa);
    onGuardar(colorKey, archivo);
  };

  return (
    <div
      className="modal fade show modelos-modal-popout wizard-draft-modal"
      style={{ display: "block", backgroundColor: "rgba(15, 23, 42, 0.42)", zIndex: 1080 }}
      role="dialog"
      aria-label={`Agregar color a ${material.nombre}`}
    >
      <div className="modal-dialog modal-dialog-centered">
        <form className="modal-content" onSubmit={guardar}>
          <div className="modal-header">
            <h5 className="modal-title">Agregar color a {material.nombre}</h5>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={onCerrar}></button>
          </div>
          <div className="modal-body">
            <input
              type="search"
              className="form-control form-control-sm mb-2"
              placeholder="Buscar colores..."
              aria-label="Buscar color para agregar"
              value={filtro}
              onChange={(event) => setFiltro(event.target.value)}
            />
            <div className="ccv-opciones mb-3" role="group" aria-label="Colores del catálogo">
              {visibles.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`ccv-pastilla ${item.key === colorKey ? "ccv-pastilla-activa" : ""}`}
                  aria-pressed={item.key === colorKey}
                  onClick={() => { setColorKey(item.key); setError(""); }}
                >
                  <span className="ccv-punto" style={fondoColor({ hex: item.hex }, "#ccc")} />
                  {item.nombre}
                </button>
              ))}
              {visibles.length === 0 && <div className="text-muted small">No hay más colores con ese nombre.</div>}
            </div>
            <div className="d-flex align-items-center gap-3">
              <span className="ccv-tarjeta-mat-img" style={fondoColor({ hex: color?.hex, urlImagen: previa }, "#ccc")} />
              <div className="flex-fill small text-muted">
                {archivo ? `Foto en ${material.nombre}` : `Sin foto va en color sólido en ${material.nombre}.`}
              </div>
              <input id="ccv-agregar-foto" type="file" className="d-none" accept={TIPOS_FOTO.join(",")}
                aria-label={`Foto del color en ${material.nombre}`} onChange={tomarFoto} />
              <label htmlFor="ccv-agregar-foto" className="btn btn-sm btn-outline-primary mb-0 text-nowrap">
                <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>{archivo ? "Cambiar foto" : "Foto"}
              </label>
            </div>
            {error && <div className="text-danger small mt-2">{error}</div>}
          </div>
          <div className="modal-footer justify-content-between">
            <span className="badge text-bg-warning">Se guarda al crear los productos</span>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-light" onClick={onCerrar}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Agregar color</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function SelectorColores({
  material,
  opcionesColor,
  coloresDelMaterial,
  elegidos,
  previasFotos,
  puedeCancelar,
  onGuardar,
  onCancelar,
  onAgregarColor,
  onNuevoColor,
}) {
  const [marcados, setMarcados] = useState(() => new Set(elegidos));
  // Colores que entran (agregados o nuevos) mientras el selector está abierto: quedan marcados.
  const [alAbrir] = useState(() => new Set(elegidos));
  const [quitados, setQuitados] = useState(() => new Set());
  const [filtro, setFiltro] = useState("");
  const [agregando, setAgregando] = useState(false);
  const recienCreados = elegidos.filter((key) => !alAbrir.has(key) && !quitados.has(key));
  const seleccion = new Set([...marcados, ...recienCreados]);

  const visibles = useMemo(() => {
    const termino = normalizar(filtro.trim());
    return coloresDelMaterial.filter((color) => !termino || normalizar(`${color.codigo || ""} ${color.nombre}`).includes(termino));
  }, [filtro, coloresDelMaterial]);
  const disponibles = opcionesColor.filter((color) => !coloresDelMaterial.some((otro) => otro.key === color.key));

  const alternar = (key) => {
    if (recienCreados.includes(key)) {
      setQuitados((prev) => new Set(prev).add(key));
      return;
    }
    setMarcados((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(key)) siguiente.delete(key);
      else siguiente.add(key);
      return siguiente;
    });
  };

  const claves = opcionesColor.map((color) => color.key).filter((key) => seleccion.has(key));

  return (
    <div className="ccv-selector" role="group" aria-label={`Selector de colores para ${material.nombre}`}>
      <div className="ccv-selector-cabeza">
        <h5 className="mb-0">Colores</h5>
        <span className="ccv-selector-material">{material.nombre}</span>
        <div className="ms-auto d-flex gap-2 align-items-center">
          <input
            type="search"
            className="form-control form-control-sm ccv-buscar"
            placeholder="Buscar colores..."
            aria-label="Buscar colores"
            value={filtro}
            onChange={(event) => setFiltro(event.target.value)}
          />
          <button type="button" className="btn btn-sm btn-outline-secondary text-nowrap" onClick={() => setAgregando(true)}
            disabled={disponibles.length === 0}>
            + Agregar color
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary text-nowrap" onClick={onNuevoColor}>
            + Nuevo color
          </button>
        </div>
      </div>
      <div className="ccv-opciones">
        {visibles.map((color) => {
          const activo = seleccion.has(color.key);
          return (
            <button
              key={color.key}
              type="button"
              className={`ccv-pastilla ${activo ? "ccv-pastilla-activa" : ""}`}
              aria-pressed={activo}
              onClick={() => alternar(color.key)}
            >
              <span className="ccv-punto" style={fondoColor({ hex: color.hex, urlImagen: fotoDeCombinacion(color, material, previasFotos) }, "#ccc")} />
              {color.nombre}
              {color.pendiente && <span className="badge text-bg-warning ms-1">nuevo</span>}
            </button>
          );
        })}
        {coloresDelMaterial.length === 0 && (
          <div className="text-muted small">{material.nombre} aún no tiene colores: agrega uno del catálogo o crea uno nuevo.</div>
        )}
        {coloresDelMaterial.length > 0 && visibles.length === 0 && <div className="text-muted small">No hay colores con ese nombre.</div>}
      </div>
      {agregando && (
        <AgregarColor
          material={material}
          disponibles={disponibles}
          onCerrar={() => setAgregando(false)}
          onGuardar={(colorKey, archivo) => { setAgregando(false); onAgregarColor(colorKey, archivo); }}
        />
      )}
      <div className="d-flex gap-2 align-items-center mt-3">
        <button type="button" className="btn btn-success ccv-guardar" onClick={() => onGuardar(claves)} disabled={seleccion.size === 0}>
          Guardar
        </button>
        {puedeCancelar && (
          <button type="button" className="btn btn-light" onClick={onCancelar}>Cancelar</button>
        )}
        <span className="text-muted small">
          {seleccion.size === 0 ? "Elige al menos un color." : `${seleccion.size} ${seleccion.size === 1 ? "color" : "colores"}`}
        </span>
      </div>
    </div>
  );
}
