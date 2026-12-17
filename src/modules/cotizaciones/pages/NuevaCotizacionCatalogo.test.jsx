import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { obtenerClientesActivos, crearCotizacion, crearPedidoDesdeCatalogo, crearCliente } = vi.hoisted(() => ({
  obtenerClientesActivos: vi.fn(), crearCotizacion: vi.fn(), crearPedidoDesdeCatalogo: vi.fn(), crearCliente: vi.fn(),
}));
vi.mock("../../clientes/services/clientes", () => ({ obtenerClientesActivos, crearCliente }));
vi.mock("../services/cotizaciones", () => ({ crearCotizacion, obtenerCotizacion: vi.fn(), buscarProductosCotizables: vi.fn(), cotizarFlete: vi.fn() }));
vi.mock("../../pedidos-venta/services/pedidosVenta", () => ({ crearPedidoDesdeCatalogo }));
vi.mock("../components/FleteMapa", () => ({ default: () => <div>Mapa</div> }));

import NuevaCotizacion from "./NuevaCotizacion.jsx";

const carritoInicial = [{ id: 9, sku: "ESC-001", nombre: "Silla escolar", costoTotal: 100, cantidad: 2, utilidad: 35 }];

function Destino() {
  const location = useLocation();
  return <div>Destino: {location.pathname}{location.search}</div>;
}

function renderFormulario(flujoCatalogo, carrito = carritoInicial) {
  return render(<MemoryRouter initialEntries={[{
    pathname: "/cotizaciones/formal",
    state: { carritoInicial: carrito, cotizacionRapida: true, origenCatalogo: true, flujoCatalogo },
  }]}>
    <Routes>
      <Route path="/cotizaciones/formal" element={<NuevaCotizacion />} />
      <Route path="/cotizaciones" element={<Destino />} />
      <Route path="/productos/catalogo" element={<Destino />} />
      <Route path="/ventas/:id" element={<Destino />} />
    </Routes>
  </MemoryRouter>);
}

describe("formulario del catálogo", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("catalogo:carrito-cotizacion", JSON.stringify(carritoInicial));
    obtenerClientesActivos.mockReset();
    obtenerClientesActivos.mockResolvedValue([{ id: 2, codigo: "C-2", nombreVisual: "Cliente Norte" }]);
    crearCotizacion.mockReset();
    crearPedidoDesdeCatalogo.mockReset();
  });

  it("genera pedido con cliente y abre el pedido creado", async () => {
    crearPedidoDesdeCatalogo.mockResolvedValue({ id: 15, folio: "PV-2026-00015" });
    const user = userEvent.setup();
    renderFormulario("pedido");

    expect(screen.getByRole("heading", { name: "Generar pedido" })).toBeInTheDocument();
    await user.selectOptions(await screen.findByRole("combobox", { name: "Cliente" }), "2");
    await user.click(screen.getAllByRole("button", { name: "Generar pedido" })[0]);

    expect(crearPedidoDesdeCatalogo).toHaveBeenCalledWith(expect.objectContaining({
      clienteId: 2, estado: "PENDIENTE", detalles: [{ productoId: 9, cantidad: 2, utilidadPorcentaje: 35, colorEstructura: "NEGRO" }],
    }));
    expect(await screen.findByText("Destino: /ventas/15")).toBeInTheDocument();
    expect(localStorage.getItem("catalogo:carrito-cotizacion")).toBeNull();
  });

  it("pide RFC y dirección al registrar un cliente nuevo", async () => {
    crearCliente.mockReset().mockResolvedValue({ id: 30, codigo: "C-30", nombreVisual: "Escuela Sur" });
    const user = userEvent.setup();
    renderFormulario("cotizacion");

    await user.click(await screen.findByRole("button", { name: /Nuevo cliente/ }));
    await user.type(screen.getByLabelText("Razón social *"), "Escuela Sur");
    await user.type(screen.getByLabelText("R.F.C."), "esu800101ab1");
    await user.type(screen.getByLabelText("Calle"), "Av. Juárez");
    await user.type(screen.getByLabelText("Número exterior"), "45");
    await user.type(screen.getByLabelText("Colonia"), "Centro");
    await user.type(screen.getByLabelText("Código postal"), "42000");
    await user.type(screen.getByLabelText("Ciudad"), "Pachuca");
    await user.type(screen.getByLabelText("Estado"), "Hidalgo");
    await user.click(screen.getByRole("button", { name: "Crear y seleccionar" }));

    expect(crearCliente).toHaveBeenCalledWith(expect.objectContaining({
      razonSocial: "Escuela Sur", rfc: "ESU800101AB1", calle: "Av. Juárez", numeroExterior: "45", numeroInterior: null,
      colonia: "Centro", codigoPostal: "42000", ciudad: "Pachuca", estado: "Hidalgo",
    }));
  }, 20000);

  it("impide generar pedido sin cliente", async () => {
    const user = userEvent.setup();
    renderFormulario("pedido");
    await user.click(screen.getAllByRole("button", { name: "Generar pedido" })[0]);

    expect(screen.getByText("Selecciona un cliente para generar el pedido.")).toBeInTheDocument();
    expect(crearPedidoDesdeCatalogo).not.toHaveBeenCalled();
  });

  it("guarda cotización pendiente y abre su registro", async () => {
    crearCotizacion.mockResolvedValue({ id: 7, folio: "COT-2026-00007" });
    const user = userEvent.setup();
    renderFormulario("cotizacion");
    await user.click(screen.getAllByRole("button", { name: "Finalizar cotización" })[0]);

    expect(crearCotizacion).toHaveBeenCalledWith(expect.objectContaining({ estado: "PENDIENTE" }));
    expect(await screen.findByText("Destino: /cotizaciones?cotizacion=7")).toBeInTheDocument();
  });

  it("regresa al catálogo sin perder la selección ni las condiciones", async () => {
    const user = userEvent.setup();
    renderFormulario("cotizacion");

    await user.click(screen.getByRole("button", { name: "Agregar más productos" }));

    expect(await screen.findByText("Destino: /productos/catalogo")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("catalogo:carrito-cotizacion"))).toEqual([
      expect.objectContaining({ id: 9, cantidad: 2, utilidad: 35 }),
    ]);
    expect(JSON.parse(sessionStorage.getItem("cotizacion:regreso-catalogo"))).toEqual(
      expect.objectContaining({ ruta: "/cotizaciones/formal", flujoCatalogo: "cotizacion" }),
    );
  });

  it("muestra la utilidad heredada como lectura y la habilita al pulsar Editar", async () => {
    crearCotizacion.mockResolvedValue({ id: 8, folio: "COT-2026-00008" });
    const user = userEvent.setup();
    renderFormulario("cotizacion", [{ ...carritoInicial[0], utilidad: null }]);

    expect(screen.getByText("53.85%")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton", { name: "Utilidad de Silla escolar" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Editar Silla escolar" }));
    expect(screen.getByRole("spinbutton", { name: "Cantidad de Silla escolar" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Utilidad de Silla escolar" })).toHaveValue(53.85);
    await user.click(screen.getAllByRole("button", { name: "Finalizar cotización" })[0]);

    expect(crearCotizacion).toHaveBeenCalledWith(expect.objectContaining({
      margenPorcentaje: null,
      detalles: [{ productoId: 9, cantidad: 2, utilidadPorcentaje: 53.85, colorEstructura: "NEGRO" }],
    }));
  });
});
