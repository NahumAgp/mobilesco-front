import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import NivelesModeloEditor from "./NivelesModeloEditor.jsx";
import { moverNivel } from "../utils/niveles.js";

function Editor({ inicial }) {
  const [niveles, setNiveles] = useState(inicial);
  return <NivelesModeloEditor niveles={niveles} onChange={setNiveles} />;
}

const existentes = [
  { id: 1, codigo: "01", nombre: "Primaria", insumos: [], operaciones: [] },
  { id: 2, codigo: "02", nombre: "Secundaria", insumos: [], operaciones: [] },
];
const filas = () => within(screen.getByRole("list", { name: "Niveles o tamaños del modelo" })).getAllByRole("listitem");
const nombreDe = (fila) => within(fila).getByRole("textbox").value;

describe("NivelesModeloEditor", () => {
  it("agrega niveles propios del modelo con el siguiente número y no repite nombres", async () => {
    const user = userEvent.setup();
    render(<Editor inicial={existentes} />);

    await user.type(screen.getByLabelText("Nombre del nuevo nivel o tamaño"), "Preescolar{Enter}");
    expect(filas()).toHaveLength(3);
    expect(within(filas()[2]).getByText("03")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Nombre del nuevo nivel o tamaño"), "primaria{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("Ya existe «primaria» en este modelo.");
    expect(filas()).toHaveLength(3);
  });

  it("al arrastrar intercambia los números: Secundaria pasa a 01 y Primaria a 02", () => {
    render(<Editor inicial={existentes} />);
    const [primaria, secundaria] = filas();

    fireEvent.dragStart(secundaria, { dataTransfer: { setData: () => {}, effectAllowed: "" } });
    fireEvent.dragOver(primaria);
    fireEvent.drop(primaria);

    const [uno, dos] = filas();
    expect(nombreDe(uno)).toBe("Secundaria");
    expect(within(uno).getByText("01")).toBeInTheDocument();
    expect(within(uno).getByText("antes 02")).toBeInTheDocument();
    expect(nombreDe(dos)).toBe("Primaria");
    expect(within(dos).getByText("02")).toBeInTheDocument();
  });

  it("también ordena con los botones de subir y bajar", async () => {
    const user = userEvent.setup();
    render(<Editor inicial={existentes} />);

    await user.click(screen.getByRole("button", { name: "Bajar Primaria" }));
    expect(filas().map(nombreDe)).toEqual(["Secundaria", "Primaria"]);
  });

  it("moverNivel no muta la lista original", () => {
    const lista = ["a", "b", "c"];
    expect(moverNivel(lista, 2, 0)).toEqual(["c", "a", "b"]);
    expect(lista).toEqual(["a", "b", "c"]);
  });
});
