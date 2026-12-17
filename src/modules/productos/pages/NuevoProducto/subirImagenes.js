import { subirImagenModelo } from "../../../modelos/services/modelos.js";
import { subirImagenArchivo } from "../../services/imagenes";
import { fotoColorEnMaterial } from "../../../../utils/fondoColor.js";
import { colorGateway } from "../../../colores/services/colorGateway.js";

/** Clave de la foto nueva de un color en un material: "colorKey|materialKey". */
export const claveFotoColorMaterial = (color, material) => `${color?.key}|${material?.key}`;

/**
 * Foto del color en el material: la nueva elegida en el asistente o la guardada en el catálogo;
 * "" si no tiene (color sólido: se pinta el hex).
 */
export const fotoDeCombinacion = (color, material, previas = {}) =>
  previas[claveFotoColorMaterial(color, material)] || fotoColorEnMaterial(color, material?.id);

/** Variantes en el formato que espera el paso de imágenes (una por producto a crear). */
export const variantesParaImagenes = (aCrear = [], previas = {}) =>
  aCrear.map(({ key, nombre, categoria, material, color }) => ({
    id: key,
    sku: nombre,
    categoriaNombre: categoria.nombre,
    materialNombre: material.nombre,
    materialId: material.id ?? material.key,
    colorNombre: color.nombre,
    colorId: color.id ?? color.key,
    colorHex: color.hex || "",
    colorImagen: fotoDeCombinacion(color, material, previas)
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
 * Sube las fotos nuevas de colores por material ({ "colorKey|materialKey": File }). Va después de
 * crear los productos porque el color o el material pueden ser nuevos: sus ids salen de un producto
 * creado con ellos. Una foto que falle no detiene las demás.
 */
export async function subirFotosColorMaterial({ fotos = {}, combinaciones = [], productos = [], colores = [], materiales = [] }) {
  const porRef = new Map(productos.map(({ clientRef, producto }) => [String(clientRef), producto]));
  const creados = combinaciones.filter((item) => porRef.has(String(item.key)));
  let fallidas = 0;
  for (const [clave, archivo] of Object.entries(fotos)) {
    if (!(archivo instanceof File)) continue;
    const [colorKey, materialKey] = clave.split("|");
    const conColor = creados.find((item) => item.color.key === colorKey);
    const conMaterial = creados.find((item) => item.material.key === materialKey);
    const colorId = colores.find((item) => item.key === colorKey)?.id
      ?? (conColor ? porRef.get(String(conColor.key))?.colorId : undefined);
    const materialId = materiales.find((item) => item.key === materialKey)?.id
      ?? (conMaterial ? porRef.get(String(conMaterial.key))?.materialId : undefined);
    if (!colorId || !materialId) continue;
    try {
      await colorGateway.subirFotoColorMaterial(Number(colorId), Number(materialId), archivo);
    } catch (error) {
      console.error("No se pudo subir la foto del color en el material:", error);
      fallidas += 1;
    }
  }
  return fallidas;
}
