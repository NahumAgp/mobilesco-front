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

/** Versión del color con su foto y un nombre libre ("FORMAICA", "Tela lisa"…). Mismo nombre: reemplaza la foto. */
export function subirVersionColor(id, nombre, archivo) {
  const formData = new FormData();
  formData.append("nombre", nombre);
  formData.append("archivo", archivo);
  return request(`${API_PATHS.COLORES}/${id}/versiones`, {
    method: "POST",
    body: formData
  });
}

export function quitarVersionColor(id, versionId) {
  return request(`${API_PATHS.COLORES}/${id}/versiones/${versionId}`, {
    method: "DELETE"
  });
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
