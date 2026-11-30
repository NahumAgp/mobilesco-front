import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { importar, listar, permissions } = vi.hoisted(() => ({
  importar: vi.fn(),
  listar: vi.fn(),
  permissions: new Set()
}));

vi.mock("../services/cfdi.js", () => ({ importarFacturasXml: importar, obtenerFacturasCfdi: listar }));
vi.mock("../../auth/services/authService.js", () => ({
  getUser: vi.fn(() => ({ id: 1 })),
  hasPermission: vi.fn((user, permission) => permissions.has(permission))
}));

import FacturasCfdiPage from "./FacturasCfdiPage.jsx";

const renderPage = () => render(<MemoryRouter><FacturasCfdiPage /></MemoryRouter>);

describe("FacturasCfdiPage", () => {
  beforeEach(() => {
    importar.mockReset();
    listar.mockReset();
    permissions.clear();
    localStorage.clear();
    listar.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });
  });

  it("oculta la importación sin permiso", async () => {
    renderPage();
    await waitFor(() => expect(listar).toHaveBeenCalled());
    expect(screen.queryByTestId("zona-importacion")).not.toBeInTheDocument();
  });

  it("muestra el resultado por archivo, incluidos duplicados y errores", async () => {
    permissions.add("ACTION_CFDI_IMPORT");
    importar.mockResolvedValue([
      { nombreArchivo: "a.xml", exito: true, duplicada: false, facturaId: 5, mensaje: "Factura importada", conceptos: 3, conceptosConciliados: 1, emisorRfc: "PRO010101AB1", advertencias: ["No hay un proveedor registrado"] },
      { nombreArchivo: "b.xml", exito: true, duplicada: true, facturaId: 6, mensaje: "La factura ya estaba importada", conceptos: 1, conceptosConciliados: 1, advertencias: [] },
      { nombreArchivo: "c.xml", exito: false, mensaje: "Sólo se aceptan CFDI versión 4.0", advertencias: [] }
    ]);
    renderPage();
    const input = screen.getByLabelText("Archivos XML");
    fireEvent.change(input, { target: { files: [new File(["<a/>"], "a.xml"), new File(["<b/>"], "b.xml"), new File(["<c/>"], "c.xml")] } });

    expect(await screen.findByText("Factura importada")).toBeInTheDocument();
    expect(screen.getByText("La factura ya estaba importada")).toBeInTheDocument();
    expect(screen.getByText("Sólo se aceptan CFDI versión 4.0")).toBeInTheDocument();
    expect(screen.getByText(/No hay un proveedor registrado/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Conciliar" })).toHaveLength(2);
    expect(importar.mock.calls[0][0]).toHaveLength(3);
  });

  it("rechaza archivos que no son XML sin llamar al servidor", async () => {
    permissions.add("ACTION_CFDI_IMPORT");
    renderPage();
    fireEvent.change(screen.getByLabelText("Archivos XML"), { target: { files: [new File(["x"], "factura.pdf")] } });
    expect(await screen.findByText("Selecciona archivos con extensión .xml")).toBeInTheDocument();
    expect(importar).not.toHaveBeenCalled();
  });
});
