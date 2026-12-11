import { useMemo, useState } from "react";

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
                    style={{ width: "12px", height: "12px", backgroundColor: opcion.hex || "#ccc" }}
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
  seleccion,
  onCambiarSeleccion,
  combinaciones,
  excluidas,
  onAlternarCombinacion,
  onNuevo,
  modeloExistente = false,
  error
}) {
  const nuevas = combinaciones.filter((item) => !item.existe);
  const aCrear = nuevas.filter((item) => !excluidas.has(item.key));
  const existentes = combinaciones.length - nuevas.length;

  return (
    <div>
      <h4 className="mb-1">¿Qué combinaciones vas a vender?</h4>
      <p className="text-muted mb-4">
        Marca niveles/tamaños, materiales y colores. Se crea un producto por cada combinación; si alguna no existe, quítale la marca en la lista.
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
      <GrupoOpciones
        titulo="Colores"
        opciones={opcionesColor}
        seleccion={seleccion.colores}
        onCambiar={(valor) => onCambiarSeleccion({ colores: valor })}
        onNuevo={() => onNuevo("color")}
        textoNuevo="Nuevo color"
        mostrarMuestra
      />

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
          Elige al menos un nivel/tamaño, un material y un color para ver los productos.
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
                        style={{ width: "12px", height: "12px", backgroundColor: combinacion.color.hex || "#ccc" }}
                      />
                      {combinacion.color.nombre}
                    </td>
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
