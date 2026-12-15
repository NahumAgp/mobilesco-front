import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const servicio = vi.hoisted(() => ({ obtenerAlmacenes: vi.fn(), obtenerInsumosUbicados: vi.fn(), obtenerAcomodo: vi.fn(), guardarAcomodo: vi.fn() }));
vi.mock("../services/almacenes.js", () => servicio);
vi.mock("../../../auth/services/authService.js", () => ({ getUser: () => ({}), hasPermission: () => true }));

import MapaAlmacenPage from "./MapaAlmacenPage";

const abrir = (url = "/insumos/almacenes/mapa") =>
  render(<MemoryRouter initialEntries={[url]}><MapaAlmacenPage /></MemoryRouter>);

describe("MapaAlmacenPage", () => {
  beforeEach(() => {
    servicio.obtenerAlmacenes.mockResolvedValue([
      { id: 1, nombre: "Carpintería", insumosActivos: 0 },
      { id: 2, nombre: "Generales", insumosActivos: 3 },
    ]);
    servicio.obtenerAcomodo.mockResolvedValue([{ anaquel: "C", zona: "Pared norte" }]);
    servicio.obtenerInsumosUbicados.mockResolvedValue([
      { id: 10, codigo: "TOR-1", nombre: "Tornillo", ubicacion: "C", fila: "4", columna: "C43", disponible: 2, stockMinimo: 5, unidad: "pz" },
      { id: 11, codigo: "PIN-1", nombre: "Pintura negra", ubicacion: "A", fila: "1", columna: "", disponible: 9, stockMinimo: 5, unidad: "L" },
      { id: 12, codigo: "LIJ-1", nombre: "Lija", ubicacion: null, fila: null, columna: null, disponible: 1, stockMinimo: null, unidad: "pz" },
    ]);
  });

  it("abre el almacén con más insumos y muestra el contenido de la casilla elegida", async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByRole("button", { name: "Anaquel C, fila 4, columna 3: 1 insumo" }));
    expect(servicio.obtenerInsumosUbicados).toHaveBeenCalledWith(2);
    const detalle = within(screen.getByRole("complementary"));
    expect(detalle.getByRole("link", { name: "Tornillo" })).toHaveAttribute("href", "/insumos/10");
    expect(detalle.getByText("2 pz")).toBeInTheDocument();
    expect(detalle.getByText("Stock bajo")).toBeInTheDocument();
  });

  it("al buscar señala la casilla y dice en qué lugar está", async () => {
    const user = userEvent.setup();
    abrir();
    await screen.findByRole("button", { name: "Anaquel A, fila 1: 1 insumo" });
    await user.type(screen.getByLabelText("Buscar insumo en el mapa"), "pintura");
    expect(screen.getByRole("button", { name: "Anaquel A, fila 1: 1 insumo, coinciden 1" })).toBeInTheDocument();
    expect(screen.getByText(/PIN-1 · Anaquel A, fila 1/)).toBeInTheDocument();
    expect(screen.getByText("1 insumo en 1 casilla")).toBeInTheDocument();
  });

  it("muestra los anaqueles por pared y guarda el acomodo nuevo", async () => {
    const user = userEvent.setup();
    servicio.guardarAcomodo.mockImplementation((_, anaqueles) => Promise.resolve(anaqueles));
    abrir();
    expect(await screen.findByRole("heading", { name: "Pared norte" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Anaquel C 1", "Anaquel A 1"]);

    await user.click(screen.getByRole("button", { name: "Acomodar anaqueles" }));
    const nombre = screen.getByLabelText("Nombre de la pared 1");
    await user.clear(nombre);
    expect(screen.getByRole("button", { name: "Guardar acomodo" })).toBeDisabled();
    await user.type(nombre, "Entrada");
    await user.click(screen.getByRole("button", { name: "Guardar acomodo" }));
    expect(servicio.guardarAcomodo).toHaveBeenCalledWith(2, [{ anaquel: "C", zona: "Entrada" }, { anaquel: "A", zona: null }]);
    expect(await screen.findByRole("heading", { name: "Entrada" })).toBeInTheDocument();
  });

  it("si no se puede guardar avisa y conserva lo acomodado", async () => {
    const user = userEvent.setup();
    servicio.guardarAcomodo.mockRejectedValue(new Error("Sin conexión"));
    abrir();
    await user.click(await screen.findByRole("button", { name: "Acomodar anaqueles" }));
    await user.click(screen.getByRole("button", { name: "Quitar Pared norte" }));
    await user.click(screen.getByRole("button", { name: "Guardar acomodo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin conexión");
    expect(screen.queryByLabelText("Nombre de la pared 1")).not.toBeInTheDocument();
  });

  it("respeta el almacén de la dirección y deja consultar lo que no tiene ubicación", async () => {
    const user = userEvent.setup();
    abrir("/insumos/almacenes/mapa?almacenId=1");
    await user.click(await screen.findByRole("button", { name: "Sin ubicación: 1 insumo" }));
    expect(servicio.obtenerInsumosUbicados).toHaveBeenCalledWith(1);
    expect(screen.getByRole("link", { name: "Lija" })).toBeInTheDocument();
  });
});
