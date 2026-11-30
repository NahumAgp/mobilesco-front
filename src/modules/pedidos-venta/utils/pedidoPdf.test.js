import { describe, expect, it, vi } from "vitest";
import { calcularTotales, crearPdfPedido, direccionCliente, fechaLarga, importeConLetra } from "./pedidoPdf";

vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn(async () => null) }));
vi.mock("../../../services/api", () => ({ default: vi.fn() }));

const pedido = {
  id: 1, folio: "1152", clienteId: 3, clienteNombre: "Multiproductos de León", cotizacionId: 9,
  fechaPedido: "2026-11-23", fechaCompromiso: "2026-12-03", total: 57645.58, creadoPor: "María Castillo Pérez",
  detalles: [
    { id: 1, sku: "MM-01", nombre: "Mesa para maestro en formaica azul", cantidadSolicitada: 12, precioUnitario: 1397.71, importe: 16772.56 },
    { id: 2, sku: "MT-02", nombre: "Mesa trapezoidal mod. secundaria en polipropileno vino", cantidadSolicitada: 8, precioUnitario: 892.93, importe: 7143.46 },
    { id: 3, sku: "SP-03", nombre: "Silla mod. profesional en concha vino", cantidadSolicitada: 58, precioUnitario: 444.46, importe: 25778.45 }
  ]
};
const cotizacion = { subtotalVenta: 49694.47, montoDescuento: 0, flete: 0, ivaPorcentaje: 16, montoIva: 7951.12, total: 57645.58 };
const cliente = { razonSocial: "Multiproductos de León", calle: "Justino Fernández", numeroExterior: "118", ciudad: "Pachuca", estado: "Hgo." };

describe("formato PDF de pedido", () => {
  it("escribe importes con letra", () => {
    expect(importeConLetra(57645.58)).toBe("CINCUENTA Y SIETE MIL SEISCIENTOS CUARENTA Y CINCO PESOS 58/100 M.N.");
    expect(importeConLetra(1000000)).toBe("UN MILLÓN DE PESOS 00/100 M.N.");
    expect(importeConLetra(121100.5)).toBe("CIENTO VEINTIÚN MIL CIEN PESOS 50/100 M.N.");
  });

  it("formatea fechas sin desfase de zona horaria", () => {
    expect(fechaLarga("2026-11-23")).toBe("23 de noviembre de 2026");
    expect(fechaLarga("2026-12-03", true)).toBe("jueves, 3 de diciembre de 2026");
  });

  it("toma totales de la cotización o los deriva de las partidas", () => {
    expect(calcularTotales(pedido, cotizacion)).toMatchObject({ subtotal: 49694.47, iva: 7951.12, total: 57645.58, ivaPorcentaje: 16 });
    expect(calcularTotales(pedido, null)).toMatchObject({ subtotal: 49694.47, iva: 7951.11, ivaPorcentaje: 16 });
  });

  it("arma la dirección del cliente", () => {
    expect(direccionCliente(cliente)).toBe("Justino Fernández NO. 118");
  });

  it("genera el PDF con los datos del pedido", async () => {
    const blob = await crearPdfPedido(pedido, { anticipo: 30000, datos: { cotizacion, cliente, config: null } });
    expect(blob.size).toBeGreaterThan(1000);
  });
});
