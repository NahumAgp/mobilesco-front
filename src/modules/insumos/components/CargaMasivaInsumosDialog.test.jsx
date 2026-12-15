import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CargaMasivaInsumosDialog from "./CargaMasivaInsumosDialog.jsx";
import { descargarPlantillaInsumos, procesarImportacionInsumos } from "../services/insumos.js";

vi.mock("../services/insumos.js", () => ({
  descargarPlantillaInsumos: vi.fn(),
  procesarImportacionInsumos: vi.fn(),
}));

const fila = (numero, accion, extra = {}) => ({
  numero, accion, insumoId: null, codigo: null, nombre: `Insumo ${numero}`, cambios: [], errores: [], avisos: [], ...extra,
});

const vista = {
  renglones: 4, nuevos: 1, actualizados: 1, sinCambios: 1, errores: 1, aplicados: 0, importado: false,
  filas: [
    fila(2, "NUEVO", { cambios: ["Alta con 500 de existencia"] }),
    fila(3, "ACTUALIZA", { codigo: "7500001", cambios: ["Stock mínimo: 5 → 10"], avisos: ["Existencia: 10 → 12 no se ajusta: activa «Ajustar existencias»"] }),
    fila(4, "SIN_CAMBIOS", { codigo: "7500002" }),
    fila(5, "ERROR", { errores: ["Falta la unidad de medida"] }),
  ],
};

const archivo = () => new File(["x"], "insumos.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

describe("carga de insumos desde Excel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });
  afterEach(() => vi.restoreAllMocks());

  it("revisa el archivo, muestra qué pasa con cada renglón e importa tras confirmar", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    procesarImportacionInsumos
      .mockResolvedValueOnce(vista)
      .mockResolvedValueOnce({ ...vista, aplicados: 2, importado: true });
    render(<CargaMasivaInsumosDialog onClose={vi.fn()} onImport={onImport} />);

    await user.upload(screen.getByLabelText("Archivo .xlsx"), archivo());
    await user.click(screen.getByRole("button", { name: "Revisar archivo" }));

    expect(await screen.findByText("1 nuevo · 1 cambia · 1 sin cambios · 1 con error")).toBeInTheDocument();
    const tabla = screen.getByRole("table");
    expect(within(tabla).getByText("Stock mínimo: 5 → 10")).toBeInTheDocument();
    expect(within(tabla).getByText("Falta la unidad de medida")).toBeInTheDocument();
    expect(within(tabla).queryByText("Insumo 4")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Mostrar los 1 sin cambios"));
    expect(within(tabla).getByText("Insumo 4")).toBeInTheDocument();
    expect(onImport).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Importar 2 insumos" }));

    expect(await screen.findByText("2 insumos guardados · 1 con error")).toBeInTheDocument();
    expect(onImport).toHaveBeenCalledOnce();
    expect(procesarImportacionInsumos).toHaveBeenNthCalledWith(1, expect.any(File), { ajustarExistencias: false });
    expect(procesarImportacionInsumos).toHaveBeenNthCalledWith(2, expect.any(File), { confirmar: true, ajustarExistencias: false });
  });

  it("al pedir ajustar existencias vuelve a revisar con esa opción", async () => {
    const user = userEvent.setup();
    procesarImportacionInsumos.mockResolvedValue(vista);
    render(<CargaMasivaInsumosDialog onClose={vi.fn()} puedeAjustarStock />);

    await user.upload(screen.getByLabelText("Archivo .xlsx"), archivo());
    await user.click(screen.getByRole("button", { name: "Revisar archivo" }));
    await screen.findByText("1 nuevo · 1 cambia · 1 sin cambios · 1 con error");
    await user.click(screen.getByRole("checkbox", { name: /Ajustar existencias/ }));

    expect(procesarImportacionInsumos).toHaveBeenLastCalledWith(expect.any(File), { ajustarExistencias: true });
  });

  it("sin permiso de ajustes no ofrece ajustar existencias y descarga el catálogo para editar", async () => {
    const user = userEvent.setup();
    descargarPlantillaInsumos.mockResolvedValue(new Blob(["x"]));
    URL.createObjectURL = vi.fn(() => "blob:plantilla");
    URL.revokeObjectURL = vi.fn();
    render(<CargaMasivaInsumosDialog onClose={vi.fn()} />);

    expect(screen.queryByRole("checkbox", { name: /Ajustar existencias/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Catálogo actual para editar/ }));

    expect(descargarPlantillaInsumos).toHaveBeenCalledWith(true);
  });
});
