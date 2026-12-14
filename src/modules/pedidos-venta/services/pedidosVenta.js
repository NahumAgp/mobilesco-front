import request from "../../../services/api";
import { API_PATHS } from "../../../config/apiPaths";

const query = (params = {}) => {
  const values = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") values.set(key, String(value));
  });
  const text = values.toString();
  return text ? `?${text}` : "";
};

export const listarPedidosVenta = (params = {}) => request(`${API_PATHS.PEDIDOS_VENTA}${query(params)}`);
export const obtenerPedidoVenta = (id) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}`);
export const crearPedidoDesdeCotizacion = (cotizacionId, data = {}) => request(`${API_PATHS.PEDIDOS_VENTA}/desde-cotizacion/${cotizacionId}`, { method: "POST", body: JSON.stringify(data) });
export const crearPedidoDesdeCatalogo = (cotizacion) => request(`${API_PATHS.PEDIDOS_VENTA}/desde-catalogo`, { method: "POST", body: JSON.stringify(cotizacion) });
export const confirmarPedidoVenta = (id) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}/confirmar`, { method: "PATCH" });
export const cancelarPedidoVenta = (id) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}/cancelar`, { method: "PATCH" });
export const listarEntregasVenta = (id) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}/entregas`);
export const registrarEntregaVenta = (id, data) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}/entregas`, { method: "POST", body: JSON.stringify(data) });

export const obtenerResumenVentas = (params = {}) => request(`${API_PATHS.CUENTAS_POR_COBRAR}/resumen${query(params)}`);
export const obtenerCuentaVenta = (id) => request(`${API_PATHS.CUENTAS_POR_COBRAR}/${id}`);
export const registrarPagoVenta = (id, data) => request(`${API_PATHS.CUENTAS_POR_COBRAR}/${id}/pagos`, { method: "POST", body: JSON.stringify(data) });
export const anularPagoVenta = (id, pagoId, motivo) => request(`${API_PATHS.CUENTAS_POR_COBRAR}/${id}/pagos/${pagoId}/anular`, { method: "PATCH", body: JSON.stringify({ motivo }) });
export const cambiarFechaLimitePago = (id, fechaLimitePago) => request(`${API_PATHS.CUENTAS_POR_COBRAR}/${id}/fecha-limite`, { method: "PATCH", body: JSON.stringify({ fechaLimitePago }) });

/* Empalme con las hojas membretadas ya foliadas. */
export const obtenerFoliosHoja = (id) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}/folios-hoja`);
export const registrarFolioHoja = (id, tipo, folio) => request(`${API_PATHS.PEDIDOS_VENTA}/${id}/folios-hoja`, { method: "POST", body: JSON.stringify({ tipo, folio }) });
