import request from "../../../services/api";

// Pantalla Laboratorio: el servicio de QA deja el pedido y el ejecutor del servidor lo atiende.
const BASE = "/qa-api/lab";

export function obtenerEstadoLaboratorio() {
  return request(`${BASE}/estado`);
}

export function obtenerTrabajoLaboratorio(id) {
  return request(`${BASE}/trabajos/${encodeURIComponent(id)}`);
}

export function pedirAccionLaboratorio(accion, { nombre = "", confirmacion = "" } = {}) {
  return request(`${BASE}/pedidos`, {
    method: "POST",
    body: JSON.stringify({ accion, nombre, confirmacion })
  });
}
