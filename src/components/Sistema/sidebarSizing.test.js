import { describe, expect, it } from "vitest";
import { calculateCompactVisibleItems } from "./sidebarSizing";

describe("calculateCompactVisibleItems", () => {
  it("muestra mas accesos cuando hay mayor altura disponible", () => {
    expect(calculateCompactVisibleItems(600)).toBe(7);
    expect(calculateCompactVisibleItems(768)).toBe(10);
    expect(calculateCompactVisibleItems(960)).toBe(14);
    expect(calculateCompactVisibleItems(1200)).toBe(18);
  });

  it("mantiene limites seguros para alturas extremas o invalidas", () => {
    expect(calculateCompactVisibleItems(320)).toBe(4);
    expect(calculateCompactVisibleItems(2400)).toBe(18);
    expect(calculateCompactVisibleItems(undefined)).toBe(9);
  });
});
