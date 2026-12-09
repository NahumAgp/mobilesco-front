import { subirImagenModelo } from "../../../modelos/services/modelos.js";
import { subirImagenArchivo } from "../../services/imagenes";

/** Variantes en el formato que espera el paso de imágenes (una por producto a crear). */
export const variantesParaImagenes = (aCrear = []) =>
  aCrear.map(({ key, nombre, categoria, material, color }) => ({
    id: key,
    sku: nombre,
    categoriaNombre: categoria.nombre,
    materialNombre: material.nombre,
    materialId: material.id ?? material.key,
    colorNombre: color.nombre,
    colorId: color.id ?? color.key,
    colorHex: color.hex || ""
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
