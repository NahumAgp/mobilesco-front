import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CobrosVenta from "./CobrosVenta.jsx";
import { registrarPagoVenta } from "../services/pedidosVenta";

let permitido = true;
vi.mock("../../auth/services/authService", () => ({ getUser: () => ({}), hasPermission: () => permitido }));
vi.mock("../services/pedidosVenta", () => ({ registrarPagoVenta: vi.fn(), anularPagoVenta: vi.fn(), cambiarFechaLimitePago: vi.fn() }));

const venta = { id: 8, total: 1000, estado: "CONFIRMADO" };
const cuenta = { cobro: { pagado: 0, saldo: 1000, estado: "PENDIENTE", fechaLimitePago: null }, pagos: [] };

describe("pagos de una venta", () => {
  beforeEach(() => { permitido = true; registrarPagoVenta.mockReset(); });

  it("registra el primer pago como anticipo", async () => {
    const onCambio = vi.fn();
    registrarPagoVenta.mockResolvedValue(cuenta);
    render(<CobrosVenta venta={venta} cuenta={cuenta} onCambio={onCambio} />);
    fireEvent.change(screen.getByLabelText("Monto"), { target: { value: "400" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar pago" }));
    await waitFor(() => expect(onCambio).toHaveBeenCalledWith(cuenta));
    expect(registrarPagoVenta).toHaveBeenCalledWith(8, expect.objectContaining({ tipo: "ANTICIPO", monto: 400, solicitudId: expect.any(String) }));
  });

  it("sólo consulta cuando no hay permiso para registrar", () => {
    permitido = false;
    render(<CobrosVenta venta={venta} cuenta={cuenta} onCambio={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
  });
});
