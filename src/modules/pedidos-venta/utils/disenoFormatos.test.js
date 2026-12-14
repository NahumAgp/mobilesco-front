import { describe, expect, it } from "vitest";
import { bloqueFilas, cajaElemento, cambiarElemento, cambiarRenglones, moverElementos, prepararDiseno, redimensionar, serializarDiseno } from "./disenoFormatos.js";
import { DISENO_ORIGINAL, ajusteDeCalibracion, camposPedido, htmlHojas, membreteFormato } from "./formatosMembretados.js";
import { datosEjemplo, foliosSeguidos, ultimoFolioUsado } from "./datosFormatos.js";

const original = () => prepararDiseno("PEDIDO", null);

describe("diseño de formatos", () => {
  it("guardar y volver a leer conserva el acomodo", () => {
    const d = moverElementos(original(), ["campos:cliente"], 10, 5);
    const texto = serializarDiseno(d);
    expect(serializarDiseno(prepararDiseno("PEDIDO", texto))).toBe(texto);
    expect(prepararDiseno("PEDIDO", texto).campos.cliente.etiqueta).toBe("Cliente");
  });

  it("lo que falta o viene mal usa la medida original", () => {
    expect(serializarDiseno(prepararDiseno("PEDIDO", "no es json"))).toBe(serializarDiseno(original()));
    const d = prepararDiseno("PEDIDO", { campos: { fecha: { x: "mal", w: 50 }, inventado: { x: 1 } }, filas: [{ y: null }] });
    expect(d.campos.fecha.x).toBe(DISENO_ORIGINAL.PEDIDO.campos.fecha.x);
    expect(d.campos.fecha.w).toBe(50);
    expect(d.campos.inventado).toBeUndefined();
    expect(d.filas).toHaveLength(18);
  });

  it("mueve varios juntos sin sacarlos de la hoja ni cambiar el diseño anterior", () => {
    const d = original();
    const antes = serializarDiseno(d);
    const m = moverElementos(d, ["campos:cliente", "campos:total"], 500, 2);
    const total = cajaElemento(m, "campos:total");
    expect(total.x + total.w).toBeCloseTo(215.9, 5);
    expect(m.campos.cliente.x - d.campos.cliente.x).toBeCloseTo(m.campos.total.x - d.campos.total.x, 5);
    expect(m.campos.cliente.y).toBeCloseTo(d.campos.cliente.y + 2, 5);
    expect(serializarDiseno(d)).toBe(antes);
  });

  it("subir o bajar una columna mueve toda la tabla, y a los lados sólo esa columna", () => {
    const d = original();
    const m = moverElementos(d, ["columnas:cantidad", "columnas:importe"], -1, 3);
    expect(m.filas[0].y).toBeCloseTo(d.filas[0].y + 3, 5);
    expect(m.columnas.cantidad.x).toBeCloseTo(d.columnas.cantidad.x - 1, 5);
    expect(m.columnas.descripcion.x).toBe(d.columnas.descripcion.x);
  });

  it("estira campos y reparte renglones", () => {
    const d = original();
    expect(redimensionar(d, "campos:fecha", -500, 1).campos.fecha.w).toBe(3);
    const estirada = redimensionar(d, "columnas:cantidad", 0, 10);
    expect(bloqueFilas(estirada.filas).h).toBeCloseTo(bloqueFilas(d.filas).h + 10, 5);
    const r = cambiarRenglones(d, { total: 10, y: 100, alto: 80 });
    expect(r.filas).toHaveLength(10);
    expect(r.filas[9]).toEqual({ y: 172, h: 8 });
  });

  it("el documento usa el acomodo guardado y omite los campos ocultos", () => {
    let d = cambiarRenglones(cambiarElemento(original(), "campos:telefono", { oculto: true }), { total: 10 });
    d = cambiarElemento(d, "campos:rfc", { oculto: false, x: 12 });
    const hojas = camposPedido({ ...datosEjemplo("PEDIDO", 11) }, d);
    expect(hojas).toHaveLength(2);
    expect(hojas[0].some((c) => c.texto === "771 000 00 00")).toBe(false);
    expect(hojas[0].find((c) => c.texto === "XAXX010101000").x).toBe(12);
  });

  it("el escaneo sustituye al formato dibujado sólo si el diseño lo pide", () => {
    const datos = { folio: "808", empresa: {}, logo: null, escaneo: "data:image/jpeg;base64,AAAA" };
    const html = (diseno) => htmlHojas([[]], { membrete: () => membreteFormato("PEDIDO", { ...datos, diseno }) });
    expect(html(original())).toContain("Nº 808");
    const conEscaneo = html({ ...original(), vista: "escaneo" });
    expect(conEscaneo).toContain("hf-escaneo");
    expect(conEscaneo).not.toContain("Nº 808");
  });
});

describe("folios de varias hojas", () => {
  it("toma folios seguidos conservando serie y ceros", () => {
    expect(foliosSeguidos("0809", 3)).toEqual(["0809", "0810", "0811"]);
    expect(foliosSeguidos("A-99", 2)).toEqual(["A-99", "A-100"]);
    expect(foliosSeguidos("S/N", 2)).toEqual(["S/N", ""]);
  });
  it("al reimprimir propone la primera hoja de la última impresión", () => {
    const r = (id, folio, fechaRegistro) => ({ id, tipo: "PEDIDO", folio, fechaRegistro });
    expect(ultimoFolioUsado({ registros: [r(3, "811", "b"), r(2, "810", "b"), r(1, "808", "a")] }, "PEDIDO")).toBe("810");
    expect(ultimoFolioUsado({ registros: [] }, "PEDIDO")).toBe("");
  });
});

describe("calibración de impresora", () => {
  it("el ajuste calculado devuelve cada punto a su lugar", () => {
    // Impresora que recorre 2 mm a la derecha, 1.5 mm hacia arriba y reduce al 97 %.
    const papel = (p, corrido) => corrido + 0.97 * p;
    const a = ajusteDeCalibracion({ izquierda: papel(20, 2), arriba: papel(20, -1.5), largo: 230 * 0.97 });
    expect(papel(a.x + (a.escala / 100) * 150, 2)).toBeCloseTo(150, 1);
    expect(papel(a.y + (a.escala / 100) * 250, -1.5)).toBeCloseTo(250, 1);
  });
  it("sin desvío no cambia nada y rechaza medidas absurdas", () => {
    expect(ajusteDeCalibracion({ izquierda: 20, arriba: 20, largo: 230 })).toEqual({ x: 0, y: 0, escala: 100 });
    expect(ajusteDeCalibracion({ izquierda: 20, arriba: 20, largo: 23 })).toBeNull();
    expect(ajusteDeCalibracion({ izquierda: "x", arriba: 20, largo: 230 })).toBeNull();
  });
});
