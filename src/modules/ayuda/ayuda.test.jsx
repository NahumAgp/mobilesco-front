import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import appFuente from "../../App.jsx?raw";
import { getUser, hasPermission } from "../auth/services/authService";
import { buscarTemas, temas, urlImagen } from "./manual";
import AyudaPage from "./pages/AyudaPage";

vi.mock("../auth/services/authService", () => ({ getUser: vi.fn(), hasPermission: vi.fn() }));

describe("contenido del manual", () => {
  it("no repite direcciones y sus enlaces, imágenes y pantallas existen", () => {
    const slugs = temas.map((tema) => tema.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).not.toContain("manual");
    for (const tema of temas) {
      for (const [, destino] of tema.cuerpo.matchAll(/\]\(#([^)]+)\)/g)) expect(slugs).toContain(destino);
      for (const [, imagen] of tema.cuerpo.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) expect(urlImagen(imagen), imagen).toBeTruthy();
      if (tema.ruta) expect(appFuente).toContain(`path="${tema.ruta}"`);
      for (const permiso of tema.permisos) expect(permiso).toMatch(/^(VIEW|ACTION)_[A-Z_]+$/);
    }
  });

  it("busca sin acentos y pone primero el título", () => {
    expect(buscarTemas(temas, "ordenes produccion")[0].slug).toBe("ordenes-de-produccion");
  });
});

describe("AyudaPage", () => {
  beforeEach(() => {
    getUser.mockReturnValue({});
    hasPermission.mockImplementation((_, permiso) => permiso === "VIEW_KARDEX");
  });

  it("muestra sólo los temas que la cuenta puede usar", async () => {
    render(<MemoryRouter><AyudaPage /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Kardex" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mi RH" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Cuentas por pagar" })).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
  });
});
