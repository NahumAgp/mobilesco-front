import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { obtenerProductosPorModelo, obtenerAvanceModelo, desactivarProducto } = vi.hoisted(() => ({
  obtenerProductosPorModelo: vi.fn(),
  obtenerAvanceModelo: vi.fn(),
  desactivarProducto: vi.fn(),
}));
vi.mock("../../productos/services/productos.js", () => ({ obtenerProductosPorModelo, obtenerAvanceModelo, desactivarProducto }));
vi.mock("../../auth/services/authService.js", () => ({ getUser: () => ({}), hasPermission: () => true }));
vi.mock("./ModelosForm.jsx", () => ({ default: () => <div>formulario del modelo</div> }));

import ModelosFormPage from "./ModelosFormPage.jsx";

const renderPagina = () =>
  render(
    <MemoryRouter initialEntries={["/modelos/7"]}>
      <Routes>
        <Route path="/modelos/:id" element={<ModelosFormPage />} />
      </Routes>
    </MemoryRouter>
  );

describe("avance del modelo", () => {
  beforeEach(() => {
    obtenerProductosPorModelo.mockReset();
    obtenerAvanceModelo.mockReset();
    desactivarProducto.mockReset();
    obtenerProductosPorModelo.mockResolvedValue([
        { id: 1, sku: "SARP-A", nombre: "Silla A", modeloId: 7, activo: true },
        { id: 2, sku: "SARP-B", nombre: "Silla B", modeloId: 7, activo: true },
    ]);
  });

  it("muestra cuántas variantes están listas y qué le falta a cada una", async () => {
    obtenerAvanceModelo.mockResolvedValue({
      totalVariantes: 2,
      listasParaCotizar: 1,
      variantes: [
        { productoId: 1, cotizable: true, faltantes: [] },
        { productoId: 2, cotizable: false, faltantes: ["No cotizable: falta operaciones, configuración CIF"] },
      ],
    });

    renderPagina();

    expect(await screen.findByText("1 de 2 listas para cotizar")).toBeInTheDocument();
    expect(screen.getByText("Lista para cotizar")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("Falta: operaciones, configuración CIF")).toBeInTheDocument();
  });

  it("si el avance no carga, muestra los productos igual", async () => {
    obtenerAvanceModelo.mockRejectedValue(new Error("sin conexión"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    renderPagina();

    expect(await screen.findByText("Silla A")).toBeInTheDocument();
    expect(screen.getAllByText("Activo")).toHaveLength(2);
    expect(screen.queryByTestId("modelo-avance-resumen")).not.toBeInTheDocument();
  });

  it("desactiva varias variantes seleccionadas del modelo", async () => {
    const user = userEvent.setup();
    obtenerAvanceModelo.mockResolvedValue(null);
    desactivarProducto.mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderPagina();

    await screen.findByText("Silla A");
    await user.click(screen.getByRole("checkbox", { name: "Seleccionar todas las variantes activas" }));
    await user.click(screen.getByRole("button", { name: "Desactivar 2 seleccionadas" }));

    expect(desactivarProducto).toHaveBeenCalledTimes(2);
    expect(desactivarProducto).toHaveBeenCalledWith(1);
    expect(desactivarProducto).toHaveBeenCalledWith(2);
    expect(window.confirm).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
