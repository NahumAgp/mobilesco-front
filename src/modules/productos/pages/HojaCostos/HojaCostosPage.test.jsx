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
  pegarInsumos: vi.fn(),
  pegarOperaciones: vi.fn(),
}));
vi.mock("../../services/productos.js", () => servicios);
const insumos = vi.hoisted(() => ({ obtenerInsumosActivos: vi.fn(), actualizarCostoCotizacionInsumo: vi.fn() }));
vi.mock("../../../insumos/services/insumos.js", () => insumos);
vi.mock("../../../operaciones/services/operaciones.js", () => ({ obtenerOperacionesActivas: vi.fn(async () => []) }));
vi.mock("../../../insumos/services/tiposInsumo.js", () => ({ obtenerTiposInsumo: vi.fn(async () => [{ codigo: "H", nombre: "Herreria" }, { codigo: "PL", nombre: "Plasticos" }]) }));
vi.mock("../../../configuracion/services/configuracionSistema.js", () => ({ obtenerConfiguracionSistema: vi.fn(async () => ({})) }));
vi.mock("../../utils/hojaCostosPdf.js", () => ({ imprimirPdfHojaCostos: vi.fn(async () => {}) }));
// Los formularios de catálogo tienen sus propias pruebas; aquí basta con que devuelvan el registro creado.
vi.mock("../../../insumos/pages/InsumoForm.jsx", () => ({
  default: ({ onSave }) => (
    <button type="button" onClick={() => onSave({ id: 99, nombre: "Tornillo nuevo", unidadMedida: { simbolo: "pza" } })}>Guardar insumo</button>
  ),
}));
vi.mock("../../../insumos/components/ConjuntosDialog.jsx", () => ({
  default: ({ onSelect }) => (
    <button type="button" onClick={() => onSelect({ id: 55, nombre: "ASIENTO PREESCOLAR", costoCotizacion: 40, componentes: [] })}>Asignar complemento guardado</button>
  ),
}));
vi.mock("../../../operaciones/pages/OperacionModal.jsx", () => ({
  default: ({ show, onSave }) => show
    ? <button type="button" onClick={() => onSave({ id: 77, nombre: "Pulido", tiempoOperacion: 3 })}>Guardar operación</button>
    : null,
}));

import HojaCostosPage from "./HojaCostosPage.jsx";

// Formato real de GET /productos/{id}: algunos campos vienen en snake_case.
const negro = {
  id: 1, sku: "BC-NE", nombre: "Banco concha negro", id_modelo: 30, nombre_modelo: "BANCO CONCHA",
  id_material: 5, nombre_material: "POLIPROPILENO", id_nivel: 9, nombre_nivel: "ESTÁNDAR", nombre_color: "NEGRO", colorHex: "#000", activo: true,
};
const amarillo = { ...negro, id: 2, sku: "BC-AM", nombre: "Banco concha amarillo", nombre_color: "AMARILLO", colorHex: "#ff0" };
const amarilloPrimaria = { ...amarillo, id: 3, sku: "BC-AM-P", id_nivel: 10, nombre_nivel: "PRIMARIA" };
const madera = { ...negro, id: 4, sku: "BC-MD", id_material: 6, nombre_material: "MADERA", nombre_color: "NATURAL" };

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
    localStorage.removeItem("hojaCostos.portapapeles");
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

  it("sin permiso de costos muestra el precio calculado sin poder editarlo", async () => {
    renderizar();
    const precio = await screen.findByLabelText("Precio de Tubo redondo");
    expect(precio.tagName).toBe("TD");
    expect(precio).toHaveTextContent("$28.00");
    expect(within(precio).queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar costo de Tubo redondo" })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Se calcula con las compras recibidas/).length).toBeGreaterThan(0);
  });

  it("captura el precio de la última compra y recalcula el importe sin perder cambios pendientes", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM", "ACTION_INSUMOS_COSTS"] }));
    insumos.actualizarCostoCotizacionInsumo.mockResolvedValue({ id: 10, costoCotizacion: 30, origenCostoCotizacion: "MANUAL" });
    const user = userEvent.setup();
    renderizar();
    const cantidad = await screen.findByLabelText("Cantidad de Concha mediana negra");
    await user.clear(cantidad);
    await user.type(cantidad, "2");
    await user.click(screen.getByRole("button", { name: "Editar costo de Tubo redondo" }));
    const nuevo = screen.getByLabelText("Nuevo costo de Tubo redondo");
    await user.clear(nuevo);
    await user.type(nuevo, "30");
    await user.click(within(screen.getByLabelText("Precio de Tubo redondo")).getByRole("button", { name: "Guardar" }));
    expect(insumos.actualizarCostoCotizacionInsumo).toHaveBeenCalledWith(10, 30);
    expect(await screen.findByText(/guardado como última compra/)).toBeInTheDocument();
    expect(screen.getByLabelText("Precio de Tubo redondo")).toHaveTextContent("$30.00");
    expect(screen.getByLabelText("Cantidad de Concha mediana negra")).toHaveValue(2);
    expect(servicios.obtenerEstructuraCostos).toHaveBeenCalledTimes(1);
  });

  it("da de alta un insumo que no existe y lo agrega a la variante", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM", "ACTION_INVENTORY_CREATE"] }));
    insumos.obtenerInsumosActivos.mockResolvedValue([]);
    servicios.agregarInsumoAProducto.mockResolvedValue({});
    const user = userEvent.setup();
    renderizar();
    await user.click(await screen.findByRole("button", { name: /Agregar insumo/ }));
    await user.click(screen.getByRole("button", { name: /^Nuevo$/ }));
    await user.click(screen.getByRole("button", { name: "Guardar insumo" }));
    expect(screen.getByDisplayValue("Tornillo nuevo (pza)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar" }));
    expect(servicios.agregarInsumoAProducto).toHaveBeenCalledWith("1", { insumoId: 99, cantidad: 1, desperdicioPorcentaje: 0 });
  });

  it("da de alta una operación que no existe y la deja seleccionada", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM", "ACTION_OPERATIONS_CREATE"] }));
    servicios.agregarOperacionesMasivo.mockResolvedValue({});
    const user = userEvent.setup();
    renderizar();
    await user.click(await screen.findByRole("button", { name: /Agregar operación/ }));
    await user.click(screen.getByRole("button", { name: /^Nueva$/ }));
    await user.click(screen.getByRole("button", { name: "Guardar operación" }));
    expect(screen.getByDisplayValue("Pulido · 3 min")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar" }));
    expect(servicios.agregarOperacionesMasivo).toHaveBeenCalledWith("1", [{ operacionId: 77, cantidad: 1, orden: 2 }]);
  });

  it("crea o elige un complemento sin salir de la hoja y lo agrega a la variante", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM", "VIEW_INPUT_SETS", "ACTION_INPUT_SETS_CREATE"] }));
    insumos.obtenerInsumosActivos.mockResolvedValue([]);
    servicios.agregarInsumoAProducto.mockResolvedValue({});
    const user = userEvent.setup();
    renderizar();
    await user.click(await screen.findByRole("button", { name: /Agregar insumo/ }));
    await user.click(screen.getByRole("button", { name: /Complemento/ }));
    await user.click(screen.getByRole("button", { name: "Asignar complemento guardado" }));
    expect(screen.getByDisplayValue("ASIENTO PREESCOLAR")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar" }));
    expect(servicios.agregarInsumoAProducto).toHaveBeenCalledWith("1", { insumoId: 55, cantidad: 1, desperdicioPorcentaje: 0 });
  });

  it("no ofrece dar de alta insumos ni operaciones sin permiso de catálogo", async () => {
    insumos.obtenerInsumosActivos.mockResolvedValue([]);
    const user = userEvent.setup();
    renderizar();
    await user.click(await screen.findByRole("button", { name: /Agregar insumo/ }));
    expect(screen.queryByRole("button", { name: /^Nuevo$/ })).not.toBeInTheDocument();
  });

  it("solo lectura sin permiso de estructura", async () => {
    localStorage.setItem("user", JSON.stringify({ permisos: ["VIEW_PRODUCTS"] }));
    renderizar();
    expect(await screen.findByLabelText("Cantidad de Tubo redondo")).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Agregar insumo/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Solo lectura/)).toBeInTheDocument();
  });

  it("copia solo los insumos al portapapeles del navegador", async () => {
    const user = userEvent.setup();
    renderizar();
    await user.click(await screen.findByRole("button", { name: "Copiar" }));
    await user.click(screen.getByRole("menuitem", { name: /Solo insumos/ }));

    const copia = JSON.parse(localStorage.getItem("hojaCostos.portapapeles"));
    expect(copia.origen.sku).toBe("BC-NE");
    expect(copia.insumos.map((f) => f.insumoId)).toEqual([10, 11]);
    expect(copia.operaciones).toEqual([]);
    expect(screen.getByText(/En el portapapeles/)).toHaveTextContent("2 insumos");
    expect(screen.queryByRole("button", { name: /^Pegar/ })).not.toBeInTheDocument();
  });

  it("pega en este producto lo copiado de otro producto", async () => {
    const user = userEvent.setup();
    localStorage.setItem("hojaCostos.portapapeles", JSON.stringify({
      origen: { id: 99, sku: "MESA-01", nombre: "Mesa" },
      insumos: [{ insumoId: 10, nombre: "Tubo redondo", unidad: "m", cantidad: 6, desperdicio: 5 }],
      operaciones: [{ operacionId: 20, nombre: "Corte", cantidad: 3 }],
    }));
    servicios.pegarInsumos.mockResolvedValue({ renglonesActualizados: 1, renglonesAgregados: 0, renglonesQuitados: 0 });
    servicios.pegarOperaciones.mockResolvedValue({ renglonesActualizados: 1, renglonesAgregados: 0, renglonesQuitados: 0 });
    renderizar();

    await user.click(await screen.findByRole("button", { name: /^Pegar/ }));
    const dialogo = screen.getByRole("dialog");
    await user.click(within(dialogo).getByLabelText(/Operaciones/));
    await user.click(within(dialogo).getByRole("button", { name: "Pegar" }));

    expect(servicios.pegarInsumos).toHaveBeenCalledWith(1, {
      insumos: [{ insumoId: 10, cantidad: 6, desperdicioPorcentaje: 5 }],
      reemplazar: false,
    });
    expect(servicios.pegarOperaciones).not.toHaveBeenCalled();
    expect(await screen.findByText(/Pegado desde MESA-01/)).toBeInTheDocument();
  });

  it("guarda y aplica los cambios a las variantes del mismo material, sin importar color o nivel", async () => {
    const user = userEvent.setup();
    servicios.obtenerProductosPorModelo.mockResolvedValue([negro, amarillo, amarilloPrimaria, madera]);
    servicios.aplicarInsumosAVariantes.mockResolvedValue({ renglonesOmitidos: 0 });
    renderizar();
    const cantidad = await screen.findByLabelText("Cantidad de Tubo redondo");
    await user.clear(cantidad);
    await user.type(cantidad, "5");

    await user.click(screen.getByRole("button", { name: /Guardar y aplicar a 2 variantes de POLIPROPILENO/ }));

    expect(servicios.actualizarInsumoDeProducto).toHaveBeenCalledTimes(1);
    expect(servicios.aplicarInsumosAVariantes).toHaveBeenCalledWith("1", {
      productosDestinoIds: [2, 3],
      insumos: [{ insumoId: 10, cantidad: 5, desperdicioPorcentaje: 0 }],
    });
    expect(servicios.aplicarOperacionesAVariantes).not.toHaveBeenCalled();
    expect(await screen.findByText(/También se aplicaron a 2 variantes de POLIPROPILENO/)).toBeInTheDocument();
  });
});
