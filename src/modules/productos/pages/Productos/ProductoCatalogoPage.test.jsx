import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { obtenerProductos, obtenerFamiliasActivasCatalogo, obtenerModelosCatalogoPublico, obtenerFichaCatalogoPublico } = vi.hoisted(() => ({
  obtenerProductos: vi.fn(),
  obtenerFamiliasActivasCatalogo: vi.fn(),
  obtenerModelosCatalogoPublico: vi.fn(),
  obtenerFichaCatalogoPublico: vi.fn(),
}));
vi.mock("../../services/productos", () => ({
  obtenerProductos, obtenerFamiliasActivasCatalogo, obtenerModelosCatalogoPublico, obtenerFichaCatalogoPublico,
}));
const { obtenerProductoCotizable } = vi.hoisted(() => ({ obtenerProductoCotizable: vi.fn() }));
vi.mock("../../../cotizaciones/services/cotizaciones.js", () => ({ obtenerProductoCotizable }));

import ProductoCatalogoPage from "./ProductoCatalogoPage";

describe("catálogo visual", () => {
  beforeEach(() => {
    obtenerProductos.mockReset();
    obtenerFamiliasActivasCatalogo.mockReset();
    obtenerFamiliasActivasCatalogo.mockResolvedValue([]);
    obtenerModelosCatalogoPublico.mockReset();
    obtenerFichaCatalogoPublico.mockReset();
    obtenerProductoCotizable.mockReset();
    obtenerProductoCotizable.mockResolvedValue({ cotizable: true, costoTotal: 100 });
    sessionStorage.clear();
    localStorage.setItem("user", JSON.stringify({
      permisos: ["VIEW_PRODUCT_CATALOG", "VIEW_QUOTES", "ACTION_QUOTES_CREATE"],
    }));
  });

  it("abre el selector de cotización con la variante seleccionada", async () => {
    obtenerFamiliasActivasCatalogo.mockResolvedValue([
      { id: 2, nombre: "Escolares", lineaNombre: "Sillas" },
    ]);
    obtenerProductos.mockResolvedValue({
      content: [{
        id: 41, sku: "SILLA-ROJA", nombre: "Silla roja", activo: true,
        lineaNombre: "Sillas", familiaId: 2, familiaNombre: "Escolares",
        subfamiliaId: 3, subfamiliaNombre: "Concha",
        modeloId: 4, modeloNombre: "Silla escolar",
        modeloUrlImagen: "/uploads/modelo.jpg", imagenPrincipalUrl: "/uploads/variante-roja.jpg",
        materialId: 5, materialNombre: "Madera",
        nivelId: 6, nivelNombre: "Primaria",
        colorId: 7, colorNombre: "Rojo",
      }],
      totalPages: 1,
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/productos/catalogo/41"]}>
        <Routes>
          <Route path="/productos/catalogo/:id" element={<ProductoCatalogoPage />} />
        </Routes>
      </MemoryRouter>
    );

    const cotizar = await screen.findByRole("button", { name: "Agregar a mi cotización" }, { timeout: 5000 });
    const galeria = screen.getByRole("region", { name: "Galeria del producto" });
    // La foto del color elegido va primero; la del modelo queda en la galería.
    const fuentes = within(galeria).getAllByRole("img").map((imagen) => imagen.getAttribute("src"));
    expect(fuentes[0]).toContain("/uploads/variante-roja.jpg");
    expect(fuentes.some((src) => src.includes("/uploads/modelo.jpg"))).toBe(true);
    await user.click(cotizar);
    const selector = await screen.findByRole("dialog");
    expect(within(selector).getByText("SILLA-ROJA")).toBeInTheDocument();
  });

  it("el lápiz del selector abre la ficha del producto, no la hoja de costos", async () => {
    localStorage.setItem("user", JSON.stringify({
      permisos: ["VIEW_PRODUCT_CATALOG", "VIEW_QUOTES", "ACTION_QUOTES_CREATE", "VIEW_PRODUCTS", "ACTION_PRODUCTS_EDIT"],
    }));
    obtenerFamiliasActivasCatalogo.mockResolvedValue([{ id: 2, nombre: "Escolares", lineaNombre: "Sillas" }]);
    obtenerProductos.mockResolvedValue({
      content: [{
        id: 41, sku: "SILLA-ROJA", nombre: "Silla roja", activo: true,
        lineaNombre: "Sillas", familiaId: 2, familiaNombre: "Escolares",
        modeloId: 4, modeloNombre: "Silla escolar",
        materialId: 5, materialNombre: "Madera", nivelId: 6, nivelNombre: "Primaria", colorId: 7, colorNombre: "Rojo",
      }],
      totalPages: 1,
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/productos/catalogo/41"]}>
        <Routes>
          <Route path="/productos/catalogo/:id" element={<ProductoCatalogoPage />} />
          <Route path="/productos/:id" element={<div>Ficha del producto</div>} />
          <Route path="/productos/:id/hoja-costos" element={<div>Hoja de costos</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(await screen.findByRole("button", { name: "Agregar a mi cotización" }, { timeout: 5000 }));
    const selector = await screen.findByRole("dialog");
    await user.click(within(selector).getByRole("button", { name: "Abrir la ficha del producto" }));
    expect(await screen.findByText("Ficha del producto")).toBeInTheDocument();
  }, 15000);

  it("abre la familia activa y permite navegar a otra página", async () => {
    obtenerFamiliasActivasCatalogo.mockResolvedValue([
      { id: 2, nombre: "SILLAS", lineaNombre: "ESCOLAR" },
      { id: 3, nombre: "SILLAS", lineaNombre: "OFICINA" },
    ]);
    obtenerModelosCatalogoPublico.mockImplementation(({ familiaId }) =>
      Promise.resolve(familiaId === 2 ? [{ modeloId: 11 }] : []));
    obtenerFichaCatalogoPublico.mockResolvedValue({
      modeloId: 11, nombre: "Concha uno", familiaId: 2, familiaNombre: "SILLAS",
      subfamiliaNombre: "Concha", variantes: [{ productoId: 1, sku: "SILLA-CONCHA", activo: true }],
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/productos/catalogo"]}>
        <Routes>
          <Route path="/productos/catalogo" element={<ProductoCatalogoPage />} />
          <Route path="/productos/catalogo/familias/:familiaSlug" element={<ProductoCatalogoPage />} />
          <Route path="/productos/catalogo/:id" element={<ProductoCatalogoPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Concha uno" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Catálogo", level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/CATÁLOGO MOBILESCO \/ PÁGINA/)).not.toBeInTheDocument();
    const categorias = screen.getByRole("navigation", { name: "Categorías del catálogo" });
    expect(within(categorias).getByRole("button", { name: "Sillas" })).toHaveAttribute("aria-pressed", "true");
    expect(within(categorias).getByRole("button", { name: "Sillas escolares" })).toHaveAttribute("aria-current", "page");
    await user.click(within(categorias).getByRole("button", { name: "Sillas de oficina" }));
    expect(await screen.findByText("No hay modelos coincidentes en esta familia.")).toBeInTheDocument();
    expect(within(categorias).getByRole("button", { name: "Sillas de oficina" })).toHaveAttribute("aria-current", "page");
  });

  it("muestra directamente los modelos cuando la familia no tiene subfamilia", async () => {
    obtenerFamiliasActivasCatalogo.mockResolvedValue([
      { id: 2, nombre: "SILLAS", lineaNombre: "ESCOLAR" },
    ]);
    obtenerModelosCatalogoPublico.mockResolvedValue([{ modeloId: 11 }]);
    obtenerFichaCatalogoPublico.mockResolvedValue({
      modeloId: 11, nombre: "Concha uno", familiaId: 2, familiaNombre: "SILLAS",
      variantes: [{ productoId: 1, sku: "SILLA-CONCHA", activo: true }],
    });

    render(
      <MemoryRouter initialEntries={["/productos/catalogo/familias/sillas-escolares"]}>
        <Routes>
          <Route path="/productos/catalogo/familias/:familiaSlug" element={<ProductoCatalogoPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Concha uno" })).toBeInTheDocument();
    expect(screen.queryByText("Sin subfamilia")).not.toBeInTheDocument();
    expect(screen.queryByText("SUBFAMILIA")).not.toBeInTheDocument();
  });

  it("en la tarjeta, el color elegido cambia la foto y la foto abre el producto", async () => {
    obtenerFamiliasActivasCatalogo.mockResolvedValue([{ id: 2, nombre: "SILLAS", lineaNombre: "ESCOLAR" }]);
    obtenerModelosCatalogoPublico.mockResolvedValue([{ modeloId: 11 }]);
    obtenerFichaCatalogoPublico.mockResolvedValue({
      modeloId: 11, nombre: "Concha uno", familiaId: 2, familiaNombre: "SILLAS",
      variantes: [
        { productoId: 1, sku: "CONCHA-AZUL", activo: true, colorId: 7, colorNombre: "Azul", imagenPrincipalUrl: "/uploads/azul.jpg" },
        { productoId: 2, sku: "CONCHA-ROJA", activo: true, colorId: 8, colorNombre: "Rojo", imagenPrincipalUrl: "/uploads/roja.jpg" },
      ],
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/productos/catalogo/familias/sillas-escolares"]}>
        <Routes>
          <Route path="/productos/catalogo/familias/:familiaSlug" element={<ProductoCatalogoPage />} />
          <Route path="/productos/catalogo/:id" element={<div>Ficha abierta</div>} />
        </Routes>
      </MemoryRouter>
    );

    const abrir = await screen.findByRole("button", { name: "Ver Concha uno" });
    expect(within(abrir).getByRole("img").getAttribute("src")).toContain("/uploads/azul.jpg");
    expect(obtenerModelosCatalogoPublico).toHaveBeenCalledWith({ familiaId: 2, incluirSinImagen: true });

    await user.click(screen.getByRole("button", { name: "Ver en Rojo" }));
    expect(within(abrir).getByRole("img").getAttribute("src")).toContain("/uploads/roja.jpg");
    expect(screen.getByRole("button", { name: "Ver en Rojo" })).toHaveAttribute("aria-pressed", "true");

    await user.click(abrir);
    expect(await screen.findByText("Ficha abierta")).toBeInTheDocument();
  });

  it("omite el selector de subfamilia en la ficha si no hay ninguna", async () => {
    obtenerFamiliasActivasCatalogo.mockResolvedValue([
      { id: 2, nombre: "SILLAS", lineaNombre: "ESCOLAR" },
    ]);
    obtenerProductos.mockResolvedValue({
      content: [{ id: 41, sku: "SILLA-CONCHA", nombre: "Silla concha", activo: true,
        lineaNombre: "ESCOLAR", familiaId: 2, familiaNombre: "SILLAS",
        modeloId: 11, modeloNombre: "Concha uno" }],
      totalPages: 1,
    });

    render(
      <MemoryRouter initialEntries={["/productos/catalogo/41"]}>
        <Routes>
          <Route path="/productos/catalogo/:id" element={<ProductoCatalogoPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("combobox", { name: "Modelo" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Subfamilia" })).not.toBeInTheDocument();
    expect(screen.queryByText("Sin subfamilia")).not.toBeInTheDocument();
  });
});
