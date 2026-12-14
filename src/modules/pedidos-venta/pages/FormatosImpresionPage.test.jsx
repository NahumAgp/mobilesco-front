import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FormatosImpresionPage from "./FormatosImpresionPage.jsx";
import { ajustarFolioFormato, guardarDisenoFormato, guardarFondoFormato, obtenerFormatos } from "../services/pedidosVenta";
import { DISENO_ORIGINAL } from "../utils/formatosMembretados.js";

vi.mock("../services/pedidosVenta", () => ({
  obtenerFormatos: vi.fn(), ajustarFolioFormato: vi.fn(), guardarDisenoFormato: vi.fn(), guardarFondoFormato: vi.fn(), obtenerFondoFormato: vi.fn(), quitarFondoFormato: vi.fn()
}));
vi.mock("../../configuracion/services/configuracionSistema.js", () => ({ obtenerConfiguracionSistema: vi.fn().mockResolvedValue(null) }));
vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn().mockResolvedValue(null) }));
vi.mock("../utils/leerEscaneo.js", () => ({ leerEscaneo: vi.fn(async (f) => f), aDataUrl: vi.fn(async () => "data:image/jpeg;base64,AAAA") }));

globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };

const abrir = () => render(<MemoryRouter initialEntries={["/ventas/formatos"]}><FormatosImpresionPage /></MemoryRouter>);
const guardado = () => JSON.parse(guardarDisenoFormato.mock.calls[0][1]);
const { cliente } = DISENO_ORIGINAL.PEDIDO.campos;

describe("editor de formatos de impresión", () => {
  beforeEach(() => {
    obtenerFormatos.mockReset().mockResolvedValue([
      { tipo: "PEDIDO", folioSiguiente: "809", diseno: null, fechaFondo: null }, { tipo: "ORDEN_PRODUCCION" }, { tipo: "RECIBO_ENTREGA" }
    ]);
    guardarDisenoFormato.mockReset().mockResolvedValue(null);
    guardarFondoFormato.mockReset().mockResolvedValue(null);
    ajustarFolioFormato.mockReset().mockResolvedValue({ folio: "815" });
  });

  it("arrastra un campo, lo guarda y permite deshacer", async () => {
    abrir();
    const campo = await screen.findByRole("button", { name: "Cliente" });
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeDisabled();
    fireEvent.pointerDown(campo, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(campo, { clientX: 130, clientY: 100 });
    fireEvent.pointerUp(campo);
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(guardarDisenoFormato).toHaveBeenCalledWith("PEDIDO", expect.any(String)));
    expect(guardado().campos.cliente.x).toBeGreaterThan(cliente.x + 5);
    expect(guardado().campos.cliente.y).toBeCloseTo(cliente.y, 1);
    expect(await screen.findByRole("status")).toHaveTextContent("Cambios guardados");
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(screen.getByRole("button", { name: "Deshacer" })).toBeDisabled();
  });

  it("mueve con las flechas y cambia la letra del campo elegido", async () => {
    abrir();
    const campo = await screen.findByRole("button", { name: "Cliente" });
    fireEvent.keyDown(campo, { key: "ArrowDown" });
    fireEvent.change(screen.getByLabelText("Tamaño de letra"), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Teléfono" }));
    expect(screen.queryByRole("button", { name: "Teléfono" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(guardarDisenoFormato).toHaveBeenCalled());
    expect(guardado().campos.cliente).toMatchObject({ pt: 12 });
    expect(guardado().campos.cliente.y).toBeCloseTo(cliente.y + 0.5, 1);
    expect(guardado().campos.telefono.oculto).toBe(true);
  });

  it("sube el escaneo y lo pone de fondo", async () => {
    const { container } = abrir();
    const archivo = new File(["x"], "hoja.png", { type: "image/png" });
    fireEvent.change(await screen.findByLabelText("Archivo del escaneo"), { target: { files: [archivo] } });
    await waitFor(() => expect(guardarFondoFormato).toHaveBeenCalledWith("PEDIDO", archivo));
    expect(await screen.findByText(/Escaneo guardado/)).toBeInTheDocument();
    expect(container.querySelector(".hf-escaneo")).not.toBeNull();
  });

  it("ajusta el folio de la siguiente hoja sin perder los cambios del acomodo", async () => {
    abrir();
    fireEvent.keyDown(await screen.findByRole("button", { name: "Cliente" }), { key: "ArrowDown" });
    const folio = screen.getByLabelText("Folio de la siguiente hoja");
    expect(folio).toHaveValue("809");
    fireEvent.change(folio, { target: { value: "815" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar folio" }));
    await waitFor(() => expect(ajustarFolioFormato).toHaveBeenCalledWith("PEDIDO", "815"));
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeEnabled();
  });
});
