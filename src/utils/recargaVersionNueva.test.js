import { describe, expect, it, vi } from "vitest";
import { esErrorDeVersion, recargarPorVersionNueva } from "./recargaVersionNueva";

const memoria = () => { const datos = {}; return { getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; } }; };

describe("recarga por versión nueva", () => {
  it("reconoce los errores de módulos que ya no existen", () => {
    expect(esErrorDeVersion(new TypeError("Failed to fetch dynamically imported module: http://localhost/assets/jspdf.es.min-D34ro9Q3.js"))).toBe(true);
    expect(esErrorDeVersion(new Error("No fue posible cargar"))).toBe(false);
  });

  it("recarga una vez y no vuelve a recargar en seguida", () => {
    const storage = memoria();
    const recargar = vi.fn();
    expect(recargarPorVersionNueva(storage, 1_000_000, recargar)).toBe(true);
    expect(recargarPorVersionNueva(storage, 1_005_000, recargar)).toBe(false);
    expect(recargarPorVersionNueva(storage, 1_040_000, recargar)).toBe(true);
    expect(recargar).toHaveBeenCalledTimes(2);
  });
});
