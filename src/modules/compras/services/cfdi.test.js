import { beforeEach, describe, expect, it, vi } from "vitest";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("../../../services/api", () => ({ default: request }));

import {
  conciliarConceptoFactura,
  generarCompraDesdeFactura,
  importarFacturasXml,
  obtenerFacturasCfdi,
  vincularFacturaACompra
} from "./cfdi";

describe("servicio de facturas CFDI", () => {
  beforeEach(() => request.mockReset());

  it("envía varios XML en un solo multipart", async () => {
    request.mockResolvedValue([]);
    const a = new File(["<a/>"], "a.xml", { type: "text/xml" });
    const b = new File(["<b/>"], "b.xml", { type: "text/xml" });
    await importarFacturasXml([a, b]);
    const [url, opciones] = request.mock.calls[0];
    expect(url).toBe("/api/v1/cfdi/facturas/importar");
    expect(opciones.method).toBe("POST");
    expect(opciones.body.getAll("archivos")).toHaveLength(2);
  });

  it("omite filtros vacíos al buscar", async () => {
    request.mockResolvedValue({ content: [] });
    await obtenerFacturasCfdi({ page: 0, size: 20, busqueda: "", estado: "CONCILIADA" });
    expect(request).toHaveBeenCalledWith("/api/v1/cfdi/facturas?page=0&size=20&estado=CONCILIADA");
  });

  it("concilia un concepto con insumo, presentación y factor", async () => {
    request.mockResolvedValue({});
    const datos = { accion: "CONFIRMAR", insumoId: 3, unidadCompraId: 9, factorConversion: 100, guardarEquivalencia: true };
    await conciliarConceptoFactura(7, 11, datos);
    expect(request).toHaveBeenCalledWith("/api/v1/cfdi/facturas/7/conceptos/11", { method: "PUT", body: JSON.stringify(datos) });
  });

  it("genera compra directa o vincula con una existente", async () => {
    request.mockResolvedValue({});
    await generarCompraDesdeFactura(7, { metodoPago: "CREDITO", observaciones: "" });
    await vincularFacturaACompra(7, 40);
    expect(request).toHaveBeenNthCalledWith(1, "/api/v1/cfdi/facturas/7/generar-compra", {
      method: "POST", body: JSON.stringify({ metodoPago: "CREDITO", observaciones: "" })
    });
    expect(request).toHaveBeenNthCalledWith(2, "/api/v1/cfdi/facturas/7/vincular-compra", {
      method: "POST", body: JSON.stringify({ compraId: 40 })
    });
  });
});
