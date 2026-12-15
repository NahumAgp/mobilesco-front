import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const auth = vi.hoisted(() => ({ getUser: vi.fn(() => ({})), hasPermission: vi.fn(() => true) }));
const api = vi.hoisted(() => ({ listarTrabajadoresMiArea: vi.fn(), registrarAvancesMiArea: vi.fn() }));
vi.mock("../../auth/services/authService", () => auth);
vi.mock("../services/ordenesProduccion", () => api);

import CapturaAvances from "./CapturaAvances.jsx";
import { agruparRutas } from "../utils/trabajoArea";

const tarea = (extra) => ({
  operacionId: 11, ordenId: 5, ordenFolio: "OP-5", partidaId: 7, sku: "SILLA", producto: "Silla", areaId: 1,
  area: "Herrería", operacion: "Soldar", secuencia: 1, estado: "PENDIENTE", cantidadPlaneada: 10,
  cantidadCompletada: 0, cantidadDisponible: 10, repeticionesPlaneadas: 10, materiales: [], propia: true, registrable: true,
  ...extra,
});

describe("CapturaAvances", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listarTrabajadoresMiArea.mockResolvedValue([{ id: 30, nombre: "Luis Pérez", areaId: 1, area: "Herrería" }]);
    api.registrarAvancesMiArea.mockResolvedValue([]);
    globalThis.crypto.randomUUID ||= () => "uuid";
  });

  it("en un área con responsable, los demás ven el paso sin poder capturar", () => {
    render(<CapturaAvances rutas={agruparRutas([tarea({ registrable: false })])} />);
    expect(screen.getByText("Lo registra el responsable del área")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("pide quién hizo las piezas y lo manda con el avance", async () => {
    const onRegistrado = vi.fn();
    render(<CapturaAvances rutas={agruparRutas([tarea()])} onRegistrado={onRegistrado} />);
    fireEvent.change(screen.getByRole("spinbutton", { name: /Piezas de Soldar/ }), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar 1 operación" }));
    expect(await screen.findByText("Elige quién hizo las piezas.")).toBeInTheDocument();
    expect(api.registrarAvancesMiArea).not.toHaveBeenCalled();

    await screen.findByRole("option", { name: "Luis Pérez · Herrería" });
    fireEvent.change(screen.getByRole("combobox", { name: "Quién hizo las piezas" }), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar 1 operación" }));

    await waitFor(() => expect(api.registrarAvancesMiArea).toHaveBeenCalledWith(expect.objectContaining({
      empleadoId: 30, avances: [{ operacionId: 11, cantidad: 3 }],
    })));
    expect(onRegistrado).toHaveBeenCalled();
  });
});
