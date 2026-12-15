import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getUser, hasPermission } from "../../../auth/services/authService.js";
import PageHeader from "../../../../components/Sistema/PageHeader.jsx";
import Toast from "../../../../components/ui/Toast.jsx";
import CatalogStatusBadge from "../../../../components/ui/CatalogStatusBadge";
import {
  actualizarAlmacen,
  actualizarEstadoAlmacen,
  crearAlmacen,
  obtenerAlmacenes
} from "../services/almacenes.js";
import "../../../insumos/pages/InsumosPage.css";

const FORM_VACIO = { nombre: "", descripcion: "" };

export default function AlmacenesPage() {
  const puedeGestionar = hasPermission(getUser(), "ACTION_WAREHOUSES_MANAGE");
  const [almacenes, setAlmacenes] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(FORM_VACIO);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const avisar = (message, type = "success") => setToast({ message, type });

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      const data = await obtenerAlmacenes();
      setAlmacenes(Array.isArray(data) ? data : []);
    } catch (err) {
      avisar(err.message || "No se pudieron cargar los almacenes", "danger");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const reiniciar = () => {
    setEditando(null);
    setForm(FORM_VACIO);
    setError("");
  };

  const editar = (almacen) => {
    setEditando(almacen);
    setForm({ nombre: almacen.nombre || "", descripcion: almacen.descripcion || "" });
    setError("");
  };

  const guardar = async (event) => {
    event.preventDefault();
    const nombre = form.nombre.trim();
    if (!nombre) {
      setError("El nombre es obligatorio");
      return;
    }
    const payload = { nombre, descripcion: form.descripcion.trim() || null };
    try {
      setGuardando(true);
      if (editando) {
        await actualizarAlmacen(editando.id, payload);
        avisar("Almacén actualizado correctamente");
      } else {
        await crearAlmacen(payload);
        avisar("Almacén creado correctamente");
      }
      reiniciar();
      await cargar();
    } catch (err) {
      setError(err.message || "No se pudo guardar el almacén");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (almacen) => {
    const activar = !almacen.activo;
    if (!window.confirm(`¿Seguro que deseas ${activar ? "activar" : "desactivar"} el almacén ${almacen.nombre}?`)) {
      return;
    }
    try {
      await actualizarEstadoAlmacen(almacen.id, activar);
      avisar(`Almacén ${activar ? "activado" : "desactivado"} correctamente`);
      await cargar();
    } catch (err) {
      avisar(err.message || "No se pudo cambiar el estado del almacén", "danger");
    }
  };

  const totalInsumos = almacenes.reduce((suma, almacen) => suma + (almacen.insumosActivos || 0), 0);
  const totalStockBajo = almacenes.reduce((suma, almacen) => suma + (almacen.insumosStockBajo || 0), 0);

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => avisar("")} />

      <PageHeader
        title="Almacenes"
        subtitle="Almacenes de insumos distribuidos. Las salidas y ajustes los registra la encargada de almacén."
      />

      <section className="card shadow-sm border-0 mb-3 tipos-insumo-panel">
        <div className="card-body">
          <div className="tipos-insumo-header">
            <div>
              <span className="tipos-insumo-eyebrow">Almacenes de insumos</span>
              <h3 className="tipos-insumo-title mb-1">¿Dónde vive cada insumo?</h3>
              <p className="text-muted mb-0">
                Cada insumo pertenece a un almacén. Asígnalo al dar de alta o editar el insumo.
              </p>
            </div>
            <div className="tipos-insumo-stats">
              <div className="tipos-insumo-stat">
                <strong>{almacenes.filter((almacen) => almacen.activo).length}</strong>
                <span>Almacenes activos</span>
              </div>
              <div className="tipos-insumo-stat">
                <strong>{totalInsumos}</strong>
                <span>Insumos activos</span>
              </div>
              <div className="tipos-insumo-stat">
                <strong>{totalStockBajo}</strong>
                <span>Con stock bajo</span>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {puedeGestionar && (
              <div className="col-xl-4">
                <div className="tipos-insumo-form-card">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="h6 mb-0">{editando ? `Editar ${editando.nombre}` : "Nuevo almacén"}</h4>
                    {editando && (
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={reiniciar}>
                        Cancelar
                      </button>
                    )}
                  </div>
                  <form onSubmit={guardar} noValidate>
                    <div className="mb-3">
                      <label className="form-label fw-semibold" htmlFor="almacen-nombre">Nombre</label>
                      <input
                        id="almacen-nombre"
                        type="text"
                        maxLength={120}
                        className={`form-control ${error ? "is-invalid" : ""}`}
                        value={form.nombre}
                        onChange={(event) => {
                          setForm((prev) => ({ ...prev, nombre: event.target.value }));
                          setError("");
                        }}
                        placeholder="Ej. Pintura"
                      />
                      {error && <div className="invalid-feedback d-block">{error}</div>}
                    </div>
                    <div className="mb-3">
                      <label className="form-label fw-semibold" htmlFor="almacen-descripcion">Descripción</label>
                      <textarea
                        id="almacen-descripcion"
                        className="form-control"
                        rows="3"
                        maxLength={255}
                        value={form.descripcion}
                        onChange={(event) => setForm((prev) => ({ ...prev, descripcion: event.target.value }))}
                        placeholder="Opcional: qué se guarda aquí o dónde está"
                      />
                    </div>
                    <button type="submit" className="btn insumos-brand-primary w-100" disabled={guardando}>
                      {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Crear almacén"}
                    </button>
                  </form>
                </div>
              </div>
            )}

            <div className={puedeGestionar ? "col-xl-8" : "col-12"}>
              <div className="tipos-insumo-table-card">
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Almacén</th>
                        <th>Descripción</th>
                        <th className="text-end">Insumos activos</th>
                        <th className="text-end">Stock bajo</th>
                        <th>Estado</th>
                        <th className="text-end">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cargando && almacenes.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center text-muted py-4">Cargando almacenes...</td>
                        </tr>
                      ) : almacenes.length > 0 ? (
                        almacenes.map((almacen) => (
                          <tr key={almacen.id}>
                            <td className="fw-semibold">{almacen.nombre}</td>
                            <td className="text-muted">{almacen.descripcion || "Sin descripción"}</td>
                            <td className="text-end">{almacen.insumosActivos || 0}</td>
                            <td className="text-end">
                              {almacen.insumosStockBajo > 0 ? (
                                <Link
                                  className="text-danger fw-semibold"
                                  to={`/insumos?almacenId=${almacen.id}&stockBajo=true`}
                                >
                                  {almacen.insumosStockBajo}
                                </Link>
                              ) : (
                                0
                              )}
                            </td>
                            <td><CatalogStatusBadge active={almacen.activo} /></td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-2 flex-wrap justify-content-end">
                                <Link className="btn btn-sm btn-outline-secondary" to={`/insumos/almacenes/mapa?almacenId=${almacen.id}`}>
                                  Ver mapa
                                </Link>
                                <Link className="btn btn-sm btn-outline-secondary" to={`/insumos?almacenId=${almacen.id}`}>
                                  Ver insumos
                                </Link>
                                {puedeGestionar && (
                                  <>
                                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => editar(almacen)}>
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      className={`btn btn-sm ${almacen.activo ? "btn-outline-secondary" : "btn-outline-success"}`}
                                      onClick={() => cambiarEstado(almacen)}
                                    >
                                      {almacen.activo ? "Desactivar" : "Activar"}
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="6" className="text-center text-muted py-5">No hay almacenes registrados.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
