import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../utils/documentLogo.js", () => ({ obtenerLogoDocumentoPng: vi.fn().mockResolvedValue(null) }));
vi.mock("../../../services/api", () => ({ default: vi.fn().mockRejectedValue(new Error("sin red")) }));

import { enviarCotizacionWhatsApp, normalizarWhatsApp, resultadoWhatsAppTexto, urlWhatsApp } from "./cotizacionPdf.js";

const cotizacion = {
  id: 7, folio: "COT-2026-00007", clienteId: 81, clienteNombre: "Colegio Norte",
  clienteWhatsapp: "449 123 4567", fechaEmision: "2026-11-23", fechaVencimiento: "2026-12-08",
  detalles: [{ sku: "ESC-001", nombre: "Silla escolar", cantidad: 2, precioUnitario: 100, importe: 200 }],
  subtotalVenta: 200, montoDescuento: 0, flete: 0, ivaPorcentaje: 16, montoIva: 32, total: 232,
};

describe("envío de cotización por WhatsApp sin API de pago", () => {
  let abrir, ventana;
  beforeEach(() => {
    ventana = { opener: window, closed: false, location: {}, close: vi.fn() };
    abrir = vi.spyOn(window, "open").mockReturnValue(ventana);
    URL.createObjectURL = vi.fn(() => "blob:pdf");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("normaliza números mexicanos y arma el enlace wa.me", () => {
    expect(normalizarWhatsApp("(449) 123-4567")).toBe("524491234567");
    expect(normalizarWhatsApp("+52 1 449 123 4567")).toBe("5214491234567");
    expect(urlWhatsApp("4491234567", "Hola mundo")).toBe("https://wa.me/524491234567?text=Hola%20mundo");
  });

  it("en computadora descarga el PDF y abre el chat del cliente con el mensaje", async () => {
    const resultado = await enviarCotizacionWhatsApp(cotizacion);

    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
    expect(abrir).toHaveBeenCalledWith("about:blank", "_blank");
    const url = ventana.location.href;
    expect(url).toMatch(/^https:\/\/wa\.me\/524491234567\?text=/);
    expect(decodeURIComponent(url)).toBe("https://wa.me/524491234567?text=Hola Colegio Norte, te comparto la cotización. Quedo atento a tus comentarios.");
    expect(decodeURIComponent(url)).not.toContain("COT-2026-00007");
    expect(resultado).toMatchObject({ modo: "chat", abierto: true, sinNumero: false });
  });

  it("sin número registrado deja elegir el contacto en WhatsApp", async () => {
    const resultado = await enviarCotizacionWhatsApp({ ...cotizacion, clienteWhatsapp: "" });
    expect(ventana.location.href).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(resultadoWhatsAppTexto(resultado, cotizacion.folio)).toContain("elige el contacto");
  });

  it("avisa cuando el navegador bloquea la ventana", async () => {
    abrir.mockReturnValue(null);
    const resultado = await enviarCotizacionWhatsApp(cotizacion);
    expect(resultado.abierto).toBe(false);
    expect(resultadoWhatsAppTexto(resultado, cotizacion.folio)).toContain("bloqueó");
  });
});
