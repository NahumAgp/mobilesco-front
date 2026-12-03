import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Boxes,
  ClipboardList,
  CreditCard,
  FileText,
  PackageCheck,
  PackageSearch,
  ChartNoAxesCombined,
  CircleDollarSign,
  Gauge,
  Plus,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getUser, hasPermission } from "../../auth/services/authService";
import { conectarEventosTablero, obtenerResumenTablero } from "../services/tablero";
import AlmacenInicioPage from "../../almacen/pages/AlmacenInicioPage";
import ProduccionEnCurso from "../../ordenes-produccion/components/ProduccionEnCurso.jsx";
import TableroAreaPage from "../../ordenes-produccion/pages/TableroAreaPage.jsx";
import "./tablero.css";
import "./tablero-analytics.css";
import "./tablero-quick.css";

const PERIODOS = [
  ["MES", "Este mes"],
  ["ULTIMOS_30_DIAS", "Últimos 30 días"],
  ["TRIMESTRE", "Últimos 90 días"],
  ["ANIO", "Este año"],
];

const ESTADOS = {
  BORRADOR: "Borrador",
  PENDIENTE: "Pendiente",
  ENVIADA: "Enviada",
  ACEPTADA: "Aceptada",
  RECHAZADA: "Rechazada",
  VENCIDA: "Vencida",
  COMPLETADA: "Completada",
  CANCELADA: "Cancelada",
};

const moneda = (valor) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .format(Number(valor) || 0);

const relativo = (valor) => {
  if (!valor) return "";
  const fecha = new Date(valor);
  const minutos = Math.round((fecha.getTime() - Date.now()) / 60000);
  const formato = new Intl.RelativeTimeFormat("es-MX", { numeric: "auto" });
  if (Math.abs(minutos) < 60) return formato.format(minutos, "minute");
  const horas = Math.round(minutos / 60);
  if (Math.abs(horas) < 24) return formato.format(horas, "hour");
  return formato.format(Math.round(horas / 24), "day");
};

function Cargando() {
  return (
    <div className="tab-loading" aria-label="Cargando tablero">
      <div className="tab-stats">{[0, 1, 2, 3].map((item) => <div className="tab-skeleton" key={item} />)}</div>
      <div className="tab-content"><div className="tab-skeleton tab-skeleton-large" /><div className="tab-skeleton tab-skeleton-large" /></div>
    </div>
  );
}

export default function Tablero() {
  const usuario = getUser();
  const roles = (usuario?.roles || []).map((rol) => String(rol).trim().toUpperCase().replaceAll(" ", "_").replace(/^ROLE_/, ""));
  if (roles.includes("JEFE_ALMACEN")) {
    return <AlmacenInicioPage />;
  }
  if (roles.includes("SUPERVISOR_PRODUCCION")
    || (hasPermission(usuario, "VIEW_AREA_WORK") && !hasPermission(usuario, "VIEW_PRODUCTION_ORDERS"))) {
    return <TableroAreaPage />;
  }
  return <TableroGeneral />;
}

function TableroGeneral() {
  const navigate = useNavigate();
  const user = getUser();
  const puedeVerCotizaciones = hasPermission(user, "VIEW_QUOTES");
  const puedeCrearCotizacion = hasPermission(user, "ACTION_QUOTES_CREATE");
  const puedeVerInventario = hasPermission(user, "VIEW_INVENTORY");
  const puedeVerCompras = hasPermission(user, "VIEW_PURCHASES");
  const puedeVerProductos = hasPermission(user, "VIEW_PRODUCTS");
  const puedeVerRequisiciones = hasPermission(user, "VIEW_WAREHOUSE_REQUISITIONS");
  const puedeVerSalidas = hasPermission(user, "VIEW_INVENTORY_OUTPUTS");
  const [periodo, setPeriodo] = useState("MES");
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [conexion, setConexion] = useState("conectando");
  const [actualizado, setActualizado] = useState(null);
  const solicitudActual = useRef(0);

  const cargar = useCallback(async () => {
    const solicitud = ++solicitudActual.current;
    setCargando(true);
    try {
      const datos = await obtenerResumenTablero(periodo);
      if (solicitud !== solicitudActual.current) return;
      setResumen(datos);
      setActualizado(new Date());
      setError("");
    } catch (e) {
      if (solicitud === solicitudActual.current) setError(e.message || "No fue posible cargar el tablero.");
    } finally {
      if (solicitud === solicitudActual.current) setCargando(false);
    }
  }, [periodo]);

  const cargarActual = useRef(cargar);
  cargarActual.current = cargar;

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    let refresco;
    let conectado = false;
    const actualizar = () => {
      clearTimeout(refresco);
      refresco = setTimeout(() => cargarActual.current(), 300);
    };
    const desconectar = conectarEventosTablero({
      onConnect: () => {
        setConexion("conectado");
        if (conectado) actualizar();
        conectado = true;
      },
      onChange: actualizar,
      onDisconnect: () => setConexion("reconectando"),
    });
    const respaldo = setInterval(() => cargarActual.current(), 60000);
    return () => { desconectar(); clearTimeout(refresco); clearInterval(respaldo); };
  }, []);

  const abrirAlerta = (alerta) => {
    if (alerta.tipo === "STOCK_BAJO" && puedeVerInventario) navigate(alerta.ruta);
    if (alerta.tipo !== "STOCK_BAJO" && puedeVerCotizaciones) navigate(alerta.ruta);
  };

  const variacion = resumen?.indicadores?.variacionMontoPorcentaje;
  const stats = resumen ? [
    ...(puedeVerCompras ? [{
      titulo: "Compras del periodo",
      valor: resumen.indicadoresOperativos.comprasPeriodo,
      nota: `${resumen.desde} al ${resumen.hasta}`,
      color: "primary",
    }, {
      titulo: "Monto comprado",
      valor: moneda(resumen.indicadoresOperativos.montoCompradoPeriodo),
      nota: "Compras activas confirmadas",
      color: "success",
    }] : []),
    ...(puedeVerCompras && hasPermission(user, "VIEW_ACCOUNTS_PAYABLE") ? [{
      titulo: "Cuentas vencidas",
      valor: resumen.indicadoresOperativos.cuentasPorPagarVencidas,
      nota: "Con saldo pendiente",
      color: "warning",
    }] : []),
    ...(puedeVerSalidas ? [{
      titulo: "Salidas del periodo",
      valor: resumen.indicadoresOperativos.salidasPeriodo,
      nota: `${resumen.desde} al ${resumen.hasta}`,
      color: "secondary",
    }] : []),
    ...(puedeVerCotizaciones ? [
    {
      titulo: "Cotizaciones activas",
      valor: resumen.indicadores.cotizacionesActivas,
      nota: "Borradores, pendientes y enviadas",
      color: "primary",
    },
    {
      titulo: "Cotizaciones del periodo",
      valor: resumen.indicadores.cotizacionesPeriodo,
      nota: `${resumen.desde} al ${resumen.hasta}`,
      color: "warning",
    },
    {
      titulo: "Monto cotizado",
      valor: moneda(resumen.indicadores.montoCotizado),
      nota: variacion == null ? "Sin periodo anterior comparable" : `${variacion >= 0 ? "+" : ""}${variacion}% vs periodo anterior`,
      color: "success",
    },
    {
      titulo: "Tasa de cierre",
      valor: `${resumen.indicadores.tasaCierrePorcentaje}%`,
      nota: "Aceptadas o completadas sobre decisiones",
      color: "secondary",
    },
    ] : []),
  ] : [];
  const operacion = resumen?.indicadoresOperativos;
  const indicadoresOperativos = operacion ? [
    {
      titulo: "Stock bajo",
      valor: operacion.insumosStockBajo,
      nota: "Insumos en mínimo o por debajo",
      icono: PackageSearch,
      ruta: "/insumos?stockBajo=true",
      permitido: puedeVerInventario,
      tono: operacion.insumosStockBajo > 0 ? "danger" : "success",
    },
    {
      titulo: "Requisiciones por atender",
      valor: operacion.requisicionesPendientes,
      nota: "Enviadas o en revisión",
      icono: ClipboardList,
      ruta: "/almacen/requisiciones",
      permitido: puedeVerRequisiciones,
      tono: "warning",
    },
    {
      titulo: "Compras por recibir",
      valor: operacion.comprasPendientesRecepcion,
      nota: "Pendientes o recibidas parcialmente",
      icono: ShoppingCart,
      ruta: "/compras",
      permitido: puedeVerCompras,
      tono: "primary",
    },
    {
      titulo: "Cuentas pendientes",
      valor: operacion.cuentasPorPagarPendientes,
      nota: `${moneda(operacion.saldoPorPagar)} por pagar`,
      icono: CreditCard,
      ruta: "/compras/cuentas-por-pagar",
      permitido: puedeVerCompras && hasPermission(user, "VIEW_ACCOUNTS_PAYABLE"),
      tono: "danger",
    },
    {
      titulo: "Productos activos",
      valor: operacion.productosActivos,
      nota: "Productos disponibles en catálogo",
      icono: Boxes,
      ruta: "/productos",
      permitido: puedeVerProductos,
      tono: "success",
    },
  ].filter((indicador) => indicador.permitido) : [];
  const inventario = resumen?.indicadoresInventario;
  const indicadoresInventario = inventario ? [
    {
      titulo: "Valor total de inventario",
      valor: moneda(inventario.valorTotalInventario),
      nota: "Existencia × mejor costo disponible",
      icono: CircleDollarSign,
    },
    {
      titulo: "Consumo mensual",
      valor: moneda(inventario.consumoMensual),
      nota: "Salidas valorizadas del mes actual",
      icono: ChartNoAxesCombined,
    },
    {
      titulo: "Rotación mensual",
      valor: `${Number(inventario.rotacionMensual || 0).toFixed(2)}x`,
      nota: "Consumo mensual ÷ valor del inventario",
      icono: Gauge,
    },
  ] : [];

  return (
    <div className="tab-page">
      <header className="tab-header">
        <div>
          <h1>Tablero principal</h1>
          <p>Resumen actualizado de actividad comercial y alertas operativas.</p>
        </div>
        <div className="tab-header-actions">
          <div className={`tab-connection tab-connection-${conexion}`} role="status">
            <span>{conexion === "conectado" ? "En vivo" : conexion === "reconectando" ? "Reconectando…" : "Conectando…"}</span>
            {actualizado && <small>Actualizado {actualizado.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</small>}
          </div>
          <label>
            <span>Periodo</span>
            <select value={periodo} onChange={(event) => setPeriodo(event.target.value)} disabled={cargando}>
              {PERIODOS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {puedeVerCotizaciones && (
            <>
              <button className="tab-primary" onClick={() => navigate("/productos/catalogo")} disabled={!puedeCrearCotizacion}>
                <Plus size={18} /> Nueva cotización
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="tab-error" role="alert">
          <AlertCircle size={20} />
          <div><strong>No pudimos actualizar el tablero</strong><span>{error}</span></div>
          <button onClick={cargar}><RefreshCw size={16} /> Reintentar</button>
        </div>
      )}

      {cargando && !resumen ? <Cargando /> : (
        <>
          <section className={`tab-stats ${cargando ? "tab-refreshing" : ""}`} aria-label="Indicadores">
            {stats.map((stat) => (
              <article className="tab-card tab-stat" key={stat.titulo}>
                <div><span>{stat.titulo}</span><i className={`tab-dot tab-dot-${stat.color}`} /></div>
                <strong>{stat.valor}</strong>
                <small>{stat.nota}</small>
              </article>
            ))}
          </section>

          {hasPermission(user, "VIEW_PRODUCTION_ORDERS") && <ProduccionEnCurso actualizado={actualizado} />}

          <section className={`tab-operations ${cargando ? "tab-refreshing" : ""}`} aria-labelledby="tab-operacion-title">
            <div className="tab-section-heading">
              <div>
                <span>Operación en tiempo real</span>
                <h2 id="tab-operacion-title">Indicadores de los módulos del ERP</h2>
              </div>
              <PackageCheck size={24} aria-hidden="true" />
            </div>
            <div className="tab-operation-grid">
              {indicadoresOperativos.map((indicador) => {
                const Icono = indicador.icono;
                return (
                  <button
                    type="button"
                    className={`tab-operation-card tab-operation-${indicador.tono}`}
                    key={indicador.titulo}
                    disabled={!indicador.permitido}
                    onClick={() => navigate(indicador.ruta)}
                  >
                    <span className="tab-operation-icon"><Icono size={20} /></span>
                    <span className="tab-operation-copy">
                      <small>{indicador.titulo}</small>
                      <strong>{indicador.valor}</strong>
                      <em>{indicador.nota}</em>
                    </span>
                    {indicador.permitido && <ArrowRight className="tab-operation-arrow" size={17} />}
                  </button>
                );
              })}
            </div>
          </section>

          {puedeVerInventario && (
            <section className={`tab-analytics ${cargando ? "tab-refreshing" : ""}`} aria-labelledby="tab-analytics-title">
              <div className="tab-section-heading">
                <div>
                  <span>Analítica de inventario</span>
                  <h2 id="tab-analytics-title">Indicadores calculados con movimientos reales</h2>
                </div>
                <ChartNoAxesCombined size={24} aria-hidden="true" />
              </div>
              <div className="tab-analytics-grid">
                {indicadoresInventario.map((indicador) => {
                  const Icono = indicador.icono;
                  return (
                    <article className="tab-analytics-card" key={indicador.titulo}>
                      <span className="tab-analytics-icon"><Icono size={21} /></span>
                      <div><small>{indicador.titulo}</small><strong>{indicador.valor}</strong><em>{indicador.nota}</em></div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <div className={`tab-content ${!puedeVerCotizaciones ? "tab-content-solo" : ""} ${cargando ? "tab-refreshing" : ""}`}>
            {puedeVerCotizaciones && (
            <section className="tab-card tab-recent">
              <div className="tab-section-title">
                <div><h2>Cotizaciones recientes</h2><p>Últimos movimientos registrados en el sistema.</p></div>
                {puedeVerCotizaciones && <button onClick={() => navigate("/cotizaciones")}>Ver todas <ArrowRight size={16} /></button>}
              </div>
              {!resumen?.cotizacionesRecientes?.length ? (
                <div className="tab-empty"><FileText size={30} /><strong>Aún no hay cotizaciones</strong><span>Los nuevos registros aparecerán aquí.</span></div>
              ) : resumen.cotizacionesRecientes.map((cotizacion) => (
                <button
                  type="button"
                  className="tab-quote"
                  key={cotizacion.id}
                  disabled={!puedeVerCotizaciones}
                  onClick={() => navigate(`/cotizaciones?cotizacion=${cotizacion.id}`)}
                >
                  <span className="tab-folio">{cotizacion.folio}</span>
                  <span className="tab-quote-main">
                    <strong>{cotizacion.cliente}</strong>
                    <small>{cotizacion.partidas} partida(s) · {cotizacion.unidades} unidad(es)</small>
                  </span>
                  <span className="tab-quote-total"><strong>{moneda(cotizacion.total)}</strong><small>{relativo(cotizacion.fechaRegistro)}</small></span>
                  <span className={`tab-status tab-status-${cotizacion.estado.toLowerCase()}`}>{ESTADOS[cotizacion.estado]}</span>
                </button>
              ))}
            </section>
            )}

            <aside className="tab-card tab-alerts">
              <div className="tab-section-title"><div><h2>Alertas del sistema</h2><p>Acciones basadas en datos actuales.</p></div></div>
              {!resumen?.alertas?.length ? (
                <div className="tab-empty"><PackageSearch size={30} /><strong>Todo en orden</strong><span>No hay alertas pendientes.</span></div>
              ) : resumen.alertas.filter((alerta) => alerta.tipo === "STOCK_BAJO" ? puedeVerInventario : puedeVerCotizaciones).map((alerta) => {
                const navegable = alerta.tipo === "STOCK_BAJO" ? puedeVerInventario : puedeVerCotizaciones;
                return (
                  <article className={`tab-alert tab-alert-${alerta.severidad}`} key={alerta.tipo}>
                    <div><strong>{alerta.titulo}</strong><span>{alerta.cantidad}</span></div>
                    <p>{alerta.descripcion}</p>
                    {navegable && <button onClick={() => abrirAlerta(alerta)}>Revisar registros <ArrowRight size={15} /></button>}
                  </article>
                );
              })}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
