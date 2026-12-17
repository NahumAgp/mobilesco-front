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
  subirVersionColor,
  quitarVersionColor,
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
    subirVersionColor,
    quitarVersionColor,
  };
}

export const colorGateway = createHttpColorGateway();
