import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const gateway = vi.hoisted(() => ({
  obtenerColorPorId: vi.fn(),
  obtenerCodigoSugerido: vi.fn(),
  crearColor: vi.fn(),
  actualizarColor: vi.fn(),
  subirFotoColor: vi.fn(),
  quitarFotoColor: vi.fn(),
  agregarColorAMaterial: vi.fn(),
  subirFotoColorMaterial: vi.fn(),
  quitarFotoColorMaterial: vi.fn(),
  quitarColorDeMaterial: vi.fn(),
  eliminarColor: vi.fn(),
}));
vi.mock("../services/colorGateway.js", () => ({ colorGateway: gateway }));
const obtenerMaterialesActivos = vi.hoisted(() => vi.fn());
vi.mock("../../materiales/services/materiales.js", () => ({ obtenerMaterialesActivos }));

import ColorForm from "./ColorForm.jsx";

const NOGAL = { id: 7, codigo: "NO", nombre: "NOGAL", descripcion: "", hex: "#6B4226", urlImagen: null };

function renderForm(props = {}) {
  return render(
    <MemoryRouter>
      <ColorForm {...props} />
    </MemoryRouter>
  );
}

const foto = () => new File(["x"], "nogal.jpg", { type: "image/jpeg" });

describe("color con foto o hex", () => {
  beforeEach(() => {
    Object.values(gateway).forEach((fn) => fn.mockReset());
    gateway.obtenerCodigoSugerido.mockResolvedValue({ codigo: "NO" });
    gateway.crearColor.mockResolvedValue(NOGAL);
    gateway.actualizarColor.mockImplementation(async (id, data) => ({ ...NOGAL, ...data, urlImagen: null }));
    gateway.subirFotoColor.mockResolvedValue({ ...NOGAL, urlImagen: "/uploads/colores/7/a.jpg" });
    obtenerMaterialesActivos.mockResolvedValue([
      { id: 8, nombre: "FORMAICA" }, { id: 5, nombre: "POLIPROPILENO" }, { id: 3, nombre: "TELA" },
    ]);
    globalThis.URL.createObjectURL = vi.fn(() => "blob:vista");
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it("crea el color y luego sube la foto elegida", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderForm({ onSave, onCancel: vi.fn() });

    await user.type(screen.getByPlaceholderText("Ej: Rosa Intenso"), "NOGAL");
    await user.click(screen.getByLabelText(/Foto$/));
    await user.upload(screen.getByLabelText("Foto del color"), foto());
    expect(screen.getByAltText(/Foto del color/)).toHaveAttribute("src", "blob:vista");

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(gateway.crearColor).toHaveBeenCalledWith(expect.objectContaining({ nombre: "NOGAL" }));
    expect(gateway.subirFotoColor).toHaveBeenCalledWith(7, expect.any(File));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ urlImagen: "/uploads/colores/7/a.jpg" }));
  });

  it("no deja guardar en modo foto sin foto", async () => {
    const user = userEvent.setup();
    renderForm({ onSave: vi.fn(), onCancel: vi.fn() });

    await user.type(screen.getByPlaceholderText("Ej: Rosa Intenso"), "NOGAL");
    await user.click(screen.getByLabelText(/Foto$/));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText(/Elige la foto del color/)).toBeInTheDocument();
    expect(gateway.crearColor).not.toHaveBeenCalled();
  });

  it("rechaza archivos que no son imagen", async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderForm({ onSave: vi.fn(), onCancel: vi.fn() });

    await user.click(screen.getByLabelText(/Foto$/));
    await user.upload(screen.getByLabelText("Foto del color"), new File(["x"], "nota.pdf", { type: "application/pdf" }));

    expect(screen.getByText("Sube una foto JPG, PNG o WEBP.")).toBeInTheDocument();
  });

  it("un color con foto abre en modo foto y al cambiar a color se quita la foto", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const conFoto = { ...NOGAL, urlImagen: "/uploads/colores/7/a.jpg" };
    gateway.actualizarColor.mockResolvedValue(conFoto);
    gateway.quitarFotoColor.mockResolvedValue({ ...NOGAL, urlImagen: null });
    renderForm({ color: conFoto, onSave, onCancel: vi.fn() });

    expect(await screen.findByAltText(/Foto del color/)).toHaveAttribute("src", expect.stringContaining("/uploads/colores/7/a.jpg"));
    await user.click(screen.getByLabelText(/^Color$/));
    expect(screen.getByText(/se quitará la foto/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guardar Cambios" }));

    await waitFor(() => expect(gateway.quitarFotoColor).toHaveBeenCalledWith(7));
    expect(gateway.subirFotoColor).not.toHaveBeenCalled();
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ urlImagen: null }));
  });

  it("editar un color con foto sin tocarla no la sube ni la quita", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const conFoto = { ...NOGAL, urlImagen: "/uploads/colores/7/a.jpg" };
    gateway.actualizarColor.mockResolvedValue(conFoto);
    renderForm({ color: conFoto, onSave, onCancel: vi.fn() });

    await screen.findByAltText(/Foto del color/);
    await user.click(screen.getByRole("button", { name: "Guardar Cambios" }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(gateway.subirFotoColor).not.toHaveBeenCalled();
    expect(gateway.quitarFotoColor).not.toHaveBeenCalled();
  });

  it("blanco por material: agrega TELA con foto, deja POLIPROPILENO sólido y quita FORMAICA", async () => {
    const user = userEvent.setup();
    const blanco = {
      ...NOGAL, id: 25, nombre: "BLANCO", hex: "#F2F2F2",
      materiales: [
        { materialId: 8, materialNombre: "FORMAICA", urlImagen: "/uploads/colores/25/f.jpg" },
        { materialId: 5, materialNombre: "POLIPROPILENO", urlImagen: "/uploads/colores/25/p.jpg" },
      ],
    };
    gateway.actualizarColor.mockResolvedValue(blanco);
    gateway.subirFotoColorMaterial.mockResolvedValue(blanco);
    gateway.quitarFotoColorMaterial.mockResolvedValue(blanco);
    gateway.quitarColorDeMaterial.mockResolvedValue(blanco);
    const onSave = vi.fn();
    renderForm({ color: blanco, onSave, onCancel: vi.fn() });

    expect(await screen.findByRole("group", { name: "Color en FORMAICA" })).toBeInTheDocument();
    // Solo se pueden agregar los materiales que aún no tiene.
    const selector = screen.getByLabelText("Material para agregar");
    await waitFor(() => expect(selector).toHaveTextContent("TELA"));
    expect(selector).not.toHaveTextContent("FORMAICA");

    await user.selectOptions(selector, "3");
    await user.click(screen.getByRole("button", { name: /Con foto/ }));
    await user.upload(screen.getByLabelText("Foto del color en el material"), foto());
    expect(screen.getByRole("group", { name: "Color en TELA" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quitar foto en POLIPROPILENO" }));
    expect(screen.getByRole("img", { name: "Color sólido en POLIPROPILENO" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Quitar FORMAICA" }));
    expect(screen.queryByRole("group", { name: "Color en FORMAICA" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(gateway.quitarColorDeMaterial).toHaveBeenCalledWith(25, "8");
    expect(gateway.subirFotoColorMaterial).toHaveBeenCalledWith(25, "3", expect.any(File));
    expect(gateway.quitarFotoColorMaterial).toHaveBeenCalledWith(25, "5");
    expect(gateway.agregarColorAMaterial).not.toHaveBeenCalled();
  });
});
