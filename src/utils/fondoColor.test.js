import { describe, expect, it } from "vitest";
import { fondoColor, fotoColorEnMaterial, urlFotoColor } from "./fondoColor.js";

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

describe("fotoColorEnMaterial", () => {
  const blanco = {
    hex: "#F2F2F2",
    urlImagen: "/uploads/colores/25/general.jpg",
    imagenesPorMaterial: [
      { materialId: 3, materialNombre: "FORMAICA", urlImagen: "/uploads/colores/25/formaica.jpg" },
      { materialId: 4, materialNombre: "PANELART", urlImagen: "/uploads/colores/25/panelart.jpg" },
    ],
  };

  it("usa la foto del material de la variante", () => {
    expect(fotoColorEnMaterial(blanco, 3)).toBe("/uploads/colores/25/formaica.jpg");
    expect(fotoColorEnMaterial(blanco, "4")).toBe("/uploads/colores/25/panelart.jpg");
  });

  it("sin foto para ese material usa la general, y sin general queda vacía (hex)", () => {
    expect(fotoColorEnMaterial(blanco, 9)).toBe("/uploads/colores/25/general.jpg");
    expect(fotoColorEnMaterial({ hex: "#FFF", imagenesPorMaterial: [] }, 3)).toBe("");
    expect(fotoColorEnMaterial(null, 3)).toBe("");
  });
});
