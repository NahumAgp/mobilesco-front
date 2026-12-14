import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, FileDown, Pencil, Printer, SlidersHorizontal, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { obtenerOrdenProduccion } from "../../ordenes-produccion/services/ordenesProduccion";
import { obtenerLogoDocumentoPng } from "../../../utils/documentLogo.js";
import { datosEmpresa } from "../../../utils/formatoDocumentoMobilesco.js";
import { ajustarFolioFormato, obtenerFoliosHoja, obtenerFondoFormato, obtenerFormatos, registrarFolioHoja } from "../services/pedidosVenta";
import {
  CARTA, CSS_HOJAS, TIPOS_FORMATO, TITULOS_FORMATO, camposFormato, htmlHojas, imprimirHtml, leerAjuste, membreteFormato
} from "../utils/formatosMembretados.js";
import { datosOrden, datosPedido, datosRecibo, foliosSeguidos, folioSugerido, formularioInicial, partidasOrdenBase } from "../utils/datosFormatos.js";
import { prepararDiseno } from "../utils/disenoFormatos.js";
import { aDataUrl } from "../utils/leerEscaneo.js";
import { descargarPdfPedido, reunirDatosPedido } from "../utils/pedidoPdf.js";
import { descargarPdfReciboEntrega } from "../utils/reciboEntregaPdf.js";
import { cantidad, fechaHora } from "../utils/ventas.js";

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
export default function VisorFormato({ tipo, venta, cuenta, pdf = {}, puedeVerOrden = false, puedeEditar = false, onClose }) {
  const navigate = useNavigate();
  const [base, setBase] = useState(null);
  const [form, setForm] = useState(null);
  const [ajustando, setAjustando] = useState(null);
  const [prueba, setPrueba] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const titulo = TITULOS_FORMATO[tipo];

  useEffect(() => {
    let vigente = true;
    const anticipo = (cuenta?.pagos || []).filter((p) => p.tipo === "ANTICIPO" && !p.fechaAnulacion).reduce((s, p) => s + Number(p.monto), 0);
    Promise.all([
      reunirDatosPedido(venta),
      obtenerLogoDocumentoPng().catch(() => null),
      obtenerFoliosHoja(venta.id).catch(() => ({ registros: [], siguientes: {} })),
      tipo === TIPOS_FORMATO.ORDEN_PRODUCCION && venta.ordenProduccionId && puedeVerOrden
        ? obtenerOrdenProduccion(venta.ordenProduccionId).catch(() => null) : null,
      // Sin el acomodo guardado los datos saldrían fuera de lugar: si falla, no se imprime.
      obtenerFormatos().then(async (formatos) => {
        const formato = (formatos || []).find((f) => f.tipo === tipo);
        const diseno = prepararDiseno(tipo, formato?.diseno);
        const escaneo = diseno.vista === "escaneo" && formato?.fechaFondo
          ? await obtenerFondoFormato(tipo).then(aDataUrl).catch(() => null) : null;
        return { diseno, escaneo };
      })
    ]).then(([datos, logo, folios, orden, formato]) => {
      if (!vigente) return;
      setBase({ ...datos, ...formato, logo, folios, orden, empresa: datosEmpresa(datos.config, (t) => String(t).split(/,\s*/).filter(Boolean).slice(0, 4)) });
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

  const hojas = useMemo(() => (datos ? camposFormato(tipo, datos, base.diseno) : []), [datos, tipo, base]);
  const folios = useMemo(() => foliosSeguidos(form?.folioHoja, Math.max(1, hojas.length)), [form?.folioHoja, hojas.length]);
  const membrete = useMemo(() => (i) => (base ? membreteFormato(tipo, { ...base, folio: folios[i] }) : []), [base, folios, tipo]);
  const vista = useMemo(() => htmlHojas(hojas, { membrete, conFormato: true }), [hojas, membrete]);

  const campo = (k) => ({ value: form?.[k] ?? "", onChange: (e) => setForm((v) => ({ ...v, [k]: e.target.value })) });
  const usarFolio = (folioHoja) => { setForm((v) => ({ ...v, folioHoja })); setAjustando(null); setError(""); setAviso(""); };

  const guardarFolio = async (e) => {
    e.preventDefault();
    try {
      setTrabajando(true); setError("");
      const { folio } = await ajustarFolioFormato(tipo, ajustando);
      setBase((b) => ({ ...b, folios: { ...b.folios, siguientes: { ...b.folios.siguientes, [tipo]: folio } } }));
      usarFolio(folio);
    } catch (err) { setError(err.message || "No fue posible ajustar el folio"); }
    finally { setTrabajando(false); }
  };

  const imprimir = async () => {
    const folio = String(form.folioHoja || "").trim();
    setError(""); setAviso("");
    if (!prueba && !folio) { setError("Captura el folio impreso en la hoja membretada."); return; }
    if (tipo === TIPOS_FORMATO.RECIBO_ENTREGA && !datos.partidas.length) { setError("Captura al menos una cantidad a entregar."); return; }
    try {
      setTrabajando(true);
      if (!prueba) {
        try { await registrarFolioHoja(venta.id, tipo, folio, hojas.length); }
        catch (e) {
          // Otra persona pudo tomar ese folio mientras tanto: se propone el que sigue, pero hay que verlo en la hoja.
          const nuevos = await obtenerFoliosHoja(venta.id).catch(() => null);
          const siguiente = nuevos?.siguientes?.[tipo];
          if (!siguiente || siguiente === folio) throw e;
          setBase((b) => ({ ...b, folios: nuevos }));
          setForm((v) => ({ ...v, folioHoja: folioSugerido(nuevos, tipo) }));
          throw new Error(`${e.message}. Ahora sigue el Nº ${siguiente}: revisa que sea el de la hoja y vuelve a imprimir.`, { cause: e });
        }
        const nuevos = await obtenerFoliosHoja(venta.id).catch(() => null);
        if (nuevos) setBase((b) => ({ ...b, folios: nuevos }));
      }
      await imprimirHtml(htmlHojas(hojas, { membrete, conFormato: prueba, ajuste: leerAjuste(tipo) }), `${titulo} ${folio || venta.folio}`);
      setAviso(prueba ? "Se envió la prueba con el formato completo."
        : hojas.length > 1 ? `Hojas Nº ${folio} a ${folios[folios.length - 1]} registradas en ${venta.folio}.` : `Hoja Nº ${folio} registrada en ${venta.folio}.`);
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
  const siguiente = base?.folios?.siguientes?.[tipo] || "";
  const esReimpresion = usadas.some((r) => r.folio === form?.folioHoja);
  // El folio se escribe a mano sólo la primera vez que se usa el formato.
  const primeraVez = listo && !siguiente && !esReimpresion;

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
            {primeraVez ? <label className="fv-folio">Folio de la hoja membretada
              <input {...campo("folioHoja")} maxLength={30} placeholder="Nº impreso en la hoja" />
              <small>Escríbelo sólo esta vez. De aquí en adelante suma 1 en cada hoja nueva.</small>
            </label> : <section className="fv-folio" aria-label="Folio de la hoja">
              <span>Folio de la hoja</span>
              {ajustando === null ? <>
                <div className="fv-folio-actual"><strong>Nº {folios[0]}{hojas.length > 1 && ` a ${folios[folios.length - 1]}`}</strong>
                  {puedeEditar && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setAjustando(siguiente)}><Pencil size={14} /> Ajustar folio</button>}</div>
                {esReimpresion ? <>
                  <small>Este documento ya se imprimió en esa hoja.</small>
                  {siguiente && <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => usarFolio(siguiente)}>Usar hoja nueva (Nº {siguiente})</button>}
                </> : <small>Suma 1 solo en cada hoja nueva. Revisa que sea el de la hoja que está en la impresora.</small>}
              </> : <form onSubmit={guardarFolio}>
                <input aria-label="Folio de la siguiente hoja" value={ajustando} maxLength={30} autoFocus onChange={(e) => setAjustando(e.target.value)} />
                <small>Pon el número de la siguiente hoja en blanco. El consecutivo sigue desde ahí.</small>
                <div className="fv-folio-botones">
                  <button className="btn btn-sm btn-primary" disabled={trabajando || !ajustando.trim()}>Guardar folio</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setAjustando(null)}>Cancelar</button>
                </div>
              </form>}
            </section>}
            {usadas.length > 0 && <ul className="fv-usadas" aria-label="Hojas usadas">{usadas.map((r) => <li key={r.id}><span>Nº {r.folio} <small>{fechaHora(r.fechaRegistro)} · {r.registradoPor}</small></span>
              {r.folio !== form.folioHoja && <button type="button" className="btn btn-link btn-sm p-0" onClick={() => usarFolio(r.folio)}>Reimprimir en esta</button>}</li>)}</ul>}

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

            <section className="fv-ajuste">
              <label className="fv-check mt-0"><input type="checkbox" checked={prueba} onChange={(e) => setPrueba(e.target.checked)} /> Prueba en hoja blanca (imprime también el formato y no gasta folio)</label>
              <p>En el cuadro de impresión usa tamaño <strong>Carta</strong>, márgenes <strong>Ninguno</strong> y escala <strong>100 %</strong>.</p>
              {puedeEditar && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => navigate(`/ventas/formatos?tipo=${tipo}&venta=${venta.id}`)}><SlidersHorizontal size={14} /> Acomodar campos o calibrar impresora</button>}
            </section>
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
