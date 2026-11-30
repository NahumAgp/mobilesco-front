import { describe, expect, it } from "vitest";

import { cantidadEnConsumo, folioFactura, metodoPagoSugerido, resumenConciliacion } from "./cfdi";

describe("utilidades CFDI", () => {
  it("convierte cajas a piezas con el factor de la presentación", () => {
    expect(cantidadEnConsumo(5, 100)).toBe(500);
    expect(cantidadEnConsumo("2.5", "4")).toBe(10);
    expect(cantidadEnConsumo(5, 0)).toBeNull();
    expect(cantidadEnConsumo(5, "abc")).toBeNull();
  });

  it("sugiere el método de pago desde el CFDI", () => {
    expect(metodoPagoSugerido({ metodoPago: "PPD", formaPago: "99" })).toBe("CREDITO");
    expect(metodoPagoSugerido({ metodoPago: "PUE", formaPago: "01" })).toBe("EFECTIVO");
    expect(metodoPagoSugerido({ metodoPago: "PUE", formaPago: "03" })).toBe("TRANSFERENCIA");
  });

  it("arma el folio con serie o, si no hay, con el inicio del UUID", () => {
    expect(folioFactura({ serie: "A", folio: "12" })).toBe("A12");
    expect(folioFactura({ uuid: "ABCDEF12-0000" })).toBe("ABCDEF12");
  });

  it("cuenta conceptos resueltos", () => {
    const r = resumenConciliacion([
      { estadoConciliacion: "CONFIRMADO" },
      { estadoConciliacion: "IGNORADO" },
      { estadoConciliacion: "SUGERIDO" }
    ]);
    expect(r).toMatchObject({ resueltos: 2, total: 3, SUGERIDO: 1 });
  });
});
