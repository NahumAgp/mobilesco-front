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
  subirFotoMaterialColor,
  quitarFotoMaterialColor,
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
    subirFotoMaterialColor,
    quitarFotoMaterialColor,
  };
}

export const colorGateway = createHttpColorGateway();
