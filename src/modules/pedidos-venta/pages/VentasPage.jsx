import { useEffect, useState } from "react";
import { CircleDollarSign, CircleDot, SlidersHorizontal } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import useActualizacionEnVivo from "../../../hooks/useActualizacionEnVivo";
import useDebouncedValue from "../../../hooks/useDebouncedValue";
import usePersistedState from "../../../hooks/usePersistedState";
import { FiltroBusqueda, FiltroFechas, FiltroOpciones, FiltrosBarra } from "../../../components/ui/FiltrosBarra.jsx";
import { getUser, hasPermission } from "../../auth/services/authService";
import { listarPedidosVenta, obtenerResumenVentas } from "../services/pedidosVenta";
import { avanceVenta, cantidad, ESTADOS_COBRO, ESTADOS_VENTA, fecha, fechaHora, moneda } from "../utils/ventas.js";
import "./pedidosVenta.css";
import "./ventas.css";

const FILTROS = { busqueda: "", estado: "", cobro: "", desde: "", hasta: "" };
const opciones = (mapa) => Object.entries(mapa).map(([value, label]) => ({ value, label }));
const COBROS = { PENDIENTE: "Con saldo", VENCIDA: "Vencidas", PAGADA: "Pagadas" };

export default function VentasPage({ cobranza = false }) {
  const navigate = useNavigate();
  const verCobros = hasPermission(getUser(), "VIEW_ACCOUNTS_RECEIVABLE");
  const inicial = cobranza ? { ...FILTROS, cobro: "PENDIENTE" } : FILTROS;
  const [filtros, setFiltros] = usePersistedState(cobranza ? "cuentas-por-cobrar:filtros" : "ventas:filtros", inicial);
  const [pagina, setPagina] = useState(0);
  const busqueda = useDebouncedValue(filtros.busqueda, 350);
  const [datos, setDatos] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useActualizacionEnVivo(() => setVersion((actual) => actual + 1));
  const { estado, cobro, desde, hasta } = filtros;
  const filtrar = (cambio) => { setPagina(0); setFiltros((f) => ({ ...f, ...cambio })); };

  useEffect(() => {
    let vigente = true;
    listarPedidosVenta({ busqueda, estado, cobro, desde, hasta, page: pagina, size: 25 })
      .then((data) => { if (vigente) { setDatos(data); setError(""); } })
      .catch((e) => { if (vigente) setError(e.message || "No fue posible cargar las ventas"); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [busqueda, estado, cobro, desde, hasta, pagina, version]);

  useEffect(() => {
    if (!verCobros) return undefined;
    let vigente = true;
    obtenerResumenVentas({ desde, hasta })
      .then((data) => { if (vigente) setResumen(data); })
      .catch((e) => { if (vigente) setError(e.message || "No fue posible cargar el resumen"); });
    return () => { vigente = false; };
  }, [verCobros, desde, hasta, version]);

  const hayFiltros = Object.keys(FILTROS).some((k) => filtros[k] !== inicial[k]);
  const periodo = desde || hasta ? "en el periodo" : "este mes";
  const ventas = datos.content || [];

  return <div className="pv-page">
    <header className="pv-header"><div>
      <h1>{cobranza ? "Cuentas por cobrar" : "Ventas"}</h1>
      <p>{cobranza ? "Lo que cada cliente ha pagado y lo que falta." : "Cada cotización aceptada se registra aquí como venta."}</p>
    </div>
    {!cobranza && hasPermission(getUser(), "ACTION_SALES_ORDERS_EDIT")
      && <Link className="btn btn-outline-secondary vt-formatos" to="/ventas/formatos"><SlidersHorizontal size={16} /> Formatos de impresión</Link>}
    </header>
    {verCobros && <nav className="vt-tabs" aria-label="Secciones de ventas">
      <NavLink to="/ventas" end>Ventas</NavLink>
      <NavLink to="/ventas/cuentas-por-cobrar">Cuentas por cobrar</NavLink>
    </nav>}
    {error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}

    {verCobros && resumen && <section className="vt-indicadores" aria-label="Resumen">
      <article><span>Vendido {periodo}</span><strong>{moneda(resumen.vendido)}</strong></article>
      <article><span>Cobrado {periodo}</span><strong>{moneda(resumen.cobrado)}</strong></article>
      <article><span>Por cobrar en total</span><strong>{moneda(resumen.porCobrar)}</strong></article>
      <article className={Number(resumen.vencido) > 0 ? "is-vencido" : ""}><span>Vencido en total</span><strong>{moneda(resumen.vencido)}</strong></article>
    </section>}

    <FiltrosBarra hayFiltros={hayFiltros} onLimpiar={() => filtrar(inicial)} resultados={`${datos.totalElements || 0} ${datos.totalElements === 1 ? "venta" : "ventas"}`}>
      <FiltroBusqueda value={filtros.busqueda} onChange={(v) => filtrar({ busqueda: v })} placeholder="Folio, cliente o producto" />
      {!cobranza && <FiltroOpciones etiqueta="Estado" icono={CircleDot} value={estado} opciones={opciones(ESTADOS_VENTA)} onChange={(v) => filtrar({ estado: v })} />}
      {verCobros && <FiltroOpciones etiqueta="Cobro" icono={CircleDollarSign} value={cobro} opciones={opciones(COBROS)} onChange={(v) => filtrar({ cobro: v })} />}
      <FiltroFechas etiqueta="Fecha de venta" desde={desde} hasta={hasta} onChange={filtrar} />
    </FiltrosBarra>

    <section className="pv-card table-responsive" aria-busy={cargando}>
      <table className="table align-middle mb-0">
        <thead>{cobranza
          ? <tr><th>Venta</th><th>Cliente</th><th>Fecha límite</th><th className="text-end">Total</th><th className="text-end">Pagado</th><th className="text-end">Saldo</th><th>Cobro</th></tr>
          : <tr><th>Venta</th><th>Cliente</th><th>Cerró la venta</th><th>Avance</th><th className="text-end">Total</th>{verCobros && <th>Cobro</th>}</tr>}</thead>
        <tbody>{ventas.map((v) => {
          const avance = avanceVenta(v);
          return <tr key={v.id} className="vt-fila" onClick={() => navigate(`/ventas/${v.id}`)}>
            <td><Link to={`/ventas/${v.id}`} onClick={(e) => e.stopPropagation()}>{v.folio}</Link><small>{fechaHora(v.fechaCierre)}</small></td>
            <td>{v.clienteNombre || "Sin cliente"}</td>
            {cobranza ? <>
              <td>{fecha(v.fechaLimitePago) || "Sin fecha"}</td>
              <td className="text-end">{moneda(v.total)}</td>
              <td className="text-end">{moneda(v.cobro?.pagado)}</td>
              <td className="text-end"><strong>{moneda(v.cobro?.saldo)}</strong></td>
            </> : <>
              <td>{v.cerradoPor}</td>
              <td><span className={`pv-status pv-status-${v.estado.toLowerCase()}`}>{ESTADOS_VENTA[v.estado]}</span>
                {!["CANCELADO", "BORRADOR"].includes(v.estado) && <small>{avance.fabricacion < 100 ? `Fabricación ${avance.fabricacion}%` : `${cantidad(avance.entregadas)} de ${cantidad(avance.pedidas)} entregadas`}</small>}</td>
              <td className="text-end">{moneda(v.total)}</td>
            </>}
            {verCobros && <td>{v.cobro && <><span className={`vt-cobro vt-cobro-${v.cobro.estado.toLowerCase()}`}>{ESTADOS_COBRO[v.cobro.estado]}</span>
              {!cobranza && Number(v.cobro.saldo) > 0 && <small>Faltan {moneda(v.cobro.saldo)}</small>}</>}</td>}
          </tr>;
        })}</tbody>
      </table>
      {!ventas.length && <div className="pv-empty">{cargando ? "Cargando ventas…" : hayFiltros ? "No hay ventas con estos filtros." : cobranza ? "No hay saldos por cobrar." : "Aún no hay ventas. Se crean al aceptar una cotización."}</div>}
      {datos.totalPages > 1 && <div className="vt-paginas">
        <button className="btn btn-sm btn-outline-secondary" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>Anterior</button>
        <span>Página {pagina + 1} de {datos.totalPages}</span>
        <button className="btn btn-sm btn-outline-secondary" disabled={pagina + 1 >= datos.totalPages} onClick={() => setPagina(pagina + 1)}>Siguiente</button>
      </div>}
    </section>

    {!cobranza && resumen?.vendedores?.length > 0 && <section className="pv-card vt-seccion">
      <h2>Quién cerró las ventas {periodo}</h2>
      <ul className="vt-vendedores">{resumen.vendedores.map((v) => <li key={v.nombre}>
        <span>{v.nombre}</span><small>{v.ventas} {v.ventas === 1 ? "venta" : "ventas"}</small><strong>{moneda(v.monto)}</strong>
      </li>)}</ul>
    </section>}
  </div>;
}
