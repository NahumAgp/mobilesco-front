import { describe, expect, it } from "vitest";
import { avanceVenta } from "./ventas.js";

const venta = (detalle, extra = {}) => ({ total: 1000, detalles: [{ cantidadSolicitada: 4, cantidadReservada: 0, cantidadEntregada: 0, ...detalle }], ...extra });

describe("avance de la venta", () => {
  it("toma la fabricación de la orden mientras faltan piezas", () => {
    expect(avanceVenta(venta({}, { porcentajeFabricacion: 40.5 })).fabricacion).toBe(40);
  });

  it("marca la fabricación completa cuando todo está listo o entregado", () => {
    expect(avanceVenta(venta({ cantidadReservada: 3, cantidadEntregada: 1 }))).toMatchObject({ fabricacion: 100, entrega: 25 });
  });

  it("no muestra cobro a quien no puede verlo y calcula el pagado", () => {
    expect(avanceVenta(venta({})).cobro).toBeNull();
    expect(avanceVenta(venta({}, { cobro: { estado: "PARCIAL", pagado: 999.99 } })).cobro).toBe(99);
    expect(avanceVenta(venta({}, { cobro: { estado: "PAGADA", pagado: 1000 } })).cobro).toBe(100);
  });
});
