import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ComplementoEditor from "./ComplementoEditor.jsx";

vi.mock("../services/insumos.js", () => ({ obtenerInsumos: vi.fn(() => Promise.resolve([])) }));
vi.mock("../services/conjuntos.js", () => ({ guardarConjunto: vi.fn() }));

const formulario = (componentes) => ({
  nombre: "ASIENTO PREESCOLAR", descripcion: "", unidadMedidaId: 1, componentes, operaciones: [],
});

describe("ComplementoEditor", () => {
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
