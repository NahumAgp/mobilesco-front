import { describe, expect, it } from "vitest";
import {
  REJILLA_ORDEN, REJILLA_PEDIDO, REJILLA_RECIBO, camposOrden, camposPedido, camposRecibo, fechaCortaMx, htmlHojas, membretePedido, sumarDias
} from "./formatosMembretados.js";
import { datosRecibo, folioSugerido, formularioInicial } from "./datosFormatos.js";

const cerca = (caja, esperado) => Object.entries(esperado).forEach(([k, v]) => expect(caja[k]).toBeCloseTo(v, 1));

// Bordes medidos del PDF que genera Excel con las hojas PEDIDO, PROCESO y FOR-SAL.
describe("rejillas medidas del Excel de formatos", () => {
  it("PEDIDO", () => {
    cerca(REJILLA_PEDIDO.celda("B12"), { x: 35.24, y: 65.54, w: 112.87, h: 5.76 });
    cerca(REJILLA_PEDIDO.celda("D17:E17"), { x: 162.26, y: 92.98, w: 46.03 });
    cerca(REJILLA_PEDIDO.celda("E49"), { x: 182.2, y: 237.91 });
  });
  it("PROCESO", () => {
    cerca(REJILLA_ORDEN.celda("C18"), { x: 54.74, y: 40.06, w: 107.63 });
    cerca(REJILLA_ORDEN.celda("B22"), { x: 6.13, y: 69.27, h: 9.66 });
    cerca(REJILLA_ORDEN.celda("E48"), { y: 243.5, h: 4.91 });
  });
  it("FOR-SAL", () => {
    cerca(REJILLA_RECIBO.celda("D12"), { x: 63.01, y: 108.58 });
    cerca(REJILLA_RECIBO.celda("B2"), { x: 17.83, y: 59.21 });
  });
  it("rechaza celdas fuera del área de impresión", () => {
    expect(() => REJILLA_ORDEN.celda("A1")).toThrow(/fuera del área/);
  });
});

describe("campos de cada formato", () => {
  it("el pedido lleva totales sólo en la última hoja", () => {
    const partidas = Array.from({ length: 20 }, (_, i) => ({ cantidad: 1, descripcion: `SILLA ${i}`, precio: 10, importe: 10 }));
    const hojas = camposPedido({ fecha: "2026-12-11", partidas, subtotal: 200, iva: 32, total: 232, anticipo: 0, saldo: 232 });
    expect(hojas).toHaveLength(2);
    expect(hojas[0].some((c) => c.texto === "232.00")).toBe(false);
    expect(hojas[1].some((c) => c.texto === "232.00")).toBe(true);
    expect(hojas[0].find((c) => c.texto === "11 de diciembre de 2026")).toBeTruthy();
  });
  it("la orden usa fecha corta y la letra como la reduce Excel", () => {
    const [hoja] = camposOrden({ fecha: "2026-12-11", fechaEntrega: "2026-12-20", lugarEntrega: "PLANTA", partidas: [{ cantidad: 100, descripcion: "SILLA", estructura: "NEGRO" }] });
    expect(hoja.map((c) => c.texto)).toEqual(expect.arrayContaining(["11/12/2026", "20/12/2026", "PLANTA", "100", "SILLA", "NEGRO"]));
    expect(hoja.find((c) => c.texto === "SILLA").pt).toBeCloseTo(7.68, 2);
  });
  it("el recibo reparte 7 partidas por hoja", () => {
    const partidas = Array.from({ length: 8 }, (_, i) => ({ cantidad: 2, descripcion: `MESA ${i}` }));
    expect(camposRecibo({ partidas, pedido: "808", fecha: "2026-12-11" })).toHaveLength(2);
  });
});

describe("hojas HTML", () => {
  it("al imprimir sólo salen los datos, movidos por el ajuste", () => {
    const hojas = [[{ x: 1, y: 2, w: 3, h: 4, texto: "<B&Q>", pt: 8, alinear: "left", v: "bottom" }]];
    const membrete = membretePedido({ folio: "808", empresa: {}, logo: null });
    const conFormato = htmlHojas(hojas, { membrete });
    const soloDatos = htmlHojas(hojas, { membrete, conFormato: false, ajuste: { x: 1.5, y: -2 } });
    expect(conFormato).toContain("Nº 808");
    expect(soloDatos).not.toContain("Nº 808");
    expect(soloDatos).toContain("&lt;B&amp;Q&gt;");
    expect(soloDatos).toContain("translate(1.50mm,-2.00mm) scale(1.0000)");
    expect(htmlHojas(hojas, { conFormato: false, ajuste: { x: 0, y: 0, escala: 97 } })).toContain("scale(0.9700)");
    expect(htmlHojas(hojas, { conFormato: false })).not.toContain("transform");
  });
});

describe("datos de los formatos", () => {
  it("fechas", () => {
    expect(fechaCortaMx("2026-12-11")).toBe("11/12/2026");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2027-03-01", -1)).toBe("2027-02-28");
  });
  it("folio sugerido: el ya usado por el pedido o el siguiente de la imprenta; el recibo siempre el siguiente", () => {
    const folios = { registros: [{ tipo: "PEDIDO", folio: "808" }, { tipo: "RECIBO_ENTREGA", folio: "120" }], siguientes: { PEDIDO: "812", RECIBO_ENTREGA: "121" } };
    expect(folioSugerido(folios, "PEDIDO")).toBe("808");
    expect(folioSugerido(folios, "RECIBO_ENTREGA")).toBe("121");
    expect(folioSugerido({ registros: [], siguientes: {} }, "ORDEN_PRODUCCION")).toBe("");
  });
  it("el recibo usa el folio de la hoja del pedido y lo pendiente de entregar", () => {
    const venta = { id: 1, folio: "PV-2026-00001", fechaPedido: "2026-12-01", clienteNombre: "Escuela",
      detalles: [{ id: 5, nombre: "Silla", cantidadSolicitada: 10, cantidadEntregada: 4 }, { id: 6, nombre: "Mesa", cantidadSolicitada: 1, cantidadEntregada: 1 }] };
    const folios = { registros: [{ tipo: "PEDIDO", folio: "808" }], siguientes: {} };
    const form = formularioInicial("RECIBO_ENTREGA", { venta, folios });
    expect(form.cantidades).toEqual({ 5: "6", 6: "0" });
    const datos = datosRecibo(venta, { cliente: null }, folios, form);
    expect(datos.pedido).toBe("808");
    expect(datos.partidas).toEqual([{ cantidad: 6, descripcion: "SILLA" }]);
    expect(datos.entregarA).toBe("ESCUELA");
  });
});
