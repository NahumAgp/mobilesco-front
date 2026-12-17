import { API_BASE_URL } from "../config/apiConfig.js";

/** URL completa de la foto de un color ("/uploads/colores/..." → servidor del API). */
export function urlFotoColor(ruta) {
  if (!ruta || typeof ruta !== "string") return "";
  if (/^(https?:|blob:|data:)/i.test(ruta)) return ruta;
  return `${API_BASE_URL}${ruta.startsWith("/") ? "" : "/"}${ruta}`;
}

/** El color en ese material ({ materialId, materialNombre, urlImagen }), o undefined si no pertenece. */
export function colorEnMaterial(color, materialId) {
  if (!color || materialId === undefined || materialId === null || materialId === "") return undefined;
  return (color.materiales || []).find((item) => String(item.materialId) === String(materialId));
}

/** ¿El color pertenece al material? */
export const perteneceAMaterial = (color, materialId) => Boolean(colorEnMaterial(color, materialId));

/** Foto del color en ese material; "" si no tiene (color sólido: se pinta el hex). */
export function fotoColorEnMaterial(color, materialId) {
  return colorEnMaterial(color, materialId)?.urlImagen || "";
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
