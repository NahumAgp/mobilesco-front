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
  subirFotoMaterialColor: vi.fn(),
  subirFotoColor: vi.fn(),
}));
vi.mock("../../../colores/services/colorGateway.js", () => ({
  colorGateway: { subirFotoMaterialColor: mocks.subirFotoMaterialColor, subirFotoColor: mocks.subirFotoColor },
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

// Agrega el color en la caja de ese material: «Agregar color» y se elige de la cuadrícula.
async function elegirColor(user, color, material) {
  const caja = screen.getByRole("region", { name: `Colores para ${material}` });
  await user.click(within(caja).getByRole("button", { name: "Agregar color" }));
  const buscador = within(caja).getByRole("dialog", { name: `Agregar color a ${material}` });
  await user.click(within(buscador).getByRole("button", { name: color }));
  expect(within(caja).getByRole("group", { name: `${color} en ${material}` })).toBeInTheDocument();
}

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

    await screen.findByRole("region", { name: "Colores" });
    await elegirColor(user, "Azul", "Metal");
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
    const cajaMetal = screen.getByRole("region", { name: "Colores para Metal" });
    await user.click(within(cajaMetal).getByRole("button", { name: "Agregar color" }));
    expect(within(cajaMetal).queryByRole("button", { name: /Viejo/ })).not.toBeInTheDocument();
    await elegirColor(user, "Negro", "Metal");
    await elegirColor(user, "Azul", "Metal");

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

  it("mesa binaria: caja de colores por material, color de otro material y color nuevo con fotos", async () => {
    const user = userEvent.setup();
    globalThis.URL.createObjectURL = vi.fn(() => "blob:foto");
    globalThis.URL.revokeObjectURL = vi.fn();
    mocks.obtenerMaterialesActivos.mockResolvedValue([{ id: 8, nombre: "FORMAICA" }, { id: 5, nombre: "POLIPROPILENO" }]);
    mocks.obtenerColores.mockResolvedValue([
      { id: 25, nombre: "BLANCO", hex: "#F2F2F2", imagenesPorMaterial: [{ materialId: 8, materialNombre: "FORMAICA", urlImagen: "/uploads/colores/25/f.jpg" }] },
      { id: 6, nombre: "AZUL", hex: "#3358AE" },
    ]);
    // Al crear, el servidor devuelve los ids del color nuevo (GRIS = 40) en sus productos.
    mocks.crearProductoCompleto.mockImplementation(async (solicitud) => ({
      modelo: { id: 31 },
      productos: solicitud.variantes.map((variante) => ({
        clientRef: variante.clientRef,
        producto: { id: 1, materialId: variante.materialId, colorId: variante.colorId ?? 40 },
      })),
    }));
    mocks.subirFotoMaterialColor.mockResolvedValue({});
    mocks.subirFotoColor.mockResolvedValue({});
    renderPagina();

    await user.type(await screen.findByLabelText(/Nombre del modelo/), "Mesa binaria maestro");
    await user.click(screen.getByPlaceholderText("Línea › Familia"));
    await user.click(screen.getByRole("button", { name: "Escolar › Sillas" }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));

    const niveles = screen.getByRole("region", { name: "Nivel/Tamaño" });
    for (const nombre of ["Primaria", "Secundaria"]) {
      await user.click(within(niveles).getByRole("button", { name: /Nuevo nivel\/tamaño/ }));
      await user.keyboard(nombre);
      await user.click(screen.getByRole("button", { name: "Guardar borrador" }));
    }
    const materiales = screen.getByRole("region", { name: "Materiales" });
    await user.click(within(materiales).getByRole("button", { name: /FORMAICA/ }));
    await user.click(within(materiales).getByRole("button", { name: /POLIPROPILENO/ }));

    // Una caja de colores por material. Al marcar BLANCO en polipropileno salen sus fotos:
    // la de FORMAICA (el color no siempre es del material del producto) o solo el color.
    const formaica = screen.getByRole("region", { name: "Colores para FORMAICA" });
    const polipropileno = screen.getByRole("region", { name: "Colores para POLIPROPILENO" });
    await elegirColor(user, "BLANCO", "FORMAICA");
    await elegirColor(user, "AZUL", "FORMAICA");
    await elegirColor(user, "BLANCO", "POLIPROPILENO");
    // BLANCO tiene foto en FORMAICA: debajo de su muestra se elige cuál foto lleva en polipropileno.
    const fotoBlanco = within(polipropileno).getByLabelText("Foto de BLANCO en POLIPROPILENO");
    expect(fotoBlanco).toHaveDisplayValue("Solo color");
    await user.selectOptions(fotoBlanco, "FORMAICA");
    expect(fotoBlanco).toHaveDisplayValue("FORMAICA");
    expect(within(polipropileno).queryByText("Subir foto")).not.toBeInTheDocument();
    // AZUL no tiene fotos: no hay nada que elegir.
    expect(within(formaica).queryByLabelText("Foto de AZUL en FORMAICA")).not.toBeInTheDocument();

    // Color nuevo GRIS desde la caja de polipropileno, completo: hex, foto general y foto en polipropileno.
    await user.click(within(polipropileno).getByRole("button", { name: "+ Nuevo color" }));
    const modal = screen.getByRole("dialog", { name: "Nuevo color" });
    await user.type(within(modal).getByLabelText("Nombre *"), "Gris");
    await user.upload(within(modal).getByLabelText("Foto general del color"), new File(["g"], "general.jpg", { type: "image/jpeg" }));
    await user.upload(within(modal).getByLabelText("Foto en POLIPROPILENO"), new File(["y"], "gris.jpg", { type: "image/jpeg" }));
    expect(within(modal).getByLabelText("Usar en POLIPROPILENO")).toBeChecked();
    expect(within(modal).getByLabelText("Usar en FORMAICA")).not.toBeChecked();
    await user.click(within(modal).getByRole("button", { name: "Guardar color" }));
    expect(within(polipropileno).getByRole("group", { name: "GRIS en POLIPROPILENO" })).toBeInTheDocument();
    // GRIS también en FORMAICA, con la foto de polipropileno.
    await elegirColor(user, "GRIS", "FORMAICA");
    await user.selectOptions(within(formaica).getByLabelText("Foto de GRIS en FORMAICA"), "POLIPROPILENO");

    // 2 niveles × (3 colores en formaica + 2 en polipropileno); nada de AZUL en polipropileno.
    expect(screen.getByTestId("total-a-crear")).toHaveTextContent("10 productos");
    expect(screen.queryByRole("checkbox", { name: /POLIPROPILENO AZUL/ })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Crear MESA BINARIA MAESTRO PRIMARIA POLIPROPILENO GRIS" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/foto de GRIS en POLIPROPILENO/)).toBeInTheDocument();
    expect(screen.getByText(/foto general de GRIS/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Crear 10 productos" }));

    const solicitud = mocks.crearProductoCompleto.mock.calls[0][0];
    expect(solicitud.colores).toEqual([expect.objectContaining({ nombre: "GRIS" })]);
    const grisFormaica = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA FORMAICA GRIS");
    expect(grisFormaica).toEqual(expect.objectContaining({ materialId: 8, colorMaterialId: 5 }));
    const blancoFormaica = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA FORMAICA BLANCO");
    expect(blancoFormaica.colorMaterialId).toBeUndefined();
    await screen.findByText(/ficha \/modelos\/31 Se crearon 10 productos/);
    // Las fotos del color nuevo GRIS (40): la general y la de POLIPROPILENO (5).
    expect(mocks.subirFotoMaterialColor).toHaveBeenCalledTimes(1);
    expect(mocks.subirFotoMaterialColor).toHaveBeenCalledWith(40, 5, expect.any(File));
    expect(mocks.subirFotoColor).toHaveBeenCalledWith(40, expect.any(File));
    const blancoPolipropileno = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA POLIPROPILENO BLANCO");
    expect(blancoPolipropileno.colorMaterialId).toBe(8);
  }, 30000);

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
    await user.click(screen.getByPlaceholderText("Línea › Familia"));
    await user.click(screen.getByRole("button", { name: "Escolar › Sillas" }));
    expect(screen.getByLabelText(/Nombre del modelo/)).toHaveValue("Sillas");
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

    await screen.findByRole("region", { name: "Colores" });
    await elegirColor(user, "Negro", "Metal");
    await elegirColor(user, "Azul", "Metal");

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
