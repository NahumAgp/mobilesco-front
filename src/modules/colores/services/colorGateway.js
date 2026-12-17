import {
  obtenerColores,
  obtenerColorPorId,
  obtenerCodigoSugerido,
  crearColor,
  actualizarColor,
  activarColor,
  desactivarColor,
  eliminarColor,
  subirFotoColor,
  quitarFotoColor,
  agregarColorAMaterial,
  subirFotoColorMaterial,
  quitarFotoColorMaterial,
  quitarColorDeMaterial,
} from "./color.js";

export function createHttpColorGateway() {
  return {
    obtenerColores,
    obtenerColorPorId,
    obtenerCodigoSugerido,
    crearColor,
    actualizarColor,
    activarColor,
    desactivarColor,
    eliminarColor,
    subirFotoColor,
    quitarFotoColor,
    agregarColorAMaterial,
    subirFotoColorMaterial,
    quitarFotoColorMaterial,
    quitarColorDeMaterial,
  };
}

export const colorGateway = createHttpColorGateway();
