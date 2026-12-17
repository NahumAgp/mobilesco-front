import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { aplicarInsumosAVariantes, aplicarOperacionesAVariantes } from "../../services/productos.js";
import { agruparVariantes } from "../../utils/hojaCostos.js";
import { fondoColor } from "../../../../utils/fondoColor.js";

/**
 * Copia los insumos y operaciones guardados de la variante abierta a otras variantes del mismo modelo.
 * Por defecto solo actualiza renglones que la variante destino ya tiene.
 */
export default function CopiarVariantesModal({ producto, variantes, filas, onClose, onCopiado }) {
  const otras = useMemo(() => variantes.filter((v) => String(v.id) !== String(producto.id)), [variantes, producto.id]);
  const grupos = useMemo(() => agruparVariantes(otras), [otras]);
  const [destinos, setDestinos] = useState(() => new Set(
    otras.filter((v) => v.materialId === producto.materialId && v.nivelId === producto.nivelId).map((v) => v.id)
  ));
  const [copiarInsumos, setCopiarInsumos] = useState(true);
  const [copiarOperaciones, setCopiarOperaciones] = useState(true);
  const [insumosElegidos, setInsumosElegidos] = useState(() => new Set(filas.insumos.map((f) => f.insumoId)));
  const [agregarFaltantes, setAgregarFaltantes] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const [error, setError] = useState("");

  const alternar = (conjunto, setConjunto, valor) => {
    const siguiente = new Set(conjunto);
    if (siguiente.has(valor)) siguiente.delete(valor); else siguiente.add(valor);
    setConjunto(siguiente);
  };
  const marcarGrupo = (lista, marcar) => {
    const siguiente = new Set(destinos);
    lista.forEach((v) => (marcar ? siguiente.add(v.id) : siguiente.delete(v.id)));
    setDestinos(siguiente);
  };

  const copiar = async () => {
    const productosDestinoIds = [...destinos];
    if (!productosDestinoIds.length) { setError("Elige al menos una variante."); return; }
    const insumos = filas.insumos
      .filter((f) => insumosElegidos.has(f.insumoId))
      .map((f) => ({ insumoId: f.insumoId, cantidad: Number(f.cantidad), desperdicioPorcentaje: Number(f.desperdicio || 0) }));
    const operaciones = filas.operaciones.map((f, i) => ({ operacionId: f.operacionId, cantidad: Number(f.cantidad), orden: i + 1 }));
    if ((!copiarInsumos || !insumos.length) && (!copiarOperaciones || !operaciones.length)) {
      setError("No hay renglones elegidos para copiar.");
      return;
    }
    try {
      setCopiando(true);
      setError("");
      const resultados = [];
      if (copiarInsumos && insumos.length) {
        resultados.push(["insumos", await aplicarInsumosAVariantes(producto.id, { productosDestinoIds, insumos, agregarFaltantes })]);
      }
      if (copiarOperaciones && operaciones.length) {
        resultados.push(["operaciones", await aplicarOperacionesAVariantes(producto.id, { productosDestinoIds, operaciones, agregarFaltantes })]);
      }
      const resumen = resultados.map(([tipo, r]) => {
        const partes = [`${r.renglonesActualizados} ${tipo} actualizados`];
        if (r.renglonesAgregados) partes.push(`${r.renglonesAgregados} agregados`);
        if (r.renglonesOmitidos) partes.push(`${r.renglonesOmitidos} omitidos porque la variante no los tiene`);
        return partes.join(", ");
      }).join(" · ");
      onCopiado(`Copiado a ${productosDestinoIds.length} variante${productosDestinoIds.length === 1 ? "" : "s"}: ${resumen}.`);
    } catch (e) {
      setError(e.message || "No fue posible copiar a las variantes.");
    } finally {
      setCopiando(false);
    }
  };

  return (
    <div className="hc-modal-backdrop" onClick={onClose}>
      <div className="hc-modal" role="dialog" aria-modal="true" aria-labelledby="hc-copiar-titulo" onClick={(e) => e.stopPropagation()}>
        <h4 id="hc-copiar-titulo"><Copy size={19} /> Copiar a otras variantes</h4>
        <p className="text-muted small mb-3">
          Se copian las cantidades guardadas de <strong>{producto.sku}</strong>. Los costos de los insumos no cambian.
        </p>

        <div className="hc-modal-columnas">
          <section>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong>Variantes destino ({destinos.size})</strong>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-link btn-sm p-0" onClick={() => marcarGrupo(otras, true)}>Todas</button>
                <button type="button" className="btn btn-link btn-sm p-0" title="Todas las variantes del mismo material (cualquier color y nivel)"
                  onClick={() => setDestinos(new Set(otras.filter((v) => String(v.materialId ?? "") === String(producto.materialId ?? "")).map((v) => v.id)))}>
                  Mismo material
                </button>
                <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setDestinos(new Set())}>Ninguna</button>
              </div>
            </div>
            <div className="hc-modal-lista">
              {!otras.length && <div className="text-muted small">Este modelo no tiene otras variantes.</div>}
              {grupos.map((grupo) => {
                const todas = grupo.variantes.every((v) => destinos.has(v.id));
                return (
                  <div key={grupo.nombre} className="mb-2">
                    <label className="form-check hc-modal-grupo">
                      <input className="form-check-input" type="checkbox" checked={todas} onChange={() => marcarGrupo(grupo.variantes, !todas)} />
                      <span className="form-check-label">{grupo.nombre}</span>
                    </label>
                    {grupo.variantes.map((v) => (
                      <label key={v.id} className="form-check ms-3">
                        <input className="form-check-input" type="checkbox" checked={destinos.has(v.id)} onChange={() => alternar(destinos, setDestinos, v.id)} />
                        <span className="form-check-label">
                          <span className="hc-color-punto" style={fondoColor({ hex: v.colorHex, urlImagen: v.colorImagen }, "#ccc")} /> {v.colorNombre || "Sin color"} <span className="text-muted">· {v.sku}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <label className="form-check mb-1">
              <input className="form-check-input" type="checkbox" checked={copiarInsumos} onChange={(e) => setCopiarInsumos(e.target.checked)} />
              <span className="form-check-label fw-semibold">Insumos ({insumosElegidos.size} de {filas.insumos.length})</span>
            </label>
            {copiarInsumos && (
              <div className="hc-modal-lista hc-modal-lista-corta mb-3">
                {filas.insumos.map((f) => (
                  <label key={f.insumoId} className="form-check">
                    <input className="form-check-input" type="checkbox" checked={insumosElegidos.has(f.insumoId)} onChange={() => alternar(insumosElegidos, setInsumosElegidos, f.insumoId)} />
                    <span className="form-check-label small">{f.nombre} <span className="text-muted">· {f.cantidad} {f.unidad}</span></span>
                  </label>
                ))}
              </div>
            )}
            <label className="form-check mb-3">
              <input className="form-check-input" type="checkbox" checked={copiarOperaciones} onChange={(e) => setCopiarOperaciones(e.target.checked)} />
              <span className="form-check-label fw-semibold">Operaciones ({filas.operaciones.length}), con su orden</span>
            </label>
            <label className="form-check">
              <input className="form-check-input" type="checkbox" checked={agregarFaltantes} onChange={(e) => setAgregarFaltantes(e.target.checked)} />
              <span className="form-check-label">Agregar los renglones que la variante no tenga</span>
            </label>
            {agregarFaltantes && copiarInsumos && (
              <div className="alert alert-warning small mt-2 mb-0">
                Revisa los insumos elegidos: si copias uno propio de un color (por ejemplo, la concha negra), se agregará también a las variantes de otros colores.
              </div>
            )}
          </section>
        </div>

        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
        <div className="d-flex justify-content-end gap-2 mt-4">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn hc-btn-primario" disabled={copiando || !destinos.size} onClick={copiar}>
            <Copy size={16} /> {copiando ? "Copiando…" : `Copiar a ${destinos.size} variante${destinos.size === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
