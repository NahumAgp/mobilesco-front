// pages/TiposProducto/TipoProductoFormPage.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import ModelosForm from "./ModelosForm.jsx";
import { desactivarProducto, obtenerAvanceModelo, obtenerProductosPorModelo } from "../../productos/services/productos.js";
import { getUser, hasPermission } from "../../auth/services/authService.js";
import { API_BASE_URL } from "../../../config/apiConfig.js";
import "./ModelosPage.css";

const extraerListaProductos = (respuesta) => {
  if (Array.isArray(respuesta)) return respuesta;
  return (
    respuesta?.content ||
    respuesta?.productos ||
    respuesta?.data ||
    respuesta?.items ||
    []
  );
};

const obtenerModeloRelacionadoId = (producto) =>
  producto?.modeloId ||
  producto?.id_modelo ||
  producto?.modelo_id ||
  producto?.producto_base_id ||
  producto?.productoBaseId ||
  producto?.modelo?.id ||
  producto?.productoBase?.id ||
  null;

const getEtiquetaTexto = (fuentes = []) => {
  for (const fuente of fuentes) {
    if (!fuente) continue;

    if (typeof fuente === "string") {
      const texto = fuente.trim();
      if (texto) return texto;
      continue;
    }

    if (typeof fuente === "object") {
      const nombre = fuente?.nombre || fuente?.name || fuente?.descripcion || "";
      if (typeof nombre === "string" && nombre.trim()) return nombre.trim();
    }
  }

  return "-";
};

const getCategoriaProducto = (producto) =>
  getEtiquetaTexto([
    producto?.nombre_nivel,
    producto?.nivelNombre,
    producto?.categoriaNombre,
    producto?.nivel?.nombre,
    producto?.categoria?.nombre,
    producto?.nivel,
    producto?.categoria
  ]);

const getColorProducto = (producto) =>
  getEtiquetaTexto([
    producto?.nombre_color,
    producto?.colorNombre,
    producto?.color?.nombre,
    producto?.color
  ]);

const getProductoImagen = (producto) => {
  const directa =
    producto?.imagenPrincipal ||
    producto?.imagen ||
    producto?.foto ||
    null;

  if (directa?.url) return directa;

  const urlDirecta =
    producto?.imagenPrincipalUrl ||
    producto?.imagenUrl ||
    producto?.urlImagen ||
    producto?.fotoUrl ||
    "";

  if (urlDirecta) {
    return {
      url: urlDirecta,
      altTexto: producto?.nombre || producto?.sku || "Producto"
    };
  }

  const imagenes = Array.isArray(producto?.imagenes) ? producto.imagenes : [];
  const principal = imagenes.find((imagen) => Boolean(imagen?.esPrincipal || imagen?.principal) && imagen?.url);

  if (principal) return principal;

  return imagenes.find((imagen) => imagen?.url) || null;
};

const textoFaltantes = (faltantes = []) =>
  faltantes
    .map((faltante) => String(faltante || "").replace(/^No cotizable:\s*(falta\s+)?/i, "").trim())
    .filter(Boolean)
    .join("; ");

const toPreviewUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${API_BASE_URL}${url}`;
  return `${API_BASE_URL}/${url}`;
};

export default function ModelosFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const mensajeCreacion = location.state?.mensaje || "";
  const esEdicion = Boolean(id);
  const [productos, setProductos] = useState([]);
  const [loadingProductos, setLoadingProductos] = useState(false);
  const [errorProductos, setErrorProductos] = useState("");
  const [avance, setAvance] = useState(null);
  const [seleccionados, setSeleccionados] = useState(() => new Set());
  const [desactivando, setDesactivando] = useState(false);
  const [mensajeProductos, setMensajeProductos] = useState("");
  const puedeDesactivar = hasPermission(getUser(), "ACTION_PRODUCTS_DELETE");

  const cargarProductosDelModelo = useCallback(
    async (debeContinuar = () => true) => {
      if (!esEdicion || !id) {
        if (debeContinuar()) {
          setProductos([]);
          setErrorProductos("");
        }
        return;
      }

      try {
        if (debeContinuar()) {
          setLoadingProductos(true);
          setErrorProductos("");
        }

        const [respuesta, avanceModelo] = await Promise.all([
          obtenerProductosPorModelo(id),
          // El avance es informativo: si falla, el listado se muestra igual.
          obtenerAvanceModelo(id).catch((error) => {
            console.error("Error cargando el avance del modelo:", error);
            return null;
          })
        ]);
        const lista = extraerListaProductos(respuesta);
        const filtrados = lista.filter(
          (producto) => String(obtenerModeloRelacionadoId(producto) ?? "") === String(id)
        );

        if (debeContinuar()) {
          setProductos(filtrados.sort((a, b) => String(a.sku || "").localeCompare(String(b.sku || ""), "es")));
          setSeleccionados(new Set());
          setAvance(avanceModelo);
        }
      } catch (error) {
        if (debeContinuar()) {
          setErrorProductos("No se pudieron cargar los productos de este modelo");
          setProductos([]);
          setAvance(null);
          console.error("Error cargando productos del modelo:", error);
        }
      } finally {
        if (debeContinuar()) {
          setLoadingProductos(false);
        }
      }
    },
    [id, esEdicion]
  );

  useEffect(() => {
    let cancelado = false;
    cargarProductosDelModelo(() => !cancelado);

    return () => {
      cancelado = true;
    };
  }, [cargarProductosDelModelo]);

  const totalProductos = useMemo(() => productos.length, [productos]);
  const activos = productos.filter((producto) => producto.activo && producto.id);
  const todosSeleccionados = activos.length > 0 && activos.every((producto) => seleccionados.has(producto.id));
  const alternarSeleccion = (productoId) => setSeleccionados((actuales) => {
    const siguientes = new Set(actuales);
    if (siguientes.has(productoId)) siguientes.delete(productoId);
    else siguientes.add(productoId);
    return siguientes;
  });
  const desactivarSeleccionados = async () => {
    const elegidos = activos.filter((producto) => seleccionados.has(producto.id));
    if (elegidos.length === 0 || desactivando) return;
    if (!window.confirm(`¿Desactivar ${elegidos.length} ${elegidos.length === 1 ? "variante" : "variantes"} de este modelo? Dejarán de estar disponibles en el catálogo.`)) return;
    setDesactivando(true);
    setMensajeProductos("");
    const resultados = await Promise.allSettled(elegidos.map((producto) => desactivarProducto(producto.id)));
    const fallidas = resultados.filter((resultado) => resultado.status === "rejected").length;
    await cargarProductosDelModelo();
    setMensajeProductos(fallidas
      ? `${elegidos.length - fallidas} variantes desactivadas; ${fallidas} no se pudieron desactivar.`
      : `${elegidos.length} ${elegidos.length === 1 ? "variante desactivada" : "variantes desactivadas"}.`);
    setDesactivando(false);
  };

  const avancePorProducto = useMemo(
    () => new Map((avance?.variantes || []).map((variante) => [String(variante.productoId), variante])),
    [avance]
  );

  return (
    <div className="container mt-4 modelos-page-shell">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="m-0">{esEdicion ? "Editar Modelo" : "Nuevo Modelo"}</h3>
        <button className="btn btn-outline-secondary" onClick={() => navigate("/modelos")}>
          Volver
        </button>
      </div>

      {mensajeCreacion && (
        <div className="alert alert-success" role="status">
          <i className="bi bi-check-circle me-2"></i>
          {mensajeCreacion}
        </div>
      )}

      <div className="card mb-4 modelos-table-card">
        <div className="card-body">
          <ModelosForm modeloId={id} />
        </div>
      </div>

      {esEdicion && (
        <div className="card modelos-table-card">
          <div className="card-body">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h5 className="mb-0">Productos de este modelo</h5>
              <div className="d-flex align-items-center gap-2">
                {puedeDesactivar && seleccionados.size > 0 && <button type="button" className="btn btn-sm btn-outline-danger" disabled={desactivando} onClick={desactivarSeleccionados}>
                  {desactivando ? "Desactivando..." : `Desactivar ${seleccionados.size} seleccionadas`}
                </button>}
                {avance && avance.totalVariantes > 0 && (
                  <span
                    className={`badge ${
                      avance.listasParaCotizar === avance.totalVariantes
                        ? "bg-success-subtle text-success border border-success-subtle"
                        : "bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                    }`}
                    data-testid="modelo-avance-resumen"
                  >
                    {avance.listasParaCotizar} de {avance.totalVariantes} listas para cotizar
                  </span>
                )}
                <span className="badge bg-secondary">{totalProductos}</span>
                <button
                  type="button"
                  className="btn btn-sm modelos-brand-primary px-3"
                  onClick={() => navigate(`/productos/nuevo?modeloId=${id}`)}
                >
                  <i className="bi bi-plus-lg me-1"></i>
                  Agregar productos
                </button>
              </div>
            </div>

            {mensajeProductos && <div className="alert alert-info py-2" role="status">{mensajeProductos}</div>}

            {loadingProductos ? (
              <div className="text-muted">Cargando productos...</div>
            ) : errorProductos ? (
              <div className="alert alert-danger mb-0">{errorProductos}</div>
            ) : productos.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      {puedeDesactivar && <th>
                        <input type="checkbox" className="form-check-input" aria-label="Seleccionar todas las variantes activas" checked={todosSeleccionados} disabled={desactivando || activos.length === 0} onChange={(event) => setSeleccionados(event.target.checked ? new Set(activos.map((producto) => producto.id)) : new Set())} />
                      </th>}
                      <th>SKU</th>
                      <th>Nombre</th>
                      <th>Nivel/Tamaño</th>
                      <th>Color</th>
                      <th>Imagen</th>
                      <th>Estado</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productos.map((producto) => (
                      <tr
                        key={producto.id}
                        role="button"
                        style={{ cursor: "pointer" }}
                        onClick={() => navigate(`/productos/${producto.id}`)}
                      >
                        {puedeDesactivar && <td onClick={(event) => event.stopPropagation()}>
                          <input type="checkbox" className="form-check-input" aria-label={`Seleccionar ${producto.sku || producto.nombre || producto.id}`} checked={seleccionados.has(producto.id)} disabled={!producto.activo || desactivando} onChange={() => alternarSeleccion(producto.id)} />
                        </td>}
                        <td>
                          <span className="badge bg-secondary">{producto.sku || "-"}</span>
                        </td>
                        <td>
                          <div className="fw-semibold">{producto.nombre || "-"}</div>
                          <small className="text-muted">{producto.descripcion || ""}</small>
                        </td>
                        <td>{getCategoriaProducto(producto)}</td>
                        <td>{getColorProducto(producto)}</td>
                        <td>
                          {(() => {
                            const imagen = getProductoImagen(producto);
                            const imagenUrl = toPreviewUrl(imagen?.url);

                            return imagenUrl ? (
                              <img
                                src={imagenUrl}
                                alt={imagen?.altTexto || producto.nombre || producto.sku || "Producto"}
                                style={{
                                  width: "52px",
                                  height: "52px",
                                  objectFit: "cover",
                                  borderRadius: "8px",
                                  border: "1px solid #dee2e6"
                                }}
                              />
                            ) : (
                              <div
                                className="d-inline-flex align-items-center justify-content-center bg-light text-muted border rounded"
                                style={{ width: "52px", height: "52px", fontSize: "11px" }}
                                title="Sin imagen"
                              >
                                N/A
                              </div>
                            );
                          })()}
                        </td>
                        <td>
                          {(() => {
                            const variante = avancePorProducto.get(String(producto.id));
                            if (!producto.activo) {
                              return (
                                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle">
                                  Inactivo
                                </span>
                              );
                            }
                            if (!variante) {
                              return (
                                <span className="badge bg-success-subtle text-success border border-success-subtle">
                                  Activo
                                </span>
                              );
                            }
                            if (variante.cotizable) {
                              return (
                                <span className="badge bg-success-subtle text-success border border-success-subtle">
                                  Lista para cotizar
                                </span>
                              );
                            }
                            const faltantes = textoFaltantes(variante.faltantes);
                            return (
                              <div>
                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                                  Pendiente
                                </span>
                                {faltantes && <div className="small text-muted mt-1">Falta: {faltantes}</div>}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm" role="group">
                            <button
                              type="button"
                              className="btn btn-outline-info"
                              onClick={(event) => {
                                event.stopPropagation();
                                navigate(`/productos/${producto.id}`);
                              }}
                            >
                              Editar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-muted">
                Este modelo todavía no tiene productos asociados.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
