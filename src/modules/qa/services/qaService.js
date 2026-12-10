import request from "../../../services/api";
import { API_BASE_URL } from "../../../config/apiConfig";

const BASE = "/qa-api";

export function obtenerEstadoQa() {
  return request(`${BASE}/estado`);
}

export function obtenerModuloQa(id) {
  return request(`${BASE}/modulos/${encodeURIComponent(id)}`);
}

export function registrarResultado(casoId, estado, notas = "") {
  return request(`${BASE}/casos/${encodeURIComponent(casoId)}`, {
    method: "PUT",
    body: JSON.stringify({ estado, notas })
  });
}

export function listarRondas() {
  return request(`${BASE}/rondas`);
}

export function iniciarRonda(nombre) {
  return request(`${BASE}/rondas`, {
    method: "POST",
    body: JSON.stringify({ nombre })
  });
}

export async function descargarResultadosCsv() {
  // request() renueva la sesion si hace falta; luego se pide el CSV con el token vigente.
  await obtenerEstadoQa();
  const respuesta = await fetch(`${API_BASE_URL}${BASE}/exportar.csv`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    credentials: "include"
  });
  if (!respuesta.ok) throw new Error("No se pudo exportar los resultados de QA.");
  const blob = await respuesta.blob();
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `qa-resultados-${new Date().toISOString().slice(0, 10)}.csv`;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

export function urlArchivoQa(nombre) {
  return `${API_BASE_URL}${BASE}/archivos/${encodeURIComponent(nombre)}`;
}
