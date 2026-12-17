import { describe, expect, it } from "vitest";
import { fondoColor, fotoColorEnMaterial, perteneceAMaterial, urlFotoColor } from "./fondoColor.js";

describe("fondoColor", () => {
  it("usa el hex cuando el color no tiene foto", () => {
    expect(fondoColor({ hex: "#112233" })).toEqual({ background: "#112233" });
    expect(fondoColor({}, "#ccc")).toEqual({ background: "#ccc" });
  });

  it("usa la foto cuando existe y deja el hex debajo", () => {
    const estilo = fondoColor({ hex: "#112233", urlImagen: "/uploads/colores/7/a.jpg" });
    expect(estilo.backgroundImage).toMatch(/^url\(".*\/uploads\/colores\/7\/a\.jpg"\)$/);
    expect(estilo.backgroundColor).toBe("#112233");
    expect(estilo.backgroundSize).toBe("cover");
  });

  it("acepta la foto con el nombre imagen (catálogo) y no toca URLs completas", () => {
    expect(fondoColor({ imagen: "https://cdn/x.jpg" }).backgroundImage).toBe('url("https://cdn/x.jpg")');
    expect(urlFotoColor("blob:abc")).toBe("blob:abc");
    expect(urlFotoColor("")).toBe("");
  });
});

describe("color por material", () => {
  const blanco = {
    hex: "#F2F2F2",
    materiales: [
      { materialId: 4, materialNombre: "PANELART", urlImagen: "/uploads/colores/25/panelart.jpg" },
      { materialId: 5, materialNombre: "POLIPROPILENO", urlImagen: null },
    ],
  };

  it("usa la foto del color en ese material y, si no tiene, nada (se pinta el hex)", () => {
    expect(fotoColorEnMaterial(blanco, 4)).toBe("/uploads/colores/25/panelart.jpg");
    expect(fotoColorEnMaterial(blanco, "5")).toBe("");
    expect(fotoColorEnMaterial(blanco, 9)).toBe("");
    expect(fotoColorEnMaterial(null, 4)).toBe("");
  });

  it("sabe si el color pertenece al material", () => {
    expect(perteneceAMaterial(blanco, 5)).toBe(true);
    expect(perteneceAMaterial(blanco, 9)).toBe(false);
    expect(perteneceAMaterial(blanco, null)).toBe(false);
  });
});
