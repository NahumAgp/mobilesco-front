import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleDot, Layers } from "lucide-react";

import PageHeader from "../../../components/Sistema/PageHeader.jsx";
import CatalogRowActions from "../../../components/ui/CatalogRowActions";
import CatalogStatusBadge from "../../../components/ui/CatalogStatusBadge";
import Toast from "../../../components/ui/Toast.jsx";
import { FiltroBusqueda, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import usePersistedState from "../../../hooks/usePersistedState.js";
import { getUser, hasPermission } from "../../auth/services/authService";
import { cambiarEstadoComplemento, obtenerComplementos, obtenerTiposComplemento } from "../services/complementos.js";

const FILTROS_DEFAULT = { busqueda: "", tipo: "", estatus: "TODOS" };
const normalizar = (texto) => String(texto || "").toLowerCase().trim().replace(/\s+/g, " ");

/**
 * Complementos de producto (paleta, asiento, respaldo...): los modelos de cada tipo. Un producto lleva uno
 * de cada tipo, con su color, y su código va al final del SKU.
 */
export default function ComplementosProductoPage() {
  const navigate = useNavigate();
  const puedeCrear = hasPermission(getUser(), "ACTION_MATERIALS_CREATE");

  const [complementos, setComplementos] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ mensaje: "", tipo: "success" });
  const [filtros, setFiltros] = usePersistedState("complementos-producto:filtros", FILTROS_DEFAULT);

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      setError("");
      const [listaComplementos, listaTipos] = await Promise.all([obtenerComplementos(), obtenerTiposComplemento()]);
      setComplementos(Array.isArray(listaComplementos) ? listaComplementos : []);
      setTipos(Array.isArray(listaTipos) ? listaTipos : []);
    } catch (err) {
      setError(err?.message || "No se pudieron cargar los complementos.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const visibles = useMemo(() => {
    const termino = normalizar(filtros.busqueda);
    return complementos.filter((item) => {
      if (filtros.tipo && String(item.tipoId) !== String(filtros.tipo)) return false;
      if (filtros.estatus === "ACTIVO" && !item.activo) return false;
      if (filtros.estatus === "INACTIVO" && item.activo) return false;
      if (!termino) return true;
      return [item.codigo, item.nombre, item.descripcion, item.tipoNombre].some((valor) => normalizar(valor).includes(termino));
    });
  }, [complementos, filtros]);

  const cambiarFiltro = (campo) => (valor) => setFiltros((actuales) => ({ ...actuales, [campo]: valor }));
  const hayFiltros = Boolean(filtros.busqueda || filtros.tipo || filtros.estatus !== "TODOS");

  const cambiarEstado = async (complemento) => {
    try {
      await cambiarEstadoComplemento(complemento.id, !complemento.activo);
      setToast({ mensaje: complemento.activo ? "Complemento desactivado" : "Complemento activado", tipo: "success" });
      await cargar();
    } catch (err) {
      setToast({ mensaje: err?.message || "No se pudo cambiar el estado del complemento", tipo: "danger" });
    }
  };

  const editar = (complemento) => navigate(`/complementos-producto/${complemento.id}`);

  return (
    <>
      <Toast message={toast.mensaje} type={toast.tipo} onClose={() => setToast((actual) => ({ ...actual, mensaje: "" }))} />

      <PageHeader
        title="Complementos de producto"
        subtitle="Paletas, asientos, respaldos... Un producto lleva uno de cada tipo, con su color, y su código va al final del SKU."
        actions={
          <div className="d-flex gap-2 me-4">
            <button className="btn catalog-brand-outline" onClick={() => navigate("/complementos-producto/tipos")}>
              <i className="bi bi-tags me-1"></i>
              Tipos
            </button>
            {puedeCrear && (
              <button className="btn catalog-brand-primary" onClick={() => navigate("/complementos-producto/nuevo")}>
                Nuevo complemento
              </button>
            )}
          </div>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
        <FiltrosBarra hayFiltros={hayFiltros} onLimpiar={() => setFiltros(FILTROS_DEFAULT)}>
          <FiltroBusqueda
            etiqueta="Buscar"
            placeholder="Buscar nombre, código o descripción"
            value={filtros.busqueda}
            onChange={cambiarFiltro("busqueda")}
          />
          <FiltroOpciones
            etiqueta="Tipo"
            icono={Layers}
            value={filtros.tipo}
            vacio=""
            opciones={tipos.map((tipo) => ({ value: String(tipo.id), label: tipo.nombre }))}
            onChange={cambiarFiltro("tipo")}
          />
          <FiltroOpciones
            etiqueta="Estatus"
            icono={CircleDot}
            value={filtros.estatus}
            vacio="TODOS"
            opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]}
            onChange={cambiarFiltro("estatus")}
          />
        </FiltrosBarra>
      </div>

      <div className="catalog-page-shell">
        <div className="card shadow-sm border-0 catalog-table-card">
          <div className="table-responsive catalog-table-scroll">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light catalog-table-head">
                <tr>
                  <th>Tipo</th>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Descripción</th>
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
                ) : visibles.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-5">
                      <i className={`bi ${hayFiltros ? "bi-funnel" : "bi-puzzle"} fs-1 d-block mb-3 text-secondary`}></i>
                      <span className="fs-5 d-block">{hayFiltros ? "No hay coincidencias" : "No hay complementos registrados"}</span>
                      <p className="text-secondary mt-2 mb-0">
                        {hayFiltros ? "Ajusta los filtros para ver complementos" : "Comienza creando un nuevo complemento"}
                      </p>
                    </td>
                  </tr>
                ) : (
                  visibles.map((complemento) => (
                    <tr key={complemento.id} className="catalog-table-row" onClick={() => editar(complemento)} role="button">
                      <td>{complemento.tipoNombre}</td>
                      <td>
                        <span className="badge text-bg-light border catalog-code-badge">{complemento.codigo || "-"}</span>
                      </td>
                      <td><span className="fw-semibold">{complemento.nombre}</span></td>
                      <td><span className="catalog-description text-muted">{complemento.descripcion || "-"}</span></td>
                      <td className="text-end">{complemento.productos}</td>
                      <td><CatalogStatusBadge active={complemento.activo} /></td>
                      <td className="catalog-actions">
                        <CatalogRowActions item={complemento} active={complemento.activo} onEdit={editar} onToggle={cambiarEstado} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        {!cargando && complementos.length > 0 && (
          <div className="catalog-pagination-panel">
            <span className="catalog-pagination-summary">
              {hayFiltros ? `Mostrando ${visibles.length} de ${complementos.length} complementos` : `${complementos.length} complementos`}
            </span>
          </div>
        )}
      </div>
    </>
  );
}
