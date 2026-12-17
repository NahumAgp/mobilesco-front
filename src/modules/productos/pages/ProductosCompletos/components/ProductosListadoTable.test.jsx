import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import ProductosListadoTable from "./ProductosListadoTable.jsx";

it("agrupa variantes por modelo y conserva acciones de cada producto", async () => {
  const user = userEvent.setup();
  const onEditar = vi.fn();
  const onVerModelo = vi.fn();
  const onAgregarVariante = vi.fn();
  render(<MemoryRouter><ProductosListadoTable
    data={[
      { id: 1, sku: "PUP-NEG", nombre: "PUPITRE NEGRO", modeloId: 10, modeloNombre: "Pupitre", familiaNombre: "Pupitres", colorNombre: "Negro", activo: true },
      { id: 2, sku: "PUP-AZU", nombre: "PUPITRE AZUL", modeloId: 10, modeloNombre: "Pupitre", familiaNombre: "Pupitres", colorNombre: "Azul", activo: true }
    ]}
    onEditar={onEditar}
    onVerModelo={onVerModelo}
    onAgregarVariante={onAgregarVariante}
  /></MemoryRouter>);

  expect(screen.getByText("1 modelo en esta página")).toBeInTheDocument();
  expect(screen.queryByText("PUPITRE NEGRO")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Mostrar variantes de Pupitre" }));
  expect(screen.getByText("PUPITRE NEGRO")).toBeInTheDocument();
  expect(screen.getByText("PUPITRE AZUL")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Agregar variantes" }));
  expect(onAgregarVariante).toHaveBeenCalledWith(10);
  await user.click(screen.getByRole("button", { name: "Editar modelo" }));
  expect(onVerModelo).toHaveBeenCalledWith(10);
  await user.click(within(screen.getByText("PUPITRE NEGRO").closest("tr")).getByText("PUPITRE NEGRO"));
  expect(onEditar).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
});
