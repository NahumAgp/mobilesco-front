import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VisorFormato from "./VisorFormato.jsx";
import { ajustarFolioFormato, obtenerFoliosHoja, obtenerFormatos, registrarFolioHoja } from "../services/pedidosVenta";
import { imprimirHtml } from "../utils/formatosMembretados.js";

vi.mock("../services/pedidosVenta", () => ({
  ajustarFolioFormato: vi.fn(), obtenerFoliosHoja: vi.fn(), obtenerFondoFormato: vi.fn(), obtenerFormatos: vi.fn(), registrarFolioHoja: vi.fn()
}));
vi.mock("../utils/pedidoPdf.js", async (original) => ({
  ...(await original()),
  reunirDatosPedido: vi.fn().mockResolvedValue({ cotizacion: null, cliente: { razonSocial: "Escuela Norte", telefono: "771 000 00 00" }, config: null }),
  descargarPdfPedido: vi.fn()
}));
vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn().mockResolvedValue(null) }));
vi.mock("../../ordenes-produccion/services/ordenesProduccion", () => ({ obtenerOrdenProduccion: vi.fn() }));
vi.mock("../utils/formatosMembretados.js", async (original) => ({ ...(await original()), imprimirHtml: vi.fn().mockResolvedValue() }));

globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };

const venta = {
  id: 12, folio: "PV-2026-00012", estado: "CONFIRMADO", clienteNombre: "Escuela Norte", fechaPedido: "2026-12-11", fechaCompromiso: "2026-12-21",
  total: 1160, cerradoPor: "Ana Ventas",
  detalles: [{ id: 1, sku: "SIL-1", nombre: "Silla", cantidadSolicitada: 10, cantidadEntregada: 4, precioUnitario: 100, importe: 1000 }]
};
const abrir = (tipo) => render(<MemoryRouter><VisorFormato tipo={tipo} venta={venta} cuenta={{ pagos: [] }} puedeEditar onClose={vi.fn()} /></MemoryRouter>);

describe("visor de formatos membretados", () => {
  beforeEach(() => {
    registrarFolioHoja.mockReset().mockResolvedValue({});
    imprimirHtml.mockClear();
    obtenerFormatos.mockReset().mockResolvedValue([]);
    ajustarFolioFormato.mockReset().mockResolvedValue({ folio: "815" });
    obtenerFoliosHoja.mockReset().mockResolvedValue({ registros: [], siguientes: { PEDIDO: "809", RECIBO_ENTREGA: "121" } });
  });

  it("usa solo el folio que sigue, lo registra y al imprimir manda sólo los datos", async () => {
    abrir("PEDIDO");
    expect(await screen.findByText("Nº 809", { selector: "strong" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/Folio de la hoja membretada/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    await waitFor(() => expect(imprimirHtml).toHaveBeenCalled());
    expect(registrarFolioHoja).toHaveBeenCalledWith(12, "PEDIDO", "809", 1);
    const [html] = imprimirHtml.mock.calls[0];
    expect(html).toContain("ESCUELA NORTE");
    expect(html).not.toContain("hf-formato");
    expect(await screen.findByRole("status")).toHaveTextContent("Hoja Nº 809 registrada en PV-2026-00012");
  });

  it("ajusta el folio y sigue desde el nuevo", async () => {
    abrir("PEDIDO");
    fireEvent.click(await screen.findByRole("button", { name: "Ajustar folio" }));
    fireEvent.change(screen.getByLabelText("Folio de la siguiente hoja"), { target: { value: "815" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar folio" }));
    expect(await screen.findByText("Nº 815", { selector: "strong" })).toBeInTheDocument();
    expect(ajustarFolioFormato).toHaveBeenCalledWith("PEDIDO", "815");
  });

  it("al reimprimir propone la misma hoja y deja elegir una nueva", async () => {
    obtenerFoliosHoja.mockResolvedValue({ registros: [{ id: 1, tipo: "PEDIDO", folio: "800", fechaRegistro: "2026-12-11T10:00:00Z", registradoPor: "ana" }], siguientes: { PEDIDO: "809" } });
    abrir("PEDIDO");
    expect(await screen.findByText("Este documento ya se imprimió en esa hoja.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Usar hoja nueva (Nº 809)" }));
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    await waitFor(() => expect(registrarFolioHoja).toHaveBeenCalledWith(12, "PEDIDO", "809", 1));
  });

  it("si otra venta tomó el folio propone el siguiente y no imprime", async () => {
    registrarFolioHoja.mockRejectedValue(new Error("La hoja de pedido Nº 809 ya se usó en la venta PV-2026-00009"));
    abrir("PEDIDO");
    await screen.findByText("Nº 809", { selector: "strong" });
    obtenerFoliosHoja.mockResolvedValue({ registros: [], siguientes: { PEDIDO: "810" } });
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ahora sigue el Nº 810");
    expect(screen.getByText("Nº 810", { selector: "strong" })).toBeInTheDocument();
    expect(imprimirHtml).not.toHaveBeenCalled();
  });

  it("imprime con el acomodo guardado", async () => {
    obtenerFormatos.mockResolvedValue([{ tipo: "PEDIDO", diseno: JSON.stringify({ campos: { cliente: { x: 77 } } }) }]);
    abrir("PEDIDO");
    await screen.findByText("Nº 809", { selector: "strong" });
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    await waitFor(() => expect(imprimirHtml).toHaveBeenCalled());
    expect(imprimirHtml.mock.calls[0][0]).toMatch(/left:77\.00mm[^>]*><span>ESCUELA NORTE/);
  });

  it("no imprime si no se pudo leer el acomodo guardado", async () => {
    obtenerFormatos.mockRejectedValue(new Error("Sin conexión"));
    abrir("PEDIDO");
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin conexión");
    expect(screen.getByRole("button", { name: "Imprimir" })).toBeDisabled();
  });

  it("no imprime si la hoja ya se usó en otra venta", async () => {
    registrarFolioHoja.mockRejectedValue(new Error("La hoja de pedido Nº 809 ya se usó en la venta PV-2026-00009"));
    abrir("PEDIDO");
    await screen.findByText("Nº 809", { selector: "strong" });
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("ya se usó en la venta PV-2026-00009");
    expect(imprimirHtml).not.toHaveBeenCalled();
  });

  it("pide el folio salvo en la prueba en hoja blanca, que imprime el formato completo", async () => {
    obtenerFoliosHoja.mockResolvedValue({ registros: [], siguientes: {} });
    abrir("RECIBO_ENTREGA");
    await screen.findByLabelText(/Folio de la hoja membretada/);
    expect(screen.getByLabelText("Cantidad a entregar de Silla")).toHaveValue(6);
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Captura el folio impreso");

    fireEvent.click(screen.getByLabelText(/Prueba en hoja blanca/));
    fireEvent.click(screen.getByRole("button", { name: "Imprimir prueba" }));
    await waitFor(() => expect(imprimirHtml).toHaveBeenCalled());
    expect(registrarFolioHoja).not.toHaveBeenCalled();
    expect(imprimirHtml.mock.calls[0][0]).toContain("hf-formato");
  });
});
