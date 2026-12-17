import { useMemo, useState } from "react";
import { fondoColor } from "../../../../utils/fondoColor.js";
import { fotoDeVersion } from "./subirImagenes.js";
import ColoresConVariantes from "./ColoresConVariantes.jsx";

const normalizar = (valor = "") =>
  valor.toString().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function GrupoOpciones({ titulo, ayuda, opciones, seleccion, onCambiar, onNuevo, textoNuevo, mostrarMuestra = false, marcarFueraDelModelo = false }) {
  const [filtro, setFiltro] = useState("");
  const visibles = useMemo(() => {
    const termino = normalizar(filtro.trim());
    if (!termino) return opciones;
    return opciones.filter((opcion) => normalizar(`${opcion.codigo || ""} ${opcion.nombre || ""}`).includes(termino));
  }, [filtro, opciones]);
  const seleccionadas = new Set(seleccion);

  const alternar = (key) =>
    onCambiar(seleccionadas.has(key) ? seleccion.filter((item) => item !== key) : [...seleccion, key]);

  return (
    <section className="border rounded p-3 mb-3" aria-label={titulo}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div>
          <h5 className="mb-0">
            {titulo} <span className="badge text-bg-light border ms-1">{seleccion.length}</span>
          </h5>
          {ayuda && <small className="text-muted">{ayuda}</small>}
        </div>
        <div className="d-flex gap-2 align-items-center">
          {opciones.length > 8 && (
            <input
              type="search"
              className="form-control form-control-sm"
              style={{ width: "180px" }}
              placeholder={`Buscar ${titulo.toLowerCase()}...`}
              value={filtro}
              onChange={(event) => setFiltro(event.target.value)}
            />
          )}
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onNuevo}>
            + {textoNuevo}
          </button>
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="text-muted small">No hay opciones{filtro ? " con ese nombre" : ""}.</div>
      ) : (
        <div className="d-flex flex-wrap gap-2">
          {visibles.map((opcion) => {
            const activa = seleccionadas.has(opcion.key);
            return (
              <button
                key={opcion.key}
                type="button"
                className={`btn btn-sm ${activa ? "btn-primary" : "btn-outline-secondary"}`}
                aria-pressed={activa}
                onClick={() => alternar(opcion.key)}
              >
                {mostrarMuestra && (
                  <span
                    className="d-inline-block rounded-circle border me-1 align-middle"
                    style={{ width: "12px", height: "12px", ...fondoColor(opcion, "#ccc") }}
                  />
                )}
                {opcion.nombre}
                {opcion.pendiente && <span className="badge text-bg-warning ms-1">nuevo</span>}
                {marcarFueraDelModelo && opcion.enModelo === false && !opcion.pendiente && (
                  <span className="ms-1 small opacity-75">(se agrega al modelo)</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function PasoVariantes({
  opcionesCategoria,
  opcionesMaterial,
  opcionesColor,
  tiposComplemento = [],
  grupoComplemento = () => ({ activo: false, modelos: [], colores: [] }),
  onCambiarComplemento = () => {},
  seleccion,
  onCambiarSeleccion,
  combinaciones,
  excluidas,
  onAlternarCombinacion,
  onNuevo,
  coloresPorMaterial = {},
  onNuevoColorEn = () => {},
  onAlternarVariante = () => {},
  onFijarColores = () => {},
  onAgregarFoto = () => {},
  onElegirVersion = () => {},
  versionColor = {},
  previasFotos = {},
  modeloExistente = false,
  error
}) {
  const nuevas = combinaciones.filter((item) => !item.existe);
  const aCrear = nuevas.filter((item) => !excluidas.has(item.key));
  const existentes = combinaciones.length - nuevas.length;
  const conComplementos = combinaciones.some((item) => (item.complementos || []).length > 0);

  return (
    <div>
      <h4 className="mb-1">¿Qué combinaciones vas a vender?</h4>
      <p className="text-muted mb-4">
        Marca niveles/tamaños y materiales; luego elige los colores de cada material y da Guardar. Se crea un producto por cada combinación; si alguna no existe, quítale la marca en la lista.
      </p>

      <GrupoOpciones
        titulo="Nivel/Tamaño"
        ayuda="Versiones o niveles del modelo (por ejemplo, con o sin coderas)."
        opciones={opcionesCategoria}
        seleccion={seleccion.categorias}
        onCambiar={(valor) => onCambiarSeleccion({ categorias: valor })}
        onNuevo={() => onNuevo("categoria")}
        textoNuevo="Nuevo nivel/tamaño"
        marcarFueraDelModelo={modeloExistente}
      />
      <GrupoOpciones
        titulo="Materiales"
        opciones={opcionesMaterial}
        seleccion={seleccion.materiales}
        onCambiar={(valor) => onCambiarSeleccion({ materiales: valor })}
        onNuevo={() => onNuevo("material")}
        textoNuevo="Nuevo material"
      />
      <ColoresConVariantes
        opcionesColor={opcionesColor}
        opcionesMaterial={opcionesMaterial}
        materialesElegidos={seleccion.materiales}
        coloresPorMaterial={coloresPorMaterial}
        previasFotos={previasFotos}
        onAlternarVariante={onAlternarVariante}
        onFijarColores={onFijarColores}
        onAgregarFoto={onAgregarFoto}
        onElegirVersion={onElegirVersion}
        versionColor={versionColor}
        onNuevoColor={onNuevoColorEn}
      />

      {tiposComplemento.length > 0 && (
        <section className="border rounded p-3 mb-3" aria-label="Complementos">
          <h5 className="mb-1">Complementos</h5>
          <div className="small text-muted mb-2">
            Partes que se eligen aparte, cada una con su modelo y su color. Se crea un producto por cada combinación.
          </div>
          {tiposComplemento.map((tipo) => {
            const grupo = grupoComplemento(tipo.id);
            const nombre = tipo.nombre.toLowerCase();
            return (
              <div key={tipo.id} className="mt-2">
                <div className="form-check form-switch">
                  <input
                    id={`lleva-complemento-${tipo.id}`}
                    type="checkbox"
                    className="form-check-input"
                    checked={grupo.activo}
                    onChange={(event) => onCambiarComplemento(tipo.id, { activo: event.target.checked })}
                  />
                  <label className="form-check-label fw-semibold" htmlFor={`lleva-complemento-${tipo.id}`}>
                    Lleva {nombre}
                  </label>
                </div>
                {grupo.activo && (
                  <div className="mt-2 ms-md-4">
                    <GrupoOpciones
                      titulo={`Modelos de ${nombre}`}
                      opciones={tipo.opciones}
                      seleccion={grupo.modelos}
                      onCambiar={(valor) => onCambiarComplemento(tipo.id, { modelos: valor })}
                      onNuevo={() => onNuevo(`complemento:${tipo.id}`)}
                      textoNuevo={`Nuevo modelo de ${nombre}`}
                    />
                    <GrupoOpciones
                      titulo={`Colores de ${nombre}`}
                      opciones={opcionesColor}
                      seleccion={grupo.colores}
                      onCambiar={(valor) => onCambiarComplemento(tipo.id, { colores: valor })}
                      onNuevo={() => onNuevo(`colorComplemento:${tipo.id}`)}
                      textoNuevo="Nuevo color"
                      mostrarMuestra
                    />
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mt-4 mb-2">
        <h5 className="mb-0">Productos que se van a crear</h5>
        <strong data-testid="total-a-crear">
          {aCrear.length} {aCrear.length === 1 ? "producto" : "productos"}
        </strong>
      </div>
      {existentes > 0 && (
        <div className="small text-muted mb-2">
          {existentes} {existentes === 1 ? "combinación ya existe" : "combinaciones ya existen"} en el modelo y no se duplicarán.
        </div>
      )}

      {combinaciones.length === 0 ? (
        <div className="text-muted border rounded p-3 bg-light">
          Elige al menos un nivel/tamaño, un material y un color de ese material (y modelo y color de cada complemento que lleve) para ver los productos.
        </div>
      ) : (
        <div className="table-responsive border rounded" style={{ maxHeight: "420px" }}>
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light" style={{ position: "sticky", top: 0 }}>
              <tr>
                <th style={{ width: "48px" }}></th>
                <th>Nivel/Tamaño</th>
                <th>Material</th>
                <th>Color</th>
                {conComplementos && <th>Complementos</th>}
                <th>Nombre del producto</th>
              </tr>
            </thead>
            <tbody>
              {combinaciones.map((combinacion) => {
                const incluida = !combinacion.existe && !excluidas.has(combinacion.key);
                return (
                  <tr key={combinacion.key} className={incluida ? "" : "text-muted"}>
                    <td>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={incluida}
                        disabled={combinacion.existe}
                        onChange={() => onAlternarCombinacion(combinacion.key)}
                        aria-label={`Crear ${combinacion.nombre}`}
                      />
                    </td>
                    <td>{combinacion.categoria.nombre}</td>
                    <td>{combinacion.material.nombre}</td>
                    <td>
                      <span
                        className="d-inline-block rounded-circle border me-2 align-middle"
                        style={{ width: "12px", height: "12px", ...fondoColor({ hex: combinacion.color.hex, urlImagen: fotoDeVersion(combinacion.color, combinacion.colorVersion, previasFotos) }, "#ccc") }}
                      />
                      {combinacion.color.nombre}
                      {combinacion.colorVersion && (
                        <small className="text-muted ms-1">({combinacion.colorVersion})</small>
                      )}
                    </td>
                    {conComplementos && (
                      <td>
                        {(combinacion.complementos || []).length === 0 ? "-" : combinacion.complementos.map((item) => (
                          <div key={item.tipo.id} className="text-nowrap">
                            <span className="text-muted">{item.tipo.nombre}:</span> {item.modelo.nombre}{" "}
                            <span
                              className="d-inline-block rounded-circle border ms-1 me-1 align-middle"
                              style={{ width: "12px", height: "12px", ...fondoColor(item.color, "#ccc") }}
                            />
                            {item.color.nombre}
                          </div>
                        ))}
                      </td>
                    )}
                    <td>
                      {combinacion.nombre}
                      {combinacion.existe && <span className="badge text-bg-secondary ms-2">Ya existe</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
    </div>
  );
}
