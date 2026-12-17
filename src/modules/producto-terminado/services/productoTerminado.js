import request from "../../../services/api";
import { API_PATHS } from "../../../config/apiPaths";

const conQuery = (ruta, params = {}) => {
  const values = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") values.set(key, String(value));
  });
  const query = values.toString();
  return `${ruta}${query ? `?${query}` : ""}`;
};

/** Producto terminado por dueño (cliente, pedido y orden) y lo libre. */
export const listarProductoTerminado = (params = {}) => request(conQuery(API_PATHS.INVENTARIO_PRODUCTOS_TERMINADOS, params));

export const listarMovimientosProductoTerminado = (productoId, color) =>
  request(conQuery(`${API_PATHS.INVENTARIO_PRODUCTOS_TERMINADOS}/movimientos`, { productoId, color }));

/** Conteo inicial o corrección de piezas libres, con motivo. */
export const ajustarProductoTerminado = (ajuste) =>
  request(`${API_PATHS.INVENTARIO_PRODUCTOS_TERMINADOS}/ajustes`, { method: "POST", body: JSON.stringify(ajuste) });
