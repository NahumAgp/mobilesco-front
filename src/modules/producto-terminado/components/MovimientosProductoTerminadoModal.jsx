import { useEffect, useState } from "react";
import { listarMovimientosProductoTerminado } from "../services/productoTerminado";

const TIPOS = { ENTRADA_PRODUCCION: "Entrada de producción", SALIDA_ENTREGA: "Entrega", AJUSTE_ENTRADA: "Ajuste de entrada", AJUSTE_SALIDA: "Ajuste de salida" };
const cantidad = (v) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(v || 0);

/** Últimos 50 movimientos de un producto en un color. */
export default function MovimientosProductoTerminadoModal({ renglon, onClose }) {
  const [estado, setEstado] = useState({ cargando: true, movimientos: [], error: "" });
  useEffect(() => {
    let activa = true;
    listarMovimientosProductoTerminado(renglon.productoId, renglon.color)
      .then((m) => { if (activa) setEstado({ cargando: false, movimientos: m || [], error: "" }); })
      .catch((e) => { if (activa) setEstado({ cargando: false, movimientos: [], error: e.message || "No fue posible cargar los movimientos" }); });
    return () => { activa = false; };
  }, [renglon.productoId, renglon.color]);
  const { cargando, movimientos, error } = estado;
  return <div className="pv-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className="pv-modal" role="dialog" aria-modal="true" aria-labelledby="pt-mov-titulo">
      <button type="button" className="pv-close" aria-label="Cerrar" onClick={onClose}>×</button>
      <h2 id="pt-mov-titulo">Movimientos</h2>
      <p>{renglon.sku} · {renglon.nombre} · {renglon.color}</p>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="table-responsive"><table className="table table-sm align-middle mb-0">
        <thead><tr><th>Fecha</th><th>Movimiento</th><th className="text-end">Cantidad</th><th className="text-end">Existencia</th><th>Venta / orden</th><th>Detalle</th><th>Usuario</th></tr></thead>
        <tbody>{movimientos.map((m) => <tr key={m.id}>
          <td>{new Date(m.fechaRegistro).toLocaleString("es-MX")}</td><td>{TIPOS[m.tipo] || m.tipo}</td>
          <td className="text-end">{m.tipo.includes("SALIDA") ? "−" : "+"}{cantidad(m.cantidad)}</td><td className="text-end">{cantidad(m.existenciaNueva)}</td>
          <td>{[m.pedidoFolio, m.ordenFolio].filter(Boolean).join(" · ") || "—"}</td><td>{m.observaciones || "—"}</td><td>{m.usuario}</td>
        </tr>)}</tbody>
      </table></div>
      {!cargando && !movimientos.length && !error && <div className="pv-empty">Sin movimientos.</div>}
    </section>
  </div>;
}
