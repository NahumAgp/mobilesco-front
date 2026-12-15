import { describe, expect, it } from "vitest";
import { coincide, construirMapa, describirLugar, leerLugar, stockBajo } from "./mapaAlmacen";

let id = 0;
const insumo = (ubicacion, fila, columna, extra = {}) => {
  id += 1;
  return { id, codigo: `I-${id}`, nombre: `Insumo ${id}`, ubicacion, fila, columna, disponible: 5, stockMinimo: null, ...extra };
};

describe("mapa del almacén", () => {
  it.each([
    [["C", "4", "C43"], "3"],
    [["R", "3", "R3-1"], "1"],
    [["O", "2", "O2"], ""],
    [["T", "1", "T1LOCKER 2"], "LOCKER 2"],
    [[" c ", "04", " 03 "], "3"],
    [["A", "3", null], ""],
  ])("interpreta la columna capturada en %j", ([u, f, c], columna) => {
    expect(leerLugar(insumo(u, f, c)).columna).toBe(columna);
  });

  it("ordena anaqueles y filas, y muestra las casillas vacías", () => {
    const { anaqueles } = construirMapa([insumo("B", "10", ""), insumo("A", "3", ""), insumo("a", "1", "")]);
    expect(anaqueles.map((a) => [a.codigo, a.total])).toEqual([["A", 2], ["B", 1]]);
    expect(anaqueles[0].filas.map((f) => [f.celdas[0].etiqueta, f.celdas[0].insumos.length])).toEqual([["A1", 1], ["A2", 0], ["A3", 1]]);
    expect(anaqueles[1].filas.at(-1).fila).toBe("10");
  });

  it("separa columnas y conserva los insumos sin columna o sin fila", () => {
    const { anaqueles: [c] } = construirMapa([insumo("C", "4", "1"), insumo("C", "4", "3"), insumo("C", "4", ""), insumo("C", "", "")]);
    expect(c.filas.at(-2).celdas.map((x) => [x.etiqueta, x.insumos.length])).toEqual([["C4-1", 1], ["C4-2", 0], ["C4-3", 1], ["C4", 1]]);
    expect(c.filas.at(-1).celdas[0].etiqueta).toBe("Sin fila");
    expect(c.ancho).toBe(4);
  });

  it("no pierde insumos: los que no tienen ubicación van aparte", () => {
    const mapa = construirMapa([insumo(null, null, null), insumo("", "2", ""), insumo("HERRERIA", "", "")]);
    expect(mapa.sinUbicar.insumos).toHaveLength(2);
    expect(mapa.anaqueles.map((a) => a.codigo)).toEqual(["HERRERIA"]);
    expect(mapa.total).toBe(3);
  });

  it("no dibuja cientos de casillas por un número fuera de rango", () => {
    expect(construirMapa([insumo("A", "9000", "")]).anaqueles[0].filas).toHaveLength(1);
  });

  it("busca sin acentos y por varias palabras, y filtra stock bajo", () => {
    const pintura = insumo("A", "1", "", { nombre: "Pintura electrostática negra", disponible: 2, stockMinimo: 5 });
    expect(coincide(pintura, "negra electrostatica", true)).toBe(true);
    expect(coincide(pintura, "blanca", false)).toBe(false);
    expect(stockBajo(insumo("A", "1", "", { disponible: 0 }))).toBe(false);
  });

  it("describe el lugar en palabras", () => {
    expect(describirLugar({ anaquel: "C", fila: "4", columna: "3" })).toBe("Anaquel C, fila 4, columna 3");
    expect(describirLugar({ anaquel: "", fila: "", columna: "" })).toBe("Sin ubicación");
  });
});
