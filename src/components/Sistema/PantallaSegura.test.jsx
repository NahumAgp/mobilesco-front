import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import PantallaSegura from "./PantallaSegura.jsx";

const Falla = () => {
  throw new Error("Failed to execute 'removeChild' on 'Node'");
};

describe("PantallaSegura", () => {
  afterEach(() => vi.restoreAllMocks());

  it("muestra la pantalla normal cuando no hay errores", () => {
    render(<PantallaSegura><p>Tablero</p></PantallaSegura>);
    expect(screen.getByText("Tablero")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ofrece recargar en lugar de dejar la página en blanco", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<PantallaSegura><Falla /></PantallaSegura>);
    expect(screen.getByRole("alert")).toHaveTextContent("Algo salió mal en esta pantalla");
    expect(screen.getByRole("button", { name: "Recargar página" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ir al inicio" })).toBeInTheDocument();
  });
});
