import { useState } from "react";
import SearchableSelect from "../../../../components/ui/SearchableSelect.jsx";
import { API_BASE_URL } from "../../../../config/apiConfig.js";
import { rutaClasificacion } from "./nuevoProducto.js";

const rutaModelo = (modelo = {}) =>
  rutaClasificacion({
    lineaNombre: modelo.lineaNombre || modelo.familia?.lineaNombre,
    familiaNombre: modelo.familiaNombre || modelo.familia?.nombre
  });

const urlFoto = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

function FotoModelo({ modelo, tamano = 40 }) {
  const url = urlFoto(modelo?.urlImagen);
  return (
    <span
      className="d-inline-flex align-items-center justify-content-center flex-shrink-0 border rounded bg-white overflow-hidden"
      style={{ width: tamano, height: tamano }}
      aria-hidden="true"
    >
      {url
        ? <img src={url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        : <i className="bi bi-image text-muted"></i>}
    </span>
  );
}

const textoBusqueda = (modelo) =>
  [modelo.codigo, modelo.nombre, rutaModelo(modelo), modelo.descripcion, ...(modelo.skus || [])]
    .filter(Boolean).join(" ").toLowerCase();

/** SKU que coinciden con lo escrito; si no se busca por SKU, los primeros del modelo. */
const skusParaMostrar = (modelo, busqueda) => {
  const skus = modelo.skus || [];
  const termino = busqueda.trim().toLowerCase();
  const coinciden = termino ? skus.filter((sku) => sku.toLowerCase().includes(termino)) : [];
  const lista = coinciden.length ? coinciden : skus;
  return { lista: lista.slice(0, 3), resto: Math.max(0, lista.length - 3), coinciden: coinciden.length > 0 };
};

function OpcionModelo({ modelo, busqueda }) {
  const { lista, resto, coinciden } = skusParaMostrar(modelo, busqueda);
  return (
    <span className="d-flex align-items-center gap-2">
      <FotoModelo modelo={modelo} />
      <span className="d-flex flex-column lh-sm" style={{ minWidth: 0 }}>
        <span className="fw-semibold text-truncate">
          {modelo.codigo && <span className="text-muted me-1">[{modelo.codigo}]</span>}{modelo.nombre}
        </span>
        {rutaModelo(modelo) && <small className="text-muted text-truncate">{rutaModelo(modelo)}</small>}
        {lista.length > 0 && (
          <small className={coinciden ? "text-primary" : "text-muted"}>
            SKU: {lista.join(", ")}{resto > 0 && ` y ${resto} más`}
          </small>
        )}
      </span>
    </span>
  );
}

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
  onNuevaFamilia
}) {
  const actualizar = (campo) => (event) => onCambiarModeloNuevo({ [campo]: event.target.value });
  const elegirClasificacion = (valor) => {
    const clasificacion = valor || "";
    const familia = opcionesClasificacion.find((opcion) => opcion.value === clasificacion);
    onCambiarModeloNuevo({
      clasificacion,
      ...(!modeloNuevo.nombre.trim() && familia?.familiaNombre ? { nombre: familia.familiaNombre } : {})
    });
  };
  const [busquedaModelo, setBusquedaModelo] = useState("");
  const modeloElegido = modelos.find((modelo) => String(modelo.id) === String(modeloId)) || null;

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
              placeholder="Ej. Pupitre, Pupitre con paleta"
              autoFocus
            />
            {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
            <div className="form-text">Se propone el nombre de la familia. Puedes dejarlo igual si solo hay un modelo o distinguirlo si hay varios.</div>
          </div>

          <div className="col-md-6">
            <SearchableSelect
              label={<>Familia del producto <span className="text-danger">*</span></>}
              value={modeloNuevo.clasificacion}
              options={opcionesClasificacion}
              onChange={elegirClasificacion}
              placeholder="Línea › Familia"
              searchPlaceholder="Busca por línea o familia..."
              getOptionValue={(opcion) => opcion.value}
              getOptionLabel={(opcion) => `${rutaClasificacion(opcion)}${opcion.pendiente ? " (nueva)" : ""}`}
              getOptionSearchText={(opcion) => `${rutaClasificacion(opcion)} ${opcion.codigo || ""}`}
              renderOptionLabel={(opcion) => (
                <>
                  {rutaClasificacion(opcion)}
                  {opcion.codigo && <span className="text-muted small ms-2">[{opcion.codigo}]</span>}
                  {opcion.pendiente && " (nueva)"}
                </>
              )}
              error={errores.clasificacion}
              emptyText={opcionesClasificacion.length ? "Ninguna familia coincide. Si no existe, créala con «+ Nueva familia»." : "No hay familias activas"}
            />
            <div className="d-flex gap-3 mt-1">
              <button type="button" className="btn btn-link btn-sm p-0" onClick={onNuevaFamilia}>
                + Nueva familia
              </button>
            </div>
            <div className="form-text">La familia agrupa artículos parecidos, por ejemplo Pupitres.</div>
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
          <label className="form-label fw-semibold" htmlFor="modelo-existente">
            Modelo <span className="text-danger">*</span>
          </label>
          <div className="d-flex gap-2 align-items-start">
            <FotoModelo modelo={modeloElegido} tamano={48} />
            <SearchableSelect
              className="flex-grow-1"
              inputId="modelo-existente"
              value={modeloId || ""}
              options={modelos}
              onChange={(valor) => onElegirModelo(valor || "")}
              onSearchChange={setBusquedaModelo}
              placeholder="Selecciona el modelo..."
              searchPlaceholder="Busca por SKU, código, nombre, línea o familia..."
              getOptionValue={(modelo) => modelo.id}
              getOptionLabel={(modelo) => `${modelo.codigo ? `[${modelo.codigo}] ` : ""}${modelo.nombre}${rutaModelo(modelo) ? ` — ${rutaModelo(modelo)}` : ""}`}
              getOptionSearchText={textoBusqueda}
              renderOptionLabel={(modelo) => <OpcionModelo modelo={modelo} busqueda={busquedaModelo} />}
              error={errores.modelo}
              emptyText="Ningún modelo coincide"
            />
          </div>
          {cargandoModelo && <div className="form-text">Cargando el modelo y sus productos...</div>}
        </div>
      )}

      <div className="alert alert-light border mt-4 mb-0 small">
        <i className="bi bi-info-circle me-2"></i>
        Las imágenes son opcionales y se agregan en el paso 3. Al terminar, abrirás la ficha del modelo.
      </div>
    </div>
  );
}
