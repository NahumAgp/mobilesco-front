import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import useFilasPorPantalla, { calcularFilas, paginaEquivalente } from "./useFilasPorPantalla";

describe("paginado según la pantalla", () => {
  afterEach(() => vi.useRealTimers());

  it("calcula cuántas filas caben y respeta los límites", () => {
    expect(calcularFilas({ altoVentana: 900, reservado: 360, altoFila: 54 })).toBe(10);
    expect(calcularFilas({ altoVentana: 1440, reservado: 360, altoFila: 54 })).toBe(20);
    expect(calcularFilas({ altoVentana: 500 })).toBe(5);
    expect(calcularFilas({ altoVentana: 5000 })).toBe(50);
  });

  it("conserva el primer registro visible al cambiar el tamaño", () => {
    expect(paginaEquivalente(3, 10, 20)).toBe(1);
    expect(paginaEquivalente(1, 20, 10)).toBe(2);
    expect(paginaEquivalente(0, 10, 7)).toBe(0);
  });

  it("recalcula al cambiar el alto de la ventana y avisa el cambio", () => {
    vi.useFakeTimers();
    window.innerHeight = 900;
    const onCambio = vi.fn();
    const { result } = renderHook(() => useFilasPorPantalla({ onCambio }));
    expect(result.current).toBe(10);

    window.innerHeight = 1440;
    act(() => { window.dispatchEvent(new Event("resize")); vi.advanceTimersByTime(250); });

    expect(result.current).toBe(20);
    expect(onCambio).toHaveBeenCalledWith(20, 10);
  });
});
