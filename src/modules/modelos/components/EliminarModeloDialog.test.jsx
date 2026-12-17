import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EliminarModeloDialog from "./EliminarModeloDialog.jsx";
import { describirMovimientos } from "../utils/eliminacion.js";
import { eliminarModelo, quitarModeloDeLista, revisarEliminacionModelo } from "../services/modelos.js";

vi.mock("../services/modelos.js", () => ({
  eliminarModelo: vi.fn(),
  quitarModeloDeLista: vi.fn(),
  revisarEliminacionModelo: vi.fn()
}));

const modelo = { id: 7, codigo: "CP", nombre: "CONCHA" };

describe("EliminarModeloDialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sin ventas confirma y borra el modelo con sus productos", async () => {
    revisarEliminacionModelo.mockResolvedValue({ productos: 12, puedeEliminar: true });
    eliminarModelo.mockResolvedValue(null);
    const onEliminado = vi.fn();
    render(<EliminarModeloDialog modelo={modelo} onCerrar={vi.fn()} onEliminado={onEliminado} />);

    expect(await screen.findByText("¿Eliminar el modelo CP · CONCHA?")).toBeInTheDocument();
    expect(screen.getByText(/junto con 12 productos/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(onEliminado).toHaveBeenCalledWith("Modelo eliminado"));
    expect(eliminarModelo).toHaveBeenCalledWith(7);
    expect(quitarModeloDeLista).not.toHaveBeenCalled();
  });

  it("con ventas ofrece quitarlo de la lista", async () => {
    revisarEliminacionModelo.mockResolvedValue({ productos: 3, pedidosVenta: 2, cotizaciones: 1, puedeEliminar: false });
    quitarModeloDeLista.mockResolvedValue(null);
    const onEliminado = vi.fn();
    render(<EliminarModeloDialog modelo={modelo} onCerrar={vi.fn()} onEliminado={onEliminado} />);

    expect(await screen.findByText("No se puede eliminar CP · CONCHA")).toBeInTheDocument();
    expect(screen.getByText(/Tiene 2 pedidos de venta y 1 cotización/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Quitar de la lista" }));

    await waitFor(() => expect(onEliminado).toHaveBeenCalledWith("Modelo quitado de la lista"));
    expect(quitarModeloDeLista).toHaveBeenCalledWith(7);
    expect(eliminarModelo).not.toHaveBeenCalled();
  });

  it("cancelar no hace nada", async () => {
    revisarEliminacionModelo.mockResolvedValue({ productos: 0, puedeEliminar: true });
    const onCerrar = vi.fn();
    render(<EliminarModeloDialog modelo={modelo} onCerrar={onCerrar} onEliminado={vi.fn()} />);

    await screen.findByText("¿Eliminar el modelo CP · CONCHA?");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCerrar).toHaveBeenCalled();
    expect(eliminarModelo).not.toHaveBeenCalled();
  });

  it("describe los movimientos en español", () => {
    expect(describirMovimientos({ ordenesProduccion: 1, inventarioTerminado: 2 }))
      .toBe("1 orden de producción y 2 registros de producto terminado");
  });
});
