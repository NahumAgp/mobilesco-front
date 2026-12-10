import { useEffect, useState } from "react";
import SearchableSelect from "../../../components/ui/SearchableSelect.jsx";
import { obtenerInsumos } from "../services/insumos.js";
import { guardarConjunto } from "../services/conjuntos.js";
import {
  cantidadEfectiva,
  complementoAPayload,
  complementoAFormulario,
  importeOperacion,
  resumenComplemento,
  validarComplemento,
} from "../utils/complementos.js";

const lista = (data) => Array.isArray(data) ? data : data?.content || [];
const moneda = (valor) => Number(valor).toLocaleString("es-MX", { style: "currency", currency: "MXN" });
const decimal = (valor, max = 4) => Number(valor).toLocaleString("es-MX", { maximumFractionDigits: max });
// La búsqueda de insumos trae unidadMedidaSimbolo; lo guardado trae unidadMedida como texto.
const unidadDeInsumo = (item) => item?.unidadMedidaSimbolo || item?.unidadMedida?.simbolo
  || (typeof item?.unidadMedida === "string" ? item.unidadMedida : "") || item?.unidadMedidaNombre || "";

/**
 * Formulario de un complemento: materiales por pieza y mano de obra propia.
 * `valor` es el formulario (ver complementoAFormulario); el padre lo controla con `onChange`.
 */
export default function ComplementoEditor({
  valor: form,
  onChange: setForm,
  unidades = [],
  operacionesCatalogo = [],
  puedeGuardar = true,
  onSaved,
  acciones = null,
}) {
  const [busquedaInsumo, setBusquedaInsumo] = useState("");
  const [insumos, setInsumos] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    const timer = setTimeout(() => {
      setBuscando(true);
      obtenerInsumos({ activo: true, page: 0, size: 100, busqueda: busquedaInsumo })
        .then((data) => { if (vigente) setInsumos(lista(data)); })
        .catch((e) => { if (vigente) setError(e.message || "No se pudieron buscar los insumos"); })
        .finally(() => { if (vigente) setBuscando(false); });
    }, 250);
    return () => { vigente = false; clearTimeout(timer); };
  }, [busquedaInsumo]);

  useEffect(() => { setError(""); }, [form?.id]);

  const cambiarComponente = (insumoId, campo, valor) => setForm({
    ...form, componentes: form.componentes.map((item) => item.insumoId === insumoId ? { ...item, [campo]: valor } : item)
  });
  const cambiarOperacion = (operacionId, campo, valor) => setForm({
    ...form, operaciones: form.operaciones.map((item) => item.operacionId === operacionId ? { ...item, [campo]: valor } : item)
  });

  const guardar = async () => {
    setError("");
    if (!puedeGuardar) { setError("No tienes permisos para guardar este complemento."); return; }
    const invalido = validarComplemento(form);
    if (invalido) { setError(invalido); return; }
    setGuardando(true);
    try {
      const saved = await guardarConjunto(complementoAPayload(form));
      setForm(complementoAFormulario(saved));
      onSaved?.(saved);
    } catch (e) { setError(e.message || "No se pudo guardar el complemento"); }
    finally { setGuardando(false); }
  };

  const resumen = resumenComplemento(form.componentes, form.operaciones);

  return <fieldset disabled={guardando}>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    <div className="row g-2 mb-3">
      <label className="col-sm-8">Nombre<input className="form-control" maxLength={150} placeholder="Ej. ASIENTO PREESCOLAR NATURAL" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label>
      <label className="col-sm-4">Unidad<select className="form-select" value={form.unidadMedidaId} onChange={(e) => setForm({ ...form, unidadMedidaId: e.target.value })}><option value="">Seleccionar...</option>{unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre} ({u.simbolo})</option>)}</select></label>
      <label className="col-12">Descripcion<textarea className="form-control" rows={2} maxLength={500} value={form.descripcion || ""} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></label>
    </div>

    <h6 className="mt-2">Materiales por pieza</h6>
    <p className="small text-muted mb-2">
      Consumo en la unidad del insumo y cuántas piezas rinde. Ej. triplay: 2 capas de hoja que rinden 32 asientos; barniz: 0.05 cubeta (1 L) para 32 asientos. Sin rendimiento, el consumo es lo que lleva cada pieza.
    </p>
    <SearchableSelect label="Agregar material" value="" closeOnSelect={false} options={insumos.filter((i) => !i.conjunto && !form.componentes.some((c) => c.insumoId === i.id))}
      onSearchChange={setBusquedaInsumo} loading={buscando} placeholder="Buscar insumo..." getOptionValue={(i) => i.id} getOptionLabel={(i) => `${i.codigo || ""} ${i.nombre}${unidadDeInsumo(i) ? ` (${unidadDeInsumo(i)})` : ""}`}
      onChange={(_id, item) => { if (item) setForm({ ...form, componentes: [...form.componentes, { insumoId: item.id, nombre: item.nombre, unidadMedida: unidadDeInsumo(item), costoCotizacion: item.costoCotizacion, consumo: 1, rendimiento: "", mermaPorcentaje: "" }] }); }} />
    <div className="table-responsive mt-2"><table className="table table-sm align-middle" style={{ minWidth: 820 }}>
      <thead><tr>
        <th>Insumo</th><th style={{ width: 140 }}>Consumo</th><th style={{ width: 105 }} title="Piezas que salen de ese consumo">Rinde (pzas)</th>
        <th style={{ width: 90 }}>Merma %</th><th className="text-end text-nowrap">Cant. por pieza</th>
        <th className="text-end text-nowrap">Costo unitario</th><th className="text-end">Subtotal</th><th style={{ width: 44 }} />
      </tr></thead>
      <tbody>{form.componentes.map((c) => {
        const cantidad = cantidadEfectiva(c);
        return <tr key={c.insumoId}>
          <td className="text-break">{c.nombre}<div className="small text-muted">Unidad: {c.unidadMedida || "sin unidad"}</div></td>
          <td><div className="input-group input-group-sm"><input type="number" className="form-control" aria-label={`Consumo de ${c.nombre}${c.unidadMedida ? ` en ${c.unidadMedida}` : ""}`} min="0.0001" step="0.0001" value={c.consumo ?? ""} onChange={(e) => cambiarComponente(c.insumoId, "consumo", e.target.value)} />{c.unidadMedida && <span className="input-group-text">{c.unidadMedida}</span>}</div></td>
          <td><input type="number" className="form-control form-control-sm" aria-label={`Rendimiento de ${c.nombre}`} min="0.0001" step="1" placeholder="1" value={c.rendimiento ?? ""} onChange={(e) => cambiarComponente(c.insumoId, "rendimiento", e.target.value)} /></td>
          <td><input type="number" className="form-control form-control-sm" aria-label={`Merma de ${c.nombre}`} min="0" max="99.99" step="0.5" placeholder="0" value={c.mermaPorcentaje ?? ""} onChange={(e) => cambiarComponente(c.insumoId, "mermaPorcentaje", e.target.value)} /></td>
          <td className="text-end text-nowrap">{cantidad == null ? "—" : `${decimal(cantidad, 6)} ${c.unidadMedida || ""}`}</td>
          <td className="text-end text-nowrap">{c.costoCotizacion > 0 ? `${moneda(c.costoCotizacion)}${c.unidadMedida ? ` / ${c.unidadMedida}` : ""}` : <span className="text-muted">Sin costo</span>}</td>
          <td className="text-end text-nowrap fw-semibold">{c.costoCotizacion > 0 && cantidad != null ? moneda(cantidad * c.costoCotizacion) : <span className="text-muted fw-normal">Pendiente</span>}</td>
          <td><button type="button" className="btn btn-sm btn-outline-danger" title={`Quitar ${c.nombre}`} aria-label={`Quitar ${c.nombre}`} onClick={() => setForm({ ...form, componentes: form.componentes.filter((item) => item.insumoId !== c.insumoId) })}><i className="bi bi-trash" /></button></td>
        </tr>;
      })}</tbody>
    </table></div>

    <h6 className="mt-3">Mano de obra del complemento</h6>
    <p className="small text-muted mb-2">
      Operaciones para fabricar una pieza (cortar, pegar, lijar, sellar, barnizar...). Sus minutos también reciben CIF en la hoja de costos del producto. No repitas estas operaciones en el producto.
    </p>
    <SearchableSelect label="Agregar operación" value="" closeOnSelect={false}
      options={operacionesCatalogo.filter((o) => !(form.operaciones || []).some((op) => op.operacionId === o.id))}
      placeholder="Buscar operación..." getOptionValue={(o) => o.id} getOptionLabel={(o) => `${o.codigo || ""} ${o.nombre}`}
      onChange={(_id, o) => { if (o) setForm({ ...form, operaciones: [...(form.operaciones || []), { operacionId: o.id, codigo: o.codigo, nombre: o.nombre, cantidad: 1, tiempoMinutos: "", tiempoEstandar: o.tiempoOperacion, costoMinuto: o.costoMinuto }] }); }} />
    {(form.operaciones || []).length > 0 && <div className="table-responsive mt-2"><table className="table table-sm align-middle" style={{ minWidth: 700 }}>
      <thead><tr>
        <th>Operación</th><th style={{ width: 95 }}>Veces</th><th style={{ width: 115 }}>Min. c/u</th>
        <th className="text-end text-nowrap">$ / min</th><th className="text-end text-nowrap">Minutos</th><th className="text-end">Importe</th><th style={{ width: 44 }} />
      </tr></thead>
      <tbody>{form.operaciones.map((op) => {
        const r = importeOperacion(op);
        return <tr key={op.operacionId}>
          <td className="text-break">{op.nombre}</td>
          <td><input type="number" className="form-control form-control-sm" aria-label={`Veces de ${op.nombre}`} min="0.01" step="1" value={op.cantidad ?? ""} onChange={(e) => cambiarOperacion(op.operacionId, "cantidad", e.target.value)} /></td>
          <td><input type="number" className="form-control form-control-sm" aria-label={`Minutos de ${op.nombre}`} min="0" step="0.1" placeholder={op.tiempoEstandar != null ? String(op.tiempoEstandar) : "0"} value={op.tiempoMinutos ?? ""} onChange={(e) => cambiarOperacion(op.operacionId, "tiempoMinutos", e.target.value)} /></td>
          <td className="text-end text-nowrap">{op.costoMinuto > 0 ? moneda(op.costoMinuto) : <span className="text-warning">Sin costo</span>}</td>
          <td className="text-end">{decimal(r.minutos, 2)}</td>
          <td className="text-end text-nowrap fw-semibold">{moneda(r.importe)}</td>
          <td><button type="button" className="btn btn-sm btn-outline-danger" title={`Quitar ${op.nombre}`} aria-label={`Quitar operación ${op.nombre}`} onClick={() => setForm({ ...form, operaciones: form.operaciones.filter((item) => item.operacionId !== op.operacionId) })}><i className="bi bi-trash" /></button></td>
        </tr>;
      })}</tbody>
    </table></div>}

    <div className="row g-2 my-3 text-center" aria-label="Costo por pieza">
      <div className="col-sm-4"><div className="border rounded p-2"><small className="d-block text-muted">Materiales</small><strong>{resumen.materialesCompletos ? moneda(resumen.materiales) : "Pendiente"}</strong></div></div>
      <div className="col-sm-4"><div className="border rounded p-2"><small className="d-block text-muted">Mano de obra ({decimal(resumen.minutos, 2)} min)</small><strong>{moneda(resumen.manoObra)}</strong></div></div>
      <div className="col-sm-4"><div className="border rounded p-2 border-primary"><small className="d-block text-muted">Costo por pieza (sin CIF)</small><strong>{resumen.total != null ? moneda(resumen.total) : "Pendiente de costos"}</strong></div></div>
    </div>
    <div className="d-flex justify-content-end gap-2 flex-wrap">
      {acciones}
      {puedeGuardar && (
        <button type="button" className="btn btn-primary" onClick={guardar}><i className="bi bi-floppy me-1" aria-hidden="true" />{guardando ? "Guardando..." : form.id ? "Guardar para todos los productos" : "Crear complemento"}</button>
      )}
    </div>
  </fieldset>;
}
