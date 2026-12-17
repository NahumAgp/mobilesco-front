import { useEffect, useState } from "react";
import SearchableSelect from "../../../components/ui/SearchableSelect";
import { obtenerProductos } from "../../productos/services/productos";
import { COLOR_ESTRUCTURA_DEFAULT, COLORES_ESTRUCTURA } from "../../../utils/colorEstructura";
import { ajustarProductoTerminado } from "../services/productoTerminado";

const lista = (r) => (Array.isArray(r) ? r : r?.content || []);
const etiqueta = (p) => (p ? `${p.sku} · ${p.nombre}` : "");

/** Conteo inicial o corrección de piezas libres. `inicial` trae producto y color si se abrió desde un renglón. */
export default function AjusteProductoTerminadoModal({ inicial = {}, onClose, onGuardado }) {
  const desdeRenglon = Boolean(inicial.productoId);
  const [productos, setProductos] = useState(desdeRenglon ? [{ id: inicial.productoId, sku: inicial.sku, nombre: inicial.nombre }] : []);
  const [busqueda, setBusqueda] = useState("");
  const [form, setForm] = useState({ productoId: inicial.productoId || "", color: inicial.color || COLOR_ESTRUCTURA_DEFAULT, tipo: "ENTRADA", cantidad: "", motivo: "" });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const libres = desdeRenglon ? Number(inicial.cantidad || 0) : null;

  useEffect(() => {
    if (desdeRenglon) return;
    let activa = true;
    obtenerProductos({ activo: true, busqueda, page: 0, size: 50, sortBy: "sku", direction: "asc" })
      .then((r) => { if (activa) setProductos(lista(r)); })
      .catch((e) => { if (activa) setError(e.message); });
    return () => { activa = false; };
  }, [busqueda, desdeRenglon]);

  const cambiar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  const guardar = async (e) => {
    e.preventDefault();
    if (!form.productoId) { setError("Elige el producto."); return; }
    if (!(Number(form.cantidad) > 0) || !Number.isInteger(Number(form.cantidad))) { setError("La cantidad debe ser un número entero mayor a cero."); return; }
    if (!form.motivo.trim()) { setError("Escribe el motivo."); return; }
    try {
      setGuardando(true); setError("");
      await ajustarProductoTerminado({ productoId: Number(form.productoId), color: form.color.trim() || COLOR_ESTRUCTURA_DEFAULT, tipo: form.tipo, cantidad: Number(form.cantidad), motivo: form.motivo.trim() });
      onGuardado();
    } catch (err) { setError(err.message || "No fue posible registrar el ajuste"); }
    finally { setGuardando(false); }
  };

  return <div className="pv-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <form className="pv-modal pt-modal" onSubmit={guardar} aria-labelledby="pt-ajuste-titulo">
      <button type="button" className="pv-close" aria-label="Cerrar" onClick={onClose}>×</button>
      <h2 id="pt-ajuste-titulo">Ajustar producto terminado</h2>
      <p>Para el conteo inicial y las correcciones. Solo se mueven piezas libres; lo apartado para una venta no se toca.</p>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="pt-form">
        {desdeRenglon
          ? <div className="pt-campo-ancho"><span className="form-label">Producto</span><strong className="d-block">{etiqueta(inicial)}</strong><small className="text-muted">{inicial.color} · {libres} libres</small></div>
          : <div className="pt-campo-ancho"><SearchableSelect label="Producto" value={form.productoId} options={productos} onChange={(v) => cambiar("productoId", v)} onSearchChange={setBusqueda}
              placeholder="Busca y selecciona un producto" searchPlaceholder="SKU o nombre" getOptionLabel={etiqueta} getOptionSearchText={(p) => `${p.sku} ${p.nombre}`} /></div>}
        {!desdeRenglon && <label className="form-label">Color de estructura
          <input className="form-control" list="pt-colores" maxLength={60} value={form.color} onChange={(e) => cambiar("color", e.target.value.toUpperCase())} />
          <datalist id="pt-colores">{COLORES_ESTRUCTURA.map((c) => <option key={c} value={c} />)}</datalist></label>}
        <label className="form-label">Movimiento
          <select className="form-select" value={form.tipo} onChange={(e) => cambiar("tipo", e.target.value)}>
            <option value="ENTRADA">Entrada</option><option value="SALIDA">Salida</option>
          </select></label>
        <label className="form-label">Cantidad
          <input className="form-control" type="number" min="1" step="1" max={form.tipo === "SALIDA" && libres != null ? libres : undefined} value={form.cantidad} onChange={(e) => cambiar("cantidad", e.target.value)} /></label>
        <label className="form-label pt-campo-ancho">Motivo
          <textarea className="form-control" rows={2} maxLength={450} placeholder="Ej. Conteo inicial de diciembre" value={form.motivo} onChange={(e) => cambiar("motivo", e.target.value)} /></label>
      </div>
      <div className="pv-actions mt-3"><button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button><button className="btn btn-success" disabled={guardando}>{guardando ? "Guardando..." : "Registrar ajuste"}</button></div>
    </form>
  </div>;
}
