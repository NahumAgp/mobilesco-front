import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import RhPage from "./RhPage";
import MiRhPage from "./MiRhPage";
import { rhGet, rhPost } from "../services/rh";

vi.mock("../services/rh", () => ({ rhGet: vi.fn(), rhPost: vi.fn(), rhPut: vi.fn() }));
vi.mock("../../auth/services/authService", () => ({
  getUser: vi.fn(() => ({ permissions: ["VIEW_HR", "VIEW_EMPLOYEES", "ACTION_HR_MANAGE", "ACTION_HR_APPROVE"] })),
  hasPermission: vi.fn((_, code) => ["VIEW_HR", "VIEW_EMPLOYEES", "ACTION_HR_MANAGE", "ACTION_HR_APPROVE"].includes(code)),
}));

const pagina = (content) => ({ content, totalElements: content.length, number: 0, size: 50 });

const respuestas = {
  "/resumen": { empleadosActivos: 4, ausenciasPendientes: 1, vacantesAbiertas: 1, evaluacionesBorrador: 0 },
  "/equipo": [{ id: 5, nombre: "Luis", apellidoPaterno: "Ramos", activo: true, areaTrabajoNombre: "Corte" }],
  "/expedientes": [],
  "/tipos-ausencia": [{ id: 1, nombre: "Vacaciones", activo: true, requiereSaldo: true }],
  "/ausencias/pendientes": [{ id: 9, empleadoId: 5, tipoId: 1, desde: "2026-12-01", hasta: "2026-12-02", dias: 2, estado: "PENDIENTE" }],
  "/feriados": [],
  "/vacantes": [],
  "/empleados/5/expediente": { empleadoId: 5, puesto: "Cortador" },
  "/empleados/5/contratos": [],
  "/empleados/5/asignaciones": [],
  "/empleados/5/ausencias": pagina([]),
  "/empleados/5/asistencias": pagina([{ id: 31, empleadoId: 5, entrada: "2026-11-27T08:02:00", salida: "2026-11-27T17:00:00", origen: "USUARIO" }]),
  "/empleados/5/evaluaciones": [],
  "/me/tipos-ausencia": [{ id: 1, nombre: "Vacaciones", activo: true }],
  "/me": {
    empleadoId: 2, nombre: "Ana López", expediente: { puesto: "Auxiliar" },
    contratos: [], saldos: [], ausencias: [], asistencias: [], evaluaciones: [],
  },
};

beforeEach(() => {
  rhGet.mockReset(); rhPost.mockReset();
  rhGet.mockImplementation((path) => Promise.resolve(respuestas[path.split("?")[0]] ?? []));
  rhPost.mockResolvedValue({ id: 1 });
});
afterEach(cleanup);

describe("Recursos Humanos", () => {
  it("muestra el tablero de gestión separado del directorio de empleados", async () => {
    render(<MemoryRouter><RhPage /></MemoryRouter>);
    expect(await screen.findByText("4")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Directorio de empleados" })).toHaveAttribute("href", "/empleados");
    await userEvent.click(screen.getByRole("button", { name: /Reclutamiento/ }));
    expect(screen.getByText("Nueva vacante")).toBeInTheDocument();
  });

  it("aprueba una solicitud pendiente y recarga el tablero", async () => {
    render(<MemoryRouter><RhPage /></MemoryRouter>);
    await userEvent.click(await screen.findByRole("button", { name: /Ausencias/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Aprobar" }));
    await waitFor(() => expect(rhPost).toHaveBeenCalledWith("/ausencias/9/resolver", { estado: "APROBADA" }));
    await waitFor(() => expect(rhGet.mock.calls.filter(([p]) => p === "/resumen").length).toBeGreaterThan(1));
  });

  it("lee el historial de asistencia paginado de la persona seleccionada", async () => {
    render(<MemoryRouter><RhPage /></MemoryRouter>);
    await userEvent.click(await screen.findByRole("button", { name: /Asistencia/ }));
    await userEvent.selectOptions(await screen.findByRole("combobox"), "5");
    expect(await screen.findByText(/Salida: .* · USUARIO/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Corregir" })).toBeInTheDocument();
  });

  it("permite registrar asistencia sólo para el empleado vinculado", async () => {
    render(<MemoryRouter><MiRhPage /></MemoryRouter>);
    expect(await screen.findByText("Ana López")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Registrar entrada/ }));
    await waitFor(() => expect(rhPost).toHaveBeenCalledWith("/me/asistencia/entrada"));
  });
});
