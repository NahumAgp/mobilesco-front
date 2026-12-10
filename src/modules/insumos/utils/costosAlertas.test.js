import { describe, expect, it } from "vitest";
import { describirOrigenCosto, evaluarAlertasCosto } from "./costosAlertas.js";

describe("costo de cotización calculado", () => {
  const ahora = new Date("2026-12-07T12:00:00");

  it("explica si el costo sale del promedio o de la última compra", () => {
    expect(describirOrigenCosto({
      costoCotizacion: 85, origenCostoCotizacion: "COMPRAS", costoPromedioCompras: 85, costoUltimaCompra: 80
    })).toContain("Promedio ponderado");
    expect(describirOrigenCosto({
      costoCotizacion: 130, origenCostoCotizacion: "COMPRAS", costoPromedioCompras: 103, costoUltimaCompra: 130
    })).toContain("Última compra");
  });

  it("distingue el costo inicial, los conjuntos y los insumos sin costo", () => {
    expect(describirOrigenCosto({ costoCotizacion: 50, origenCostoCotizacion: "INICIAL" })).toContain("Costo inicial");
    expect(describirOrigenCosto({ costoCotizacion: 50, origenCostoCotizacion: "DESPIECE" })).toContain("despiece");
    expect(describirOrigenCosto({ costoCotizacion: null })).toContain("primera compra");
  });

  it("avisa cuando la última compra tiene más de 90 días, sin bloquear", () => {
    expect(evaluarAlertasCosto({
      costoCotizacion: 85, origenCostoCotizacion: "COMPRAS", fechaCostoCotizacion: "2026-08-01T12:00:00"
    }, ahora)).toEqual(["Última compra hace más de 90 días"]);
    expect(evaluarAlertasCosto({
      costoCotizacion: 85, origenCostoCotizacion: "COMPRAS", fechaCostoCotizacion: "2026-11-20T12:00:00"
    }, ahora)).toEqual([]);
  });

  it("trata el costo capturado como última compra, sin marcarlo como insumo sin compras", () => {
    const manual = { costoCotizacion: 90, origenCostoCotizacion: "MANUAL", fechaCostoCotizacion: "2026-11-20T12:00:00" };
    expect(describirOrigenCosto(manual)).toContain("próxima compra");
    expect(evaluarAlertasCosto(manual, ahora)).toEqual([]);
  });

  it("marca los insumos sin costo y los que aún no tienen compras", () => {
    expect(evaluarAlertasCosto({ costoCotizacion: 0 }, ahora)).toEqual(["Sin costo de cotización"]);
    expect(evaluarAlertasCosto({ costoCotizacion: 40, origenCostoCotizacion: "INICIAL" }, ahora))
      .toEqual(["Sin compras registradas"]);
  });
});
