import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SimpleDraftModal } from "./WizardDraftModal.jsx";

const LINEAS = [{ id: 1, nombre: "Escolar", codigo: "E" }, { id: 2, nombre: "Oficina", codigo: "O" }];
const FAMILIAS = [{ id: 4, nombre: "Módulos de recepción", lineaId: 1, lineaNombre: "Escolar", codigo: "M" }];

const abrirFamilia = () => render(
  <SimpleDraftModal show tipo="familia" lineas={LINEAS} existingItems={FAMILIAS} onClose={vi.fn()} onSave={vi.fn()} />
);

const elegirLinea = async (user, nombre) => {
  await user.click(screen.getByPlaceholderText("Seleccionar..."));
  await user.click(screen.getByRole("button", { name: new RegExp(nombre) }));
};

describe("SimpleDraftModal de familia", () => {
  it("avisa si la familia ya existe en otra línea con el mismo código", async () => {
    const user = userEvent.setup();
    abrirFamilia();
    await user.keyboard("Modulos de Recepcion");
    await elegirLinea(user, "Oficina");

    expect(screen.getByRole("alert")).toHaveTextContent("Ya existe la familia «Módulos de recepción» en la línea Escolar (código M)");
    // Es un aviso: en otra línea sí se permite si de verdad es otra familia.
    expect(screen.getByRole("button", { name: /Guardar/ })).toBeEnabled();
  });

  it("bloquea la misma familia dentro de la misma línea", async () => {
    const user = userEvent.setup();
    abrirFamilia();
    await user.keyboard("modulos de recepcion");
    await elegirLinea(user, "Escolar");

    expect(screen.getByText(/El nombre ya esta usado por un registro existente/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Guardar/ })).toBeDisabled();
  });
});
