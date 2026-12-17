import { useMemo, useState } from "react";
import { claveVersion, fondoColor } from "../../../../utils/fondoColor.js";
import { fotoDeVersion, limpiarNombreVersion, versionesDeColor } from "./subirImagenes.js";
import { TIPOS_FOTO, validarFoto } from "../../../colores/utils/fotoColor.js";
import "./ColoresConVariantes.css";

const normalizar = (valor = "") =>
  valor.toString().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Colores por material con un solo selector: muestra el primer material marcado que aún no tiene
 * colores («Colores  POLIPROPILENO»), se marcan y «Guardar» los deja abajo en un renglón
 * («Colores: POLIPROPILENO» + sus colores + Editar). Luego el selector pasa al siguiente material,
 * hasta completarlos todos. «Editar» vuelve a abrir el selector con ese material.
 * Al tocar un color se abren sus propios materiales (versiones: foto con un nombre libre, como
 * «FORMAICA» o «Tela lisa»), «Color sólido» y «+ Material» para registrar otra con su foto.
 */
export default function ColoresConVariantes({
  opcionesColor = [],
  opcionesMaterial = [],
  materialesElegidos = [],
  coloresPorMaterial = {},
  versionColor = {},
  previasFotos = {},
  onFijarColores,
  onAlternarVariante,
  onAgregarFoto,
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
          elegidos={coloresDe(actual)}
          versionColor={versionColor}
          previasFotos={previasFotos}
          puedeCancelar={Boolean(enEdicion) && coloresDe(actual).length > 0}
          onAgregarFoto={onAgregarFoto}
          onGuardar={(claves, versiones) => { onFijarColores(actual.key, claves, versiones); setEditando(""); }}
          onCancelar={() => setEditando("")}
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
                      <PastillaGuardada
                        key={color.key}
                        color={color}
                        material={material}
                        versionColor={versionColor}
                        previasFotos={previasFotos}
                        onQuitar={() => onAlternarVariante?.(color.key, material.key)}
                      />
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

// Panel del color que se acaba de tocar en el selector: un recuadro por cada versión del color
// (foto con nombre libre), «Color sólido» y «+ Material» (abre el registro de una versión nueva).
// Al elegir uno, el color queda marcado con esa versión y el panel se cierra.
// `elegida`: nombre de la versión elegida ("" = color sólido; null = el color no está marcado).
function PanelColor({ color, material, previasFotos, elegida, onElegir, onAgregarMaterial, onCerrar }) {
  const tarjetas = [
    ...versionesDeColor(color, previasFotos),
    { nombre: "Color sólido", url: "", solido: true },
  ];

  return (
    <div className="ccv-panel" role="group" aria-label={`Materiales de ${color.nombre}`}>
      <div className="ccv-panel-cabeza">
        <span className="ccv-punto" style={fondoColor({ hex: color.hex }, "#ccc")} />
        <strong>{color.nombre}</strong>
        <span className="text-muted small">¿Con qué foto va en {material.nombre}?</span>
        <button type="button" className="btn-close ms-auto" aria-label={`Cerrar materiales de ${color.nombre}`} onClick={onCerrar}></button>
      </div>
      <div className="ccv-panel-tarjetas">
        {tarjetas.map((item) => {
          const activo = elegida !== null && (item.solido ? !elegida : claveVersion(elegida) === claveVersion(item.nombre));
          return (
            <button
              key={item.solido ? "-solido" : claveVersion(item.nombre)}
              type="button"
              className={`ccv-tarjeta-mat ${activo ? "ccv-tarjeta-mat-activa" : ""}`}
              aria-pressed={activo}
              aria-label={item.solido ? `${color.nombre} en color sólido` : `${color.nombre} con foto de ${item.nombre}`}
              onClick={() => onElegir(item.solido ? "" : item.nombre)}
            >
              <span className="ccv-tarjeta-mat-img" style={fondoColor({ hex: color.hex, urlImagen: item.url }, "#ccc")} />
              <span className="ccv-tarjeta-mat-nombre">{item.nombre}</span>
            </button>
          );
        })}
        <button type="button" className="ccv-tarjeta-mat ccv-tarjeta-mat-mas" aria-label={`Agregar material a ${color.nombre}`} onClick={onAgregarMaterial}>
          <span className="ccv-tarjeta-mat-img"><i className="bi bi-plus-lg" aria-hidden="true"></i></span>
          <span className="ccv-tarjeta-mat-nombre">Material</span>
        </button>
      </div>
    </div>
  );
}

// Registro de una versión del color: un nombre libre que la identifica (no viene del catálogo de
// materiales) y su foto. Se guarda al crear los productos; con un nombre que ya tiene, cambia la foto.
function RegistroMaterial({ color, onGuardar, onCerrar }) {
  const [nombre, setNombre] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [previa, setPrevia] = useState("");
  const [error, setError] = useState("");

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
    const limpio = limpiarNombreVersion(nombre);
    if (!limpio) { setError("Escribe el nombre del material."); return; }
    if (limpio.length > 120) { setError("El nombre es muy largo (máximo 120 caracteres)."); return; }
    if (!archivo) { setError("Sube la foto del color en ese material."); return; }
    if (previa) URL.revokeObjectURL(previa);
    onGuardar(limpio, archivo);
  };

  return (
    <div
      className="modal fade show modelos-modal-popout wizard-draft-modal"
      style={{ display: "block", backgroundColor: "rgba(15, 23, 42, 0.42)", zIndex: 1080 }}
      role="dialog"
      aria-label={`Agregar material a ${color.nombre}`}
    >
      <div className="modal-dialog modal-dialog-centered">
        <form className="modal-content" onSubmit={guardar}>
          <div className="modal-header">
            <h5 className="modal-title">Agregar material a {color.nombre}</h5>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={onCerrar}></button>
          </div>
          <div className="modal-body">
            <label className="form-label fw-semibold" htmlFor="ccv-registro-nombre">Nombre *</label>
            <input id="ccv-registro-nombre" type="text" className="form-control mb-1" value={nombre}
              maxLength={120} autoFocus placeholder="Ej. FORMAICA, Tela lisa…"
              onChange={(event) => { setNombre(event.target.value); setError(""); }} />
            <div className="form-text mb-3">Solo es para identificar la foto; no tiene que ser un material del catálogo.</div>
            <div className="d-flex align-items-center gap-3">
              <span className="ccv-tarjeta-mat-img" style={fondoColor({ hex: color.hex, urlImagen: previa }, "#ccc")} />
              <input id="ccv-registro-foto" type="file" className="d-none" accept={TIPOS_FOTO.join(",")}
                aria-label={`Foto de ${color.nombre} en el material`} onChange={tomarFoto} />
              <label htmlFor="ccv-registro-foto" className="btn btn-sm btn-outline-primary mb-0">
                <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>{archivo ? "Cambiar foto" : "Foto"}
              </label>
            </div>
            {error && <div className="text-danger small mt-2">{error}</div>}
          </div>
          <div className="modal-footer justify-content-between">
            <span className="badge text-bg-warning">Se guarda al crear los productos</span>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-light" onClick={onCerrar}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Guardar material</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// Color guardado en el renglón. Si lleva una versión (foto con nombre), muestra sus 3 primeras
// letras (TEL, FOR); el nombre completo queda en el título. Se cambia con «Editar».
function PastillaGuardada({ color, material, versionColor, previasFotos, onQuitar }) {
  const versiones = versionesDeColor(color, previasFotos);
  const elegida = versionColor[`${material.key}|${color.key}`] || "";
  const actual = versiones.find((item) => claveVersion(item.nombre) === claveVersion(elegida));

  return (
    <span className="ccv-pastilla ccv-pastilla-activa" role="group" aria-label={`${color.nombre} en ${material.nombre}`}>
      <span className="ccv-punto" style={fondoColor({ hex: color.hex, urlImagen: actual?.url }, "#ccc")} />
      {color.nombre}
      {actual && (
        <span className="ccv-pastilla-foto" aria-label={`Foto de ${color.nombre} en ${material.nombre}`} title={actual.nombre}>
          {abreviar(actual.nombre)}
        </span>
      )}
      <button
        type="button"
        className="ccv-pastilla-quitar"
        aria-label={`Quitar ${color.nombre} de ${material.nombre}`}
        title="Quitar"
        onClick={onQuitar}
      >
        <i className="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </span>
  );
}

function SelectorColores({
  material,
  opcionesColor,
  elegidos,
  versionColor,
  previasFotos,
  puedeCancelar,
  onAgregarFoto,
  onGuardar,
  onCancelar,
  onNuevoColor,
}) {
  // Versión (nombre) de cada color en este material: { colorKey: "FORMAICA" }; vacío, color sólido.
  const [versiones, setVersiones] = useState(() => Object.fromEntries(
    Object.entries(versionColor)
      .filter(([clave]) => clave.startsWith(`${material.key}|`))
      .map(([clave, versionKey]) => [clave.slice(material.key.length + 1), versionKey])
  ));
  const [marcados, setMarcados] = useState(() => new Set(elegidos));
  // Colores que entran por «Nuevo color» mientras el selector está abierto: quedan marcados.
  const [alAbrir] = useState(() => new Set(elegidos));
  const [quitados, setQuitados] = useState(() => new Set());
  const [filtro, setFiltro] = useState("");
  // Color con su panel de materiales abierto (uno a la vez) y si está abierto su registro.
  const [abierto, setAbierto] = useState("");
  const [registrando, setRegistrando] = useState(false);
  const recienCreados = elegidos.filter((key) => !alAbrir.has(key) && !quitados.has(key));
  const seleccion = new Set([...marcados, ...recienCreados]);

  const visibles = useMemo(() => {
    const termino = normalizar(filtro.trim());
    return opcionesColor.filter((color) => !termino || normalizar(`${color.codigo || ""} ${color.nombre}`).includes(termino));
  }, [filtro, opcionesColor]);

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

  // Tocar un color sin marcar abre su panel; tocar uno marcado lo quita.
  const tocar = (key) => {
    if (seleccion.has(key)) {
      alternar(key);
      if (abierto === key) setAbierto("");
      return;
    }
    setAbierto((prev) => (prev === key ? "" : key));
  };
  const elegirMaterial = (key, nombre) => {
    setVersiones((prev) => ({ ...prev, [key]: nombre }));
    if (!seleccion.has(key)) alternar(key);
    setAbierto("");
    setRegistrando(false);
  };
  const colorAbierto = opcionesColor.find((color) => color.key === abierto);
  // Lo elegido aquí; si no, lo que ya traía (p. ej. un color recién creado con «Nuevo color»).
  const versionDe = (key) => (key in versiones ? versiones[key] : versionColor[`${material.key}|${key}`] || "");

  const claves = opcionesColor.map((color) => color.key).filter((key) => seleccion.has(key));
  const guardar = () => onGuardar(claves, Object.fromEntries(claves.map((key) => [key, versionDe(key)])));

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
              className={`ccv-pastilla ${activo ? "ccv-pastilla-activa" : ""} ${abierto === color.key ? "ccv-pastilla-abierta" : ""}`}
              aria-pressed={activo}
              aria-expanded={abierto === color.key}
              onClick={() => tocar(color.key)}
            >
              <span className="ccv-punto" style={fondoColor({ hex: color.hex, urlImagen: activo ? fotoDeVersion(color, versionDe(color.key), previasFotos) : "" }, "#ccc")} />
              {color.nombre}
              {color.pendiente && <span className="badge text-bg-warning ms-1">nuevo</span>}
            </button>
          );
        })}
        {visibles.length === 0 && <div className="text-muted small">No hay colores con ese nombre.</div>}
      </div>
      {colorAbierto && (
        <PanelColor
          color={colorAbierto}
          material={material}
          previasFotos={previasFotos}
          elegida={seleccion.has(colorAbierto.key) ? versionDe(colorAbierto.key) : null}
          onElegir={(nombre) => elegirMaterial(colorAbierto.key, nombre)}
          onAgregarMaterial={() => setRegistrando(true)}
          onCerrar={() => setAbierto("")}
        />
      )}
      {colorAbierto && registrando && (
        <RegistroMaterial
          color={colorAbierto}
          onCerrar={() => setRegistrando(false)}
          onGuardar={(nombre, archivo) => {
            onAgregarFoto?.(colorAbierto.key, nombre, archivo);
            elegirMaterial(colorAbierto.key, nombre);
          }}
        />
      )}
      <div className="d-flex gap-2 align-items-center mt-3">
        <button type="button" className="btn btn-success ccv-guardar" onClick={guardar} disabled={seleccion.size === 0}>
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

// "Tela lisa" → "TEL"; "FORMAICA" → "FOR".
const abreviar = (nombre = "") => nombre.replace(/\s+/g, "").slice(0, 3).toUpperCase();
