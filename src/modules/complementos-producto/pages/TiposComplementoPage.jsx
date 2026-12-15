import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogRowActions from "../../../components/ui/CatalogRowActions";
import CatalogStatusBadge from "../../../components/ui/CatalogStatusBadge";
import Toast from "../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import { cambiarEstadoTipoComplemento, obtenerTiposComplemento } from "../services/complementos.js";

/** Tipos de complemento (PALETA, ASIENTO, RESPALDO...). Su orden es el de los complementos en el SKU. */
export default function TiposComplementoPage() {
  const navigate = useNavigate();
  const puedeCrear = hasPermission(getUser(), "ACTION_MATERIALS_CREATE");

  const [tipos, setTipos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ mensaje: "", tipo: "success" });

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      setError("");
      const lista = await obtenerTiposComplemento();
      setTipos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setError(err?.message || "No se pudieron cargar los tipos de complemento.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarEstado = async (tipo) => {
    try {
      await cambiarEstadoTipoComplemento(tipo.id, !tipo.activo);
      setToast({ mensaje: tipo.activo ? "Tipo desactivado" : "Tipo activado", tipo: "success" });
      await cargar();
    } catch (err) {
      setToast({ mensaje: err?.message || "No se pudo cambiar el estado del tipo", tipo: "danger" });
    }
  };

  const editar = (tipo) => navigate(`/complementos-producto/tipos/${tipo.id}`);

  return (
    <>
      <Toast message={toast.mensaje} type={toast.tipo} onClose={() => setToast((actual) => ({ ...actual, mensaje: "" }))} />

      <PageHeader
        title="Tipos de complemento"
        subtitle="El orden de los tipos es el orden en que sus complementos aparecen en el SKU y en el nombre del producto."
        actions={
          <div className="d-flex gap-2 me-4">
            <button className="btn catalog-brand-outline" onClick={() => navigate("/complementos-producto")}>
              Volver a complementos
            </button>
            {puedeCrear && (
              <button className="btn catalog-brand-primary" onClick={() => navigate("/complementos-producto/tipos/nuevo")}>
                Nuevo tipo
              </button>
            )}
          </div>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="catalog-page-shell">
        <div className="card shadow-sm border-0 catalog-table-card">
          <div className="table-responsive catalog-table-scroll">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light catalog-table-head">
                <tr>
                  <th className="text-end">Orden</th>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th className="text-end">Complementos</th>
                  <th className="text-end">Productos</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-5">Cargando...</td>
                  </tr>
                ) : tipos.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-5">
                      <i className="bi bi-tags fs-1 d-block mb-3 text-secondary"></i>
                      <span className="fs-5 d-block">No hay tipos de complemento</span>
                    </td>
                  </tr>
                ) : (
                  tipos.map((tipo) => (
                    <tr key={tipo.id} className="catalog-table-row" onClick={() => editar(tipo)} role="button">
                      <td className="text-end">{tipo.orden}</td>
                      <td>
                        <span className="badge text-bg-light border catalog-code-badge">{tipo.codigo}</span>
                      </td>
                      <td><span className="fw-semibold">{tipo.nombre}</span></td>
                      <td className="text-end">{tipo.modelos}</td>
                      <td className="text-end">{tipo.productos}</td>
                      <td><CatalogStatusBadge active={tipo.activo} /></td>
                      <td className="catalog-actions">
                        <CatalogRowActions item={tipo} active={tipo.activo} onEdit={editar} onToggle={cambiarEstado} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
