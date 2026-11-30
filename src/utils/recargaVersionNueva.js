/*
 * Después de publicar una versión nueva, los archivos JS cambian de nombre. Una pestaña que
 * seguía abierta pide los nombres anteriores y falla con "Failed to fetch dynamically imported
 * module". En ese caso recargamos la página una sola vez para que tome la versión vigente.
 */
const CLAVE = "mobilesco:recarga-version";
const ESPERA_MS = 30_000;

const MENSAJES = [
  "Failed to fetch dynamically imported module",
  "error loading dynamically imported module",
  "Importing a module script failed",
  "Unable to preload CSS"
];

export const esErrorDeVersion = (error) => {
  const texto = String(error?.message || error || "");
  return MENSAJES.some((m) => texto.includes(m));
};

/** Recarga si no se recargó en los últimos segundos (evita ciclos si el servidor no responde). */
export function recargarPorVersionNueva(storage = window.sessionStorage, ahora = Date.now(), recargar = () => window.location.reload()) {
  let ultima = 0;
  try { ultima = Number(storage.getItem(CLAVE)) || 0; } catch { /* sin almacenamiento */ }
  if (ahora - ultima < ESPERA_MS) return false;
  try { storage.setItem(CLAVE, String(ahora)); } catch { /* sin almacenamiento */ }
  recargar();
  return true;
}

export function instalarRecargaPorVersionNueva() {
  if (typeof window === "undefined") return;
  window.addEventListener("vite:preloadError", (event) => {
    if (recargarPorVersionNueva()) event.preventDefault();
  });
  window.addEventListener("unhandledrejection", (event) => {
    if (esErrorDeVersion(event.reason)) recargarPorVersionNueva();
  });
}
