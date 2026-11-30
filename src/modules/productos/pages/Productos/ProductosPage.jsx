import { useState } from "react";
import useDebouncedValue from "../../../../hooks/useDebouncedValue.js";
import { getInitialPaginationPage, usePersistedPagination } from "../../../../hooks/usePersistedPagination.js";
import usePersistedState from "../../../../hooks/usePersistedState.js";
import { useNavigate } from "react-router-dom";

import PageHeader from "../../../../components/Sistema/PageHeader.jsx";
import CatalogPagination from "../../../../components/ui/CatalogPagination.jsx";
import ConfirmationDialog from "../../../../components/ui/ConfirmationDialog.jsx";
import Toast from "../../../../components/ui/Toast.jsx";
import { getUser, hasPermission } from "../../../auth/services/authService.js";
import ProductosTable from "./ProductosTable.jsx";
import { useProductos } from "./useProductos";
import { FiltroBusqueda, FiltroInterruptor, FiltroOpciones, FiltrosBarra } from "../../../../components/ui/FiltrosBarra.jsx";
import { CircleDot, ToggleRight } from "lucide-react";
import useFilasPorPantalla, { paginaEquivalente } from "../../../../hooks/useFilasPorPantalla.js";

const FILTROS_DEFAULT = {
  busqueda: "",
  filtroEstatus: "TODOS",
  soloActivos: false
};

export default function ProductosPage() {
  const tamanoPagina = useFilasPorPantalla({ altoFila: 70, onCambio: (nuevo, anterior) => setPage((actual) => paginaEquivalente(actual, anterior, nuevo)) });
  const navigate = useNavigate();
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [filtros, setFiltros] = usePersistedState("productos:filtros", FILTROS_DEFAULT);
  const { busqueda: busquedaInput, filtroEstatus, soloActivos } = filtros;
  const busqueda = useDebouncedValue(busquedaInput, 350);
  const [page, setPage] = useState(() => getInitialPaginationPage("productos"));
  usePersistedPagination("productos", page);
  const [productoPorDesactivar, setProductoPorDesactivar] = useState(null);
  const [desactivando, setDesactivando] = useState(false);

  const { productos, pageInfo, error, desactivarProducto } = useProductos({
    page,
    size: tamanoPagina,
    busqueda,
    activo: filtroEstatus === "TODOS"
      ? (soloActivos ? true : undefined)
      : filtroEstatus === "ACTIVO",
    sortBy: "sku",
    direction: "asc"
  });

  const user = getUser();
  const puedeCrearProducto = hasPermission(user, "ACTION_PRODUCTS_CREATE");
  const puedeEliminarDefinitivo = hasPermission(user, "ACTION_PRODUCTS_DELETE");
  const totalElements = pageInfo.totalElements || 0;
  const totalPages = pageInfo.totalPages || 0;
  const paginaActual = totalPages > 0 ? Math.min(page, totalPages - 1) : 0;

  const actualizarFiltros = (cambios) => {
    setFiltros((actuales) => ({ ...actuales, ...cambios }));
    setPage(0);
  };

  const confirmarDesactivacion = async () => {
    if (!productoPorDesactivar) return;
    try {
      setDesactivando(true);
      await desactivarProducto(productoPorDesactivar.id);
      setToastType("success");
      setToastMessage("Producto desactivado correctamente");
      setProductoPorDesactivar(null);
    } catch {
      setToastType("danger");
      setToastMessage("Error al desactivar el producto");
    } finally {
      setDesactivando(false);
    }
  };

  return (
    <>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />
      <ConfirmationDialog
        open={Boolean(productoPorDesactivar)}
        title="Desactivar producto"
        message={`¿Deseas desactivar “${productoPorDesactivar?.nombre || ""}”? El producto seguirá registrado, pero dejará de estar disponible en el catálogo.`}
        confirmLabel="Desactivar producto"
        loading={desactivando}
        onCancel={() => setProductoPorDesactivar(null)}
        onConfirm={confirmarDesactivacion}
      />

      <PageHeader
        eyebrow="Catálogo"
        title="Productos"
        subtitle="Catálogo de productos terminados"
        actions={
          puedeCrearProducto && <button className="btn btn-success" onClick={() => navigate("/productos/nuevo")}>
            <i className="bi bi-plus-circle me-2" aria-hidden="true"></i>
            Nuevo producto
          </button>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="mb-3">
      <FiltrosBarra hayFiltros={Boolean(busquedaInput || filtroEstatus !== "TODOS" || soloActivos)} onLimpiar={() => actualizarFiltros(FILTROS_DEFAULT)}>
        <FiltroBusqueda etiqueta="Buscar producto" placeholder="SKU, nombre o descripción" value={busquedaInput} onChange={(v) => actualizarFiltros({ busqueda: v })} />
        <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={filtroEstatus} vacio="TODOS" opciones={[{ value: "ACTIVO", label: "Activos" }, { value: "INACTIVO", label: "Inactivos" }]} onChange={(v) => actualizarFiltros({ filtroEstatus: v })} />
        <FiltroInterruptor etiqueta="Solo activos" icono={ToggleRight} activo={soloActivos} onChange={(v) => actualizarFiltros({ soloActivos: v })} />
      </FiltrosBarra>
      </div>

      <ProductosTable
        data={productos}
        onVer={(producto) => navigate(`/productos/${producto.id}`)}
        onEditar={(producto) => navigate(`/productos/${producto.id}`)}
        onDesactivar={setProductoPorDesactivar}
        canEliminarDefinitivo={puedeEliminarDefinitivo}
      />

      <CatalogPagination
        currentPage={paginaActual}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={tamanoPagina}
        currentCount={productos.length}
        itemLabel="productos"
        ariaLabel="Paginación de productos"
        onPageChange={setPage}
        className="mt-3"
      />
    </>
  );
}
