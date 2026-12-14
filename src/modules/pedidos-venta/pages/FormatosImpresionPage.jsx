import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Printer, RotateCcw, Save, Trash2, Undo2, Upload } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { obtenerLogoDocumentoPng } from "../../../utils/documentLogo.js";
import { datosEmpresa } from "../../../utils/formatoDocumentoMobilesco.js";
import { obtenerConfiguracionSistema } from "../../configuracion/services/configuracionSistema.js";
import CalibrarImpresora from "../components/CalibrarImpresora.jsx";
import LienzoFormato from "../components/LienzoFormato.jsx";
import { ajustarFolioFormato, guardarDisenoFormato, guardarFondoFormato, obtenerFondoFormato, obtenerFormatos, quitarFondoFormato } from "../services/pedidosVenta";
import { datosEjemplo } from "../utils/datosFormatos.js";
import {
  bloqueFilas, cajaElemento, cambiarElemento, cambiarRenglones, idsVisibles, moverElementos, partirId, prepararDiseno, redimensionar, serializarDiseno
} from "../utils/disenoFormatos.js";
import { CSS_HOJAS, TIPOS_FORMATO, TITULOS_FORMATO, camposFormato, elementoEscaneo, htmlHojas, imprimirHtml, leerAjuste, membreteFormato } from "../utils/formatosMembretados.js";
import { aDataUrl, leerEscaneo } from "../utils/leerEscaneo.js";
import "./pedidosVenta.css";
import "./ventas.css";
import "./formatosImpresion.css";

const TIPOS = Object.values(TIPOS_FORMATO);
const MAX_HISTORIA = 60;
const decimal = (v) => Math.round(v * 10) / 10;

function Medida({ etiqueta, valor, onCambio, paso = 0.5, ...resto }) {
  // Mientras se escribe se respeta el texto tal cual ("12." o vacío).
  const [texto, setTexto] = useState(null);
  return <label>{etiqueta}<input type="number" step={paso} value={texto ?? decimal(valor)} {...resto}
    onChange={(e) => { setTexto(e.target.value); const v = e.target.valueAsNumber; if (Number.isFinite(v)) onCambio(v); }}
    onBlur={() => setTexto(null)} /></label>;
}

function Folio({ tipo, folio, onCambio, onError }) {
  const [valor, setValor] = useState(null);
  const guardar = async (e) => {
    e.preventDefault();
    try { onError(""); onCambio((await ajustarFolioFormato(tipo, valor)).folio); setValor(null); }
    catch (err) { onError(err.message || "No fue posible ajustar el folio"); }
  };
  return <section className="fe-seccion"><h2>Folio de la siguiente hoja</h2>
    <form className="fe-folio" onSubmit={guardar}>
      <input aria-label="Folio de la siguiente hoja" maxLength={30} placeholder="Ej. 0809" value={valor ?? folio ?? ""} onChange={(e) => setValor(e.target.value)} />
      <button className="btn btn-sm btn-outline-primary" disabled={!valor?.trim() || valor === folio}>Guardar folio</button>
    </form>
    <p>Suma 1 solo en cada hoja nueva.</p>
  </section>;
}

/** Editor de los formatos membretados: se sube el escaneo de la hoja y se arrastran los campos encima. */
export default function FormatosImpresionPage() {
  const [params, setParams] = useSearchParams();
  const tipo = TIPOS.includes(params.get("tipo")) ? params.get("tipo") : TIPOS[0];
  const venta = params.get("venta");
  const [formatos, setFormatos] = useState(null);
  const [membrete, setMembrete] = useState({ empresa: datosEmpresa(null), logo: null });
  const [diseno, setDiseno] = useState(null);
  const [guardado, setGuardado] = useState("");
  const [historia, setHistoria] = useState([]);
  const [seleccion, setSeleccion] = useState([]);
  const [escaneo, setEscaneo] = useState(null);
  const [ver, setVer] = useState("dibujo");
  const [opacidad, setOpacidad] = useState(60);
  const [zoom, setZoom] = useState(100);
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const archivo = useRef(null);
  const titulo = TITULOS_FORMATO[tipo];
  const formato = formatos?.find((f) => f.tipo === tipo);
  const hayCambios = Boolean(diseno) && serializarDiseno(diseno) !== guardado;

  useEffect(() => {
    obtenerFormatos().then(setFormatos).catch((e) => setError(e.message || "No fue posible cargar los formatos"));
    Promise.all([obtenerConfiguracionSistema().catch(() => null), obtenerLogoDocumentoPng().catch(() => null)])
      .then(([config, logo]) => setMembrete({ logo, empresa: datosEmpresa(config, (t) => String(t).split(/,\s*/).filter(Boolean).slice(0, 4)) }));
  }, []);

  const cargado = Boolean(formatos);
  useEffect(() => {
    if (!cargado) return undefined;
    let vigente = true;
    const inicial = prepararDiseno(tipo, formato?.diseno);
    setDiseno(inicial); setGuardado(serializarDiseno(inicial)); setHistoria([]); setSeleccion([]); setEscaneo(null); setAviso(""); setError("");
    setVer(formato?.fechaFondo ? "escaneo" : "dibujo");
    if (formato?.fechaFondo) {
      obtenerFondoFormato(tipo).then(aDataUrl).then((src) => vigente && setEscaneo(src))
        .catch(() => { if (vigente) { setVer("dibujo"); setError("No fue posible cargar el escaneo de la hoja."); } });
    }
    return () => { vigente = false; };
    // Sólo al cambiar de formato: guardar o ajustar el folio no debe reiniciar la edición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargado, tipo]);

  useEffect(() => {
    if (!hayCambios) return undefined;
    const avisar = (e) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [hayCambios]);

  const recordar = () => { setAviso(""); setHistoria((h) => [...h.slice(1 - MAX_HISTORIA), diseno]); };
  const cambiar = (nuevo) => { recordar(); setDiseno(nuevo); };
  const deshacer = useCallback(() => {
    if (!historia.length) return;
    setDiseno(historia[historia.length - 1]);
    setHistoria(historia.slice(0, -1));
  }, [historia]);

  useEffect(() => {
    const tecla = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) { e.preventDefault(); deshacer(); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [deshacer]);

  const actualizarFormato = (cambio) => setFormatos((lista) => lista.map((f) => (f.tipo === tipo ? { ...f, ...cambio } : f)));
  const ejecutar = async (nombre, accion) => {
    try { setOcupado(nombre); setError(""); setAviso(""); await accion(); }
    catch (e) { setError(e.message || "No fue posible completar la acción"); }
    finally { setOcupado(""); }
  };

  const salir = (e) => { if (hayCambios && !window.confirm("Hay cambios sin guardar. ¿Salir sin guardarlos?")) e.preventDefault(); };
  const elegir = (t) => {
    if (t === tipo || (hayCambios && !window.confirm("Hay cambios sin guardar en este formato. ¿Cambiar sin guardarlos?"))) return;
    setParams((p) => { p.set("tipo", t); return p; }, { replace: true });
  };
  const guardar = () => ejecutar("guardar", async () => {
    const texto = serializarDiseno(diseno);
    await guardarDisenoFormato(tipo, texto);
    setGuardado(texto); actualizarFormato({ diseno: texto });
    setAviso("Cambios guardados. Ya se usan al imprimir en todos los equipos.");
  });
  const restablecer = () => {
    if (!window.confirm("Los campos volverán a las medidas originales del Excel. Podrás deshacerlo antes de guardar. ¿Continuar?")) return;
    cambiar({ ...prepararDiseno(tipo, null), fondo: diseno.fondo, vista: diseno.vista });
    setSeleccion([]);
  };
  const subir = (e) => {
    const elegido = e.target.files?.[0];
    e.target.value = "";
    if (!elegido) return;
    ejecutar("escaneo", async () => {
      const imagen = await leerEscaneo(elegido);
      await guardarFondoFormato(tipo, imagen);
      setEscaneo(await aDataUrl(imagen)); setVer("escaneo");
      actualizarFormato({ fechaFondo: new Date().toISOString() });
      setAviso("Escaneo guardado. Arrastra los campos hasta que caigan en su lugar.");
    });
  };
  const quitar = () => window.confirm("Se quitará el escaneo de este formato. ¿Continuar?") && ejecutar("escaneo", async () => {
    await quitarFondoFormato(tipo);
    setEscaneo(null); setVer("dibujo"); actualizarFormato({ fechaFondo: null });
  });

  const hojas = useMemo(() => (diseno ? camposFormato(tipo, datosEjemplo(tipo, diseno.filas.length), diseno) : []), [diseno, tipo]);
  const datos = useMemo(() => htmlHojas(hojas, { conFormato: false }), [hojas]);
  const fondoDiseno = diseno?.fondo;
  const fondo = useMemo(() => {
    if (ver === "nada") return "";
    const elementos = ver === "escaneo" ? (escaneo ? [elementoEscaneo(escaneo, fondoDiseno)] : []) : membreteFormato(tipo, { ...membrete, folio: formato?.folioSiguiente });
    return htmlHojas([[]], { membrete: elementos });
  }, [ver, escaneo, fondoDiseno, membrete, tipo, formato?.folioSiguiente]);
  const imprimirPrueba = () => ejecutar("prueba", () => imprimirHtml(htmlHojas(hojas, { conFormato: false, ajuste: leerAjuste(tipo) }), `Prueba ${titulo}`));

  const unico = seleccion.length === 1 ? seleccion[0] : null;
  const [grupo, clave] = unico ? partirId(unico) : [];
  const elegido = unico && diseno ? diseno[grupo][clave] : null;
  const cajaElegida = elegido ? cajaElemento(diseno, unico) : null;
  const propiedad = (cambio) => cambiar(cambiarElemento(diseno, unico, cambio));
  const bloque = diseno ? bloqueFilas(diseno.filas) : null;
  const encimar = (k, min, max) => ({ min, max, valor: diseno.fondo[k], onCambio: (v) => cambiar({ ...diseno, fondo: { ...diseno.fondo, [k]: Math.min(max, Math.max(min, v)) } }) });

  return <div className="pv-page">
    <Link className="vt-volver" to={venta ? `/ventas/${encodeURIComponent(venta)}` : "/ventas"} onClick={salir}><ArrowLeft size={16} /> {venta ? "Volver a la venta" : "Ventas"}</Link>
    <header className="pv-header fe-encabezado"><div>
      <h1>Formatos de impresión</h1>
      <p>Escanea la hoja membretada, súbela y arrastra cada dato a su lugar.</p>
    </div>
    <div className="pv-actions">
      <button className="btn btn-outline-secondary" disabled={!historia.length} onClick={deshacer}><Undo2 size={16} /> Deshacer</button>
      <button className="btn btn-outline-primary" disabled={!diseno || Boolean(ocupado)} onClick={imprimirPrueba}><Printer size={16} /> Imprimir prueba</button>
      <button className="btn btn-primary" disabled={!hayCambios || Boolean(ocupado)} onClick={guardar}><Save size={16} /> {ocupado === "guardar" ? "Guardando…" : "Guardar cambios"}</button>
    </div></header>
    <div className="fe-tabs" role="tablist" aria-label="Formato">
      {TIPOS.map((t) => <button key={t} type="button" role="tab" aria-selected={t === tipo} onClick={() => elegir(t)}>{TITULOS_FORMATO[t]}</button>)}
    </div>
    {error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}
    {aviso && <div className="alert alert-success fe-aviso" role="status">{aviso}</div>}
    {!diseno && !error && <p>Cargando formatos…</p>}

    {diseno && <div className="fe-cuerpo">
      <style>{CSS_HOJAS}</style>
      <section className="fe-vista" aria-label={`Hoja de ${titulo.toLowerCase()}`}>
        <div className="fe-barra">
          <label>Fondo<select value={ver} onChange={(e) => setVer(e.target.value)}>
            <option value="escaneo" disabled={!escaneo}>Escaneo de la hoja</option><option value="dibujo">Formato dibujado</option><option value="nada">Sin fondo</option>
          </select></label>
          <label>Intensidad<input type="range" aria-label="Intensidad del fondo" min="10" max="100" value={opacidad} onChange={(e) => setOpacidad(Number(e.target.value))} /></label>
          <label>Acercamiento<input type="range" min="60" max="250" step="10" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setSeleccion(seleccion.length ? [] : idsVisibles(diseno))}>{seleccion.length ? "Quitar selección" : "Seleccionar todo"}</button>
        </div>
        <LienzoFormato diseno={diseno} fondo={fondo} datos={datos} opacidad={opacidad} zoom={zoom} seleccion={seleccion}
          onSeleccion={setSeleccion} onInicio={recordar} onCambio={setDiseno} />
      </section>

      <aside className="fe-panel">
        <section className="fe-seccion"><h2>Escaneo de la hoja</h2>
          <input ref={archivo} type="file" hidden accept="image/*,application/pdf" aria-label="Archivo del escaneo" onChange={subir} />
          <div className="fe-botones">
            <button type="button" className="btn btn-sm btn-outline-primary" disabled={Boolean(ocupado)} onClick={() => archivo.current.click()}><Upload size={14} /> {ocupado === "escaneo" ? "Procesando…" : escaneo ? "Cambiar escaneo" : "Subir escaneo"}</button>
            {escaneo && <button type="button" className="btn btn-sm btn-outline-danger" disabled={Boolean(ocupado)} onClick={quitar}><Trash2 size={14} /> Quitar</button>}
          </div>
          {escaneo ? <>
            <label className="fe-check"><input type="checkbox" checked={diseno.vista === "escaneo"} onChange={(e) => cambiar({ ...diseno, vista: e.target.checked ? "escaneo" : "dibujo" })} /> Mostrar el escaneo al ver el documento en Ventas</label>
            <details><summary>Encuadrar el escaneo</summary>
              <p>Si quedó corrido o chueco, acomódalo hasta que sus orillas coincidan con las de la hoja.</p>
              <div className="fe-grid3">
                <Medida etiqueta="Derecha (mm)" {...encimar("x", -100, 100)} /><Medida etiqueta="Abajo (mm)" {...encimar("y", -100, 100)} /><Medida etiqueta="Giro (°)" paso={0.1} {...encimar("giro", -180, 180)} />
                <Medida etiqueta="Ancho (%)" {...encimar("ancho", 50, 150)} /><Medida etiqueta="Alto (%)" {...encimar("alto", 50, 150)} />
              </div>
            </details>
          </> : <p>Foto, imagen o PDF. Con escáner y la hoja completa queda más exacto.</p>}
        </section>

        <section className="fe-seccion"><h2>{elegido ? `${grupo === "columnas" ? "Columna: " : ""}${elegido.etiqueta}` : seleccion.length ? `${seleccion.length} campos seleccionados` : "Campo seleccionado"}</h2>
          {elegido ? <>
            <div className="fe-grid2" key={unico}>
              <Medida etiqueta="Desde la izquierda (mm)" valor={cajaElegida.x} onCambio={(v) => cambiar(moverElementos(diseno, [unico], v - cajaElegida.x, 0))} />
              <Medida etiqueta="Desde arriba (mm)" valor={cajaElegida.y} onCambio={(v) => cambiar(moverElementos(diseno, [unico], 0, v - cajaElegida.y))} />
              <Medida etiqueta="Ancho (mm)" valor={cajaElegida.w} onCambio={(v) => cambiar(redimensionar(diseno, unico, v - cajaElegida.w, 0))} />
              {grupo === "campos" && <Medida etiqueta="Alto (mm)" valor={cajaElegida.h} onCambio={(v) => cambiar(redimensionar(diseno, unico, 0, v - cajaElegida.h))} />}
              <Medida etiqueta="Tamaño de letra" valor={elegido.pt} min={4} max={40} onCambio={(v) => propiedad({ pt: Math.min(40, Math.max(4, v)) })} />
              <label>Alineación<select value={elegido.alinear} onChange={(e) => propiedad({ alinear: e.target.value })}>
                <option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option></select></label>
            </div>
            <label className="fe-check"><input type="checkbox" checked={elegido.negritas} onChange={(e) => propiedad({ negritas: e.target.checked })} /> Negritas</label>
          </> : <p>{seleccion.length ? "Arrástralos juntos o muévelos con las flechas." : "Haz clic en un campo para arrastrarlo o estirarlo desde la esquina. Las flechas lo mueven medio milímetro. Con Ctrl + clic eliges varios."}</p>}
        </section>

        <section className="fe-seccion"><h2>Tabla de productos</h2>
          <div className="fe-grid3" key={tipo}>
            <Medida etiqueta="Renglones" paso={1} min={1} max={60} valor={diseno.filas.length} onCambio={(v) => cambiar(cambiarRenglones(diseno, { total: v }))} />
            <Medida etiqueta="Inicia en (mm)" valor={bloque.y} onCambio={(v) => cambiar(cambiarRenglones(diseno, { y: v }))} />
            <Medida etiqueta="Alto total (mm)" valor={bloque.h} onCambio={(v) => cambiar(cambiarRenglones(diseno, { alto: v }))} />
          </div>
          <p>Al cambiar estos datos todos los renglones quedan del mismo alto. Si un documento lleva más productos, continúa en otra hoja.</p>
        </section>

        <section className="fe-seccion"><h2>Datos que se imprimen</h2>
          <div className="fe-lista">{["campos", "columnas"].flatMap((g) => Object.entries(diseno[g]).map(([k, c]) => <label className="fe-check" key={`${g}:${k}`}>
            <input type="checkbox" checked={!c.oculto} onChange={(e) => {
              cambiar(cambiarElemento(diseno, `${g}:${k}`, { oculto: !e.target.checked }));
              setSeleccion(e.target.checked ? [`${g}:${k}`] : seleccion.filter((id) => id !== `${g}:${k}`));
            }} /> {g === "columnas" ? `Columna ${c.etiqueta.toLowerCase()}` : c.etiqueta}</label>))}</div>
        </section>

        <Folio key={`folio-${tipo}`} tipo={tipo} folio={formato?.folioSiguiente} onError={setError} onCambio={(folioSiguiente) => actualizarFormato({ folioSiguiente })} />
        <CalibrarImpresora key={`calibrar-${tipo}`} tipo={tipo} />
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={restablecer}><RotateCcw size={14} /> Volver al acomodo original</button>
      </aside>
    </div>}
  </div>;
}
