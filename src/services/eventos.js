import request, { API_BASE_URL } from "./api";
import { API_PATHS } from "../config/apiPaths";

// Una sola conexión por pestaña, abierta sólo mientras está a la vista: el navegador limita cuántas admite por servidor.
const alCambiar = new Set();
const alCambiarEstado = new Set();
let estado = "conectando";
let conexion = null;
let aviso;

const cambiarEstado = (nuevo) => {
  estado = nuevo;
  alCambiarEstado.forEach((fn) => fn());
};

/** Junta los avisos seguidos para que cada pantalla consulte una sola vez. */
const avisar = () => {
  clearTimeout(aviso);
  aviso = setTimeout(() => alCambiar.forEach((fn) => fn()), 300);
};

const esperar = (ms, signal) => new Promise((resolve) => {
  const timeout = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => { clearTimeout(timeout); resolve(); }, { once: true });
});

async function escuchar(signal, ponerseAlDia) {
  let demora = 1000;
  while (!signal.aborted) {
    try {
      const response = await fetch(`${API_BASE_URL}${API_PATHS.EVENTOS}`, {
        headers: {
          Accept: "text/event-stream",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        credentials: "include",
        cache: "no-store",
        signal,
      });
      if (response.status === 401 || response.status === 403) {
        await request(API_PATHS.AUTH_ME); // Renueva la sesión con el flujo de autenticación existente.
        throw new Error("Sesión renovada; reconectando eventos");
      }
      if (!response.ok || !response.body) throw new Error("No se pudo conectar");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pendiente = "";
      while (!signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        pendiente += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
        const eventos = pendiente.split("\n\n");
        pendiente = eventos.pop() || "";
        for (const evento of eventos) {
          if (/^event: ?conectado$/m.test(evento)) {
            demora = 1000;
            cambiarEstado("conectado");
            if (ponerseAlDia) avisar(); // Pudo haber cambios mientras no había conexión.
            ponerseAlDia = true;
          }
          if (/^event: ?cambio$/m.test(evento)) avisar();
        }
      }
    } catch {
      // Se reintenta abajo.
    }
    if (signal.aborted) break;
    cambiarEstado("reconectando");
    await esperar(demora, signal);
    demora = Math.min(demora * 2, 30000);
  }
}

function ajustarConexion() {
  const necesaria = alCambiar.size > 0 && !document.hidden;
  if (necesaria && !conexion) {
    conexion = new AbortController();
    void escuchar(conexion.signal, estado !== "conectando");
  } else if (!necesaria && conexion) {
    conexion.abort();
    conexion = null;
  }
}

/** Ejecuta la función cuando alguien guarda un cambio en el sistema. Devuelve cómo dejar de escuchar. */
export function escucharCambios(fn) {
  if (!alCambiar.size) document.addEventListener("visibilitychange", ajustarConexion);
  alCambiar.add(fn);
  ajustarConexion();
  return () => {
    alCambiar.delete(fn);
    if (!alCambiar.size) {
      document.removeEventListener("visibilitychange", ajustarConexion);
      estado = "conectando";
    }
    ajustarConexion();
  };
}

export const estadoConexion = () => estado;
export const escucharEstado = (fn) => {
  alCambiarEstado.add(fn);
  return () => alCambiarEstado.delete(fn);
};
