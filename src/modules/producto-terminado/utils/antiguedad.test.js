import { describe, expect, it } from "vitest";
import { antiguedad } from "./antiguedad";

describe("antiguedad", () => {
  const ahora = new Date("2026-12-16T12:00:00");
  it("cuenta días de calendario", () => {
    expect(antiguedad("2026-12-15T23:30:00", ahora)).toBe("1 día");
    expect(antiguedad("2026-12-16T08:00:00", ahora)).toBe("Hoy");
    expect(antiguedad("2026-12-15T08:00:00", ahora)).toBe("1 día");
    expect(antiguedad("2026-12-13T08:00:00", ahora)).toBe("3 días");
    expect(antiguedad(null, ahora)).toBe("—");
  });
});
