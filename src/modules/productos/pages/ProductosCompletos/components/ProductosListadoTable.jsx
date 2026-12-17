import { useMemo, useState } from "react";
import "./ProductosListadoTable.css";
import { API_BASE_URL } from "../../../../../config/apiConfig.js";
import CatalogRowActions from "../../../../../components/ui/CatalogRowActions.jsx";
import CatalogStatusBadge from "../../../../../components/ui/CatalogStatusBadge.jsx";

const COLUMNAS_ORDENABLES = {
  sku: "SKU",
  nombre: "Descripcion",
  lineaNombre: "Linea",
  familiaNombre: "Familia",
  modeloNombre: "Modelo",
  nivelNombre: "Nivel/Tamaño",
  materialNombre: "Material",
  colorNombre: "Color",
  activo: "Estado"
};

function obtenerIconoOrden(sortField, sortDirection, field) {
  if (sortField !== field) {
    return "bi bi-arrow-down-up text-secondary";
  }

  return sortDirection === "asc"
    ? "bi bi-sort-down-alt text-primary"
    : "bi bi-sort-up text-primary";
}

const getProductoId = (producto) =>
  producto?.id || producto?.productoId || producto?.id_producto || null;

const getModeloId = (producto) =>
  producto?.modeloId || producto?.productoBaseId || producto?.id_modelo ||
  producto?.id_producto_base || producto?.modelo?.id || producto?.productoBase?.id || null;

const getEtiquetaEntidad = (fuentes = []) => {
  for (const fuente of fuentes) {
    if (!fuente) continue;

    if (typeof fuente === "string") {
      const texto = String(fuente).trim();
      if (texto && !/^\d+$/.test(texto)) return texto;
      continue;
    }

    if (typeof fuente === "number") {
      continue;
    }

    const nombre = fuente?.nombre || fuente?.name || "";

    if (nombre) return nombre;
  }

  return "-";
};

const getProductoBaseNombre = (producto) =>
  getEtiquetaEntidad([
    producto?.nombre_modelo,
    producto?.productoBaseNombre,
    producto?.modeloNombre,
    producto?.productoBase?.nombre,
    producto?.modelo?.nombre,
    producto?.productoBase,
    producto?.modelo
  ]);

const getLineaNombre = (producto) =>
  getEtiquetaEntidad([
    producto?.lineaNombre,
    producto?.linea?.nombre,
    producto?.modelo?.familia?.linea?.nombre,
    producto?.familia?.linea?.nombre,
    producto?.linea
  ]);

const getFamiliaNombre = (producto) =>
  getEtiquetaEntidad([
    producto?.familiaNombre,
    producto?.familia?.nombre,
    producto?.modelo?.familia?.nombre,
    producto?.productoBase?.familia?.nombre,
    producto?.familia
  ]);

const getNivelNombre = (producto) =>
  getEtiquetaEntidad([
    producto?.nombre_nivel,
    producto?.nivelNombre,
    producto?.categoriaNombre,
    producto?.nivel?.nombre,
    producto?.categoria?.nombre,
    producto?.nivel,
    producto?.categoria
  ]);

const getColorNombre = (producto) =>
  getEtiquetaEntidad([
    producto?.nombre_color,
    producto?.colorNombre,
    producto?.color?.nombre,
    producto?.color
  ]);

const getMaterialNombre = (producto) =>
  getEtiquetaEntidad([
    producto?.nombre_material,
    producto?.materialNombre,
    producto?.material?.nombre,
    producto?.material
  ]);

const getImagenActiva = (imagen) =>
  imagen?.activo ?? imagen?.active ?? imagen?.habilitada ?? true;

const getImagenRepresentativa = (producto) => {
  const directa = producto?.imagenPrincipal || null;

  if (directa?.url) return directa;

  const imagenes = Array.isArray(producto?.imagenes) ? producto.imagenes : [];
  const principalActiva = imagenes.find(
    (imagen) => Boolean(imagen?.esPrincipal || imagen?.principal) && getImagenActiva(imagen) && imagen?.url
  );

  if (principalActiva) return principalActiva;

  const imagenPorColor = imagenes.find((imagen) => getImagenActiva(imagen) && imagen?.url);
  if (imagenPorColor) return imagenPorColor;

  const urlDirecta =
    producto?.imagenPrincipalUrl ||
    producto?.imagenUrl ||
    producto?.urlImagen ||
    producto?.fotoUrl ||
    "";

  if (urlDirecta) return { url: urlDirecta, altTexto: producto?.nombre || producto?.sku };

  const directaLegacy =
    producto?.imagen ||
    producto?.foto ||
    null;

  if (directaLegacy?.url) return directaLegacy;

  return null;
};

const toPreviewUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${API_BASE_URL}${url}`;
  return `${API_BASE_URL}/${url}`;
};

const getCalidadColeccion = (items = [], campoCantidad = "cantidad") => {
  if (!Array.isArray(items) || items.length === 0) {
    return { texto: "Sin asignar", clase: "text-bg-secondary" };
  }
  const completas = items.filter((item) => Number(item?.[campoCantidad]) > 0).length;
  if (completas === items.length) {
    return { texto: "Completo", clase: "text-bg-success" };
  }
  return { texto: `${completas}/${items.length}`, clase: "text-bg-warning" };
};

export default function ProductosListadoTable({
  data,
  onEditar,
  onCambiarEstado,
  onVerModelo,
  onAgregarVariante,
  sortField = "sku",
  sortDirection = "asc",
  onSort
}) {
  const [agrupado, setAgrupado] = useState(true);
  const [expandidos, setExpandidos] = useState(() => new Set());
  const grupos = useMemo(() => {
    const mapa = new Map();
    (data || []).forEach((producto) => {
      const modeloId = getModeloId(producto);
      const clave = modeloId ? `modelo-${modeloId}` : `producto-${getProductoId(producto) || producto.sku}`;
      if (!mapa.has(clave)) mapa.set(clave, { clave, modeloId, productos: [] });
      mapa.get(clave).productos.push(producto);
    });
    return [...mapa.values()];
  }, [data]);
  const filas = agrupado
    ? grupos.flatMap((grupo) => [
        { tipo: "grupo", grupo },
        ...(expandidos.has(grupo.clave) ? grupo.productos.map((producto) => ({ tipo: "producto", producto })) : [])
      ])
    : (data || []).map((producto) => ({ tipo: "producto", producto }));
  const alternarGrupo = (clave) => setExpandidos((actuales) => {
    const siguientes = new Set(actuales);
    if (siguientes.has(clave)) siguientes.delete(clave);
    else siguientes.add(clave);
    return siguientes;
  });

  const renderHeader = (field, label) => {
    const esOrdenable = Boolean(onSort) && Object.prototype.hasOwnProperty.call(COLUMNAS_ORDENABLES, field);
    const ariaSort =
      sortField === field
        ? sortDirection === "asc"
          ? "ascending"
          : "descending"
        : "none";

    return (
      <th aria-sort={ariaSort}>
        {esOrdenable ? (
          <button
            type="button"
            className="btn btn-link p-0 text-decoration-none catalog-sort-button productos-sort-button"
            onClick={() => onSort(field)}
          >
            <span>{label}</span>
            <i className={`${obtenerIconoOrden(sortField, sortDirection, field)} ms-2`}></i>
          </button>
        ) : (
          label
        )}
      </th>
    );
  };

  return (
    <div className="card shadow-sm border-0 catalog-table-card variantes-table-card productos-table-card">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 border-bottom">
        <div>
          <strong>{agrupado ? `${grupos.length} ${grupos.length === 1 ? "modelo" : "modelos"} en esta página` : `${data?.length || 0} variantes en esta página`}</strong>
          <div className="small text-muted">{agrupado ? "Abre un modelo para ver y gestionar sus variantes." : "Cada fila corresponde a una combinación vendible."}</div>
        </div>
        <div className="btn-group btn-group-sm" role="group" aria-label="Vista de productos">
          <button type="button" className={`btn ${agrupado ? "btn-primary" : "btn-outline-primary"}`} aria-pressed={agrupado} onClick={() => setAgrupado(true)}>Por modelo</button>
          <button type="button" className={`btn ${!agrupado ? "btn-primary" : "btn-outline-primary"}`} aria-pressed={!agrupado} onClick={() => setAgrupado(false)}>Todas las variantes</button>
        </div>
      </div>
      <div className="table-responsive catalog-table-scroll variantes-table-wrap productos-table-scroll">
        <table className="table table-hover align-middle mb-0 variantes-table">
          <colgroup>
            <col className="variantes-col-imagen" />
            <col className="variantes-col-sku" />
            <col className="variantes-col-descripcion" />
            <col className="variantes-col-linea" />
            <col className="variantes-col-familia" />
            <col className="variantes-col-modelo" />
            <col className="variantes-col-nivel" />
            <col className="variantes-col-material" />
            <col className="variantes-col-color" />
            <col className="variantes-col-estado" />
            <col className="variantes-col-calidad" />
            <col className="variantes-col-acciones" />
          </colgroup>
          <thead className="table-light catalog-table-head productos-table-head">
            <tr>
              <th>Imagen</th>
              {renderHeader("sku", "SKU")}
              {renderHeader("nombre", "Descripcion")}
              {renderHeader("lineaNombre", "Linea")}
              {renderHeader("familiaNombre", "Familia")}
              {renderHeader("modeloNombre", "Modelo")}
              {renderHeader("nivelNombre", "Nivel/Tamaño")}
              {renderHeader("materialNombre", "Material")}
              {renderHeader("colorNombre", "Color")}
              {renderHeader("activo", "Estado")}
              <th>Calidad de datos</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(data) && data.length > 0 ? (
              filas.map((fila) => {
                if (fila.tipo === "grupo") {
                  const { grupo } = fila;
                  const primero = grupo.productos[0];
                  const abierto = expandidos.has(grupo.clave);
                  return (
                    <tr key={grupo.clave} className="table-light">
                      <td colSpan="12" className="py-3 px-3">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                          <button type="button" className="btn btn-link text-start text-decoration-none p-0" aria-label={`${abierto ? "Ocultar" : "Mostrar"} variantes de ${getProductoBaseNombre(primero)}`} aria-expanded={abierto} onClick={() => alternarGrupo(grupo.clave)}>
                            <i className={`bi ${abierto ? "bi-chevron-down" : "bi-chevron-right"} me-2`} aria-hidden="true"></i>
                            <strong>{getProductoBaseNombre(primero)}</strong>
                            <span className="text-muted ms-2">{getFamiliaNombre(primero)} · {grupo.productos.length} {grupo.productos.length === 1 ? "variante" : "variantes"} en esta página</span>
                          </button>
                          {grupo.modeloId && <div className="d-flex gap-2">
                            {onVerModelo && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onVerModelo(grupo.modeloId)}>Editar modelo</button>}
                            {onAgregarVariante && <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onAgregarVariante(grupo.modeloId)}>Agregar variantes</button>}
                          </div>}
                        </div>
                      </td>
                    </tr>
                  );
                }
                const { producto } = fila;
                const productoId = getProductoId(producto);
                const imagen = getImagenRepresentativa(producto);
                const imagenUrl = toPreviewUrl(imagen?.url);
                const estaActivo = Boolean(producto?.activo);
                const calidadInsumos = getCalidadColeccion(producto?.insumos);
                const calidadOperaciones = getCalidadColeccion(producto?.operaciones);

                return (
                  <tr
                    key={productoId || producto?.sku}
                    className="catalog-table-row productos-table-row"
                    style={{ cursor: onEditar ? "pointer" : "default" }}
                    onClick={() => onEditar?.(producto)}
                  >
                    <td>
                      {imagenUrl ? (
                        <img
                          className="variantes-table-image"
                          src={imagenUrl}
                          alt={imagen?.altTexto || producto?.nombre || producto?.sku || "Producto"}
                        />
                      ) : (
                        <div
                          className="variantes-table-image-placeholder"
                          title="Sin imagen"
                        >
                          N/A
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="badge bg-secondary variantes-table-sku">{producto?.sku || "-"}</span>
                    </td>
                    <td>
                      <div className="fw-semibold variantes-table-title">{producto?.nombre || "-"}</div>
                      {producto?.descripcion && (
                        <small className="text-muted variantes-table-description">
                          {producto.descripcion.length > 70
                            ? `${producto.descripcion.substring(0, 70)}...`
                            : producto.descripcion}
                        </small>
                      )}
                    </td>
                    <td>
                      <span className="variantes-table-chip-text" title={getLineaNombre(producto)}>
                        {getLineaNombre(producto)}
                      </span>
                    </td>
                    <td>
                      <span className="variantes-table-chip-text" title={getFamiliaNombre(producto)}>
                        {getFamiliaNombre(producto)}
                      </span>
                    </td>
                    <td>
                      <span className="variantes-table-chip-text" title={getProductoBaseNombre(producto)}>
                        {getProductoBaseNombre(producto)}
                      </span>
                    </td>
                    <td>
                      <span className="variantes-table-chip-text" title={getNivelNombre(producto)}>
                        {getNivelNombre(producto)}
                      </span>
                    </td>
                    <td>
                      <span className="variantes-table-chip-text" title={getMaterialNombre(producto)}>
                        {getMaterialNombre(producto)}
                      </span>
                    </td>
                    <td>
                      <span className="variantes-table-chip-text" title={getColorNombre(producto)}>
                        {getColorNombre(producto)}
                      </span>
                    </td>
                    <td>
                      <CatalogStatusBadge active={producto?.activo} />
                    </td>
                    <td>
                      <div className="d-flex flex-column gap-1 align-items-start">
                        <span className={`badge ${calidadInsumos.clase}`}>Insumos: {calidadInsumos.texto}</span>
                        <span className={`badge ${calidadOperaciones.clase}`}>Operaciones: {calidadOperaciones.texto}</span>
                      </div>
                    </td>
                    <td className="catalog-actions productos-actions">
                      <CatalogRowActions
                        item={producto}
                        active={estaActivo}
                        onEdit={onEditar}
                        onToggle={onCambiarEstado}
                        editDisabled={!onEditar}
                        toggleDisabled={!onCambiarEstado || !productoId}
                        className="variantes-table-actions"
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="12" className="text-center text-muted py-5">
                  <i className="bi bi-box fs-1 d-block mb-3 text-secondary"></i>
                  <span className="fs-5">No hay productos registrados</span>
                  <p className="text-secondary mt-2">Crea un producto para comenzar</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
