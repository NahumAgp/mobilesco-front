import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, FileDown, Printer, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { obtenerOrdenProduccion } from "../../ordenes-produccion/services/ordenesProduccion";
import { obtenerLogoDocumentoPng } from "../../../utils/documentLogo.js";
import { datosEmpresa } from "../../../utils/formatoDocumentoMobilesco.js";
import { obtenerFoliosHoja, registrarFolioHoja } from "../services/pedidosVenta";
import {
  CARTA, CSS_HOJAS, TIPOS_FORMATO, camposOrden, camposPedido, camposRecibo, guardarAjuste, htmlHojas, imprimirHtml, leerAjuste,
  membreteOrden, membretePedido, membreteRecibo
} from "../utils/formatosMembretados.js";
import { datosOrden, datosPedido, datosRecibo, formularioInicial, partidasOrdenBase } from "../utils/datosFormatos.js";
import { descargarPdfPedido, reunirDatosPedido } from "../utils/pedidoPdf.js";
import { descargarPdfReciboEntrega } from "../utils/reciboEntregaPdf.js";
import { cantidad, fechaHora } from "../utils/ventas.js";

const TITULOS = {
  [TIPOS_FORMATO.PEDIDO]: "Pedido",
  [TIPOS_FORMATO.ORDEN_PRODUCCION]: "Orden de producción",
  [TIPOS_FORMATO.RECIBO_ENTREGA]: "Recibo de entrega"
};
const MEMBRETES = {
  [TIPOS_FORMATO.PEDIDO]: membretePedido,
  [TIPOS_FORMATO.ORDEN_PRODUCCION]: membreteOrden,
  [TIPOS_FORMATO.RECIBO_ENTREGA]: membreteRecibo
};
const ANCHO_PX = (CARTA.ancho / 25.4) * 96;
const ALTO_PX = (CARTA.alto / 25.4) * 96;
const SEPARACION = 18;
const pendiente = (d) => Math.max(0, Number(d.cantidadSolicitada || 0) - Number(d.cantidadEntregada || 0));

/** Hojas a escala del ancho disponible. */
function VistaHojas({ html, total }) {
  const caja = useRef(null);
  const [escala, setEscala] = useState(0.8);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return undefined;
    const medir = () => setEscala(Math.min(1.25, Math.max(0.3, (el.clientWidth - 2) / ANCHO_PX)));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return <div ref={caja} className="fv-escala" style={{ height: total * (ALTO_PX + SEPARACION) * escala }}>
    <div className="fv-hojas" style={{ width: ANCHO_PX, transform: `scale(${escala})` }} dangerouslySetInnerHTML={{ __html: html }} />
  </div>;
}

/**
 * Muestra un formato membretado (pedido, orden de producción o recibo de entrega) completo y lo imprime
 * sobre la hoja ya impresa: sólo salen los datos, en la posición de los formatos de Excel.
 */
export default function VisorFormato({ tipo, venta, cuenta, pdf = {}, puedeVerOrden = false, onClose }) {
  const navigate = useNavigate();
  const [base, setBase] = useState(null);
  const [form, setForm] = useState(null);
  const [ajuste, setAjuste] = useState(() => leerAjuste(tipo));
  const [prueba, setPrueba] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const titulo = TITULOS[tipo];

  useEffect(() => {
    let vigente = true;
    const anticipo = (cuenta?.pagos || []).filter((p) => p.tipo === "ANTICIPO" && !p.fechaAnulacion).reduce((s, p) => s + Number(p.monto), 0);
    Promise.all([
      reunirDatosPedido(venta),
      obtenerLogoDocumentoPng().catch(() => null),
      obtenerFoliosHoja(venta.id).catch(() => ({ registros: [], siguientes: {} })),
      tipo === TIPOS_FORMATO.ORDEN_PRODUCCION && venta.ordenProduccionId && puedeVerOrden
        ? obtenerOrdenProduccion(venta.ordenProduccionId).catch(() => null) : null
    ]).then(([datos, logo, folios, orden]) => {
      if (!vigente) return;
      setBase({ ...datos, logo, folios, orden, empresa: datosEmpresa(datos.config, (t) => String(t).split(/,\s*/).filter(Boolean).slice(0, 4)) });
      setForm(formularioInicial(tipo, { venta, folios, orden, anticipo, pdf }));
    }).catch((e) => vigente && setError(e.message || "No fue posible preparar el formato"));
    return () => { vigente = false; };
    // Se prepara una sola vez al abrir el visor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cerrar = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [onClose]);

  const datos = useMemo(() => {
    if (!base || !form) return null;
    if (tipo === TIPOS_FORMATO.PEDIDO) return datosPedido(venta, base, form);
    if (tipo === TIPOS_FORMATO.ORDEN_PRODUCCION) return datosOrden(venta, base.orden, form);
    return datosRecibo(venta, base, base.folios, form);
  }, [base, form, tipo, venta]);

  const hojas = useMemo(() => {
    if (!datos) return [];
    if (tipo === TIPOS_FORMATO.PEDIDO) return camposPedido(datos);
    if (tipo === TIPOS_FORMATO.ORDEN_PRODUCCION) return camposOrden(datos);
    return camposRecibo(datos);
  }, [datos, tipo]);

  const membrete = useMemo(() => (base && form ? MEMBRETES[tipo]({ folio: form.folioHoja, empresa: base.empresa, logo: base.logo }) : []),
    [base, form, tipo]);
  const vista = useMemo(() => htmlHojas(hojas, { membrete, conFormato: true }), [hojas, membrete]);

  const campo = (k) => ({ value: form?.[k] ?? "", onChange: (e) => setForm((v) => ({ ...v, [k]: e.target.value })) });
  const cambiarAjuste = (eje, valor) => setAjuste((a) => { const nuevo = { ...a, [eje]: valor }; guardarAjuste(tipo, nuevo); return nuevo; });

  const imprimir = async () => {
    const folio = String(form.folioHoja || "").trim();
    setError(""); setAviso("");
    if (!prueba && !folio) { setError("Captura el folio impreso en la hoja membretada."); return; }
    if (tipo === TIPOS_FORMATO.RECIBO_ENTREGA && !datos.partidas.length) { setError("Captura al menos una cantidad a entregar."); return; }
    try {
      setTrabajando(true);
      if (!prueba) {
        await registrarFolioHoja(venta.id, tipo, folio);
        const folios = await obtenerFoliosHoja(venta.id).catch(() => base.folios);
        setBase((b) => ({ ...b, folios }));
      }
      await imprimirHtml(htmlHojas(hojas, { membrete, conFormato: prueba, ajuste }), `${titulo} ${folio || venta.folio}`);
      setAviso(prueba ? "Se envió la prueba con el formato completo." : `Hoja Nº ${folio} registrada en ${venta.folio}.`);
    } catch (e) { setError(e.message || "No fue posible imprimir"); }
    finally { setTrabajando(false); }
  };

  const descargarPdf = async () => {
    try {
      setTrabajando(true); setError("");
      const datosPdf = { cotizacion: base.cotizacion, cliente: base.cliente, config: base.config };
      if (tipo === TIPOS_FORMATO.PEDIDO) {
        await descargarPdfPedido(venta, { ...pdf, datos: datosPdf, anticipo: Number(form.anticipo) || 0, lugarEntrega: form.lugarEntrega, representante: form.representante });
      } else {
        await descargarPdfReciboEntrega(venta, { datos: datosPdf, folio: form.folioHoja || venta.folio, fecha: form.fecha, factura: pdf.factura, cantidades: form.cantidades });
      }
    } catch (e) { setError(e.message || "No fue posible generar el PDF"); }
    finally { setTrabajando(false); }
  };

  const usadas = (base?.folios?.registros || []).filter((r) => r.tipo === tipo);
  const listo = Boolean(base && form);

  return <div className="pv-modal-backdrop" onClick={onClose}>
    <article className="fv-modal" role="dialog" aria-modal="true" aria-labelledby="fv-titulo" onClick={(e) => e.stopPropagation()}>
      <header className="fv-head">
        <div>
          <h2 id="fv-titulo">{titulo}</h2>
          <p>{venta.folio} · {venta.clienteNombre || "Sin cliente"}{hojas.length > 1 && ` · ocupa ${hojas.length} hojas`}</p>
        </div>
        <div className="fv-head-acciones">
          {tipo === TIPOS_FORMATO.ORDEN_PRODUCCION && venta.ordenProduccionId && puedeVerOrden
            && <button className="btn btn-outline-secondary" onClick={() => navigate(`/ordenes-produccion/${venta.ordenProduccionId}`)}><ExternalLink size={16} /> Abrir orden</button>}
          {tipo !== TIPOS_FORMATO.ORDEN_PRODUCCION
            && <button className="btn btn-outline-primary" disabled={!listo || trabajando} onClick={descargarPdf}><FileDown size={16} /> Descargar PDF</button>}
          <button className="btn btn-primary" disabled={!listo || trabajando} onClick={imprimir}><Printer size={16} /> {trabajando ? "Preparando…" : prueba ? "Imprimir prueba" : "Imprimir"}</button>
          <button className="fv-cerrar" onClick={onClose} aria-label="Cerrar"><X size={22} /></button>
        </div>
      </header>

      <div className="fv-cuerpo">
        <aside className="fv-panel">
          {!listo && !error && <p className="text-muted">Preparando formato…</p>}
          {error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}
          {aviso && <div className="alert alert-success mb-0" role="status">{aviso}</div>}
          {listo && <>
            <label className="fv-folio">Folio de la hoja membretada
              <input {...campo("folioHoja")} inputMode="numeric" maxLength={30} placeholder="Nº impreso en la hoja" />
              <small>Al imprimir se guarda junto a {venta.folio} para empalmar los folios.</small>
            </label>
            {usadas.length > 0 && <ul className="fv-usadas">{usadas.map((r) => <li key={r.id}>Nº {r.folio} <small>{fechaHora(r.fechaRegistro)} · {r.registradoPor}</small></li>)}</ul>}

            {tipo === TIPOS_FORMATO.PEDIDO && <div className="fv-campos">
              <label>Fecha de entrega<input type="date" {...campo("fechaEntrega")} /></label>
              <label>Lugar de entrega<input {...campo("lugarEntrega")} /></label>
              <label>Anticipo<input type="number" min="0" step="0.01" {...campo("anticipo")} /></label>
              <label>Representante<input {...campo("representante")} /></label>
            </div>}

            {tipo === TIPOS_FORMATO.ORDEN_PRODUCCION && <>
              <div className="fv-campos">
                <label>Fecha<input type="date" {...campo("fecha")} /></label>
                <label>Fecha de entrega<input type="date" {...campo("fechaEntrega")} /></label>
                <label className="fv-ancho">Lugar de entrega<input {...campo("lugarEntrega")} /></label>
              </div>
              <p className="fv-nota">{base.orden ? `Partidas de la orden ${base.orden.folio}.` : "La venta no tiene orden de producción a la vista; se usan las piezas de la venta."}</p>
              <div className="fv-tabla">
                <span>Producto</span><span>Estructura</span>
                {partidasOrdenBase(venta, base.orden).map((p) => <div className="fv-fila" key={p.clave}>
                  <strong>{cantidad(p.cantidad)} × <small>{p.descripcion}</small></strong>
                  <input aria-label={`Color de estructura de ${p.descripcion}`} value={form.estructuras?.[p.clave] ?? ""}
                    onChange={(e) => setForm((v) => ({ ...v, estructuras: { ...v.estructuras, [p.clave]: e.target.value } }))} />
                </div>)}
              </div>
            </>}

            {tipo === TIPOS_FORMATO.RECIBO_ENTREGA && <>
              <div className="fv-campos">
                <label>Fecha<input type="date" {...campo("fecha")} /></label>
                <label>Pedido No.<input {...campo("pedidoNo")} maxLength={30} /></label>
              </div>
              {!(base.folios?.registros || []).some((r) => r.tipo === TIPOS_FORMATO.PEDIDO)
                && <p className="fv-nota">El pedido aún no se imprime en hoja membretada; escribe aquí su número si ya lo tiene.</p>}
              <div className="fv-tabla">
                <span>Producto</span><span>Entregar</span>
                {(venta.detalles || []).map((d) => <div className="fv-fila" key={d.id}>
                  <strong><small>{d.nombre}</small><em>Pendientes: {cantidad(pendiente(d))}</em></strong>
                  <input type="number" min="0" step="1" aria-label={`Cantidad a entregar de ${d.nombre}`} value={form.cantidades?.[d.id] ?? ""}
                    onChange={(e) => setForm((v) => ({ ...v, cantidades: { ...v.cantidades, [d.id]: e.target.value } }))} />
                </div>)}
              </div>
            </>}

            <details className="fv-ajuste">
              <summary>Ajuste de impresión</summary>
              <p>Si los datos salen corridos sobre la hoja, muévelos aquí (valores negativos van a la izquierda o hacia arriba).
                Si se van separando hacia abajo, ajusta la escala. Se guarda en este equipo para el {titulo.toLowerCase()}.</p>
              <div className="fv-campos fv-campos-3">
                <label>Derecha (mm)<input type="number" step="0.5" value={ajuste.x} onChange={(e) => cambiarAjuste("x", e.target.value)} /></label>
                <label>Abajo (mm)<input type="number" step="0.5" value={ajuste.y} onChange={(e) => cambiarAjuste("y", e.target.value)} /></label>
                <label>Escala (%)<input type="number" step="0.5" min="80" max="120" value={ajuste.escala} onChange={(e) => cambiarAjuste("escala", e.target.value)} /></label>
              </div>
              <label className="fv-check"><input type="checkbox" checked={prueba} onChange={(e) => setPrueba(e.target.checked)} /> Prueba en hoja blanca (imprime también el formato y no guarda folio)</label>
              <p>En el cuadro de impresión usa tamaño <strong>Carta</strong>, márgenes <strong>Ninguno</strong> y escala <strong>100 %</strong>.</p>
            </details>
          </>}
        </aside>

        <section className="fv-vista" aria-label={`Vista del ${titulo.toLowerCase()}`}>
          <style>{CSS_HOJAS}</style>
          {listo && <VistaHojas html={vista} total={hojas.length} />}
        </section>
      </div>
    </article>
  </div>;
}
