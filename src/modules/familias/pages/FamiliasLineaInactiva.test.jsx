import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  obtenerLineasProducto: vi.fn(),
  obtenerFamiliaPorId: vi.fn(),
  obtenerCodigoSugerido: vi.fn()
}));

vi.mock("../../lineas-producto/services/lineaProductoGateway.js", () => ({
  lineaProductoGateway: { obtenerLineasProducto: mocks.obtenerLineasProducto }
}));
vi.mock("../services/familiaGateway.js", () => ({
  familiaGateway: {
    obtenerFamiliaPorId: mocks.obtenerFamiliaPorId,
    obtenerCodigoSugerido: mocks.obtenerCodigoSugerido
  }
}));
vi.mock("../../modelos/services/modelos", () => ({ obtenerModelosPorFamilia: vi.fn().mockResolvedValue([]) }));

import FamiliaForm from "./FamiliaForm.jsx";
import FamiliasTable from "./FamiliasTable.jsx";

const LINEAS = [
  { id: 6, codigo: "E", nombre: "ESCOLAR", activo: true },
  { id: 7, codigo: "O", nombre: "OFICINA", activo: false },
  { id: 9, codigo: "M", nombre: "MIXTA", activo: true }
];

const opcionesLinea = () => screen.queryAllByRole("button").map((boton) => boton.textContent).filter((texto) => texto.startsWith("["));

describe("familias de líneas inactivas", () => {
  beforeEach(() => {
    mocks.obtenerLineasProducto.mockResolvedValue(LINEAS);
    mocks.obtenerCodigoSugerido.mockResolvedValue({ codigo: "M" });
  });

  it("el catálogo marca las familias cuya línea está inactiva", () => {
    render(
      <MemoryRouter>
        <FamiliasTable
          data={[
            { id: 18, codigo: "M", nombre: "MODULOS SECRETARIALES", lineaNombre: "OFICINA", lineaActiva: false, activo: true },
            { id: 20, codigo: "MO", nombre: "MODULOS DE RECEPCION", lineaNombre: "MIXTA", lineaActiva: true, activo: true }
          ]}
          onEditar={vi.fn()}
          onCambiarEstado={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(screen.getAllByText("Línea inactiva")).toHaveLength(1);
  });

  it("una familia nueva solo puede ir en líneas activas", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><FamiliaForm /></MemoryRouter>);
    await waitFor(() => expect(mocks.obtenerLineasProducto).toHaveBeenCalled());
    await user.click(screen.getByPlaceholderText("Selecciona una línea..."));
    expect(opcionesLinea()).toEqual(["[E] ESCOLAR", "[M] MIXTA"]);
  });

  it("al editar una familia de línea inactiva la conserva y avisa", async () => {
    mocks.obtenerFamiliaPorId.mockResolvedValue({ id: 18, codigo: "M", nombre: "MODULOS SECRETARIALES", lineaId: 7, activo: true });
    render(<MemoryRouter><FamiliaForm familiaId="18" /></MemoryRouter>);
    expect(await screen.findByRole("alert")).toHaveTextContent("La línea OFICINA está inactiva");
  });
});
