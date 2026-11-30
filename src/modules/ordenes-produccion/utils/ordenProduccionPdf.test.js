import { describe, expect, it, vi } from "vitest";
import { ALMACEN, areasDisponibles, crearPdfOrdenProduccion, fechaNumerica, firmaArea, partidasOrden } from "./ordenProduccionPdf";

vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn(async () => null) }));

const orden = {
  folio: "OP-2026-01152", fechaRegistro: "2026-11-23T09:15:00", fechaCompromiso: "2026-12-02", clienteNombre: "Escuela Secundaria 5",
  partidas: [
    { sku: "MM-01", nombre: "Mesa para maestro en formaica azul", cantidadPlaneada: 12, colorEstructura: "NEGRO" },
    { sku: "MT-02", nombre: "Mesa trapezoidal mod. secundaria en polipropileno vino", cantidadPlaneada: 8, colorEstructura: "negro" },
    { sku: "SP-03", nombre: "Silla mod. profesional en concha vino", cantidadPlaneada: 58, colorEstructura: null }
  ],
  operaciones: [{ areaTrabajoNombre: "Herreria" }, { areaTrabajoNombre: "PINTADO" }, { areaTrabajoNombre: null }]
};

describe("formato impreso de orden de producción", () => {
  it("lista Almacén primero y no repite áreas del catálogo y de la ruta", () => {
    const catalogo = [{ nombre: "HERRERIA", activo: true }, { nombre: "TAPIZADO", activo: true }, { nombre: "OBSOLETA", activo: false }];
    expect(areasDisponibles(orden, catalogo)).toEqual([ALMACEN, "HERRERIA", "TAPIZADO", "PINTADO"]);
  });

  it("firma el almacenista en Almacén y el jefe en las demás áreas", () => {
    expect(firmaArea(ALMACEN)).toBe("FIRMA DEL ALMACENISTA");
    expect(firmaArea("PINTADO")).toBe("FIRMA DEL JEFE DE PINTADO");
  });

  it("toma cantidad, descripción y estructura de las partidas", () => {
    expect(partidasOrden(orden)[1]).toEqual({ cantidad: 8, descripcion: "MESA TRAPEZOIDAL MOD. SECUNDARIA EN POLIPROPILENO VINO", estructura: "NEGRO" });
    expect(partidasOrden(orden)[2].estructura).toBe("");
    expect(fechaNumerica(orden.fechaRegistro)).toBe("23/11/2026");
  });

  it("genera una hoja por área elegida", async () => {
    const blob = await crearPdfOrdenProduccion(orden, { areas: [ALMACEN, "HERRERIA", "PINTADO"] });
    const texto = await blob.text();
    expect((texto.match(/\/Type \/Page\b/g) || []).length).toBe(3);
  });

  it("exige al menos un área", async () => {
    await expect(crearPdfOrdenProduccion(orden, { areas: [] })).rejects.toThrow("al menos un área");
  });
});
