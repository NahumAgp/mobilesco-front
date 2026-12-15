import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import {
  actualizarTipoComplemento,
  cambiarEstadoTipoComplemento,
  crearTipoComplemento,
  eliminarTipoComplemento,
  obtenerTipoComplemento
} from "../services/complementos.js";

const VACIO = { codigo: "", nombre: "", orden: "", activo: true, modelos: 0 };
const soloCodigo = (valor) => valor.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

/** Alta y edición de un tipo de complemento (PALETA, ASIENTO...). */
export default function TipoComplementoFormPage() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navigate = useNavigate();
  const puedeEliminar = hasPermission(getUser(), "ACTION_MATERIALS_DELETE");

  const [form, setForm] = useState(VACIO);
  const [activoOriginal, setActivoOriginal] = useState(true);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState({ mensaje: "", tipo: "success" });

  useEffect(() => {
    if (!esEdicion) return undefined;
    let vigente = true;
    obtenerTipoComplemento(id)
      .then((tipo) => {
        if (!vigente) return;
        setForm({
          codigo: tipo.codigo || "",
          nombre: tipo.nombre || "",
          orden: tipo.orden ?? "",
          activo: Boolean(tipo.activo),
          modelos: tipo.modelos || 0
        });
        setActivoOriginal(Boolean(tipo.activo));
      })
      .catch((err) => vigente && setToast({ mensaje: err?.message || "No se pudo cargar el tipo", tipo: "danger" }));
    return () => {
      vigente = false;
    };
  }, [id, esEdicion]);

  const volver = () => navigate("/complementos-producto/tipos");

  const cambiar = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const guardar = async (event) => {
    event.preventDefault();
    if (!form.nombre.trim()) {
      setErrores({ nombre: "El nombre es obligatorio." });
      return;
    }
    const datos = {
      codigo: form.codigo.trim() || undefined,
      nombre: form.nombre.trim(),
      orden: form.orden === "" ? undefined : Number(form.orden)
    };
    try {
      setGuardando(true);
      const guardado = esEdicion ? await actualizarTipoComplemento(id, datos) : await crearTipoComplemento(datos);
      const cambiaEstado = esEdicion ? form.activo !== activoOriginal : !form.activo;
      if (cambiaEstado) await cambiarEstadoTipoComplemento(guardado?.id ?? id, form.activo);
      setToast({ mensaje: esEdicion ? "¡Tipo actualizado con éxito!" : "¡Tipo registrado con éxito!", tipo: "success" });
      setTimeout(volver, 1200);
    } catch (err) {
      if (err?.errors) setErrores(err.errors);
      setToast({ mensaje: err?.message || "Error al guardar el tipo", tipo: "danger" });
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!window.confirm(`¿Seguro que deseas eliminar el tipo ${form.nombre}?`)) return;
    try {
      await eliminarTipoComplemento(id);
      setToast({ mensaje: "Tipo eliminado correctamente", tipo: "success" });
      setTimeout(volver, 1200);
    } catch (err) {
      setToast({ mensaje: err?.message || "Error al eliminar el tipo", tipo: "danger" });
    }
  };

  const claseInput = (campo) => `form-control ${errores[campo] ? "is-invalid" : "border-soft"}`;

  return (
    <div className="container py-4">
      <Toast message={toast.mensaje} type={toast.tipo} onClose={() => setToast((actual) => ({ ...actual, mensaje: "" }))} />

      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold text-primary m-0">{esEdicion ? "Editar tipo de complemento" : "Nuevo tipo de complemento"}</h2>
        <div className="d-flex align-items-center gap-2">
          <span className={`badge ${form.activo ? "bg-success" : "bg-secondary"}`}>{form.activo ? "Activo" : "Inactivo"}</span>
          <button type="button" className="btn btn-outline-secondary" onClick={volver}>Volver</button>
        </div>
      </div>

      <form onSubmit={guardar} noValidate>
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-header bg-white py-3">
            <h5 className="mb-0 text-secondary">
              <i className="bi bi-tags me-2"></i>Información del tipo
            </h5>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold" htmlFor="tipo-nombre">
                  Nombre <span className="text-danger">*</span>
                </label>
                <input
                  id="tipo-nombre"
                  type="text"
                  className={claseInput("nombre")}
                  value={form.nombre}
                  onChange={(event) => cambiar("nombre", event.target.value)}
                  maxLength={60}
                  placeholder="Ej: Paleta, Asiento, Cubierta..."
                />
                <div className="invalid-feedback">{errores.nombre}</div>
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold" htmlFor="tipo-codigo">Código</label>
                <input
                  id="tipo-codigo"
                  type="text"
                  className={claseInput("codigo")}
                  value={form.codigo}
                  onChange={(event) => cambiar("codigo", soloCodigo(event.target.value))}
                  maxLength={10}
                  placeholder={esEdicion ? "" : "Automático"}
                />
                <div className="invalid-feedback">{errores.codigo}</div>
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold" htmlFor="tipo-orden">Orden</label>
                <input
                  id="tipo-orden"
                  type="number"
                  min="0"
                  className={claseInput("orden")}
                  value={form.orden}
                  onChange={(event) => cambiar("orden", event.target.value)}
                  placeholder={esEdicion ? "" : "Al final"}
                />
                <div className="form-text text-muted">Orden en el SKU y en el nombre del producto.</div>
              </div>

              <div className="col-md-12">
                <div className="border-top pt-3 mt-2 d-flex align-items-center">
                  <div className="form-check form-switch mb-0">
                    <input
                      id="tipo-activo"
                      className="form-check-input"
                      type="checkbox"
                      checked={form.activo}
                      onChange={(event) => cambiar("activo", event.target.checked)}
                      style={{ width: "40px", height: "20px", cursor: "pointer" }}
                    />
                  </div>
                  <div className="ms-3">
                    <label className="form-check-label fw-semibold d-block" htmlFor="tipo-activo" style={{ cursor: "pointer" }}>
                      Tipo {form.activo ? "activo" : "inactivo"}
                    </label>
                    <small className="text-muted">
                      {form.activo ? "Aparece como «Lleva …» al crear productos" : "No aparece al crear productos nuevos"}
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm">
          {esEdicion && puedeEliminar && form.modelos === 0 ? (
            <button type="button" className="btn btn-outline-danger px-4" onClick={eliminar}>Eliminar</button>
          ) : (
            <span />
          )}
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-light px-4" onClick={volver}>Cancelar</button>
            <button type="submit" className="btn btn-primary px-5 fw-bold" disabled={guardando}>
              {guardando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Guardar"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
