import { useMemo, useState } from "react";
import { fondoColor } from "../../../../utils/fondoColor.js";
import { fotoDeCombinacion } from "./subirImagenes.js";
import { claveFotoColorMaterial } from "./nuevoProducto.js";
import "./ColoresConVariantes.css";

const normalizar = (valor = "") =>
  valor.toString().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Una caja de colores por cada material del producto: «Colores para FORMAICA», «Colores para
 * POLIPROPILENO»… Arriba, los colores elegidos como muestras grandes con su textura; si un color
 * tiene fotos de otros materiales, debajo se elige cuál lleva (el color no siempre es del mismo
 * material que el producto). «+ Agregar color» abre un buscador con la cuadrícula de muestras.
 */
export default function ColoresConVariantes({
  opcionesColor = [],
  opcionesMaterial = [],
  materialesElegidos = [],
  coloresPorMaterial = {},
  versionColor = {},
  previasFotos = {},
  onAlternarVariante,
  onElegirVersion,
  onNuevoColor,
}) {
  const delProducto = opcionesMaterial.filter((material) => materialesElegidos.includes(material.key));

  return (
    <section className="mb-3" aria-label="Colores">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-2">
        <div>
          <h5 className="mb-0">Colores por material</h5>
          <small className="text-muted">Agrega los colores que lleva cada material. Se ven con su foto o textura.</small>
        </div>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onNuevoColor?.("")}>
          + Nuevo color
        </button>
      </div>
      {delProducto.length === 0 && (
        <div className="border rounded p-3 text-muted small">Marca arriba los materiales del producto y aquí sale una caja de colores por cada uno.</div>
      )}
      {delProducto.map((material) => (
        <CajaColores
          key={material.key}
          material={material}
          opcionesColor={opcionesColor}
          opcionesMaterial={opcionesMaterial}
          elegidos={coloresPorMaterial[material.key] || []}
          versionColor={versionColor}
          previasFotos={previasFotos}
          onAlternarVariante={onAlternarVariante}
          onElegirVersion={onElegirVersion}
          onNuevoColor={onNuevoColor}
        />
      ))}
    </section>
  );
}

function CajaColores({
  material,
  opcionesColor,
  opcionesMaterial,
  elegidos,
  versionColor,
  previasFotos,
  onAlternarVariante,
  onElegirVersion,
  onNuevoColor,
}) {
  const [buscando, setBuscando] = useState(false);
  const [filtro, setFiltro] = useState("");

  const seleccionados = elegidos
    .map((key) => opcionesColor.find((color) => color.key === key))
    .filter(Boolean);
  const porAgregar = useMemo(() => {
    const termino = normalizar(filtro.trim());
    return opcionesColor
      .filter((color) => !elegidos.includes(color.key))
      .filter((color) => !termino || normalizar(`${color.codigo || ""} ${color.nombre}`).includes(termino));
  }, [filtro, opcionesColor, elegidos]);

  const versionElegida = (color) =>
    opcionesMaterial.find((item) => item.key === (versionColor[`${material.key}|${color.key}`] || material.key)) || material;
  // Fotos posibles del color: la de este material (o solo color) y las que tiene en otros materiales.
  const versionesDe = (color) => [
    material,
    ...opcionesMaterial.filter((otro) => otro.key !== material.key && fotoPropia(color, otro, previasFotos)),
  ];
  const nombreVersion = (color, version) => {
    if (version.key !== material.key || fotoPropia(color, version, previasFotos)) return version.nombre;
    return fotoDeCombinacion(color, version, previasFotos) ? "Foto general" : "Solo color";
  };

  return (
    <div className="ccv-caja" role="region" aria-label={`Colores para ${material.nombre}`}>
      <div className="ccv-caja-titulo">
        Colores para {material.nombre}
        <span className="badge text-bg-light ms-2">{seleccionados.length}</span>
      </div>

      {seleccionados.length === 0 ? (
        <div className="ccv-vacio">Aún no hay colores para {material.nombre}.</div>
      ) : (
        <div className="ccv-elegidos">
          {seleccionados.map((color) => {
            const version = versionElegida(color);
            const versiones = versionesDe(color);
            return (
              <div key={color.key} className="ccv-tarjeta" role="group" aria-label={`${color.nombre} en ${material.nombre}`}>
                <div className="ccv-tarjeta-muestra" style={fondoColor({ hex: color.hex, urlImagen: fotoDeCombinacion(color, version, previasFotos) }, "#ccc")}>
                  <button
                    type="button"
                    className="ccv-quitar"
                    aria-label={`Quitar ${color.nombre} de ${material.nombre}`}
                    title="Quitar"
                    onClick={() => onAlternarVariante(color.key, material.key)}
                  >
                    <i className="bi bi-x-lg" aria-hidden="true"></i>
                  </button>
                  {color.pendiente && <span className="ccv-nuevo">nuevo</span>}
                </div>
                <div className="ccv-tarjeta-nombre" title={color.nombre}>{color.nombre}</div>
                {versiones.length > 1 ? (
                  <label className="ccv-tarjeta-foto-label">
                    <i className="bi bi-image" aria-hidden="true"></i>
                  <select
                    className="form-select form-select-sm ccv-tarjeta-foto"
                    aria-label={`Foto de ${color.nombre} en ${material.nombre}`}
                    value={version.key}
                    onChange={(event) => onElegirVersion(color.key, material.key, event.target.value)}
                  >
                    {versiones.map((item) => (
                      <option key={item.key} value={item.key}>{nombreVersion(color, item)}</option>
                    ))}
                  </select>
                  </label>
                ) : (
                  <div className="ccv-tarjeta-nota">{nombreVersion(color, version)}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="d-flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setBuscando(true)} aria-expanded={buscando}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>Agregar color
        </button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onNuevoColor?.(material.key)}>
          + Nuevo color
        </button>
      </div>

      {buscando && (
        <div className="ccv-buscador" role="dialog" aria-label={`Agregar color a ${material.nombre}`}>
          <div className="d-flex gap-2 align-items-center mb-2">
            <div className="input-group input-group-sm">
              <span className="input-group-text"><i className="bi bi-search" aria-hidden="true"></i></span>
              <input
                type="search"
                className="form-control"
                placeholder="Buscar color…"
                aria-label={`Buscar color para ${material.nombre}`}
                value={filtro}
                autoFocus
                onChange={(event) => setFiltro(event.target.value)}
              />
            </div>
            <button type="button" className="btn btn-sm btn-light" onClick={() => { setBuscando(false); setFiltro(""); }}>
              Listo
            </button>
          </div>
          <div className="ccv-cuadricula">
            {porAgregar.map((color) => (
              <button
                key={color.key}
                type="button"
                className="ccv-muestra"
                aria-label={color.nombre}
                title={color.nombre}
                onClick={() => onAlternarVariante(color.key, material.key)}
              >
                <span className="ccv-muestra-color" style={fondoColor({ hex: color.hex, urlImagen: fotoDeCombinacion(color, material, previasFotos) }, "#ccc")} />
                <span className="ccv-muestra-nombre">{color.nombre}</span>
              </button>
            ))}
            {porAgregar.length === 0 && <div className="text-muted small">No hay más colores con ese nombre.</div>}
          </div>
        </div>
      )}
    </div>
  );
}

const fotoPropia = (color, material, previas) =>
  Boolean(previas[claveFotoColorMaterial(color, material)]
    || (color.imagenesPorMaterial || []).some((foto) => String(foto.materialId) === String(material.id)));
