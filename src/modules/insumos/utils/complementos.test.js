import { describe, expect, it } from "vitest";
import {
  cantidadEfectiva,
  duplicarComplemento,
  filtrarComplementos,
  complementoAPayload,
  componenteAFormulario,
  resumenComplemento,
  validarComplemento,
} from "./complementos.js";

describe("complementos fabricados", () => {
  it("calcula consumo entre rendimiento con merma", () => {
    // 2 capas de triplay / 32 asientos por hoja, 10% de merma
    expect(cantidadEfectiva({ consumo: 2, rendimiento: 32, mermaPorcentaje: 10 })).toBeCloseTo(0.06875, 9);
    expect(cantidadEfectiva({ consumo: "", rendimiento: 32 })).toBeCloseTo(1 / 32, 9);
    expect(cantidadEfectiva({ consumo: 0.5 })).toBe(0.5);
    expect(cantidadEfectiva({ consumo: 2, rendimiento: 0 })).toBeNull();
  });

  it("muestra lo capturado y no la cantidad derivada al editar", () => {
    expect(componenteAFormulario({ cantidad: 0.0625, consumo: 2, rendimiento: 32 }))
      .toMatchObject({ consumo: 2, rendimiento: 32, mermaPorcentaje: "" });
    expect(componenteAFormulario({ cantidad: 3 })).toMatchObject({ consumo: 3, rendimiento: "" });
  });

  it("suma materiales y mano de obra por pieza", () => {
    const r = resumenComplemento(
      [{ consumo: 2, rendimiento: 32, costoCotizacion: 242 }, { consumo: 1, rendimiento: 32, costoCotizacion: 55.8 }],
      [{ cantidad: 1, tiempoMinutos: 4, costoMinuto: 0.8 }, { cantidad: 2, tiempoEstandar: 1.5, costoMinuto: 0.5 }]
    );
    expect(r.materiales).toBeCloseTo(15.125 + 1.74375, 6);
    expect(r.minutos).toBe(7);
    expect(r.manoObra).toBeCloseTo(4.7, 9);
    expect(r.total).toBeCloseTo(15.125 + 1.74375 + 4.7, 6);
  });

  it("deja el costo pendiente si un material no tiene costo", () => {
    expect(resumenComplemento([{ consumo: 1, costoCotizacion: null }], []).total).toBeNull();
  });

  it("arma el payload y valida", () => {
    const form = {
      nombre: " Asiento ", unidadMedidaId: "3",
      componentes: [{ insumoId: 7, nombre: "Triplay", consumo: "2", rendimiento: "32", mermaPorcentaje: "" }],
      operaciones: [{ operacionId: 4, nombre: "Lijado", cantidad: "1", tiempoMinutos: "" }],
    };
    expect(validarComplemento(form)).toBe("");
    expect(complementoAPayload(form)).toMatchObject({
      nombre: "Asiento", unidadMedidaId: 3,
      componentes: [{ insumoId: 7, consumo: 2, rendimiento: 32, mermaPorcentaje: null }],
      operaciones: [{ operacionId: 4, cantidad: 1, tiempoMinutos: null }],
    });
    expect(validarComplemento({ ...form, componentes: [{ ...form.componentes[0], mermaPorcentaje: "100" }] })).toMatch(/merma/);
    expect(validarComplemento({ ...form, operaciones: [{ ...form.operaciones[0], cantidad: "0" }] })).toMatch(/veces/);
  });
});

describe("pagina de complementos", () => {
  const lista = [
    { id: 1, nombre: "ASIENTO NATURAL", activo: true, costoCotizacion: 28.2, costoManoObra: 0, productos: 3, plantillas: 0,
      componentes: [{ nombre: "TRIPLAY 12MM" }] },
    { id: 2, nombre: "PALETA FORMAICA", activo: true, costoCotizacion: 0, costoManoObra: 5, productos: 0, plantillas: 0,
      componentes: [{ nombre: "FORMAICA" }] },
    { id: 3, nombre: "RESPALDO VIEJO", activo: false, costoCotizacion: 10, productos: 0, plantillas: 0, componentes: [] },
  ];
  const ids = (filtros) => filtrarComplementos(lista, filtros).map((c) => c.id);

  it("filtra por estado, tipo y texto de nombre o material", () => {
    expect(ids({})).toEqual([1, 2]);
    expect(ids({ estado: "INACTIVOS" })).toEqual([3]);
    expect(ids({ estado: "TODOS", tipo: "SIN_USO" })).toEqual([2, 3]);
    expect(ids({ tipo: "CON_MANO_OBRA" })).toEqual([2]);
    expect(ids({ tipo: "SIN_COSTO" })).toEqual([2]);
    expect(ids({ busqueda: "triplay" })).toEqual([1]);
  });

  it("duplica sin id ni version para crear otra variante", () => {
    const copia = duplicarComplemento({ ...lista[0], version: 4, componentes: [{ insumoId: 9, nombre: "TRIPLAY 12MM", cantidad: 0.5 }] });
    expect(copia.id).toBeUndefined();
    expect(copia.version).toBeUndefined();
    expect(copia.nombre).toBe("ASIENTO NATURAL (COPIA)");
    expect(copia.componentes[0].consumo).toBe(0.5);
  });
});
