import { API_BASE_URL } from "../config/apiConfig.js";

/** URL completa de la foto de un color ("/uploads/colores/..." → servidor del API). */
export function urlFotoColor(ruta) {
  if (!ruta || typeof ruta !== "string") return "";
  if (/^(https?:|blob:|data:)/i.test(ruta)) return ruta;
  return `${API_BASE_URL}${ruta.startsWith("/") ? "" : "/"}${ruta}`;
}

/**
 * Foto de un color en un material: la que se subió para ese material (BLANCO en formaica…),
 * si no la general del color, si no "" (se pinta el hex).
 */
export function fotoColorEnMaterial(color, materialId) {
  if (!color) return "";
  const porMaterial = (color.imagenesPorMaterial || []).find(
    (foto) => materialId != null && String(foto.materialId) === String(materialId)
  );
  return porMaterial?.urlImagen || color.urlImagen || "";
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
