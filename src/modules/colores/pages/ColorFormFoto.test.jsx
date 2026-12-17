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
  subirFotoMaterialColor: vi.fn(),
  quitarFotoMaterialColor: vi.fn(),
  eliminarColor: vi.fn(),
}));
vi.mock("../services/colorGateway.js", () => ({ colorGateway: gateway }));
const { obtenerMaterialesActivos } = vi.hoisted(() => ({ obtenerMaterialesActivos: vi.fn() }));
vi.mock("../../materiales/services/materiales.js", () => ({ obtenerMaterialesActivos }));
// El alta de material usa el formulario real de Materiales; aquí basta con uno que "crea" MELAMINA.
vi.mock("../../materiales/pages/MaterialForm.jsx", () => ({
  default: ({ onSave }) => (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ id: 9, nombre: "MELAMINA" }); }}>
      <button type="submit">Crear MELAMINA</button>
    </form>
  ),
}));
vi.mock("../../auth/services/authService", () => ({
  getUser: () => ({ permisos: [] }),
  hasPermission: () => true,
}));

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
    obtenerMaterialesActivos.mockReset().mockResolvedValue([
      { id: 3, nombre: "FORMAICA" },
      { id: 4, nombre: "PANELART" },
      { id: 5, nombre: "POLIPROPILENO" },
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

  it("blanco con hex y una foto por material: sube la de panelart y quita la de formaica", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const blanco = {
      ...NOGAL, id: 25, nombre: "BLANCO", hex: "#F2F2F2",
      imagenesPorMaterial: [{ materialId: 3, materialNombre: "FORMAICA", urlImagen: "/uploads/colores/25/formaica.jpg" }],
    };
    gateway.actualizarColor.mockResolvedValue(blanco);
    gateway.quitarFotoMaterialColor.mockResolvedValue({ ...blanco, imagenesPorMaterial: [] });
    gateway.subirFotoMaterialColor.mockResolvedValue({
      ...blanco,
      imagenesPorMaterial: [{ materialId: 4, materialNombre: "PANELART", urlImagen: "/uploads/colores/25/panelart.jpg" }],
    });
    renderForm({ color: blanco, onSave, onCancel: vi.fn() });

    expect(await screen.findByAltText("Foto en FORMAICA")).toBeInTheDocument();
    // Se queda en modo Color: el hex sigue siendo el color general.
    expect(screen.getByLabelText(/^Color$/)).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Quitar foto en FORMAICA" }));
    await screen.findByRole("option", { name: "PANELART" });
    await user.selectOptions(screen.getByLabelText("Material para la foto"), "4");
    await user.click(screen.getByRole("button", { name: /Agregar foto/ }));
    await user.upload(screen.getByLabelText("Foto del material"), foto());
    expect(screen.getByAltText("Foto en PANELART")).toBeInTheDocument();
    expect(screen.queryByAltText("Foto en FORMAICA")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guardar Cambios" }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(gateway.quitarFotoMaterialColor).toHaveBeenCalledWith(25, "3");
    expect(gateway.subirFotoMaterialColor).toHaveBeenCalledWith(25, "4", expect.any(File));
    expect(gateway.subirFotoColor).not.toHaveBeenCalled();
    expect(gateway.quitarFotoColor).not.toHaveBeenCalled();
  });

  it("crea un material nuevo desde el color y lo deja elegido para la foto", async () => {
    const user = userEvent.setup();
    renderForm({ color: { ...NOGAL, imagenesPorMaterial: [] }, onSave: vi.fn(), onCancel: vi.fn() });

    await screen.findByRole("option", { name: "PANELART" });
    await user.click(screen.getByRole("button", { name: /Nuevo material/ }));
    await user.click(await screen.findByRole("button", { name: "Crear MELAMINA" }));

    expect(screen.getByLabelText("Material para la foto")).toHaveValue("9");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Guardar el material no debe guardar el color.
    expect(gateway.actualizarColor).not.toHaveBeenCalled();
  });
});
