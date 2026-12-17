import request from "../../../services/api";
import { API_PATHS } from "../../../config/apiPaths";

function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  return query.toString();
}

export function obtenerColores(params = {}) {
  const query = buildQuery(params);
  return request(query ? `${API_PATHS.COLORES}?${query}` : API_PATHS.COLORES);
}

export function obtenerColorPorId(id) {
  return request(`${API_PATHS.COLORES}/${id}`);
}

export function obtenerCodigoSugerido(nombre) {
  return request(`${API_PATHS.COLORES}/codigo-sugerido?nombre=${encodeURIComponent(nombre)}`);
}

export function crearColor(data) {
  return request(API_PATHS.COLORES, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function actualizarColor(id, data) {
  return request(`${API_PATHS.COLORES}/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function subirFotoColor(id, archivo) {
  const formData = new FormData();
  formData.append("archivo", archivo);
  return request(`${API_PATHS.COLORES}/${id}/imagen`, {
    method: "POST",
    body: formData
  });
}

export function quitarFotoColor(id) {
  return request(`${API_PATHS.COLORES}/${id}/imagen`, {
    method: "DELETE"
  });
}

/** Agrega el color a un material, en color sólido. */
export function agregarColorAMaterial(id, materialId) {
  return request(`${API_PATHS.COLORES}/${id}/materiales/${materialId}`, { method: "PUT" });
}

/** Foto del color en un material (lo agrega al material si hace falta). */
export function subirFotoColorMaterial(id, materialId, archivo) {
  const formData = new FormData();
  formData.append("archivo", archivo);
  return request(`${API_PATHS.COLORES}/${id}/materiales/${materialId}/imagen`, {
    method: "POST",
    body: formData,
  });
}

/** Quita la foto del color en un material: sigue en el material, en color sólido. */
export function quitarFotoColorMaterial(id, materialId) {
  return request(`${API_PATHS.COLORES}/${id}/materiales/${materialId}/imagen`, { method: "DELETE" });
}

/** Quita el color de un material (el servidor lo impide si hay productos con esa combinación). */
export function quitarColorDeMaterial(id, materialId) {
  return request(`${API_PATHS.COLORES}/${id}/materiales/${materialId}`, { method: "DELETE" });
}

export function activarColor(id) {
  return request(`${API_PATHS.COLORES}/${id}/activar`, {
    method: "PATCH"
  });
}

export function desactivarColor(id) {
  return request(`${API_PATHS.COLORES}/${id}/desactivar`, {
    method: "PATCH"
  });
}

export function eliminarColor(id) {
  return request(`${API_PATHS.COLORES}/${id}`, {
    method: "DELETE"
  });
}
