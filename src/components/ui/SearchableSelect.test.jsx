import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import SearchableSelect from "./SearchableSelect.jsx";

const FAMILIAS = [
  { id: 1, nombre: "Escolar › Módulos de recepción" },
  { id: 2, nombre: "Escolar › Pupitres" },
  { id: 3, nombre: "Oficina › Sillas" }
];

const opciones = () => screen.queryAllByRole("button").map((boton) => boton.textContent).filter((texto) => texto.includes("›"));

describe("SearchableSelect", () => {
  it("encuentra opciones aunque se escriba sin acentos ni mayúsculas", async () => {
    render(<SearchableSelect options={FAMILIAS} value="" onChange={() => {}} />);
    await userEvent.type(screen.getByRole("textbox"), "MODULOS DE RECEPCION");
    expect(opciones()).toEqual(["Escolar › Módulos de recepción"]);
  });

  it("busca cada palabra por separado, en cualquier orden", async () => {
    render(<SearchableSelect options={FAMILIAS} value="" onChange={() => {}} />);
    await userEvent.type(screen.getByRole("textbox"), "recepción  escolar");
    expect(opciones()).toEqual(["Escolar › Módulos de recepción"]);
  });

  it("muestra el texto de vacío cuando nada coincide", async () => {
    render(<SearchableSelect options={FAMILIAS} value="" onChange={() => {}} emptyText="Ninguna coincide" />);
    await userEvent.type(screen.getByRole("textbox"), "mesas");
    expect(screen.getByText("Ninguna coincide")).toBeInTheDocument();
  });
});
