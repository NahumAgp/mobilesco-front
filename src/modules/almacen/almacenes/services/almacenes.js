import request from "../../../../services/api";
import { API_PATHS } from "../../../../config/apiPaths";

export function obtenerAlmacenes({ soloActivos = false } = {}) {
  const query = soloActivos ? "?soloActivos=true" : "";
  return request(`${API_PATHS.ALMACENES}${query}`);
}

export function obtenerInsumosUbicados(id) {
  return request(`${API_PATHS.ALMACENES}/${id}/insumos-ubicados`);
}

export function obtenerAcomodo(id) {
  return request(`${API_PATHS.ALMACENES}/${id}/acomodo`);
}

export function guardarAcomodo(id, anaqueles) {
  return request(`${API_PATHS.ALMACENES}/${id}/acomodo`, {
    method: "PUT",
    body: JSON.stringify({ anaqueles })
  });
}

export function crearAlmacen(data) {
  return request(API_PATHS.ALMACENES, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function actualizarAlmacen(id, data) {
  return request(`${API_PATHS.ALMACENES}/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function actualizarEstadoAlmacen(id, activo) {
  return request(`${API_PATHS.ALMACENES}/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ activo })
  });
}
