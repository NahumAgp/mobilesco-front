import request from "../../../services/api";
import { API_PATHS } from "../../../config/apiPaths";

// Complementos de producto: tipos (PALETA, ASIENTO, RESPALDO...) y los modelos de cada tipo.
// El código del modelo y el del color van al final del SKU del producto.
const BASE = () => API_PATHS.COMPLEMENTOS_PRODUCTO;
const json = (method, data) => ({ method, body: JSON.stringify(data) });

export const obtenerTiposComplemento = () => request(`${BASE()}/tipos`);
export const crearTipoComplemento = (data) => request(`${BASE()}/tipos`, json("POST", data));
export const actualizarTipoComplemento = (id, data) => request(`${BASE()}/tipos/${id}`, json("PUT", data));
export const cambiarEstadoTipoComplemento = (id, activo) =>
  request(`${BASE()}/tipos/${id}/${activo ? "activar" : "desactivar"}`, { method: "PATCH" });
export const eliminarTipoComplemento = (id) => request(`${BASE()}/tipos/${id}`, { method: "DELETE" });

export const obtenerComplementos = () => request(BASE());
export const obtenerComplementosActivos = () => request(`${BASE()}/activos`);
export const crearComplemento = (data) => request(BASE(), json("POST", data));
export const actualizarComplemento = (id, data) => request(`${BASE()}/${id}`, json("PUT", data));
export const cambiarEstadoComplemento = (id, activo) =>
  request(`${BASE()}/${id}/${activo ? "activar" : "desactivar"}`, { method: "PATCH" });
export const eliminarComplemento = (id) => request(`${BASE()}/${id}`, { method: "DELETE" });
export const obtenerTipoComplemento = (id) => request(`${BASE()}/tipos/${id}`);
export const obtenerComplemento = (id) => request(`${BASE()}/${id}`);
