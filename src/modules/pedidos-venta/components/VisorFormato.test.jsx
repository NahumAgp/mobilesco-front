import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VisorFormato from "./VisorFormato.jsx";
import { obtenerFoliosHoja, registrarFolioHoja } from "../services/pedidosVenta";
import { imprimirHtml } from "../utils/formatosMembretados.js";

vi.mock("../services/pedidosVenta", () => ({ obtenerFoliosHoja: vi.fn(), registrarFolioHoja: vi.fn() }));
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
const abrir = (tipo) => render(<MemoryRouter><VisorFormato tipo={tipo} venta={venta} cuenta={{ pagos: [] }} onClose={vi.fn()} /></MemoryRouter>);

describe("visor de formatos membretados", () => {
  beforeEach(() => {
    registrarFolioHoja.mockReset().mockResolvedValue({});
    imprimirHtml.mockClear();
    obtenerFoliosHoja.mockReset().mockResolvedValue({ registros: [], siguientes: { PEDIDO: "809", RECIBO_ENTREGA: "121" } });
  });

  it("sugiere el siguiente folio, lo registra y al imprimir manda sólo los datos", async () => {
    abrir("PEDIDO");
    const folio = await screen.findByLabelText(/Folio de la hoja membretada/);
    expect(folio).toHaveValue("809");
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    await waitFor(() => expect(imprimirHtml).toHaveBeenCalled());
    expect(registrarFolioHoja).toHaveBeenCalledWith(12, "PEDIDO", "809");
    const [html] = imprimirHtml.mock.calls[0];
    expect(html).toContain("ESCUELA NORTE");
    expect(html).not.toContain("hf-formato");
    expect(await screen.findByRole("status")).toHaveTextContent("Hoja Nº 809 registrada en PV-2026-00012");
  });

  it("no imprime si la hoja ya se usó en otra venta", async () => {
    registrarFolioHoja.mockRejectedValue(new Error("La hoja de pedido Nº 809 ya se usó en la venta PV-2026-00009"));
    abrir("PEDIDO");
    await screen.findByLabelText(/Folio de la hoja membretada/);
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
