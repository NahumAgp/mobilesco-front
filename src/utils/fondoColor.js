import { API_BASE_URL } from "../config/apiConfig.js";

/** URL completa de la foto de un color ("/uploads/colores/..." → servidor del API). */
export function urlFotoColor(ruta) {
  if (!ruta || typeof ruta !== "string") return "";
  if (/^(https?:|blob:|data:)/i.test(ruta)) return ruta;
  return `${API_BASE_URL}${ruta.startsWith("/") ? "" : "/"}${ruta}`;
}

/** Nombre de versión comparable: sin espacios de más ni distinguir mayúsculas. */
export const claveVersion = (nombre) => String(nombre ?? "").trim().replace(/\s+/g, " ").toLowerCase();

/** Versión del color por su nombre libre ("FORMAICA", "Tela lisa"…), o undefined. */
export function versionDelColor(color, nombre) {
  const buscado = claveVersion(nombre);
  if (!color || !buscado) return undefined;
  return (color.versiones || []).find((version) => claveVersion(version.nombre) === buscado);
}

/** Foto de un color en su versión; "" si no tiene (color sólido: se pinta el hex). */
export function fotoColorVersion(color, nombre) {
  return versionDelColor(color, nombre)?.urlImagen || "";
}

/**
 * Estilo de fondo para pintar un color: su foto si tiene, si no su hex.
 * Acepta el color del catálogo ({ hex, urlImagen }) o los campos sueltos.
 */
export function fondoColor({ hex, urlImagen, imagen } = {}, respaldo = "#FFFFFF") {
  const foto = urlFotoColor(urlImagen || imagen);
  if (foto) {
    return {
      backgroundColor: hex || respaldo,
      backgroundImage: `url("${foto}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  return { background: hex || respaldo };
}
