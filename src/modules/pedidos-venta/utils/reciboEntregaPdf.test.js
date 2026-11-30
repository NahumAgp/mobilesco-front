import { describe, expect, it, vi } from "vitest";
import { crearPdfReciboEntrega, hojasRecibo, partidasRecibo } from "./reciboEntregaPdf";

vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn(async () => null) }));
vi.mock("../../../services/api", () => ({ default: vi.fn() }));

const pedido = {
  id: 1, folio: "PV-1158", clienteNombre: "Escuela Secundaria 5",
  detalles: [
    { id: 1, sku: "MM-01", nombre: "Mesa para maestro en formaica azul", cantidadSolicitada: 12, cantidadEntregada: 4 },
    { id: 2, sku: "SP-03", nombre: "Silla mod. profesional en concha vino", cantidadSolicitada: 58, cantidadEntregada: 58 }
  ]
};
const datos = { cliente: { razonSocial: "Escuela Secundaria 5", calle: "Reforma", numeroExterior: "10", ciudad: "Pachuca", estado: "Hgo." }, config: null };

describe("recibo de entrega", () => {
  it("propone lo pendiente de entregar y omite partidas en cero", () => {
    expect(partidasRecibo(pedido)).toEqual([{ cantidad: 8, descripcion: "MESA PARA MAESTRO EN FORMAICA AZUL" }]);
  });

  it("respeta las cantidades capturadas", () => {
    expect(partidasRecibo(pedido, { 1: "3", 2: "5" }).map((p) => p.cantidad)).toEqual([3, 5]);
  });

  it("reparte en hojas de siete renglones", () => {
    const muchas = Array.from({ length: 15 }, (_, i) => ({ cantidad: 1, descripcion: `P${i}` }));
    expect(hojasRecibo(muchas).map((h) => h.length)).toEqual([7, 7, 1]);
  });

  it("imprime original y copia en una sola hoja", async () => {
    const blob = await crearPdfReciboEntrega(pedido, { datos, factura: "A-77", fecha: "2026-11-29", entrego: "Juan Pérez" });
    const texto = await blob.text();
    expect((texto.match(/\/Type \/Page\b/g) || []).length).toBe(1);
    expect(texto).toContain("ORIGINAL");
    expect(texto).toContain("COPIA");
  });
});
