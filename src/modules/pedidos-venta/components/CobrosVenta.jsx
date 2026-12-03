import { useState } from "react";
import { getUser, hasPermission } from "../../auth/services/authService";
import { anularPagoVenta, cambiarFechaLimitePago, registrarPagoVenta } from "../services/pedidosVenta";
import { ESTADOS_COBRO, fecha, fechaHora, hoy, METODOS_PAGO, moneda } from "../utils/ventas.js";

const solicitudNueva = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
const pagoNuevo = (tipo) => ({ solicitudId: solicitudNueva(), tipo, fechaPago: hoy(), monto: "", metodoPago: METODOS_PAGO[0], referencia: "", observaciones: "" });

/** Anticipos, pagos y fecha límite de una venta. */
export default function CobrosVenta({ venta, cuenta, onCambio }) {
  const puedeEditar = hasPermission(getUser(), "ACTION_ACCOUNTS_RECEIVABLE_EDIT");
  const { cobro, pagos } = cuenta;
  const saldo = Number(cobro.saldo);
  const tipoSugerido = (lista) => lista.some((p) => !p.fechaAnulacion) || venta.estado === "ENTREGADO" ? "PAGO" : "ANTICIPO";
  const [pago, setPago] = useState(() => pagoNuevo(tipoSugerido(pagos)));
  const [anulando, setAnulando] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const campo = (k) => ({ value: pago[k], onChange: (e) => setPago((p) => ({ ...p, [k]: e.target.value })) });
  const cancelada = cobro.estado === "CANCELADA";
  const pagado = Number(cobro.pagado);

  const ejecutar = async (accion, alTerminar) => {
    try {
      setOcupado(true); setError("");
      const nueva = await accion();
      alTerminar?.(nueva);
      onCambio(nueva);
    } catch (e) { setError(e.message || "No fue posible guardar el cambio"); }
    finally { setOcupado(false); }
  };
  const registrar = (e) => {
    e.preventDefault();
    ejecutar(() => registrarPagoVenta(venta.id, { ...pago, monto: Number(pago.monto) }), (nueva) => setPago(pagoNuevo(tipoSugerido(nueva.pagos))));
  };
  const anular = (e) => {
    e.preventDefault();
    ejecutar(() => anularPagoVenta(venta.id, anulando, motivo), () => { setAnulando(null); setMotivo(""); });
  };

  return <section className="pv-card vt-seccion">
    <div className="vt-titulo"><h2>Pagos</h2><span className={`vt-cobro vt-cobro-${cobro.estado.toLowerCase()}`}>{ESTADOS_COBRO[cobro.estado]}</span></div>
    <dl className="vt-datos">
      <div><dt>Total</dt><dd>{moneda(venta.total)}</dd></div>
      <div><dt>Pagado</dt><dd>{moneda(pagado)}</dd></div>
      {!cancelada && <div><dt>Saldo</dt><dd>{moneda(saldo)}</dd></div>}
      {!cancelada && <div><dt><label htmlFor="vt-limite">Fecha límite de pago</label></dt><dd>{puedeEditar
        ? <input id="vt-limite" type="date" className="form-control form-control-sm" disabled={ocupado} value={cobro.fechaLimitePago || ""}
          onChange={(e) => ejecutar(() => cambiarFechaLimitePago(venta.id, e.target.value || null))} />
        : fecha(cobro.fechaLimitePago) || "Sin fecha"}</dd></div>}
    </dl>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {cancelada && pagado > 0 && <div className="alert alert-warning">La venta se canceló con {moneda(pagado)} pagados. Anula cada pago cuando devuelvas el dinero al cliente.</div>}

    {puedeEditar && !cancelada && saldo > 0 && <form className="vt-form" onSubmit={registrar}>
      <label>Tipo<select className="form-select" {...campo("tipo")}><option value="ANTICIPO">Anticipo</option><option value="PAGO">Pago</option></select></label>
      <label>Monto<input className="form-control" type="number" required min="0.01" max={saldo} step="0.01" {...campo("monto")} /></label>
      <label>Fecha<input className="form-control" type="date" required max={hoy()} {...campo("fechaPago")} /></label>
      <label>Método<select className="form-select" {...campo("metodoPago")}>{METODOS_PAGO.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Referencia (opcional)<input className="form-control" maxLength={120} {...campo("referencia")} /></label>
      <label>Notas (opcional)<input className="form-control" maxLength={500} {...campo("observaciones")} /></label>
      <div className="vt-form-acciones">
        <button type="button" className="btn btn-outline-secondary" onClick={() => setPago((p) => ({ ...p, monto: saldo.toFixed(2) }))}>Usar saldo completo</button>
        <button className="btn btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : "Registrar pago"}</button>
      </div>
    </form>}

    {pagos.length ? <ul className="vt-lista">{pagos.map((p) => <li key={p.id} className={p.fechaAnulacion ? "is-anulado" : ""}>
      <div><strong>{p.tipo === "ANTICIPO" ? "Anticipo" : "Pago"} de {moneda(p.monto)}</strong>
        <small>{[fecha(p.fechaPago), p.metodoPago, p.referencia].filter(Boolean).join(" · ")}</small>
        {p.observaciones && <small>{p.observaciones}</small>}
        <small>Registró {p.registradoPor}, {fechaHora(p.fechaRegistro)}</small>
        {p.fechaAnulacion && <small className="vt-anulacion">Anuló {p.anuladoPor}, {fechaHora(p.fechaAnulacion)}: {p.motivoAnulacion}</small>}</div>
      {puedeEditar && !p.fechaAnulacion && anulando !== p.id && <button className="btn btn-sm btn-outline-danger" onClick={() => { setAnulando(p.id); setMotivo(""); }}>Anular</button>}
      {anulando === p.id && <form className="vt-anular" onSubmit={anular}>
        <label>Motivo de la anulación<input autoFocus required maxLength={500} className="form-control" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
        <button className="btn btn-sm btn-danger" disabled={ocupado}>Anular pago</button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setAnulando(null)}>Cerrar</button>
      </form>}
    </li>)}</ul> : <p className="vt-vacio">Aún no hay pagos registrados.</p>}
  </section>;
}
