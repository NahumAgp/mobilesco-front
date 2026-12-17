import { urlFotoColor } from "../../../utils/fondoColor.js";

export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FOTO_BYTES = 20 * 1024 * 1024;

/** Mensaje de error para un archivo que no sirve como foto de color, o "" si sirve. */
export function validarFoto(archivo) {
  if (!TIPOS_FOTO.includes(archivo?.type)) return "Sube una foto JPG, PNG o WEBP.";
  if (archivo.size > MAX_FOTO_BYTES) return "La foto pesa más de 20 MB.";
  return "";
}

/**
 * Fotos por material que se ven en pantalla: guardadas menos las quitadas, más las nuevas
 * (una nueva reemplaza a la guardada del mismo material). Ordenadas por nombre de material.
 */
export function filasFotosMaterial({ guardadas = [], nuevas = {}, quitadas = [], materiales = [], previas = {} }) {
  const porId = new Map();
  guardadas
    .filter((foto) => !quitadas.includes(String(foto.materialId)))
    .forEach((foto) => porId.set(String(foto.materialId), {
      materialId: String(foto.materialId),
      nombre: foto.materialNombre,
      url: urlFotoColor(foto.urlImagen),
      pendiente: false,
    }));
  Object.keys(nuevas).forEach((id) => {
    const material = materiales.find((m) => String(m.id) === id);
    porId.set(id, {
      materialId: id,
      nombre: material?.nombre || porId.get(id)?.nombre || `Material ${id}`,
      url: previas[id] || "",
      pendiente: true,
    });
  });
  return [...porId.values()].sort((a, b) =>
    String(a.nombre).localeCompare(String(b.nombre), "es", { sensitivity: "base" }));
}
