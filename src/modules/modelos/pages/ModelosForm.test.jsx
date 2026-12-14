import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

const { actualizarModelo, obtenerModeloPorId } = vi.hoisted(() => ({
  actualizarModelo: vi.fn(),
  obtenerModeloPorId: vi.fn()
}));
vi.mock("../services/modelos.js", () => ({
  obtenerModeloPorId,
  actualizarModelo,
  crearModelo: vi.fn(),
  eliminarModelo: vi.fn(),
  subirImagenModelo: vi.fn(),
  eliminarImagenModelo: vi.fn(),
  obtenerCodigoSugerido: vi.fn()
}));
vi.mock("../../familias/services/familias.js", () => ({
  obtenerFamilias: vi.fn().mockResolvedValue([{ id: 4, codigo: "SP", nombre: "Sillas con paleta" }])
}));
vi.mock("../../subfamilias/services/subfamilias.js", () => ({
  crearSubfamilia: vi.fn(),
  obtenerCodigoSubfamiliaSugerido: vi.fn(),
  obtenerSubfamiliasActivas: vi.fn().mockResolvedValue([])
}));
vi.mock("../../productos/services/productos.js", () => ({ obtenerProductos: vi.fn().mockResolvedValue([]) }));
vi.mock("../../materiales/services/materialGateway.js", () => ({
  materialGateway: { obtenerMaterialesActivos: vi.fn().mockResolvedValue([]) }
}));
vi.mock("../../materiales/pages/MaterialModal.jsx", () => ({ default: () => null }));
vi.mock("../components/ModeloPlantillaProductivaFields.jsx", () => ({ default: () => null }));

import ModelosForm from "./ModelosForm.jsx";

it("al quitar un material quita también sus insumos y operaciones", async () => {
  const user = userEvent.setup();
  obtenerModeloPorId.mockResolvedValue({
    id: 18,
    codigo: "CP",
    nombre: "CONCHA CON PALETA",
    familiaId: 4,
    activo: true,
    materiales: [
      { id: 5, codigo: "P", nombre: "POLIPROPILENO" },
      { id: 8, codigo: "F", nombre: "FORMAICA" }
    ],
    categorias: [{
      id: 36,
      codigo: "01",
      nombre: "PRIMARIA",
      insumos: [{ id: 1, materialId: 5, cantidad: 2 }, { id: 1, materialId: 8, cantidad: 3 }],
      operaciones: [{ id: 27, materialId: 5, cantidad: 1 }, { id: 27, materialId: 8, cantidad: 1 }]
    }]
  });
  actualizarModelo.mockResolvedValue({ id: 18 });

  render(<MemoryRouter><ModelosForm modeloId="18" /></MemoryRouter>);

  await user.click(await screen.findByRole("button", { name: "Quitar material FORMAICA" }));
  await user.click(screen.getByRole("button", { name: /guardar cambios/i }));

  await waitFor(() => expect(actualizarModelo).toHaveBeenCalledTimes(1));
  const enviado = actualizarModelo.mock.calls[0][1];
  expect(enviado.materiales).toEqual([5]);
  expect(enviado.categorias[0].insumos.map((item) => item.materialId)).toEqual([5]);
  expect(enviado.categorias[0].operaciones.map((item) => item.materialId)).toEqual([5]);
});
