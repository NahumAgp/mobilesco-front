import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const servicios = vi.hoisted(() => ({
  obtenerProductoPorId: vi.fn(),
  obtenerProductosPorModelo: vi.fn(),
  obtenerEstructuraCostos: vi.fn(),
  actualizarInsumoDeProducto: vi.fn(),
  actualizarOperacionDeProducto: vi.fn(),
  agregarInsumoAProducto: vi.fn(),
  agregarOperacionesMasivo: vi.fn(),
  eliminarInsumoDeProducto: vi.fn(),
  eliminarOperacionDeProducto: vi.fn(),
  reordenarOperaciones: vi.fn(),
  aplicarInsumosAVariantes: vi.fn(),
  aplicarOperacionesAVariantes: vi.fn(),
}));
vi.mock("../../services/productos.js", () => servicios);
const insumos = vi.hoisted(() => ({ obtenerInsumosActivos: vi.fn() }));
vi.mock("../../../insumos/services/insumos.js", () => insumos);
vi.mock("../../../operaciones/services/operaciones.js", () => ({ obtenerOperacionesActivas: vi.fn(async () => []) }));
vi.mock("../../../insumos/services/tiposInsumo.js", () => ({ obtenerTiposInsumo: vi.fn(async () => [{ codigo: "H", nombre: "Herreria" }, { codigo: "PL", nombre: "Plasticos" }]) }));
vi.mock("../../../configuracion/services/configuracionSistema.js", () => ({ obtenerConfiguracionSistema: vi.fn(async () => ({})) }));
vi.mock("../../utils/hojaCostosPdf.js", () => ({ imprimirPdfHojaCostos: vi.fn(async () => {}) }));

import HojaCostosPage from "./HojaCostosPage.jsx";

// Formato real de GET /productos/{id}: algunos campos vienen en snake_case.
const negro = {
  id: 1, sku: "BC-NE", nombre: "Banco concha negro", id_modelo: 30, nombre_modelo: "BANCO CONCHA",
  id_material: 5, nombre_material: "POLIPROPILENO", id_nivel: 9, nombre_nivel: "ESTÁNDAR", nombre_color: "NEGRO", colorHex: "#000", activo: true,
};
const amarillo = { ...negro, id: 2, sku: "BC-AM", nombre: "Banco concha amarillo", nombre_color: "AMARILLO", colorHex: "#ff0" };

const estructura = {
  tasaCifMinuto: 1,
  insumos: [
    { insumoId: 10, insumoNombre: "Tubo redondo", tipoInsumo: "H", insumoUnidad: "m", cantidad: 4, desperdicioPorcentaje: 0, costoUnitario: 28 },
    { insumoId: 11, insumoNombre: "Concha mediana negra", tipoInsumo: "PL", insumoUnidad: "pza", cantidad: 1, desperdicioPorcentaje: 0, costoUnitario: 102 },
  ],
  operaciones: [
    { operacionId: 20, operacionNombre: "Corte", areaTrabajoNombre: "HERERIA", cantidad: 2, tiempoOperacion: 1, costoMinutoOperacion: 1, orden: 1 },
  ],
};

function Ruta() {
  const { id } = useParams();
  return <div>Ruta {id}</div>;
}

function renderizar() {
  return render(
    <MemoryRouter initialEntries={["/productos/1/hoja-costos"]}>
      <Routes>
        <Route path="/productos/:id/hoja-costos" element={<HojaCostosPage />} />
        <Route path="/productos/:id" element={<Ruta />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("hoja de costos", () => {
  beforeEach(() => {
    Object.values(servicios).forEach((fn) => fn.mockReset());
    Object.values(insumos).forEach((fn) => fn.mockReset());
    servicios.obtenerProductoPorId.mockResolvedValue(negro);
    servicios.obtenerProductosPorModelo.mockResolvedValue([negro, amarillo]);
    servicios.obtenerEstructuraCostos.mockResolvedValue(estructura);
    servicios.actualizarInsumoDeProducto.mockResolvedValue({});
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM"] }));
  });

  it("muestra el desglose agrupado y el costo de fabricación", async () => {
    renderizar();
    expect(await screen.findByRole("heading", { name: "Banco concha negro" })).toBeInTheDocument();
    // 4·28 + 102 = 214 de materia prima; 2 min · $1 = 2 de mano de obra; 2 min · $1 de indirectos.
    const resumen = document.querySelector(".hc-resumen");
    expect(within(resumen).getByText("$218.00")).toBeInTheDocument();
    expect(await screen.findByText("HERRERIA")).toBeInTheDocument();
    expect(screen.getByText("PLASTICOS")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /AMARILLO/ })).toBeInTheDocument();
    expect(screen.getByText("POLIPROPILENO")).toBeInTheDocument();
    expect(screen.getByText("BANCO CONCHA — Banco concha negro")).toBeInTheDocument();
  });

  it("recalcula al editar y guarda solo lo que cambió", async () => {
    const user = userEvent.setup();
    renderizar();
    const cantidad = await screen.findByLabelText("Cantidad de Tubo redondo");
    await user.clear(cantidad);
    await user.type(cantidad, "5");

    expect(screen.getByText(/Cambios sin guardar/)).toHaveTextContent("$246.00");
    await user.click(screen.getByRole("button", { name: /Guardar cambios/ }));

    expect(servicios.actualizarInsumoDeProducto).toHaveBeenCalledTimes(1);
    expect(servicios.actualizarInsumoDeProducto).toHaveBeenCalledWith("1", 10, expect.objectContaining({ cantidad: 5 }));
    expect(servicios.reordenarOperaciones).not.toHaveBeenCalled();
  });

  it("muestra el precio del insumo calculado y no permite editarlo", async () => {
    renderizar();
    const precio = await screen.findByLabelText("Precio de Tubo redondo");
    expect(precio.tagName).toBe("TD");
    expect(precio).toHaveTextContent("$28.00");
    expect(within(precio).queryByRole("textbox")).not.toBeInTheDocument();
    expect(within(precio).queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Se calcula solo con las compras recibidas/).length).toBeGreaterThan(0);
  });

  it("solo lectura sin permiso de estructura", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS"] }));
    renderizar();
    expect(await screen.findByLabelText("Cantidad de Tubo redondo")).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Agregar insumo/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Solo lectura/)).toBeInTheDocument();
  });
});
