import SearchableSelect from "../../../../components/ui/SearchableSelect.jsx";
import { rutaClasificacion } from "./nuevoProducto.js";

const rutaModelo = (modelo = {}) =>
  rutaClasificacion({
    lineaNombre: modelo.lineaNombre || modelo.familia?.lineaNombre,
    familiaNombre: modelo.familiaNombre || modelo.familia?.nombre,
    subfamiliaNombre: modelo.subfamiliaNombre || modelo.subfamilia?.nombre
  });

export default function PasoModelo({
  modo,
  onCambiarModo,
  modeloNuevo,
  onCambiarModeloNuevo,
  opcionesClasificacion,
  modelos,
  modeloId,
  onElegirModelo,
  cargandoModelo,
  errores = {},
  onNuevaFamilia,
  onNuevaSubfamilia
}) {
  const actualizar = (campo) => (event) => onCambiarModeloNuevo({ [campo]: event.target.value });

  return (
    <div>
      <h4 className="mb-1">¿De qué modelo son los productos?</h4>
      <p className="text-muted mb-4">
        El modelo es la ficha base del mueble. Sus productos son las combinaciones de nivel/tamaño, material y color.
      </p>

      <div className="btn-group mb-4" role="group" aria-label="Tipo de modelo">
        <input
          type="radio"
          className="btn-check"
          name="modo-modelo"
          id="modo-nuevo"
          checked={modo === "nuevo"}
          onChange={() => onCambiarModo("nuevo")}
        />
        <label className="btn btn-outline-primary" htmlFor="modo-nuevo">
          <i className="bi bi-plus-circle me-2"></i>Modelo nuevo
        </label>
        <input
          type="radio"
          className="btn-check"
          name="modo-modelo"
          id="modo-existente"
          checked={modo === "existente"}
          onChange={() => onCambiarModo("existente")}
        />
        <label className="btn btn-outline-primary" htmlFor="modo-existente">
          <i className="bi bi-box-seam me-2"></i>Agregar a un modelo existente
        </label>
      </div>

      {modo === "nuevo" ? (
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold" htmlFor="modelo-nombre">
              Nombre del modelo <span className="text-danger">*</span>
            </label>
            <input
              id="modelo-nombre"
              className={`form-control ${errores.nombre ? "is-invalid" : ""}`}
              value={modeloNuevo.nombre}
              onChange={actualizar("nombre")}
              maxLength={200}
              placeholder="Ej. Silla Arpa"
              autoFocus
            />
            {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
          </div>

          <div className="col-md-6">
            <SearchableSelect
              label={<>Clasificación <span className="text-danger">*</span></>}
              value={modeloNuevo.clasificacion}
              options={opcionesClasificacion}
              onChange={(valor) => onCambiarModeloNuevo({ clasificacion: valor || "" })}
              placeholder="Línea › Familia › Subfamilia"
              searchPlaceholder="Busca por línea, familia o subfamilia..."
              getOptionValue={(opcion) => opcion.value}
              getOptionLabel={(opcion) => `${rutaClasificacion(opcion)}${opcion.pendiente ? " (nueva)" : ""}`}
              getOptionSearchText={(opcion) => rutaClasificacion(opcion).toLowerCase()}
              error={errores.clasificacion}
              emptyText="No hay familias activas"
            />
            <div className="d-flex gap-3 mt-1">
              <button type="button" className="btn btn-link btn-sm p-0" onClick={onNuevaFamilia}>
                + Nueva familia
              </button>
              <button type="button" className="btn btn-link btn-sm p-0" onClick={onNuevaSubfamilia}>
                + Nueva subfamilia
              </button>
            </div>
          </div>

          <div className="col-12">
            <label className="form-label fw-semibold" htmlFor="modelo-descripcion-corta">
              Descripción corta <span className="text-muted fw-normal">(opcional)</span>
            </label>
            <input
              id="modelo-descripcion-corta"
              className="form-control"
              value={modeloNuevo.descripcionCorta}
              onChange={actualizar("descripcionCorta")}
              maxLength={250}
              placeholder="Ej. Silla apilable con asiento y respaldo"
            />
          </div>
        </div>
      ) : (
        <div>
          <SearchableSelect
            label={<>Modelo <span className="text-danger">*</span></>}
            value={modeloId || ""}
            options={modelos}
            onChange={(valor) => onElegirModelo(valor || "")}
            placeholder="Selecciona el modelo..."
            searchPlaceholder="Busca por código, nombre, línea o familia..."
            getOptionValue={(modelo) => modelo.id}
            getOptionLabel={(modelo) => `${modelo.codigo ? `[${modelo.codigo}] ` : ""}${modelo.nombre}${rutaModelo(modelo) ? ` — ${rutaModelo(modelo)}` : ""}`}
            getOptionSearchText={(modelo) =>
              [modelo.codigo, modelo.nombre, rutaModelo(modelo), modelo.descripcion].filter(Boolean).join(" ").toLowerCase()
            }
            error={errores.modelo}
            emptyText="No hay modelos activos"
          />
          {cargandoModelo && <div className="form-text">Cargando el modelo y sus productos...</div>}
        </div>
      )}

      <div className="alert alert-light border mt-4 mb-0 small">
        <i className="bi bi-info-circle me-2"></i>
        Medidas, insumos y operaciones no se piden aquí: se completan después en la ficha del modelo,
        que te dirá qué le falta a cada producto para poder cotizarlo. Las imágenes son opcionales en el paso 3.
      </div>
    </div>
  );
}
