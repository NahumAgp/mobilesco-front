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
 * Materiales del color que se ven en pantalla, con los cambios pendientes aplicados:
 * - guardados: [{ materialId, materialNombre, urlImagen }] (lo que ya tiene el color)
 * - agregados: [materialId] nuevos (sólidos salvo que tengan foto nueva)
 * - fotos: { materialId: File } fotos nuevas; sinFoto: [materialId] fotos a quitar
 * - quitados: [materialId] materiales a quitar
 * - materiales: catálogo para los nombres; previas: { materialId: url } de las fotos nuevas
 */
export function filasMaterialesColor({
  guardados = [], agregados = [], fotos = {}, sinFoto = [], quitados = [], materiales = [], previas = {},
}) {
  const nombreDe = (id) => materiales.find((item) => String(item.id) === String(id))?.nombre || "";
  const filas = new Map();
  guardados.forEach((item) => filas.set(String(item.materialId), {
    materialId: String(item.materialId),
    nombre: item.materialNombre || nombreDe(item.materialId),
    url: urlFotoColor(item.urlImagen),
    nuevo: false,
  }));
  agregados.forEach((id) => {
    if (!filas.has(String(id))) filas.set(String(id), { materialId: String(id), nombre: nombreDe(id), url: "", nuevo: true });
  });
  quitados.forEach((id) => filas.delete(String(id)));
  return [...filas.values()]
    .map((fila) => {
      if (fotos[fila.materialId]) return { ...fila, url: previas[fila.materialId] || "", fotoNueva: true };
      if (sinFoto.includes(fila.materialId)) return { ...fila, url: "", fotoQuitada: true };
      return fila;
    })
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es", { sensitivity: "base" }));
}
