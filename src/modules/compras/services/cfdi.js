import request from "../../../services/api";
import { API_PATHS } from "../../../config/apiPaths";

const BASE = API_PATHS.CFDI;

function query(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const texto = search.toString();
  return texto ? `?${texto}` : "";
}

const json = (method, body) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export function importarFacturasXml(archivos) {
  const formData = new FormData();
  Array.from(archivos).forEach((archivo) => formData.append("archivos", archivo));
  return request(`${BASE}/facturas/importar`, { method: "POST", body: formData });
}

export const obtenerFacturasCfdi = (params = {}) => request(`${BASE}/facturas${query(params)}`);
export const obtenerFacturaCfdi = (id) => request(`${BASE}/facturas/${id}`);
export const obtenerFacturasDeCompra = (compraId) => request(`${BASE}/facturas/compra/${compraId}`);
export const descargarXmlFactura = (id) => request(`${BASE}/facturas/${id}/xml`, { responseType: "blob" });

export const asignarProveedorFactura = (id, proveedorId) =>
  request(`${BASE}/facturas/${id}/proveedor`, json("PUT", { proveedorId }));

export const sugerirConceptosFactura = (id, compraId = null) =>
  request(`${BASE}/facturas/${id}/sugerencias`, json("POST", { compraId }));

export const conciliarConceptoFactura = (id, conceptoId, datos) =>
  request(`${BASE}/facturas/${id}/conceptos/${conceptoId}`, json("PUT", datos));

export const generarCompraDesdeFactura = (id, datos) =>
  request(`${BASE}/facturas/${id}/generar-compra`, json("POST", datos));

export const vincularFacturaACompra = (id, compraId) =>
  request(`${BASE}/facturas/${id}/vincular-compra`, json("POST", { compraId }));

export const registrarEstadoSatFactura = (id, estado, motivo) =>
  request(`${BASE}/facturas/${id}/estado-sat`, json("POST", { estado, motivo }));

export const obtenerEquivalencias = (params = {}) => request(`${BASE}/equivalencias${query(params)}`);

export const desactivarEquivalencia = (id) =>
  request(`${BASE}/equivalencias/${id}/desactivar`, { method: "PATCH" });
