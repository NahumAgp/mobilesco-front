import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";

import AppLayout from "./layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import RoleRoute from "./components/auth/RoleRoute";
import { QA_MODE } from "./modules/qa/qaMode";

const Login = lazy(() => import("./modules/auth/pages/Login.jsx"));
const Register = lazy(() => import("./modules/auth/pages/Register.jsx"));
const PasswordRecovery = lazy(() => import("./modules/auth/pages/PasswordRecovery.jsx"));
const Tablero = lazy(() => import("./modules/tablero/pages/Tablero"));
const NotificacionesPage = lazy(() => import("./modules/notificaciones/pages/NotificacionesPage.jsx"));
const AyudaPage = lazy(() => import("./modules/ayuda/pages/AyudaPage.jsx"));
const AyudaTemaPage = lazy(() => import("./modules/ayuda/pages/AyudaTemaPage.jsx"));
const ManualPage = lazy(() => import("./modules/ayuda/pages/ManualPage.jsx"));
const UnidadMedida = lazy(() => import("./modules/unidades-medida/legacy/UnidadMedida.jsx"));
const NuevaCotizacion = lazy(() => import("./modules/cotizaciones/pages/NuevaCotizacion.jsx"));
const Cotizacion = lazy(() => import("./modules/cotizaciones/pages/Cotizaciones.jsx"));
const TabuladorFlete = lazy(() => import("./modules/cotizaciones/pages/TabuladorFlete.jsx"));
const ClientesPage = lazy(() => import("./modules/clientes/pages/ClientesPage.jsx"));
const ClienteFormPage = lazy(() => import("./modules/clientes/pages/ClienteFormPage.jsx"));
const EmpleadoFormPage = lazy(() => import("./modules/empleados/pages/EmpleadoFormPage.jsx"));
const EmpleadosPage = lazy(() => import("./modules/empleados/pages/EmpleadoPage.jsx"));
const RhPage = lazy(() => import("./modules/rh/pages/RhPage.jsx"));
const MiRhPage = lazy(() => import("./modules/rh/pages/MiRhPage.jsx"));
const AreasTrabajoPage = lazy(() => import("./modules/areas-trabajo/pages/AreasTrabajoPage.jsx"));
const PerfilPage = lazy(() => import("./modules/perfil/pages/PerfilPage.jsx"));
const UsuariosAccesoPage = lazy(() => import("./modules/usuarios/pages/UsuariosAccesoPage.jsx"));
const ConfiguracionSistemaPage = lazy(() => import("./modules/configuracion/pages/ConfiguracionSistemaPage.jsx"));
const ProveedoresPage = lazy(() => import("./modules/proveedores/pages/ProveedoresPage.jsx"));
const ProveedorFormPage = lazy(() => import("./modules/proveedores/pages/ProveedorFormPage.jsx"));
const UnidadesMedidaPage = lazy(() => import("./modules/unidades-medida/pages/UnidadMedidaPage.jsx"));
const UnidadMedidaFormPage = lazy(() => import("./modules/unidades-medida/pages/UnidadMedidaFormPage.jsx"));
const FamiliasPage = lazy(() => import("./modules/familias/pages/FamiliasPage.jsx"));
const FamiliaFormPage = lazy(() => import("./modules/familias/pages/FamiliaFormPage.jsx"));
const LineaProductoPage = lazy(() => import("./modules/lineas-producto/pages/LineaProductoPage.jsx"));
const LineaProductoFormPage = lazy(() => import("./modules/lineas-producto/pages/LineaProductoFormPage.jsx"));
const MaterialesPage = lazy(() => import("./modules/materiales/pages/MaterialesPage.jsx"));
const MaterialFormPage = lazy(() => import("./modules/materiales/pages/MaterialFormPage.jsx"));
const ComplementosProductoPage = lazy(() => import("./modules/complementos-producto/pages/ComplementosProductoPage.jsx"));
const ComplementoFormPage = lazy(() => import("./modules/complementos-producto/pages/ComplementoFormPage.jsx"));
const TiposComplementoPage = lazy(() => import("./modules/complementos-producto/pages/TiposComplementoPage.jsx"));
const TipoComplementoFormPage = lazy(() => import("./modules/complementos-producto/pages/TipoComplementoFormPage.jsx"));
const ModelosPage = lazy(() => import("./modules/modelos/pages/ModelosPage.jsx"));
const ModelosFormPage = lazy(() => import("./modules/modelos/pages/ModelosFormPage.jsx"));
const ColorPage = lazy(() => import("./modules/colores/pages/ColorPage.jsx"));
const ColorFormPage = lazy(() => import("./modules/colores/pages/ColorFormPage.jsx"));
const InsumosPage = lazy(() => import("./modules/insumos/pages/InsumosPage.jsx"));
const InsumosCostosPage = lazy(() => import("./modules/insumos/pages/InsumosCostosPage.jsx"));
const InsumosFormPage = lazy(() => import("./modules/insumos/pages/InsumoFormPage.jsx"));
const TiposInsumoPage = lazy(() => import("./modules/insumos/pages/TiposInsumoPage.jsx"));
const AlmacenesPage = lazy(() => import("./modules/almacen/almacenes/pages/AlmacenesPage.jsx"));
const MapaAlmacenPage = lazy(() => import("./modules/almacen/almacenes/pages/MapaAlmacenPage.jsx"));
const ComplementosPage = lazy(() => import("./modules/insumos/pages/ComplementosPage.jsx"));
const SalidasInsumosPage = lazy(() => import("./modules/salidas-insumos/pages/SalidasInsumosPage.jsx"));
const SalidasInsumosNuevaPage = lazy(() => import("./modules/salidas-insumos/pages/SalidasInsumosNuevaPage.jsx"));
const AlmacenInicioPage = lazy(() => import("./modules/almacen/pages/AlmacenInicioPage.jsx"));
const RequisicionesPage = lazy(() => import("./modules/almacen/requisiciones/pages/RequisicionesPage.jsx"));
const RequisicionNuevaPage = lazy(() => import("./modules/almacen/requisiciones/pages/RequisicionNuevaPage.jsx"));
const RequisicionDetallePage = lazy(() => import("./modules/almacen/requisiciones/pages/RequisicionDetallePage.jsx"));
const EntradasPage = lazy(() => import("./modules/almacen/entradas/pages/EntradasPage.jsx"));
const EntradaRecepcionPage = lazy(() => import("./modules/almacen/entradas/pages/EntradaRecepcionPage.jsx"));
const CentrosTrabajoPage = lazy(() => import("./modules/centros-trabajo/pages/CentrosTrabajoPage.jsx"));
const CentrosTrabajoFormPage = lazy(() => import("./modules/centros-trabajo/pages/CentroTrabajoFormPage.jsx"));
const OperacionesPage = lazy(() => import("./modules/operaciones/pages/OperacionesPage.jsx"));
const OperacionesFormPage = lazy(() => import("./modules/operaciones/pages/OperacionFormPage.jsx"));
const OrdenesProduccionPage = lazy(() => import("./modules/ordenes-produccion/pages/OrdenesProduccionPage.jsx"));
const TrabajoAreaPage = lazy(() => import("./modules/ordenes-produccion/pages/TrabajoAreaPage.jsx"));
const OrdenProduccionFormPage = lazy(() => import("./modules/ordenes-produccion/pages/OrdenProduccionFormPage.jsx"));
const OrdenProduccionDetallePage = lazy(() => import("./modules/ordenes-produccion/pages/OrdenProduccionDetallePage.jsx"));
const VentasPage = lazy(() => import("./modules/pedidos-venta/pages/VentasPage.jsx"));
const VentaDetallePage = lazy(() => import("./modules/pedidos-venta/pages/VentaDetallePage.jsx"));
const FormatosImpresionPage = lazy(() => import("./modules/pedidos-venta/pages/FormatosImpresionPage.jsx"));
const ProductoTerminadoPage = lazy(() => import("./modules/producto-terminado/pages/ProductoTerminadoPage.jsx"));
const CifPage = lazy(() => import("./modules/cif/pages/CifPage.jsx"));
const CifFormPage = lazy(() => import("./modules/cif/pages/CifFormPage.jsx"));
const ComprasPage = lazy(() => import("./modules/compras/pages/ComprasPage.jsx"));
const AbastecimientoAsistidoPage = lazy(() => import("./modules/compras/pages/AbastecimientoAsistidoPage.jsx"));
const ComprasFormPage = lazy(() => import("./modules/compras/pages/CompraFormPage.jsx"));
const CuentasPorPagarPage = lazy(() => import("./modules/compras/pages/CuentasPorPagarPage.jsx"));
const CuentaPorPagarDetallePage = lazy(() => import("./modules/compras/pages/CuentaPorPagarDetallePage.jsx"));
const CompraDetallePage = lazy(() => import("./modules/compras/pages/CompraDetallePage.jsx"));
const FacturasCfdiPage = lazy(() => import("./modules/compras/pages/FacturasCfdiPage.jsx"));
const FacturaCfdiDetallePage = lazy(() => import("./modules/compras/pages/FacturaCfdiDetallePage.jsx"));
const EquivalenciasCfdiPage = lazy(() => import("./modules/compras/pages/EquivalenciasCfdiPage.jsx"));
const KardexPage = lazy(() => import("./modules/kardex/pages/KardexPage"));
const ProductosCompletosPage = lazy(() => import("./modules/productos/pages/ProductosCompletos/ProductosCompletosPage.jsx"));
const NuevoProductoPage = lazy(() => import("./modules/productos/pages/NuevoProducto/NuevoProductoPage.jsx"));
const ProductoCatalogoPage = lazy(() => import("./modules/productos/pages/Productos/ProductoCatalogoPage.jsx"));
const ProductosCalidadPage = lazy(() => import("./modules/productos/pages/Productos/ProductosCalidadPage.jsx"));
const ProductoFormPage = lazy(() => import("./modules/productos/pages/Productos/ProductoFormPage.jsx"));
const ProductoInsumosBOMPage = lazy(() => import("./modules/productos/pages/Productos/ProductoInsumosBOMPage.jsx"));
const ProductoOperacionesBOMPage = lazy(() => import("./modules/productos/pages/Productos/ProductoOperacionesBOMPage.jsx"));
const HojaCostosPage = lazy(() => import("./modules/productos/pages/HojaCostos/HojaCostosPage.jsx"));
// Solo en el laboratorio: con QA_MODE=false Vite descarta estos imports del bundle.
const QaPage = QA_MODE ? lazy(() => import("./modules/qa/pages/QaPage.jsx")) : null;
const QaModuloPage = QA_MODE ? lazy(() => import("./modules/qa/pages/QaModuloPage.jsx")) : null;
const LaboratorioPage = QA_MODE ? lazy(() => import("./modules/qa/pages/LaboratorioPage.jsx")) : null;

function RouteFallback() {
  return (
    <div className="d-flex justify-content-center align-items-center py-5" role="status" aria-live="polite">
      <span className="spinner-border text-primary" aria-hidden="true" />
      <span className="visually-hidden">Cargando página…</span>
    </div>
  );
}

function ProductoDetalleRedirect() {
  const { id } = useParams();
  return <Navigate to={id ? `/productos/${id}` : "/productos"} replace />;
}

function PedidoVentaAnterior() {
  const pedido = new URLSearchParams(useLocation().search).get("pedido");
  return <Navigate to={pedido ? `/ventas/${encodeURIComponent(pedido)}` : "/ventas"} replace />;
}

export default function App() {
  const withPermission = (element, permission) => (
    <RoleRoute permission={permission}>
      {element}
    </RoleRoute>
  );

  return (

    <Suspense fallback={<RouteFallback />}>
    <Routes>

      {/* LOGIN */}
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Register />} />
      <Route path="/recuperar-contrasena" element={<PasswordRecovery />} />

      {/* REDIRECCIÓN INICIAL */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* RUTAS PROTEGIDAS */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >

        <Route path="/tablero" element={withPermission(<Tablero />, "VIEW_DASHBOARD")} />
        <Route path="/notificaciones" element={<NotificacionesPage />} />
        <Route path="/ayuda" element={<AyudaPage />} />
        <Route path="/ayuda/manual" element={<ManualPage />} />
        <Route path="/ayuda/:slug" element={<AyudaTemaPage />} />
        {QA_MODE && <Route path="/qa" element={<QaPage />} />}
        {QA_MODE && <Route path="/qa/:moduloId" element={<QaModuloPage />} />}
        {QA_MODE && <Route path="/laboratorio" element={<LaboratorioPage />} />}


        <Route path="/unidadMedida" element={withPermission(<UnidadMedida />, "VIEW_INVENTORY")} />
        <Route path="/almacen" element={<AlmacenInicioPage />} />

        <Route path="/nuevaCotizacion" element={<Navigate to="/cotizaciones/nueva" replace />} />

        <Route path="/cotizaciones" element={withPermission(<Cotizacion />, "VIEW_QUOTES")} />
        <Route path="/cotizaciones/fletes" element={withPermission(<TabuladorFlete />, ["VIEW_QUOTES", "ACTION_QUOTES_EDIT"])} />
        <Route path="/cotizaciones/nueva" element={withPermission(<Navigate to="/productos/catalogo" replace />, ["VIEW_QUOTES", "ACTION_QUOTES_CREATE"])} />
        <Route path="/cotizaciones/formal" element={withPermission(<NuevaCotizacion />, ["VIEW_QUOTES", "ACTION_QUOTES_CREATE"])} />
        <Route path="/cotizaciones/:id/editar" element={withPermission(<NuevaCotizacion />, ["VIEW_QUOTES", "ACTION_QUOTES_EDIT"])} />
        <Route path="/cotizaciones/rapida" element={<Navigate to="/cotizaciones/nueva" replace />} />
        <Route path="/ventas" element={withPermission(<VentasPage key="ventas" />, "VIEW_SALES_ORDERS")} />
        <Route path="/ventas/cuentas-por-cobrar" element={withPermission(<VentasPage key="cobranza" cobranza />, ["VIEW_SALES_ORDERS", "VIEW_ACCOUNTS_RECEIVABLE"])} />
        <Route path="/ventas/formatos" element={withPermission(<FormatosImpresionPage />, ["VIEW_SALES_ORDERS", "ACTION_SALES_ORDERS_EDIT"])} />
        <Route path="/ventas/:id" element={withPermission(<VentaDetallePage />, "VIEW_SALES_ORDERS")} />
        {/* Los avisos guardados antes de Ventas usan /pedidos-venta?pedido=ID */}
        <Route path="/pedidos-venta" element={<PedidoVentaAnterior />} />

        {/* CLIENTES */}
        <Route path="/clientes" element={withPermission(<ClientesPage />, "VIEW_CUSTOMERS")} />
        <Route path="/clientes/nuevo" element={withPermission(<ClienteFormPage />, ["VIEW_CUSTOMERS", "ACTION_CUSTOMERS_CREATE"])} />
        <Route path="/clientes/:id" element={withPermission(<ClienteFormPage />, ["VIEW_CUSTOMERS", "ACTION_CUSTOMERS_EDIT"])} />

        {/* EMPLEADOS */}
        <Route path="/empleados/nuevo" element={withPermission(<EmpleadoFormPage />, ["VIEW_EMPLOYEES", "ACTION_EMPLOYEES_CREATE"])} />
        <Route path="/empleados/:id" element={withPermission(<EmpleadoFormPage />, ["VIEW_EMPLOYEES", "ACTION_EMPLOYEES_EDIT"])} />
        <Route path="/empleados" element={withPermission(<EmpleadosPage />, "VIEW_EMPLOYEES")} />
        <Route path="/rh" element={withPermission(<RhPage />, "VIEW_HR")} />
        <Route path="/rh/mi" element={<MiRhPage />} />
        <Route path="/areas-trabajo" element={withPermission(<AreasTrabajoPage />, "VIEW_WORK_AREAS")} />

        <Route path="/perfil" element={<PerfilPage />} />
        <Route path="/configuracion/sistema" element={withPermission(<ConfiguracionSistemaPage />, "VIEW_USERS")} />

        <Route
          path="/usuarios/accesos"
          element={
            <RoleRoute
              permission="VIEW_USERS"
            >
              <UsuariosAccesoPage />
            </RoleRoute>
          }
        />

        {/* PROVEEDORES */}
        <Route path="/proveedores" element={withPermission(<ProveedoresPage />, "VIEW_SUPPLIERS")} />
        <Route path="/proveedores/nuevo" element={withPermission(<ProveedorFormPage />, ["VIEW_SUPPLIERS", "ACTION_SUPPLIERS_CREATE"])} />
        <Route path="/proveedores/:id" element={withPermission(<ProveedorFormPage />, ["VIEW_SUPPLIERS", "ACTION_SUPPLIERS_EDIT"])} />

        {/* UNIDADES DE MEDIDA */}
        <Route path="/unidades-medida" element={withPermission(<UnidadesMedidaPage />, "VIEW_MEASURE_UNITS")} />
        <Route path="/unidades-medida/nuevo" element={withPermission(<UnidadMedidaFormPage />, ["VIEW_MEASURE_UNITS", "ACTION_MEASURE_UNITS_CREATE"])} />
        <Route path="/unidades-medida/:id" element={withPermission(<UnidadMedidaFormPage />, ["VIEW_MEASURE_UNITS", "ACTION_MEASURE_UNITS_EDIT"])} />

        {/* FAMILIAS */}
        <Route path="/familias" element={withPermission(<FamiliasPage />, "VIEW_FAMILIES")} />
        <Route path="/familias/nuevo" element={withPermission(<FamiliaFormPage />, ["VIEW_FAMILIES", "ACTION_FAMILIES_CREATE"])} />
        <Route path="/familias/:id" element={withPermission(<FamiliaFormPage />, ["VIEW_FAMILIES", "ACTION_FAMILIES_EDIT"])} />

        {/* LINEA - PRODUCTO */}
        <Route path="/lineas-producto" element={withPermission(<LineaProductoPage />, "VIEW_PRODUCT_LINES")} />
        <Route path="/lineas-producto/nuevo" element={withPermission(<LineaProductoFormPage />, ["VIEW_PRODUCT_LINES", "ACTION_PRODUCT_LINES_CREATE"])} />
        <Route path="/lineas-producto/:id" element={withPermission(<LineaProductoFormPage />, ["VIEW_PRODUCT_LINES", "ACTION_PRODUCT_LINES_EDIT"])} />

        <Route path="/categorias/*" element={<Navigate to="/modelos" replace />} />

        {/* MATERIALES */}
        <Route path="/materiales" element={withPermission(<MaterialesPage />, "VIEW_MATERIALS")} />
        <Route path="/materiales/nuevo" element={withPermission(<MaterialFormPage />, ["VIEW_MATERIALS", "ACTION_MATERIALS_CREATE"])} />
        <Route path="/materiales/:id" element={withPermission(<MaterialFormPage />, ["VIEW_MATERIALS", "ACTION_MATERIALS_EDIT"])} />
        <Route path="/complementos-producto" element={withPermission(<ComplementosProductoPage />, "VIEW_MATERIALS")} />
        <Route path="/complementos-producto/nuevo" element={withPermission(<ComplementoFormPage />, ["VIEW_MATERIALS", "ACTION_MATERIALS_CREATE"])} />
        <Route path="/complementos-producto/tipos" element={withPermission(<TiposComplementoPage />, "VIEW_MATERIALS")} />
        <Route path="/complementos-producto/tipos/nuevo" element={withPermission(<TipoComplementoFormPage />, ["VIEW_MATERIALS", "ACTION_MATERIALS_CREATE"])} />
        <Route path="/complementos-producto/tipos/:id" element={withPermission(<TipoComplementoFormPage />, ["VIEW_MATERIALS", "ACTION_MATERIALS_EDIT"])} />
        <Route path="/complementos-producto/:id" element={withPermission(<ComplementoFormPage />, ["VIEW_MATERIALS", "ACTION_MATERIALS_EDIT"])} />

        {/* MODELOS */}
        <Route path="/modelos" element={withPermission(<ModelosPage />, "VIEW_MODELS")} />
        {/* Un modelo se crea junto con sus productos desde el asistente. */}
        <Route path="/modelos/nuevo" element={<Navigate to="/productos/nuevo" replace />} />
        <Route path="/modelos/:id" element={withPermission(<ModelosFormPage />, ["VIEW_MODELS", "ACTION_MODELS_EDIT"])} />

        {/* COLORES */}
        <Route path="/colores" element={withPermission(<ColorPage />, "VIEW_COLORS")} />
        <Route path="/colores/nuevo" element={withPermission(<ColorFormPage />, ["VIEW_COLORS", "ACTION_COLORS_CREATE"])} />
        <Route path="/colores/:id" element={withPermission(<ColorFormPage />, ["VIEW_COLORS", "ACTION_COLORS_EDIT"])} />

        {/* Inusmos */}
        <Route path="/insumos" element={withPermission(<InsumosPage />, "VIEW_INVENTORY")} />
        <Route path="/insumos/tipos" element={withPermission(<TiposInsumoPage />, "VIEW_INPUT_TYPES")} />
        <Route path="/insumos/almacenes" element={withPermission(<AlmacenesPage />, "VIEW_WAREHOUSES")} />
        <Route path="/insumos/almacenes/mapa" element={withPermission(<MapaAlmacenPage />, "VIEW_WAREHOUSES")} />
        <Route path="/insumos/complementos" element={withPermission(<ComplementosPage />, "VIEW_INPUT_SETS")} />
        <Route path="/insumos/costos" element={withPermission(<InsumosCostosPage />, ["VIEW_INVENTORY", "ACTION_INSUMOS_COSTS"])} />
        <Route path="/insumos/nuevo" element={withPermission(<InsumosFormPage />, ["VIEW_INVENTORY", "ACTION_INVENTORY_CREATE"])} />
        <Route path="/insumos/:id" element={withPermission(<InsumosFormPage />, ["VIEW_INVENTORY", "ACTION_INVENTORY_EDIT"])} />
        <Route path="/salidas-insumos" element={withPermission(<SalidasInsumosPage />, "VIEW_INVENTORY_OUTPUTS")} />
        <Route path="/salidas-insumos/nueva" element={withPermission(<SalidasInsumosNuevaPage />, ["VIEW_INVENTORY_OUTPUTS", "ACTION_INVENTORY_OUTPUTS_CREATE"])} />
        <Route path="/almacen/requisiciones" element={withPermission(<RequisicionesPage />, "VIEW_WAREHOUSE_REQUISITIONS")} />
        <Route path="/almacen/requisiciones/nueva" element={withPermission(<RequisicionNuevaPage />, ["VIEW_WAREHOUSE_REQUISITIONS", "ACTION_WAREHOUSE_REQUISITIONS_CREATE"])} />
        <Route path="/almacen/requisiciones/:id" element={withPermission(<RequisicionDetallePage />, "VIEW_WAREHOUSE_REQUISITIONS")} />
        <Route path="/almacen/producto-terminado" element={withPermission(<ProductoTerminadoPage />, "VIEW_FINISHED_GOODS")} />
        <Route
          path="/almacen/entradas"
          element={
            <RoleRoute
              permission="VIEW_WAREHOUSE_RECEIPTS"
            >
              <EntradasPage />
            </RoleRoute>
          }
        />
        <Route
          path="/almacen/entradas/:id"
          element={
            <RoleRoute
              permission="VIEW_PURCHASES"
              anyPermission={["ACTION_PURCHASES_RECEIVE", "ACTION_WAREHOUSE_RECEIPTS_RECEIVE"]}
            >
              <EntradaRecepcionPage />
            </RoleRoute>
          }
        />

         {/* Centros de Trabajo */}
        <Route path="/centros-trabajo" element={withPermission(<CentrosTrabajoPage />, "VIEW_WORK_CENTERS")} />
        <Route path="/centros-trabajo/nuevo" element={withPermission(<CentrosTrabajoFormPage />, ["VIEW_WORK_CENTERS", "ACTION_WORK_CENTERS_CREATE"])} />
        <Route path="/centros-trabajo/:id" element={withPermission(<CentrosTrabajoFormPage />, ["VIEW_WORK_CENTERS", "ACTION_WORK_CENTERS_EDIT"])} />

        {/* Operaciones */}
        <Route path="/operaciones" element={withPermission(<OperacionesPage />, "VIEW_OPERATIONS")} />
        <Route path="/operaciones/nuevo" element={withPermission(<OperacionesFormPage />, ["VIEW_OPERATIONS", "ACTION_OPERATIONS_CREATE"])} />
        <Route path="/operaciones/:id" element={withPermission(<OperacionesFormPage />, ["VIEW_OPERATIONS", "ACTION_OPERATIONS_EDIT"])} />
        <Route path="/ordenes-produccion" element={withPermission(<OrdenesProduccionPage />, "VIEW_PRODUCTION_ORDERS")} />
        <Route path="/produccion/mi-area" element={<Navigate to="/ordenes-produccion/avances" replace />} />
        <Route path="/ordenes-produccion/avances" element={<RoleRoute anyPermission={["VIEW_AREA_WORK", "VIEW_PRODUCTION_ORDERS"]}><TrabajoAreaPage /></RoleRoute>} />
        <Route path="/ordenes-produccion/nueva" element={withPermission(<OrdenProduccionFormPage />, ["VIEW_PRODUCTION_ORDERS", "ACTION_PRODUCTION_ORDERS_CREATE"])} />
        <Route path="/ordenes-produccion/:id/editar" element={withPermission(<OrdenProduccionFormPage />, ["VIEW_PRODUCTION_ORDERS", "ACTION_PRODUCTION_ORDERS_EDIT"])} />
        <Route path="/ordenes-produccion/:id" element={withPermission(<OrdenProduccionDetallePage />, "VIEW_PRODUCTION_ORDERS")} />
        <Route path="/cif" element={withPermission(<CifPage />, "VIEW_CIF")} />
        <Route path="/cif/nuevo" element={withPermission(<CifFormPage />, ["VIEW_CIF", "ACTION_CIF_CREATE"])} />
        <Route path="/cif/:id" element={withPermission(<CifFormPage />, ["VIEW_CIF", "ACTION_CIF_EDIT"])} />

         {/* Compras */}
        <Route path="/compras" element={withPermission(<ComprasPage />, "VIEW_PURCHASES")} />
        <Route path="/compras/abastecimiento" element={withPermission(<AbastecimientoAsistidoPage />, "VIEW_ASSISTED_PROCUREMENT")} />
        <Route path="/compras/facturas" element={withPermission(<FacturasCfdiPage />, "VIEW_CFDI_INVOICES")} />
        <Route path="/compras/facturas/equivalencias" element={withPermission(<EquivalenciasCfdiPage />, "VIEW_CFDI_INVOICES")} />
        <Route path="/compras/facturas/:id" element={withPermission(<FacturaCfdiDetallePage />, "VIEW_CFDI_INVOICES")} />
        <Route path="/compras/cuentas-por-pagar" element={withPermission(<CuentasPorPagarPage />, "VIEW_ACCOUNTS_PAYABLE")} />
        <Route path="/compras/cuentas-por-pagar/:id" element={withPermission(<CuentaPorPagarDetallePage />, ["VIEW_ACCOUNTS_PAYABLE", "ACTION_ACCOUNTS_PAYABLE_EDIT"])} />
        <Route path="/compras/nueva" element={withPermission(<ComprasFormPage />, ["VIEW_PURCHASES", "ACTION_PURCHASES_CREATE"])} />
        <Route path="/compras/:id" element={withPermission(<ComprasFormPage />, ["VIEW_PURCHASES", "ACTION_PURCHASES_EDIT"])} />
        <Route path="/compras/:id/ver" element={withPermission(<CompraDetallePage />, "VIEW_PURCHASES")} />

         {/*Kardex */}
        <Route path="/kardex" element={withPermission(<KardexPage />, "VIEW_KARDEX")} />
        <Route path="/kardex/insumo/:insumoId" element={withPermission(<KardexPage />, "VIEW_KARDEX")} />
        
        {/* Productos */}
        <Route path="/productos" element={withPermission(<ProductosCompletosPage />, "VIEW_PRODUCTS")} />
        <Route path="/productos/catalogo" element={withPermission(<ProductoCatalogoPage />, "VIEW_PRODUCT_CATALOG")} />
        <Route path="/productos/catalogo/familias/:familiaSlug" element={withPermission(<ProductoCatalogoPage />, "VIEW_PRODUCT_CATALOG")} />
        <Route path="/productos/catalogo/:id" element={withPermission(<ProductoCatalogoPage />, "VIEW_PRODUCT_CATALOG")} />
        <Route path="/productos/calidad" element={withPermission(<ProductosCalidadPage />, "VIEW_PRODUCT_QUALITY")} />
        <Route path="/productos/nuevo" element={withPermission(<NuevoProductoPage />, ["VIEW_PRODUCTS", "ACTION_PRODUCTS_CREATE"])} />
        <Route path="/productos/:id" element={withPermission(<ProductoFormPage />, ["VIEW_PRODUCTS", "ACTION_PRODUCTS_EDIT"])} />
        <Route path="/productos/:id/ver" element={withPermission(<ProductoDetalleRedirect />, "VIEW_PRODUCTS")} />
        <Route path="/productos/:id/bom/insumos" element={withPermission(<ProductoInsumosBOMPage />, ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM"])} />
        <Route path="/productos/:id/hoja-costos" element={withPermission(<HojaCostosPage />, "VIEW_PRODUCTS")} />
        <Route path="/productos/:id/bom/operaciones" element={withPermission(<ProductoOperacionesBOMPage />, ["VIEW_PRODUCTS", "ACTION_PRODUCTS_BOM"])} />

        <Route path="/productos-completos" element={<Navigate to="/productos" replace />} />
        <Route path="/prueba/productos" element={<Navigate to="/productos" replace />} />
      </Route>

      

      {/* 404 */}
      <Route path="*" element={<Navigate to="/login" replace />} />
      

    </Routes>
    </Suspense>

  );

}
