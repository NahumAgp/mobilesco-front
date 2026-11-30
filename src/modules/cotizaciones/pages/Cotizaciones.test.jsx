import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { listarCotizaciones, eliminarCotizacion, cambiarEstadoCotizacion, asociarClienteParaPedido, crearPedidoDesdeCotizacion, obtenerCotizacion } = vi.hoisted(() => ({
  listarCotizaciones: vi.fn(), eliminarCotizacion: vi.fn(), cambiarEstadoCotizacion: vi.fn(),
  asociarClienteParaPedido: vi.fn(), crearPedidoDesdeCotizacion: vi.fn(), obtenerCotizacion: vi.fn(),
}));
vi.mock("../services/cotizaciones", () => ({
  listarCotizaciones, eliminarCotizacion, cambiarEstadoCotizacion,
  obtenerCotizacion, asociarClienteParaPedido, exportarExcelCotizaciones: vi.fn(),
}));
vi.mock("../../auth/services/authService", () => ({ getUser: () => ({}), hasPermission: () => true }));
vi.mock("../../pedidos-venta/services/pedidosVenta", () => ({ crearPedidoDesdeCotizacion }));
vi.mock("../utils/cotizacionPdf", () => ({
  descargarPdfCotizacion: vi.fn(), enviarCotizacionWhatsApp: vi.fn(), prepararVentanaWhatsApp: vi.fn(() => null), resultadoWhatsAppTexto: vi.fn(() => ""),
  reunirDatosCotizacion: vi.fn().mockResolvedValue({ cliente: null, config: null }),
  clienteHoja: (c) => ({ nombre: c.clienteNombre.toUpperCase(), direccion: "", ciudad: "", codigoPostal: "", rfc: "", correo: "", telefono: "" }),
  descripcionPartida: (d) => d.nombre,
  totalesCotizacion: (c) => ({ subtotal: c.total, descuento: 0, flete: 0, ivaPorcentaje: 16, iva: 0, total: c.total }),
}));
vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoUrl: vi.fn().mockResolvedValue("") }));
vi.mock("../utils/reporteCotizaciones", () => ({ descargarReporteCotizaciones: vi.fn(), descargarExcelCotizaciones: vi.fn() }));

import Cotizaciones from "./Cotizaciones.jsx";

function Destino() {
  const location = useLocation();
  return <div>Destino: {location.pathname}{location.search}</div>;
}

const fecha = (dias) => {
  const date = new Date();
  date.setDate(date.getDate() + dias);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const cotizacion = (estado = "BORRADOR") => ({
  id: 7, folio: "COT-2026-00007", clienteNombre: "Colegio Norte", fechaEmision: fecha(-1),
  fechaVencimiento: fecha(2), estado, total: 1500,
});

describe("tabla de cotizaciones", () => {
  beforeEach(() => {
    sessionStorage.clear();
    listarCotizaciones.mockReset().mockResolvedValue({ content: [cotizacion()], totalPages: 1 });
    eliminarCotizacion.mockReset().mockResolvedValue(null);
    cambiarEstadoCotizacion.mockReset();
    asociarClienteParaPedido.mockReset();
    crearPedidoDesdeCotizacion.mockReset();
    obtenerCotizacion.mockReset().mockResolvedValue({ ...cotizacion("PENDIENTE"), detalles: [{ id: 1, sku: "ESC-1", nombre: "Silla escolar", cantidad: 2, precioUnitario: 750, importe: 1500 }] });
  });
  afterEach(() => vi.restoreAllMocks());

  it("pide dos confirmaciones antes de eliminar un borrador", async () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<MemoryRouter><Cotizaciones /></MemoryRouter>);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Eliminar COT-2026-00007" }, { timeout: 4000 }));

    await waitFor(() => expect(eliminarCotizacion).toHaveBeenCalledWith(7));
    expect(confirmar).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button", { name: "Eliminar COT-2026-00007" })).not.toBeInTheDocument();
  });

  it("impide volver a borrador y permite actualizar el estado desde la fila", async () => {
    listarCotizaciones.mockResolvedValue({ content: [cotizacion("PENDIENTE")], totalPages: 1 });
    cambiarEstadoCotizacion.mockResolvedValue(cotizacion("ENVIADA"));
    render(<MemoryRouter><Cotizaciones /></MemoryRouter>);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Estado de COT-2026-00007: Pendiente" }, { timeout: 4000 }));
    const menu = screen.getByRole("listbox", { name: "Estado de COT-2026-00007" });

    expect(within(menu).queryByRole("option", { name: "Borrador" })).not.toBeInTheDocument();
    await user.click(within(menu).getByRole("option", { name: "Enviada" }));

    await waitFor(() => expect(cambiarEstadoCotizacion).toHaveBeenCalledWith(7, "ENVIADA"));
    expect(await screen.findByRole("button", { name: "Estado de COT-2026-00007: Enviada" })).toBeInTheDocument();
    expect(screen.getByText("Por vencer")).toBeInTheDocument();
  });

  it("abre la hoja de la cotización al seleccionar la fila", async () => {
    render(<MemoryRouter><Cotizaciones /></MemoryRouter>);
    const user = userEvent.setup();

    await user.click(await screen.findByText("Colegio Norte", {}, { timeout: 4000 }));

    const hoja = await screen.findByRole("article", { name: "Cotización COT-2026-00007" });
    expect(obtenerCotizacion).toHaveBeenCalledWith(7);
    expect(within(hoja).getByText("SILLA ESCOLAR")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("no abre la hoja al usar el estado o las acciones de la fila", async () => {
    listarCotizaciones.mockResolvedValue({ content: [cotizacion("PENDIENTE")], totalPages: 1 });
    render(<MemoryRouter><Cotizaciones /></MemoryRouter>);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Estado de COT-2026-00007: Pendiente" }, { timeout: 4000 }));
    await user.click(screen.getByTitle("Descargar PDF"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("filtra por estado desde el menú y se quita con la x", async () => {
    render(<MemoryRouter><Cotizaciones /></MemoryRouter>);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Estado" }));
    await user.click(within(screen.getByRole("listbox", { name: "Estado" })).getByRole("option", { name: "Pendiente" }));

    await waitFor(() => expect(listarCotizaciones).toHaveBeenLastCalledWith(expect.objectContaining({ estado: "PENDIENTE" })), { timeout: 4000 });
    await user.click(screen.getByRole("button", { name: "Quitar filtro Estado" }));
    await waitFor(() => expect(listarCotizaciones).toHaveBeenLastCalledWith(expect.objectContaining({ estado: "" })), { timeout: 4000 });
  });

  it("retoma la cotización al registrar el cliente y crea el pedido", async () => {
    asociarClienteParaPedido.mockResolvedValue({ ...cotizacion("ACEPTADA"), clienteId: 81, detalles: [] });
    crearPedidoDesdeCotizacion.mockResolvedValue({ id: 93 });
    render(<MemoryRouter initialEntries={["/cotizaciones?cotizacion=7&clienteCreado=81"]}>
      <Routes><Route path="/cotizaciones" element={<Cotizaciones />} /><Route path="/pedidos-venta" element={<Destino />} /></Routes>
    </MemoryRouter>);

    expect(await screen.findByText("Destino: /pedidos-venta?pedido=93")).toBeInTheDocument();
    expect(asociarClienteParaPedido).toHaveBeenCalledWith("7", "81");
    expect(crearPedidoDesdeCotizacion).toHaveBeenCalledWith("7", {});
  });
});
