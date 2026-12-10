import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ComplementoEditor from "./ComplementoEditor.jsx";

vi.mock("../services/insumos.js", () => ({ obtenerInsumos: vi.fn(() => Promise.resolve([])) }));
vi.mock("../services/conjuntos.js", () => ({ guardarConjunto: vi.fn() }));
vi.mock("../../unidades-medida/services/unidadMedidas.js", () => ({
  crearUnidadMedida: vi.fn(({ nombre, simbolo }) => Promise.resolve({ id: 30, nombre, simbolo })),
}));
vi.mock("../pages/InsumoForm.jsx", () => ({
  default: ({ onSave }) => <button type="button" onClick={() => onSave({ id: 91, nombre: "TRIPLAY 6MM", unidadMedida: { simbolo: "hoja" }, costoCotizacion: 300 })}>Guardar insumo</button>,
}));
vi.mock("../../operaciones/pages/OperacionModal.jsx", () => ({
  default: ({ onSave }) => <button type="button" onClick={() => onSave({ id: 92, codigo: "OP-9", nombre: "LIJAR", tiempoOperacion: 2, costoMinuto: 1.5 })}>Guardar operación</button>,
}));

function Editor({ inicial }) {
  const [form, setForm] = useState(inicial);
  return <ComplementoEditor valor={form} onChange={setForm} />;
}

const formulario = (componentes) => ({
  nombre: "ASIENTO PREESCOLAR", descripcion: "", unidadMedidaId: 1, componentes, operaciones: [],
});

describe("ComplementoEditor", () => {
  beforeEach(() => localStorage.clear());

  it("da de alta un insumo y una operación sin salir y los agrega al complemento", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["ACTION_INVENTORY_CREATE", "ACTION_OPERATIONS_CREATE"] }));
    const user = userEvent.setup();
    render(<Editor inicial={formulario([])} />);

    await user.click(screen.getByRole("button", { name: /Nuevo insumo/ }));
    await user.click(screen.getByRole("button", { name: "Guardar insumo" }));
    expect(screen.getByText("Unidad: hoja")).toBeInTheDocument();
    expect(screen.getByLabelText("Consumo de TRIPLAY 6MM en hoja")).toHaveValue(1);

    await user.click(screen.getByRole("button", { name: /Nueva operación/ }));
    await user.click(screen.getByRole("button", { name: "Guardar operación" }));
    expect(screen.getByLabelText("Veces de LIJAR")).toHaveValue(1);
    expect(screen.getByDisplayValue("ASIENTO PREESCOLAR")).toBeInTheDocument();
  });

  it("crea una unidad de medida y la deja seleccionada sin perder lo capturado", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["ACTION_MEASURE_UNITS_CREATE"] }));
    const user = userEvent.setup();
    render(<Editor inicial={{ ...formulario([]), unidadMedidaId: "" }} />);

    await user.click(screen.getByRole("button", { name: "Nueva unidad de medida" }));
    await user.type(screen.getByLabelText("Nombre de la unidad"), "JUEGO");
    await user.type(screen.getByLabelText("Símbolo"), "jgo");
    await user.click(screen.getByRole("button", { name: "Crear unidad" }));

    expect(await screen.findByRole("option", { name: "JUEGO (jgo)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Unidad")).toHaveValue("30");
    expect(screen.getByDisplayValue("ASIENTO PREESCOLAR")).toBeInTheDocument();
  });

  it("no ofrece altas sin permiso de catálogo", () => {
    render(<Editor inicial={formulario([])} />);
    expect(screen.queryByRole("button", { name: /Nuevo insumo/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Nueva operación/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva unidad de medida" })).not.toBeInTheDocument();
  });

  it("muestra la unidad del insumo en el renglón, el consumo y el costo", () => {
    render(<ComplementoEditor valor={formulario([
      { insumoId: 7, nombre: "BARNIZ", unidadMedida: "L", costoCotizacion: 120, consumo: 0.05, rendimiento: 32, mermaPorcentaje: "" },
    ])} onChange={() => {}} />);

    expect(screen.getByText("Unidad: L")).toBeInTheDocument();
    expect(screen.getByLabelText("Consumo de BARNIZ en L")).toHaveValue(0.05);
    expect(screen.getByText(/\/ L$/)).toBeInTheDocument();
  });

  it("avisa cuando el insumo no tiene unidad", () => {
    render(<ComplementoEditor valor={formulario([
      { insumoId: 8, nombre: "ADHESIVO", unidadMedida: "", costoCotizacion: 0, consumo: 1, rendimiento: "", mermaPorcentaje: "" },
    ])} onChange={() => {}} />);

    expect(screen.getByText("Unidad: sin unidad")).toBeInTheDocument();
    expect(screen.getByLabelText("Consumo de ADHESIVO")).toBeInTheDocument();
  });
});
