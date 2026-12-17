import { subirImagenModelo } from "../../../modelos/services/modelos.js";
import { subirImagenArchivo } from "../../services/imagenes";
import { claveVersion } from "../../../../utils/fondoColor.js";
import { colorGateway } from "../../../colores/services/colorGateway.js";

/** Nombre de versión limpio (sin espacios de más); conserva mayúsculas como se escribió. */
export const limpiarNombreVersion = (nombre) => String(nombre ?? "").trim().replace(/\s+/g, " ");

/** Clave de una foto nueva de versión: "colorKey|Nombre". */
export const claveFotoVersion = (color, nombre) => `${color?.key}|${limpiarNombreVersion(nombre)}`;

/**
 * Versiones del color ({ nombre, url, nueva }): las del catálogo y las nuevas elegidas en el
 * asistente (`previas`: { "colorKey|Nombre": url }); una nueva con el mismo nombre reemplaza la foto.
 */
export function versionesDeColor(color, previas = {}) {
  const porNombre = new Map();
  (color?.versiones || []).forEach((version) => porNombre.set(claveVersion(version.nombre), {
    nombre: version.nombre,
    url: version.urlImagen || "",
    nueva: false,
  }));
  const prefijo = `${color?.key}|`;
  Object.entries(previas).forEach(([clave, url]) => {
    if (!color || !clave.startsWith(prefijo)) return;
    const nombre = clave.slice(prefijo.length);
    const anterior = porNombre.get(claveVersion(nombre));
    porNombre.set(claveVersion(nombre), { nombre: anterior?.nombre || nombre, url, nueva: true });
  });
  return [...porNombre.values()].sort((x, y) => x.nombre.localeCompare(y.nombre, "es", { sensitivity: "base" }));
}

/** Foto del color en su versión (nueva o guardada); "" sin versión: color sólido (hex). */
export const fotoDeVersion = (color, nombre, previas = {}) => {
  const buscado = claveVersion(nombre);
  if (!buscado) return "";
  return versionesDeColor(color, previas).find((version) => claveVersion(version.nombre) === buscado)?.url || "";
};

/** Variantes en el formato que espera el paso de imágenes (una por producto a crear). */
export const variantesParaImagenes = (aCrear = [], previas = {}) =>
  aCrear.map(({ key, nombre, categoria, material, colorVersion, color }) => ({
    id: key,
    sku: nombre,
    categoriaNombre: categoria.nombre,
    materialNombre: material.nombre,
    materialId: material.id ?? material.key,
    colorNombre: color.nombre,
    colorId: color.id ?? color.key,
    colorHex: color.hex || "",
    colorImagen: fotoDeVersion(color, colorVersion, previas)
  }));

export const contarImagenes = (imagenes = {}, claves = []) =>
  claves.reduce((total, clave) => total + (imagenes.variantes?.[clave]?.length || 0), 0) + (imagenes.modelo ? 1 : 0);

/** El archivo de la portada: el que se cargó directo o el de la imagen de variante que se eligió. */
const archivoPortada = (imagenes) => {
  const portada = imagenes?.modelo;
  if (!portada) return null;
  if (portada.file instanceof File) return portada.file;
  if (portada.origen === "variante") {
    const origen = (imagenes.variantes?.[String(portada.varianteId)] || [])
      .find((imagen) => String(imagen.id) === String(portada.imagenId));
    return origen?.file instanceof File ? origen.file : null;
  }
  return null;
};

/**
 * Sube las imágenes después de crear los productos. Los productos ya quedaron guardados,
 * así que una imagen que falle no detiene las demás: se cuentan para avisar.
 */
export async function subirImagenesCreadas({ imagenes, modeloId, productos = [] }) {
  let fallidas = 0;
  const archivo = archivoPortada(imagenes);
  if (archivo && modeloId) {
    try {
      await subirImagenModelo(Number(modeloId), archivo);
    } catch (error) {
      console.error("No se pudo subir la portada del modelo:", error);
      fallidas += 1;
    }
  }

  for (const { clientRef, producto } of productos) {
    const lista = imagenes?.variantes?.[String(clientRef)] || [];
    for (let indice = 0; indice < lista.length; indice += 1) {
      const imagen = lista[indice];
      if (!(imagen?.file instanceof File) || !producto?.id) continue;
      try {
        await subirImagenArchivo({
          archivo: imagen.file,
          productoId: producto.id,
          esPrincipal: Boolean(imagen.principal),
          orden: indice + 1,
          altTexto: imagen.nombre || `Imagen ${indice + 1}`
        });
      } catch (error) {
        console.error("No se pudo subir una imagen del producto:", error);
        fallidas += 1;
      }
    }
  }
  return fallidas;
}

/**
 * Sube las fotos nuevas de versiones del color ({ "colorKey|Nombre": File }). Va después de crear
 * los productos porque el color puede ser nuevo: su id sale de un producto creado con él.
 * Una foto que falle no detiene las demás.
 */
export async function subirFotosVersiones({ fotos = {}, combinaciones = [], productos = [], colores = [] }) {
  const porRef = new Map(productos.map(({ clientRef, producto }) => [String(clientRef), producto]));
  const creados = combinaciones.filter((item) => porRef.has(String(item.key)));
  let fallidas = 0;
  for (const [clave, archivo] of Object.entries(fotos)) {
    if (!(archivo instanceof File)) continue;
    const separador = clave.indexOf("|");
    const colorKey = clave.slice(0, separador);
    const nombre = clave.slice(separador + 1);
    const conColor = creados.find((item) => item.color.key === colorKey);
    const colorId = colores.find((item) => item.key === colorKey)?.id
      ?? (conColor ? porRef.get(String(conColor.key))?.colorId : undefined);
    if (!colorId || !nombre) continue;
    try {
      await colorGateway.subirVersionColor(Number(colorId), nombre, archivo);
    } catch (error) {
      console.error("No se pudo subir la foto de la versión del color:", error);
      fallidas += 1;
    }
  }
  return fallidas;
}
