import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { obtenerProductos, obtenerAvanceModelo } = vi.hoisted(() => ({
  obtenerProductos: vi.fn(),
  obtenerAvanceModelo: vi.fn(),
}));
vi.mock("../../productos/services/productos.js", () => ({ obtenerProductos, obtenerAvanceModelo }));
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
    obtenerProductos.mockReset();
    obtenerAvanceModelo.mockReset();
    obtenerProductos.mockResolvedValue({
      content: [
        { id: 1, sku: "SARP-A", nombre: "Silla A", modeloId: 7, activo: true },
        { id: 2, sku: "SARP-B", nombre: "Silla B", modeloId: 7, activo: true },
      ],
    });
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
});
