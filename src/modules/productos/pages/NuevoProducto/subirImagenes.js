import { subirImagenModelo } from "../../../modelos/services/modelos.js";
import { subirImagenArchivo } from "../../services/imagenes";
import { fotoColorEnMaterial } from "../../../../utils/fondoColor.js";
import { colorGateway } from "../../../colores/services/colorGateway.js";
import { claveFotoColorMaterial } from "./nuevoProducto.js";

/** Foto del color en el material: la recién elegida (aún sin subir) o la guardada en el color. */
// Foto del color en el material: la nueva de ese material, la guardada de ese material o la
// general (nueva o guardada); "" si no tiene (se pinta el hex).
export const fotoDeCombinacion = (color, material, previas = {}) => {
  const porMaterial = (color?.imagenesPorMaterial || [])
    .find((foto) => material?.id != null && String(foto.materialId) === String(material.id));
  return previas[claveFotoColorMaterial(color, material)]
    || porMaterial?.urlImagen
    || previas[`${color?.key}|general`]
    || fotoColorEnMaterial(color, null);
};

/** Variantes en el formato que espera el paso de imágenes (una por producto a crear). */
export const variantesParaImagenes = (aCrear = [], previas = {}) =>
  aCrear.map(({ key, nombre, categoria, material, colorMaterial, color }) => ({
    id: key,
    sku: nombre,
    categoriaNombre: categoria.nombre,
    materialNombre: material.nombre,
    materialId: material.id ?? material.key,
    colorNombre: color.nombre,
    colorId: color.id ?? color.key,
    colorHex: color.hex || "",
    colorImagen: fotoDeCombinacion(color, colorMaterial || material, previas)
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
 * Sube las fotos de color por material elegidas en el asistente ({ "colorKey|materialKey": File }).
 * Va después de crear los productos porque el color o el material pueden ser nuevos: sus ids
 * salen de los productos creados. Una foto que falle no detiene las demás.
 */
export async function subirFotosColorMaterial({ fotos = {}, combinaciones = [], productos = [], colores = [], materiales = [] }) {
  const porRef = new Map(productos.map(({ clientRef, producto }) => [String(clientRef), producto]));
  const creados = combinaciones.filter((item) => porRef.has(String(item.key)));
  let fallidas = 0;
  for (const [clave, archivo] of Object.entries(fotos)) {
    if (!(archivo instanceof File)) continue;
    const [colorKey, materialKey] = clave.split("|");
    // El id del color: del catálogo o, si era nuevo, de cualquier producto creado con él.
    const conColor = creados.find((item) => item.color.key === colorKey);
    const idColor = colores.find((item) => item.key === colorKey)?.id
      ?? (conColor ? porRef.get(String(conColor.key))?.colorId : undefined);
    if (materialKey === "general") {
      if (!idColor) continue;
      try {
        await colorGateway.subirFotoColor(Number(idColor), archivo);
      } catch (error) {
        console.error("No se pudo subir la foto general del color:", error);
        fallidas += 1;
      }
      continue;
    }
    // La foto es de una versión (color + material); si un producto creado la usa, de ahí salen
    // los ids de lo que era borrador. Si no, del catálogo (foto de una versión sin producto).
    const combinacion = creados.find((item) => claveFotoColorMaterial(item.color, item.colorMaterial || item.material) === clave);
    const creado = combinacion ? porRef.get(String(combinacion.key)) : null;
    const esDelProducto = combinacion && (combinacion.colorMaterial || combinacion.material).key === combinacion.material.key;
    const colorId = combinacion?.color?.id ?? creado?.colorId ?? idColor;
    const materialId = (combinacion?.colorMaterial || combinacion?.material)?.id
      ?? (creado ? (esDelProducto ? creado.materialId : creado.colorMaterialId) : undefined)
      ?? materiales.find((item) => item.key === materialKey)?.id;
    if (!colorId || !materialId) continue;
    try {
      await colorGateway.subirFotoMaterialColor(Number(colorId), Number(materialId), archivo);
    } catch (error) {
      console.error("No se pudo subir la foto del color en el material:", error);
      fallidas += 1;
    }
  }
  return fallidas;
}
