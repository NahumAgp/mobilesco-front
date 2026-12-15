import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import {
  actualizarComplemento,
  cambiarEstadoComplemento,
  crearComplemento,
  eliminarComplemento,
  obtenerComplemento,
  obtenerTiposComplemento
} from "../services/complementos.js";

const VACIO = { tipoId: "", codigo: "", nombre: "", descripcion: "", activo: true, productos: 0 };
const soloCodigo = (valor) => valor.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

/** Alta y edición de un complemento (un modelo de paleta, de asiento...). */
export default function ComplementoFormPage() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navigate = useNavigate();
  const puedeEliminar = hasPermission(getUser(), "ACTION_MATERIALS_DELETE");

  const [form, setForm] = useState(VACIO);
  const [activoOriginal, setActivoOriginal] = useState(true);
  const [tipos, setTipos] = useState([]);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState({ mensaje: "", tipo: "success" });

  useEffect(() => {
    let vigente = true;
    Promise.all([obtenerTiposComplemento(), esEdicion ? obtenerComplemento(id) : Promise.resolve(null)])
      .then(([listaTipos, complemento]) => {
        if (!vigente) return;
        setTipos(Array.isArray(listaTipos) ? listaTipos : []);
        if (complemento) {
          setForm({
            tipoId: String(complemento.tipoId),
            codigo: complemento.codigo || "",
            nombre: complemento.nombre || "",
            descripcion: complemento.descripcion || "",
            activo: Boolean(complemento.activo),
            productos: complemento.productos || 0
          });
          setActivoOriginal(Boolean(complemento.activo));
        }
      })
      .catch((err) => vigente && setToast({ mensaje: err?.message || "No se pudo cargar el complemento", tipo: "danger" }));
    return () => {
      vigente = false;
    };
  }, [id, esEdicion]);

  const enUso = form.productos > 0;
  const volver = () => navigate("/complementos-producto");

  const cambiar = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const guardar = async (event) => {
    event.preventDefault();
    const nuevosErrores = {};
    if (!form.tipoId) nuevosErrores.tipoId = "Elige el tipo de complemento.";
    if (!form.nombre.trim()) nuevosErrores.nombre = "El nombre es obligatorio.";
    if (Object.keys(nuevosErrores).length) {
      setErrores(nuevosErrores);
      return;
    }
    const datos = {
      tipoId: Number(form.tipoId),
      codigo: form.codigo.trim() || undefined,
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || undefined
    };
    try {
      setGuardando(true);
      const guardado = esEdicion ? await actualizarComplemento(id, datos) : await crearComplemento(datos);
      const cambiaEstado = esEdicion ? form.activo !== activoOriginal : !form.activo;
      if (cambiaEstado) await cambiarEstadoComplemento(guardado?.id ?? id, form.activo);
      setToast({ mensaje: esEdicion ? "¡Complemento actualizado con éxito!" : "¡Complemento registrado con éxito!", tipo: "success" });
      setTimeout(volver, 1200);
    } catch (err) {
      if (err?.errors) setErrores(err.errors);
      setToast({ mensaje: err?.message || "Error al guardar el complemento", tipo: "danger" });
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!window.confirm(`¿Seguro que deseas eliminar el complemento ${form.nombre}?`)) return;
    try {
      await eliminarComplemento(id);
      setToast({ mensaje: "Complemento eliminado correctamente", tipo: "success" });
      setTimeout(volver, 1200);
    } catch (err) {
      setToast({ mensaje: err?.message || "Error al eliminar el complemento", tipo: "danger" });
    }
  };

  const claseInput = (campo) => `form-control ${errores[campo] ? "is-invalid" : "border-soft"}`;
  const tiposVisibles = tipos.filter((tipo) => tipo.activo || String(tipo.id) === form.tipoId);

  return (
    <div className="container py-4">
      <Toast message={toast.mensaje} type={toast.tipo} onClose={() => setToast((actual) => ({ ...actual, mensaje: "" }))} />

      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold text-primary m-0">{esEdicion ? "Editar complemento" : "Nuevo complemento"}</h2>
        <div className="d-flex align-items-center gap-2">
          <span className={`badge ${form.activo ? "bg-success" : "bg-secondary"}`}>{form.activo ? "Activo" : "Inactivo"}</span>
          <button type="button" className="btn btn-outline-secondary" onClick={volver}>Volver</button>
        </div>
      </div>

      <form onSubmit={guardar} noValidate>
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-header bg-white py-3">
            <h5 className="mb-0 text-secondary">
              <i className="bi bi-puzzle me-2"></i>Información del complemento
            </h5>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label fw-semibold" htmlFor="complemento-tipo">
                  Tipo <span className="text-danger">*</span>
                </label>
                <select
                  id="complemento-tipo"
                  className={`form-select ${errores.tipoId ? "is-invalid" : ""}`}
                  value={form.tipoId}
                  onChange={(event) => cambiar("tipoId", event.target.value)}
                  disabled={enUso}
                  title={enUso ? "Ya hay productos con este complemento" : undefined}
                >
                  <option value="">Elige...</option>
                  {tiposVisibles.map((tipo) => (
                    <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>
                  ))}
                </select>
                <div className="invalid-feedback">{errores.tipoId}</div>
              </div>

              <div className="col-md-5">
                <label className="form-label fw-semibold" htmlFor="complemento-nombre">
                  Nombre <span className="text-danger">*</span>
                </label>
                <input
                  id="complemento-nombre"
                  type="text"
                  className={claseInput("nombre")}
                  value={form.nombre}
                  onChange={(event) => cambiar("nombre", event.target.value)}
                  maxLength={100}
                  placeholder="Ej: Gota formaica, Cuadrada PP, Acojinado..."
                />
                <div className="invalid-feedback">{errores.nombre}</div>
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold" htmlFor="complemento-codigo">Código</label>
                <input
                  id="complemento-codigo"
                  type="text"
                  className={`${claseInput("codigo")} ${enUso ? "bg-light text-secondary" : ""}`}
                  value={form.codigo}
                  onChange={(event) => cambiar("codigo", soloCodigo(event.target.value))}
                  readOnly={enUso}
                  maxLength={10}
                  placeholder={esEdicion ? "" : "Automático"}
                />
                <div className="invalid-feedback">{errores.codigo}</div>
                <div className="form-text text-muted">
                  {enUso ? `Está en el SKU de ${form.productos} producto(s); ya no cambia.` : "Va al final del SKU del producto."}
                </div>
              </div>

              <div className="col-md-12">
                <label className="form-label fw-semibold" htmlFor="complemento-descripcion">Descripción</label>
                <textarea
                  id="complemento-descripcion"
                  className={claseInput("descripcion")}
                  value={form.descripcion}
                  onChange={(event) => cambiar("descripcion", event.target.value)}
                  rows="3"
                  maxLength={255}
                  placeholder="Descripción del complemento..."
                />
                <div className="invalid-feedback">{errores.descripcion}</div>
              </div>

              <div className="col-md-12">
                <div className="border-top pt-3 mt-2 d-flex align-items-center">
                  <div className="form-check form-switch mb-0">
                    <input
                      id="complemento-activo"
                      className="form-check-input"
                      type="checkbox"
                      checked={form.activo}
                      onChange={(event) => cambiar("activo", event.target.checked)}
                      style={{ width: "40px", height: "20px", cursor: "pointer" }}
                    />
                  </div>
                  <div className="ms-3">
                    <label className="form-check-label fw-semibold d-block" htmlFor="complemento-activo" style={{ cursor: "pointer" }}>
                      Complemento {form.activo ? "activo" : "inactivo"}
                    </label>
                    <small className="text-muted">
                      {form.activo ? "Se puede elegir al crear productos" : "No aparece al crear productos nuevos"}
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm">
          {esEdicion && puedeEliminar && !enUso ? (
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
