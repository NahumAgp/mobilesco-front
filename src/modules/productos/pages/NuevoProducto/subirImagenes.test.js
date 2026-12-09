import { beforeEach, describe, expect, it, vi } from "vitest";

const { subirImagenModelo, subirImagenArchivo } = vi.hoisted(() => ({
  subirImagenModelo: vi.fn(),
  subirImagenArchivo: vi.fn(),
}));
vi.mock("../../../modelos/services/modelos.js", () => ({ subirImagenModelo }));
vi.mock("../../services/imagenes", () => ({ subirImagenArchivo }));

import { contarImagenes, subirImagenesCreadas } from "./subirImagenes.js";

const archivo = (nombre) => new File(["x"], nombre, { type: "image/png" });

describe("subida de imágenes del asistente", () => {
  beforeEach(() => {
    subirImagenModelo.mockReset().mockResolvedValue({});
    subirImagenArchivo.mockReset().mockResolvedValue({});
  });

  it("sube las imágenes de cada producto creado con su orden y principal", async () => {
    const frente = archivo("frente.png");
    const lado = archivo("lado.png");
    const imagenes = {
      modelo: null,
      variantes: {
        "a|b|c": [{ id: 1, nombre: "frente.png", file: frente, principal: true }, { id: 2, nombre: "lado.png", file: lado }],
        "quitada|x|y": [{ id: 3, file: archivo("otra.png") }],
      },
    };

    const fallidas = await subirImagenesCreadas({ imagenes, modeloId: 30, productos: [{ clientRef: "a|b|c", producto: { id: 70 } }] });

    expect(fallidas).toBe(0);
    expect(subirImagenArchivo).toHaveBeenCalledTimes(2);
    expect(subirImagenArchivo).toHaveBeenNthCalledWith(1, { archivo: frente, productoId: 70, esPrincipal: true, orden: 1, altTexto: "frente.png" });
    expect(subirImagenArchivo).toHaveBeenNthCalledWith(2, expect.objectContaining({ archivo: lado, esPrincipal: false, orden: 2 }));
    expect(subirImagenModelo).not.toHaveBeenCalled();
  });

  it("usa el archivo de la variante cuando la portada se tomó de ella", async () => {
    const frente = archivo("frente.png");
    const imagenes = {
      modelo: { id: "m-1", origen: "variante", varianteId: "a|b|c", imagenId: 1, url: "blob:x" },
      variantes: { "a|b|c": [{ id: 1, file: frente, principal: true }] },
    };

    await subirImagenesCreadas({ imagenes, modeloId: 30, productos: [] });

    expect(subirImagenModelo).toHaveBeenCalledWith(30, frente);
  });

  it("si una imagen falla sigue con las demás y avisa cuántas fallaron", async () => {
    subirImagenArchivo.mockRejectedValueOnce(new Error("muy grande")).mockResolvedValue({});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const imagenes = { variantes: { k: [{ id: 1, file: archivo("a.png") }, { id: 2, file: archivo("b.png") }] } };

    const fallidas = await subirImagenesCreadas({ imagenes, modeloId: 1, productos: [{ clientRef: "k", producto: { id: 9 } }] });

    expect(fallidas).toBe(1);
    expect(subirImagenArchivo).toHaveBeenCalledTimes(2);
  });

  it("cuenta sólo las imágenes de productos que se van a crear", () => {
    expect(contarImagenes({ modelo: { id: 1 }, variantes: { a: [{}, {}], b: [{}] } }, ["a"])).toBe(3);
  });
});
