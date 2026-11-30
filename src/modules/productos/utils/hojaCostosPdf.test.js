import { describe, expect, it, vi } from "vitest";
import { calcularHoja, filasDesdeEstructura } from "./hojaCostos.js";
import { crearPdfHojaCostos, filasResumen, nombreArchivoHojaCostos } from "./hojaCostosPdf.js";

vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn(async () => null) }));

const producto = {
  id: 7, sku: "SST-01-P-NE", nombre: "Silla Stack con coderas", modeloNombre: "STACK",
  materialNombre: "POLIPROPILENO", colorNombre: "NEGRO", nivelNombre: "ESTÁNDAR",
  descripcion: "Elaborada en tubular ovalado, asiento y respaldo en polipropileno con coderas",
};

function estructura(nInsumos = 3) {
  return {
    insumos: Array.from({ length: nInsumos }, (_, i) => ({
      insumoId: i + 1, insumoNombre: `Insumo ${i + 1}`, tipoInsumo: i % 2 ? "HERRERIA" : "PLASTICOS",
      insumoUnidad: "pza", cantidad: 1, desperdicioPorcentaje: 0, costoUnitario: 10,
    })),
    operaciones: [
      { operacionId: 1, operacionNombre: "Corte", areaTrabajoNombre: "HERRERIA", cantidad: 12, tiempoOperacion: 0.3, costoMinutoOperacion: 0.83, orden: 1 },
      { operacionId: 2, operacionNombre: "Empaque", areaTrabajoNombre: "ARMADO", cantidad: 1, tiempoOperacion: 1, costoMinutoOperacion: 0.66, orden: 2 },
    ],
  };
}

describe("hoja de costos impresa", () => {
  it("arma el resumen en el orden del formato", () => {
    const hoja = calcularHoja(filasDesdeEstructura(estructura()), 1.3);
    const filas = filasResumen(hoja);
    expect(filas.map(([etiqueta]) => etiqueta)).toEqual([
      "MANO DE OBRA", "MATERIA PRIMA", "COSTO PRIMO", "INDIRECTOS POR MINUTO (FACTOR)",
      "MINUTOS DE ELABORACIÓN", "COSTOS INDIRECTOS", "COSTO DE FABRICACIÓN",
    ]);
    expect(filas[1][1]).toBe("$30.00");
  });

  it("genera una hoja carta para una estructura normal", async () => {
    const hoja = calcularHoja(filasDesdeEstructura(estructura()), 1.3);
    const blob = await crearPdfHojaCostos({ producto, hoja, elaboro: "Maria Castillo", autorizo: "Nancy Vallarta" });
    const texto = await blob.text();
    expect((texto.match(/\/Type \/Page\b/g) || []).length).toBe(1);
  });

  it("agrega hojas cuando hay muchos insumos", async () => {
    const hoja = calcularHoja(filasDesdeEstructura(estructura(60)), 1.3);
    const blob = await crearPdfHojaCostos({ producto, hoja });
    const texto = await blob.text();
    expect((texto.match(/\/Type \/Page\b/g) || []).length).toBeGreaterThan(1);
  });

  it("nombra el archivo con la clave", () => {
    expect(nombreArchivoHojaCostos(producto)).toBe("Hoja-costos-SST-01-P-NE.pdf");
  });
});
