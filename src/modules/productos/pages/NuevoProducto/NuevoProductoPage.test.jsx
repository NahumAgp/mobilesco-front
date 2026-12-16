import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  obtenerFamiliasActivas: vi.fn(),
  obtenerLineasActivas: vi.fn(),
  obtenerModelosActivos: vi.fn(),
  obtenerModelosBuscador: vi.fn(),
  obtenerModeloPorId: vi.fn(),
  obtenerCategoriasGlobalesActivas: vi.fn(),
  obtenerMaterialesActivos: vi.fn(),
  obtenerColores: vi.fn(),
  crearProductoCompleto: vi.fn(),
  obtenerProductosPorModelo: vi.fn(),
  obtenerTiposComplemento: vi.fn(),
  obtenerComplementosActivos: vi.fn(),
}));
vi.mock("../../../complementos-producto/services/complementos.js", () => ({
  obtenerTiposComplemento: mocks.obtenerTiposComplemento,
  obtenerComplementosActivos: mocks.obtenerComplementosActivos,
}));
vi.mock("../../../familias/services/familias.js", () => ({ obtenerFamiliasActivas: mocks.obtenerFamiliasActivas }));
vi.mock("../../../lineas-producto/services/lineaProducto.js", () => ({ obtenerLineasActivas: mocks.obtenerLineasActivas }));
vi.mock("../../../modelos/services/modelos.js", () => ({
  obtenerModelosActivos: mocks.obtenerModelosActivos,
  obtenerModelosBuscador: mocks.obtenerModelosBuscador,
  obtenerModeloPorId: mocks.obtenerModeloPorId,
}));
vi.mock("../../../modelos/services/categoriasGlobales.js", () => ({
  obtenerCategoriasGlobalesActivas: mocks.obtenerCategoriasGlobalesActivas,
}));
vi.mock("../../../materiales/services/materiales.js", () => ({ obtenerMaterialesActivos: mocks.obtenerMaterialesActivos }));
vi.mock("../../../colores/services/color.js", () => ({ obtenerColores: mocks.obtenerColores }));
vi.mock("../../services/productos", () => ({
  crearProductoCompleto: mocks.crearProductoCompleto,
  obtenerProductosPorModelo: mocks.obtenerProductosPorModelo,
}));
vi.mock("../ProductosCompletos/components/WizardDraftModal.jsx", async () => {
  const { useState } = await import("react");
  function SimpleDraftModal({ show, tipo, onSave }) {
    const [nombre, setNombre] = useState("");
    if (!show) return null;
    return (
      <div>
        <input autoFocus aria-label="Nombre del borrador" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button type="button" onClick={() => { onSave({ ref: `${tipo}-tmp-${nombre}`, nombre: nombre.toUpperCase(), codigo: "", _pending: true }); setNombre(""); }}>
          Guardar borrador
        </button>
      </div>
    );
  }
  return { SimpleDraftModal };
});

import NuevoProductoPage from "./NuevoProductoPage.jsx";

function Destino() {
  const location = useLocation();
  return <div>ficha {location.pathname} {location.state?.mensaje}</div>;
}

const renderPagina = (ruta = "/productos/nuevo") =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/productos/nuevo" element={<NuevoProductoPage />} />
        <Route path="/modelos/:id" element={<Destino />} />
      </Routes>
    </MemoryRouter>
  );

describe("asistente de nuevo producto", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.obtenerLineasActivas.mockResolvedValue([{ id: 1, nombre: "Escolar" }]);
    mocks.obtenerFamiliasActivas.mockResolvedValue([{ id: 3, nombre: "Sillas", lineaNombre: "Escolar" }]);
    mocks.obtenerModelosActivos.mockResolvedValue([{ id: 12, codigo: "ARP", nombre: "Silla arpa", familiaNombre: "Sillas" }]);
    mocks.obtenerModelosBuscador.mockResolvedValue([
      { id: 12, codigo: "ARP", nombre: "Silla arpa", familiaNombre: "Sillas", urlImagen: "/uploads/arpa.jpg", skus: ["SARP01", "SARP02"] },
      { id: 13, codigo: "BAN", nombre: "Banco", familiaNombre: "Bancos", urlImagen: null, skus: ["BAN01"] },
    ]);
    mocks.obtenerCategoriasGlobalesActivas.mockResolvedValue([{ id: 7, nombre: "Base" }, { id: 8, nombre: "Ejecutiva" }]);
    mocks.obtenerMaterialesActivos.mockResolvedValue([{ id: 1, nombre: "Metal" }]);
    mocks.obtenerColores.mockResolvedValue([{ id: 5, nombre: "Negro" }, { id: 6, nombre: "Azul" }, { id: 9, nombre: "Viejo", activo: false }]);
    mocks.obtenerTiposComplemento.mockResolvedValue([
      { id: 1, nombre: "PALETA", activo: true },
      { id: 2, nombre: "ASIENTO", activo: true },
    ]);
    mocks.obtenerComplementosActivos.mockResolvedValue([
      { id: 70, tipoId: 1, codigo: "GF", nombre: "GOTA FORMAICA" },
      { id: 80, tipoId: 2, codigo: "AC", nombre: "ACOJINADO" },
    ]);
  });

  it("crea sillas con paleta y asiento de distinto modelo y color", async () => {
    const user = userEvent.setup();
    mocks.obtenerModeloPorId.mockResolvedValue({
      id: 12,
      nombre: "Silla arpa",
      categorias: [{ id: 40, nombre: "Primaria" }],
      materiales: [{ id: 1, nombre: "Metal" }],
    });
    mocks.obtenerProductosPorModelo.mockResolvedValue([]);
    mocks.crearProductoCompleto.mockResolvedValue({ modelo: { id: 12 }, productos: [{}, {}, {}, {}] });
    renderPagina("/productos/nuevo?modeloId=12");

    await screen.findByDisplayValue(/Silla arpa/);
    await waitFor(() => expect(screen.queryByText(/Cargando el modelo/)).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));

    await user.click(within(await screen.findByRole("region", { name: "Colores" })).getByRole("button", { name: /Azul/ }));
    await user.click(screen.getByLabelText("Lleva paleta"));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/Elige al menos un modelo y un color de paleta/)).toBeInTheDocument();

    const paletas = screen.getByRole("region", { name: "Modelos de paleta" });
    await user.click(within(paletas).getByRole("button", { name: /GOTA FORMAICA/ }));
    await user.click(within(paletas).getByRole("button", { name: /Nuevo modelo de paleta/ }));
    await user.keyboard("Cuadrada pp");
    await user.click(screen.getByRole("button", { name: "Guardar borrador" }));
    await user.click(within(screen.getByRole("region", { name: "Colores de paleta" })).getByRole("button", { name: /Negro/ }));

    await user.click(screen.getByLabelText("Lleva asiento"));
    await user.click(within(screen.getByRole("region", { name: "Modelos de asiento" })).getByRole("button", { name: /ACOJINADO/ }));
    const coloresAsiento = screen.getByRole("region", { name: "Colores de asiento" });
    await user.click(within(coloresAsiento).getByRole("button", { name: /Negro/ }));
    await user.click(within(coloresAsiento).getByRole("button", { name: /Azul/ }));

    // 2 paletas × 1 color × 1 asiento × 2 colores
    expect(screen.getByTestId("total-a-crear")).toHaveTextContent("4 productos");
    expect(screen.getByRole("checkbox", {
      name: "Crear SILLA ARPA PRIMARIA METAL AZUL PALETA GOTA FORMAICA NEGRO ASIENTO ACOJINADO AZUL"
    })).toBeChecked();

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/complemento CUADRADA PP/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Crear 4 productos" }));

    const solicitud = mocks.crearProductoCompleto.mock.calls[0][0];
    expect(solicitud.complementos).toEqual([expect.objectContaining({ nombre: "CUADRADA PP", tipoId: 1 })]);
    expect(solicitud.variantes).toHaveLength(4);
    expect(solicitud.variantes).toContainEqual(expect.objectContaining({
      colorId: 6,
      complementos: [
        expect.objectContaining({ complementoId: 70, colorId: 5 }),
        expect.objectContaining({ complementoId: 80, colorId: 6 }),
      ],
    }));
    expect(solicitud.variantes).toContainEqual(expect.objectContaining({
      complementos: [
        expect.objectContaining({ complementoRef: "complemento-tmp-Cuadrada pp", colorId: 5 }),
        expect.objectContaining({ complementoId: 80, colorId: 5 }),
      ],
    }));
  }, 20000);

  it("crea un modelo nuevo con todas sus combinaciones en un solo paso", async () => {
    const user = userEvent.setup();
    mocks.crearProductoCompleto.mockResolvedValue({ modelo: { id: 30 }, productos: [{}, {}, {}] });
    renderPagina();

    await user.type(await screen.findByLabelText(/Nombre del modelo/), "Silla nova");
    await user.click(screen.getByPlaceholderText("Línea › Familia"));
    await user.click(screen.getByRole("button", { name: "Escolar › Sillas" }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));

    // Los niveles/tamaños son propios del modelo: no se ofrecen los del catálogo global.
    const categorias = screen.getByRole("region", { name: "Nivel/Tamaño" });
    expect(within(categorias).queryByRole("button", { name: /Base/ })).not.toBeInTheDocument();
    for (const nombre of ["Base", "Ejecutiva"]) {
      await user.click(within(categorias).getByRole("button", { name: /Nuevo nivel\/tamaño/ }));
      await user.keyboard(nombre);
      await user.click(screen.getByRole("button", { name: "Guardar borrador" }));
    }
    await user.click(within(screen.getByRole("region", { name: "Materiales" })).getByRole("button", { name: /Metal/ }));
    const colores = screen.getByRole("region", { name: "Colores" });
    expect(within(colores).queryByRole("button", { name: /Viejo/ })).not.toBeInTheDocument();
    await user.click(within(colores).getByRole("button", { name: /Negro/ }));
    await user.click(within(colores).getByRole("button", { name: /Azul/ }));

    expect(screen.getByTestId("total-a-crear")).toHaveTextContent("4 productos");
    await user.click(screen.getByRole("checkbox", { name: "Crear SILLA NOVA EJECUTIVA METAL AZUL" }));
    expect(screen.getByTestId("total-a-crear")).toHaveTextContent("3 productos");

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText("Portada del modelo")).toBeInTheDocument();
    expect(screen.getAllByText(/Arrastra imagenes aqui para/)).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText("Escolar › Sillas")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Crear 3 productos" }));

    const solicitud = mocks.crearProductoCompleto.mock.calls[0][0];
    expect(solicitud.modelo).toMatchObject({ nombre: "Silla nova", familiaId: 3 });
    expect(solicitud.modelo.categorias.map((categoria) => categoria.nombre)).toEqual(["BASE", "EJECUTIVA"]);
    expect(solicitud.variantes).toHaveLength(3);
    expect(await screen.findByText(/ficha \/modelos\/30 Se crearon 3 productos/)).toBeInTheDocument();
  }, 20000);

  it("encuentra la familia sin acentos y recarga la lista al pedir una nueva", async () => {
    const user = userEvent.setup();
    mocks.obtenerFamiliasActivas.mockResolvedValue([
      { id: 3, nombre: "Sillas", lineaId: 1, lineaNombre: "Escolar", codigo: "S" },
      { id: 4, nombre: "Módulos de recepción", lineaId: 1, lineaNombre: "Escolar", codigo: "M" }
    ]);
    renderPagina();

    await user.type(await screen.findByPlaceholderText("Línea › Familia"), "modulos de recepcion");
    expect(screen.getByRole("button", { name: /Escolar › Módulos de recepción/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Escolar › Sillas/ })).not.toBeInTheDocument();

    const llamadas = mocks.obtenerFamiliasActivas.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "+ Nueva familia" }));
    expect(mocks.obtenerFamiliasActivas.mock.calls.length).toBeGreaterThan(llamadas);
  });

  it("pide nombre y clasificación antes de seguir", async () => {
    const user = userEvent.setup();
    renderPagina();

    await user.click(await screen.findByRole("button", { name: /Siguiente/ }));

    expect(screen.getByText("Escribe el nombre del modelo.")).toBeInTheDocument();
    expect(screen.getByText("Elige dónde se clasifica el modelo.")).toBeInTheDocument();
  });

  it("desde un modelo existente preselecciona lo que ya tiene y no repite productos", async () => {
    const user = userEvent.setup();
    mocks.obtenerModeloPorId.mockResolvedValue({
      id: 12,
      nombre: "Silla arpa",
      lineaNombre: "Escolar",
      familiaNombre: "Sillas",
      categorias: [{ id: 40, categoria_id: 7, nombre: "Base" }],
      materiales: [{ id: 1, nombre: "Metal" }],
    });
    mocks.obtenerProductosPorModelo.mockResolvedValue([{ id: 100, nivelId: 40, materialId: 1, colorId: 5 }]);
    mocks.crearProductoCompleto.mockResolvedValue({ modelo: { id: 12 }, productos: [{}] });
    renderPagina("/productos/nuevo?modeloId=12");

    await screen.findByDisplayValue(/Silla arpa/);
    await waitFor(() => expect(screen.queryByText(/Cargando el modelo/)).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));

    const colores = await screen.findByRole("region", { name: "Colores" });
    await user.click(within(colores).getByRole("button", { name: /Negro/ }));
    await user.click(within(colores).getByRole("button", { name: /Azul/ }));

    expect(screen.getByText("Ya existe")).toBeInTheDocument();
    expect(screen.getByTestId("total-a-crear")).toHaveTextContent("1 producto");

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("button", { name: "Crear 1 producto" }));

    const solicitud = mocks.crearProductoCompleto.mock.calls[0][0];
    expect(solicitud.modelo).toBeUndefined();
    expect(solicitud.variantes).toEqual([expect.objectContaining({ modeloId: 12, categoriaId: 40, materialId: 1, colorId: 6 })]);
    expect(await screen.findByText(/ficha \/modelos\/12 Se creó 1 producto/)).toBeInTheDocument();
  });

  it("busca el modelo existente por SKU y muestra su foto", async () => {
    const user = userEvent.setup();
    mocks.obtenerModeloPorId.mockResolvedValue({ id: 12, nombre: "Silla arpa", categorias: [], materiales: [] });
    mocks.obtenerProductosPorModelo.mockResolvedValue([]);
    const { container } = renderPagina();

    await user.click(await screen.findByLabelText(/Agregar a un modelo existente/));
    const buscador = screen.getByRole("textbox", { name: /^Modelo/ });
    await user.click(buscador);
    await user.type(buscador, "sarp02");

    expect(screen.queryByText("Banco")).not.toBeInTheDocument();
    expect(screen.getByText("SKU: SARP02")).toBeInTheDocument();
    await user.click(screen.getByText("Silla arpa"));

    await waitFor(() => expect(mocks.obtenerModeloPorId).toHaveBeenCalledWith(12));
    expect(container.querySelector('img[src$="/uploads/arpa.jpg"]')).toBeInTheDocument();
  });
});
