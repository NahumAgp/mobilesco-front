import { describe, expect, it } from "vitest";
import { aAcomodo, agregarZona, armarZonas, errorDeZonas, moverAnaquel, moverZona, quitarZona, SIN_ACOMODAR } from "./acomodo";

const guardado = [
  { anaquel: "C", zona: "Pared 1" },
  { anaquel: "A", zona: "Pared 1" },
  { anaquel: "Z", zona: "Pasillo" },
  { anaquel: "D", zona: "Pared 1" },
];
const resumen = (zonas) => zonas.map((zona) => [zona.nombre, zona.anaqueles.join("")]);

describe("acomodo de anaqueles", () => {
  it("sin nada guardado deja todos en una sola zona y en su orden", () => {
    const zonas = armarZonas([], ["A", "B"]);
    expect(resumen(zonas)).toEqual([["", "AB"]]);
    expect(zonas[0].id).toBe(SIN_ACOMODAR);
  });

  it("respeta lo guardado, manda los nuevos al final y conserva los que hoy están vacíos", () => {
    const zonas = armarZonas(guardado, ["A", "B", "C", "D"]);
    expect(resumen(zonas)).toEqual([["Pared 1", "CAD"], ["Pasillo", "Z"], ["", "B"]]);
    expect(aAcomodo(zonas).at(-1)).toEqual({ anaquel: "B", zona: null });
    expect(aAcomodo(zonas)).toHaveLength(5);
  });

  it.each([
    ["C", "D", "ADC"],
    ["D", "C", "DCA"],
    ["C", "A", "ACD"],
    ["A", "A", "CAD"],
    ["C", null, "ADC"],
  ])("dentro de la pared, %s sobre %s queda %s", (codigo, sobre, esperado) => {
    const zonas = armarZonas(guardado, []);
    expect(moverAnaquel(zonas, codigo, zonas[0].id, sobre)[0].anaqueles.join("")).toBe(esperado);
  });

  it("pasa un anaquel a otra pared, antes de otro o al final", () => {
    const zonas = armarZonas(guardado, []);
    expect(resumen(moverAnaquel(zonas, "A", zonas[1].id, "Z"))).toEqual([["Pared 1", "CD"], ["Pasillo", "AZ"], ["", ""]]);
    expect(resumen(moverAnaquel(zonas, "A", zonas[1].id))).toEqual([["Pared 1", "CD"], ["Pasillo", "ZA"], ["", ""]]);
  });

  it("agrega, ordena y quita paredes sin perder anaqueles", () => {
    let zonas = agregarZona(armarZonas(guardado, ["B"]));
    expect(resumen(zonas).map(([nombre]) => nombre)).toEqual(["Pared 1", "Pasillo", "Pared 2", ""]);
    zonas = moverZona(zonas, zonas[1].id, -1);
    expect(zonas[0].nombre).toBe("Pasillo");
    expect(moverZona(zonas, zonas[2].id, 1)).toBe(zonas);
    expect(resumen(quitarZona(zonas, zonas[1].id))).toEqual([["Pasillo", "Z"], ["Pared 2", ""], ["", "CADB"]]);
  });

  it("pide nombres distintos", () => {
    const zonas = agregarZona(armarZonas(guardado, []));
    expect(errorDeZonas(zonas)).toBe("");
    expect(errorDeZonas(zonas.map((z, i) => (i === 2 ? { ...z, nombre: " " } : z)))).toMatch(/Ponle nombre/);
    expect(errorDeZonas(zonas.map((z, i) => (i === 2 ? { ...z, nombre: "pared  1" } : z)))).toMatch(/dos paredes/);
  });
});
