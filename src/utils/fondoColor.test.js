import { describe, expect, it } from "vitest";
import { fondoColor, fotoColorVersion, urlFotoColor } from "./fondoColor.js";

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

describe("fotoColorVersion", () => {
  const blanco = {
    hex: "#F2F2F2",
    urlImagen: "/uploads/colores/25/general.jpg",
    versiones: [
      { id: 1, nombre: "FORMAICA", urlImagen: "/uploads/colores/25/formaica.jpg" },
      { id: 2, nombre: "Tela lisa", urlImagen: "/uploads/colores/25/tela.jpg" },
    ],
  };

  it("usa la foto de la versión por su nombre, sin distinguir mayúsculas ni espacios", () => {
    expect(fotoColorVersion(blanco, "FORMAICA")).toBe("/uploads/colores/25/formaica.jpg");
    expect(fotoColorVersion(blanco, "  tela   LISA ")).toBe("/uploads/colores/25/tela.jpg");
  });

  it("sin versión es color sólido: queda vacía (hex), aunque haya foto general", () => {
    expect(fotoColorVersion(blanco, "PANELART")).toBe("");
    expect(fotoColorVersion(blanco, null)).toBe("");
    expect(fotoColorVersion(null, "FORMAICA")).toBe("");
  });
});
