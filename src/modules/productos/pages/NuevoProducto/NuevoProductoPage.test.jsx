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
  subirVersionColor: vi.fn(),
  subirFotoColor: vi.fn(),
}));
vi.mock("../../../colores/services/colorGateway.js", () => ({
  colorGateway: { subirVersionColor: mocks.subirVersionColor, subirFotoColor: mocks.subirFotoColor },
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

// Toca un color en el selector y, en su panel, elige el material (o «Color sólido»).
async function marcarColor(user, selector, color, opcion = "Color sólido") {
  await user.click(within(selector).getByRole("button", { name: new RegExp(`^${color}\\s?(nuevo)?$`) }));
  const panel = within(selector).getByRole("group", { name: `Materiales de ${color}` });
  const nombre = opcion === "Color sólido" ? `${color} en color sólido` : `${color} con foto de ${opcion}`;
  await user.click(within(panel).getByRole("button", { name: nombre }));
  expect(within(selector).queryByRole("group", { name: `Materiales de ${color}` })).not.toBeInTheDocument();
}

// El selector único va material por material: se marcan los colores y «Guardar» los deja abajo.
async function elegirColores(user, colores, material) {
  const selector = screen.getByRole("group", { name: `Selector de colores para ${material}` });
  for (const color of colores) await marcarColor(user, selector, color);
  await user.click(within(selector).getByRole("button", { name: "Guardar" }));
  const renglon = screen.getByRole("region", { name: `Colores para ${material}` });
  for (const color of colores) {
    expect(within(renglon).getByRole("group", { name: `${color} en ${material}` })).toBeInTheDocument();
  }
}

// «Editar» del renglón guardado vuelve a abrir el selector con ese material.
async function editarColores(user, material) {
  await user.click(screen.getByRole("button", { name: `Editar colores de ${material}` }));
  return screen.getByRole("group", { name: `Selector de colores para ${material}` });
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
    await elegirColores(user, ["Azul"], "Metal");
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
    // Un material sin colores no deja avanzar.
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/Agrega al menos un color a Metal/)).toBeInTheDocument();
    const selector = screen.getByRole("group", { name: "Selector de colores para Metal" });
    expect(within(selector).queryByRole("button", { name: /Viejo/ })).not.toBeInTheDocument();
    expect(within(selector).getByRole("button", { name: "Guardar" })).toBeDisabled();
    await elegirColores(user, ["Negro", "Azul"], "Metal");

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
      { id: 25, nombre: "BLANCO", hex: "#F2F2F2", versiones: [{ id: 3, nombre: "FORMAICA", urlImagen: "/uploads/colores/25/f.jpg" }] },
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
    mocks.subirVersionColor.mockResolvedValue({});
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

    // Un solo selector: primero FORMAICA; al guardar pasa a POLIPROPILENO.
    // Al tocar un color se abre su panel (uno a la vez) con sus materiales (versiones con nombre
    // libre) y «Color sólido»; al elegir se cierra.
    const selectorFormaica0 = screen.getByRole("group", { name: "Selector de colores para FORMAICA" });
    await user.click(within(selectorFormaica0).getByRole("button", { name: /^BLANCO/ }));
    const materialesBlanco = within(selectorFormaica0).getByRole("group", { name: "Materiales de BLANCO" });
    expect(within(materialesBlanco).getByRole("button", { name: "BLANCO en color sólido" })).toBeInTheDocument();
    await user.click(within(materialesBlanco).getByRole("button", { name: "BLANCO con foto de FORMAICA" }));
    expect(within(selectorFormaica0).getByRole("button", { name: /^BLANCO/ })).toHaveAttribute("aria-pressed", "true");
    expect(within(selectorFormaica0).queryByRole("group", { name: "Materiales de BLANCO" })).not.toBeInTheDocument();

    // AZUL no tiene fotos: «+ Material» abre el registro; el nombre es texto libre, no del catálogo.
    await user.click(within(selectorFormaica0).getByRole("button", { name: /^AZUL/ }));
    const materialesAzul = within(selectorFormaica0).getByRole("group", { name: "Materiales de AZUL" });
    expect(within(materialesAzul).getByRole("button", { name: "AZUL en color sólido" })).toBeInTheDocument();
    await user.click(within(materialesAzul).getByRole("button", { name: "Agregar material a AZUL" }));
    const registro = screen.getByRole("dialog", { name: "Agregar material a AZUL" });
    expect(within(registro).queryByRole("combobox")).not.toBeInTheDocument();
    await user.type(within(registro).getByLabelText("Nombre *"), "  Tela   lisa ");
    await user.upload(within(registro).getByLabelText("Foto de AZUL en el material"), new File(["a"], "azul.jpg", { type: "image/jpeg" }));
    await user.click(within(registro).getByRole("button", { name: "Guardar material" }));
    expect(within(selectorFormaica0).getByRole("button", { name: /^AZUL/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(within(selectorFormaica0).getByRole("button", { name: "Guardar" }));
    expect(screen.queryByRole("group", { name: "Selector de colores para FORMAICA" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Foto de AZUL en FORMAICA")).toHaveTextContent("TEL");

    // En POLIPROPILENO, BLANCO ofrece «Color sólido» o su foto de FORMAICA: se elige FORMAICA.
    const selectorPoli0 = screen.getByRole("group", { name: "Selector de colores para POLIPROPILENO" });
    await marcarColor(user, selectorPoli0, "BLANCO", "FORMAICA");
    await user.click(within(selectorPoli0).getByRole("button", { name: "Guardar" }));
    // Con todos los materiales completos el selector se oculta.
    expect(screen.queryByRole("group", { name: /Selector de colores/ })).not.toBeInTheDocument();
    // En el renglón se ven las 3 primeras letras de la versión.
    expect(screen.getByLabelText("Foto de BLANCO en POLIPROPILENO")).toHaveTextContent("FOR");
    // La «x» de cada color guardado lo quita; si el material se queda sin colores, vuelve el selector.
    await user.click(screen.getByRole("button", { name: "Quitar BLANCO de POLIPROPILENO" }));
    expect(screen.getByRole("group", { name: "Selector de colores para POLIPROPILENO" })).toBeInTheDocument();
    await marcarColor(user, screen.getByRole("group", { name: "Selector de colores para POLIPROPILENO" }), "BLANCO", "FORMAICA");
    await user.click(within(screen.getByRole("group", { name: "Selector de colores para POLIPROPILENO" })).getByRole("button", { name: "Guardar" }));

    // Color nuevo GRIS desde el selector de polipropileno: su renglón trae el nombre del material
    // del producto y lleva esa versión en polipropileno.
    const selectorPoli = await editarColores(user, "POLIPROPILENO");
    await user.click(within(selectorPoli).getByRole("button", { name: "+ Nuevo color" }));
    const modal = screen.getByRole("dialog", { name: "Nuevo color" });
    await user.type(within(modal).getByLabelText("Nombre *"), "Gris");
    expect(within(modal).getByLabelText("Nombre del material 2")).toHaveValue("POLIPROPILENO");
    await user.upload(within(modal).getByLabelText("Foto en POLIPROPILENO"), new File(["y"], "gris.jpg", { type: "image/jpeg" }));
    // Un material más con nombre libre.
    await user.click(within(modal).getByRole("button", { name: "+ Agregar material" }));
    await user.type(within(modal).getByLabelText("Nombre del material 3"), "Mate");
    await user.upload(within(modal).getByLabelText("Foto en Mate"), new File(["m"], "mate.jpg", { type: "image/jpeg" }));
    // Sin foto general ni interruptores «Usar en…»: el color va al material del selector.
    expect(within(modal).queryByLabelText("Foto general del color")).not.toBeInTheDocument();
    expect(within(modal).queryByLabelText(/Usar en/)).not.toBeInTheDocument();
    await user.click(within(modal).getByRole("button", { name: "Guardar color" }));
    // El color nuevo queda marcado en el selector.
    expect(within(selectorPoli).getByRole("button", { name: /^GRIS\s?(nuevo)?$/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(within(selectorPoli).getByRole("button", { name: "Guardar" }));
    const polipropileno = screen.getByRole("region", { name: "Colores para POLIPROPILENO" });
    expect(within(polipropileno).getByLabelText("Foto de GRIS en POLIPROPILENO")).toHaveTextContent("POL");
    expect(within(polipropileno).getByRole("group", { name: "GRIS en POLIPROPILENO" })).toBeInTheDocument();
    expect(within(polipropileno).getByRole("group", { name: "BLANCO en POLIPROPILENO" })).toBeInTheDocument();
    // GRIS también en FORMAICA, con su foto de polipropileno.
    const selectorFormaica = await editarColores(user, "FORMAICA");
    await marcarColor(user, selectorFormaica, "GRIS", "POLIPROPILENO");
    await user.click(within(selectorFormaica).getByRole("button", { name: "Guardar" }));

    // 2 niveles × (3 colores en formaica + 2 en polipropileno); nada de AZUL en polipropileno.
    expect(screen.getByTestId("total-a-crear")).toHaveTextContent("10 productos");
    expect(screen.queryByRole("checkbox", { name: /POLIPROPILENO AZUL/ })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Crear MESA BINARIA MAESTRO PRIMARIA POLIPROPILENO GRIS" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/foto POLIPROPILENO de GRIS/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Crear 10 productos" }));

    const solicitud = mocks.crearProductoCompleto.mock.calls[0][0];
    expect(solicitud.colores).toEqual([expect.objectContaining({ nombre: "GRIS" })]);
    const grisFormaica = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA FORMAICA GRIS");
    expect(grisFormaica).toEqual(expect.objectContaining({ materialId: 8, colorVersion: "POLIPROPILENO" }));
    const blancoFormaica = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA FORMAICA BLANCO");
    expect(blancoFormaica.colorVersion).toBe("FORMAICA");
    const azulFormaica = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA FORMAICA AZUL");
    expect(azulFormaica.colorVersion).toBe("Tela lisa");
    await screen.findByText(/ficha \/modelos\/31 Se crearon 10 productos/);
    // AZUL (6) «Tela lisa», agregada desde el selector, y las dos del color nuevo GRIS (40).
    expect(mocks.subirVersionColor).toHaveBeenCalledTimes(3);
    expect(mocks.subirVersionColor).toHaveBeenCalledWith(6, "Tela lisa", expect.any(File));
    expect(mocks.subirVersionColor).toHaveBeenCalledWith(40, "POLIPROPILENO", expect.any(File));
    expect(mocks.subirVersionColor).toHaveBeenCalledWith(40, "Mate", expect.any(File));
    expect(mocks.subirFotoColor).not.toHaveBeenCalled();
    const blancoPolipropileno = solicitud.variantes.find((variante) => variante.nombre === "MESA BINARIA MAESTRO PRIMARIA POLIPROPILENO BLANCO");
    expect(blancoPolipropileno.colorVersion).toBe("FORMAICA");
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
    await elegirColores(user, ["Negro", "Azul"], "Metal");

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
