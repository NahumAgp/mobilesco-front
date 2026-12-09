import { describe, expect, it } from "vitest";
import {
  SIN_AREA,
  SIN_TIPO,
  agruparVariantes,
  calcularHoja,
  cambiosPendientes,
  filasDesdeEstructura,
  mapaTiposInsumo,
  moverOperacion,
  normalizarProducto,
  validarFilas,
} from "./hojaCostos.js";

const estructura = {
  insumos: [
    { insumoId: 1, insumoNombre: "Ovalado cal. 18", tipoInsumo: "herreria", insumoUnidad: "m", cantidad: 3, desperdicioPorcentaje: 0, costoUnitario: 32.67 },
    { insumoId: 2, insumoNombre: "Asiento y respaldo", tipoInsumo: "PLASTICOS", insumoUnidad: "jgo", cantidad: 1, desperdicioPorcentaje: 10, costoUnitario: 133 },
    { insumoId: 3, insumoNombre: "Remache", tipoInsumo: null, insumoUnidad: "pza", cantidad: 4, desperdicioPorcentaje: 0, costoUnitario: 1.58 },
  ],
  operaciones: [
    { operacionId: 20, operacionNombre: "Colocar tapones", areaTrabajoNombre: "Armado", cantidad: 1, tiempoOperacion: 0.5, costoMinutoOperacion: 0.66, orden: 3 },
    { operacionId: 10, operacionNombre: "Corte", areaTrabajoNombre: "Hereria", cantidad: 12, tiempoOperacion: 0.3, costoMinutoOperacion: 0.83, orden: 1 },
    { operacionId: 11, operacionNombre: "Doblez", areaTrabajoNombre: "Hereria", cantidad: 6, tiempoOperacion: 0.5, costoMinutoOperacion: 0.98, orden: 2 },
    { operacionId: 30, operacionNombre: "Revisión", areaTrabajoNombre: null, cantidad: 1, tiempoOperacion: 1, costoMinutoOperacion: 0.5, orden: 4 },
  ],
};

describe("hoja de costos", () => {
  it("normaliza tipos y áreas y ordena las operaciones por su orden", () => {
    const filas = filasDesdeEstructura(estructura);
    expect(filas.insumos.map((f) => f.tipo)).toEqual(["HERRERIA", "PLASTICOS", SIN_TIPO]);
    expect(filas.operaciones.map((f) => f.operacionId)).toEqual([10, 11, 20, 30]);
    expect(filas.operaciones[3].area).toBe(SIN_AREA);
  });

  it("calcula los totales como el backend y agrupa con subtotales", () => {
    const hoja = calcularHoja(filasDesdeEstructura(estructura), 1.3);
    // 3·32.67 + 1·1.1·133 + 4·1.58
    expect(hoja.materiaPrima).toBeCloseTo(98.01 + 146.3 + 6.32, 6);
    // 12·0.3·0.83 + 6·0.5·0.98 + 1·0.5·0.66 + 1·1·0.5
    expect(hoja.manoObra).toBeCloseTo(2.988 + 2.94 + 0.33 + 0.5, 6);
    expect(hoja.minutos).toBeCloseTo(3.6 + 3 + 0.5 + 1, 6);
    expect(hoja.indirectos).toBeCloseTo(8.1 * 1.3, 6);
    expect(hoja.costoFabricacion).toBeCloseTo(hoja.materiaPrima + hoja.manoObra + hoja.indirectos, 6);

    expect(hoja.gruposInsumos.map((g) => g.nombre)).toEqual(["HERRERIA", "PLASTICOS", SIN_TIPO]);
    expect(hoja.gruposInsumos[1].subtotal).toBeCloseTo(146.3, 6);
    expect(hoja.gruposOperaciones.map((g) => g.nombre)).toEqual(["HERERIA", "ARMADO", SIN_AREA]);
    expect(hoja.gruposOperaciones[0].minutos).toBeCloseTo(6.6, 6);
  });

  it("mueve una operación solo dentro de su área", () => {
    const { operaciones } = filasDesdeEstructura(estructura);
    expect(moverOperacion(operaciones, 11, -1).map((f) => f.operacionId)).toEqual([11, 10, 20, 30]);
    // Corte es la primera de Herrería: no sube.
    expect(moverOperacion(operaciones, 10, -1)).toBe(operaciones);
    // Doblez es la última de Herrería: no baja hacia Armado.
    expect(moverOperacion(operaciones, 11, 1)).toBe(operaciones);
  });

  it("detecta cambios de cantidad y orden, pero no de costo (se calcula con las compras)", () => {
    const original = filasDesdeEstructura(estructura);
    const actual = {
      insumos: original.insumos.map((f) => (f.insumoId === 1 ? { ...f, cantidad: "3.5" } : f.insumoId === 3 ? { ...f, costo: "2" } : f)),
      operaciones: moverOperacion(original.operaciones, 11, -1),
    };
    const cambios = cambiosPendientes(original, actual);
    expect(cambios.insumos.map((f) => f.insumoId)).toEqual([1]);
    expect(cambios.costos).toBeUndefined();
    expect(cambios.insumos.map((f) => f.insumoId)).not.toContain(3);
    expect(cambios.orden).toBe(true);
    expect(cambios.hayCambios).toBe(true);
    expect(cambiosPendientes(original, original).hayCambios).toBe(false);
  });

  it("valida cantidades sin exigir capturar costos", () => {
    const filas = filasDesdeEstructura(estructura);
    expect(validarFilas(filas)).toBe("");
    expect(validarFilas({ ...filas, insumos: [{ ...filas.insumos[0], costo: "0" }] })).toBe("");
    expect(validarFilas({ ...filas, insumos: [{ ...filas.insumos[0], cantidad: "0" }] })).toMatch(/cantidad mayor a 0/);
    expect(validarFilas({ ...filas, operaciones: [{ ...filas.operaciones[0], cantidad: "1.5" }] })).toMatch(/entero/);
  });

  it("agrupa variantes por material y nivel", () => {
    const grupos = agruparVariantes([
      { id: 2, sku: "B-P-NE", materialNombre: "POLIPROPILENO", nivelNombre: "ESTÁNDAR" },
      { id: 1, sku: "B-P-AM", materialNombre: "POLIPROPILENO", nivelNombre: "ESTÁNDAR" },
      { id: 3, sku: "B-T-NAT", materialNombre: "TRIPLAY", nivelNombre: "ESTÁNDAR" },
    ]);
    expect(grupos.map((g) => g.nombre)).toEqual(["POLIPROPILENO · ESTÁNDAR", "TRIPLAY · ESTÁNDAR"]);
    expect(grupos[0].variantes.map((v) => v.id)).toEqual([1, 2]);
  });

  it("pasa la mano de obra de los complementos a mano de obra y suma sus minutos al CIF", () => {
    const hoja = calcularHoja(filasDesdeEstructura({ insumos: [
      { insumoId: 1, insumoNombre: "ASIENTO PREESCOLAR NATURAL", tipoInsumo: "CARPINTERIA", conjunto: true,
        cantidad: 2, desperdicioPorcentaje: 0, costoUnitario: 28, costoMaterialesUnitario: 20,
        costoManoObraUnitario: 8, minutosManoObraUnitario: 10 },
    ], operaciones: [
      { operacionId: 5, operacionNombre: "Ensamble", cantidad: 1, tiempoOperacion: 4, costoMinutoOperacion: 1, orden: 1 },
    ] }), 1);
    expect(hoja.manoObraComplementos).toBeCloseTo(16, 6);
    expect(hoja.minutosComplementos).toBeCloseTo(20, 6);
    expect(hoja.materiaPrima).toBeCloseTo(40, 6);
    expect(hoja.manoObra).toBeCloseTo(20, 6);
    expect(hoja.minutos).toBeCloseTo(24, 6);
    // Igual que el backend: 56 de insumos + 4 de operaciones + 24 min de CIF
    expect(hoja.costoFabricacion).toBeCloseTo(84, 6);
  });

  it("normaliza los campos snake_case del API de productos", () => {
    const p = normalizarProducto({ id: 1, id_modelo: 30, nombre_modelo: "STACK", nombre_material: "POLIPROPILENO", nombre_color: "NEGRO", nombre_nivel: "ADULTO", id_material: 5 });
    expect(p).toMatchObject({ modeloId: 30, modeloNombre: "STACK", materialNombre: "POLIPROPILENO", colorNombre: "NEGRO", nivelNombre: "ADULTO", materialId: 5 });
  });

  it("traduce el código del tipo de insumo a su nombre", () => {
    const nombres = mapaTiposInsumo([{ codigo: "H", nombre: "Herreria" }, { codigo: "HE", nombre: "Herrajes" }]);
    const hoja = calcularHoja({ insumos: [
      { insumoId: 1, nombre: "Tubo", tipo: "H", cantidad: "1", desperdicio: "0", costo: "10" },
      { insumoId: 2, nombre: "Remache", tipo: "HE", cantidad: "1", desperdicio: "0", costo: "1" },
    ], operaciones: [] }, 0, nombres);
    expect(hoja.gruposInsumos.map((g) => g.nombre)).toEqual(["HERRAJES", "HERRERIA"]);
  });
});
