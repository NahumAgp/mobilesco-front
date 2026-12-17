import { claveVersion, urlFotoColor } from "../../../utils/fondoColor.js";

export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FOTO_BYTES = 20 * 1024 * 1024;

/** Mensaje de error para un archivo que no sirve como foto de color, o "" si sirve. */
export function validarFoto(archivo) {
  if (!TIPOS_FOTO.includes(archivo?.type)) return "Sube una foto JPG, PNG o WEBP.";
  if (archivo.size > MAX_FOTO_BYTES) return "La foto pesa más de 20 MB.";
  return "";
}

/**
 * Versiones del color que se ven en pantalla: guardadas menos las quitadas (por id), más las
 * nuevas ({ nombre: File }); una nueva con el mismo nombre reemplaza a la guardada. Por nombre.
 */
export function filasVersiones({ guardadas = [], nuevas = {}, quitadas = [], previas = {} }) {
  const porNombre = new Map();
  guardadas
    .filter((version) => !quitadas.includes(String(version.id)))
    .forEach((version) => porNombre.set(claveVersion(version.nombre), {
      clave: claveVersion(version.nombre),
      versionId: String(version.id),
      nombre: version.nombre,
      url: urlFotoColor(version.urlImagen),
      pendiente: false,
    }));
  Object.keys(nuevas).forEach((nombre) => {
    const clave = claveVersion(nombre);
    const guardada = porNombre.get(clave);
    porNombre.set(clave, {
      clave,
      versionId: guardada?.versionId || "",
      nombre: guardada?.nombre || nombre,
      nombreNuevo: nombre,
      url: previas[nombre] || "",
      pendiente: true,
    });
  });
  return [...porNombre.values()].sort((a, b) =>
    String(a.nombre).localeCompare(String(b.nombre), "es", { sensitivity: "base" }));
}
