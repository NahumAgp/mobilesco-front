import { useEffect, useId, useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, Search, X } from "lucide-react";
import { atajosFecha, fechaCortaFiltro as corta, mesCortoFiltro as mesCorto } from "./filtrosFechas.js";
import "./filtros-barra.css";

/*
 * Barra de filtros al estilo ClickUp: buscador + botones de filtro que abren un menú.
 * Un filtro activo se resalta, muestra su valor y se quita con la ×.
 */

export function FiltrosBarra({ children, resultados, onLimpiar, hayFiltros }) {
  return <div className="fb-barra" role="search">
    <div className="fb-controles">{children}</div>
    <div className="fb-extremo">
      {hayFiltros && onLimpiar && <button type="button" className="fb-limpiar" onClick={onLimpiar}>Limpiar filtros</button>}
      {resultados != null && <span className="fb-resultados">{resultados}</span>}
    </div>
  </div>;
}

export function FiltroBusqueda({ value, onChange, placeholder = "Buscar", etiqueta = "Buscar" }) {
  return <label className="fb-busqueda">
    <Search size={16} aria-hidden="true" />
    <input aria-label={etiqueta} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    {value && <button type="button" aria-label="Borrar búsqueda" onClick={() => onChange("")}><X size={14} /></button>}
  </label>;
}

/** Menú desplegable anclado a un botón; se cierra con clic fuera o Escape. */
function useMenu() {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);
  return { abierto, setAbierto, ref };
}

function BotonFiltro({ icono: Icono, etiqueta, valorTexto, activo, abierto, onAbrir, onQuitar, menuId }) {
  return <div className={`fb-chip${activo ? " is-activo" : ""}${abierto ? " is-abierto" : ""}`}>
    <button type="button" className="fb-chip-main" aria-haspopup="true" aria-expanded={abierto} aria-controls={menuId} onClick={onAbrir}>
      {Icono && <Icono size={15} aria-hidden="true" />}
      <span className="fb-chip-label">{etiqueta}{activo && ":"}</span>
      {activo && <strong className="fb-chip-valor">{valorTexto}</strong>}
      {!activo && <ChevronDown size={14} aria-hidden="true" />}
    </button>
    {activo && <button type="button" className="fb-chip-quitar" aria-label={`Quitar filtro ${etiqueta}`} onClick={onQuitar}><X size={13} /></button>}
  </div>;
}

/**
 * Filtro de una opción. opciones: [{ value, label, color? }].
 * `vacio` es el valor que significa "sin filtro" (por defecto ""). Con más de 8 opciones
 * el menú muestra un buscador.
 */
export function FiltroOpciones({ etiqueta, icono, value, opciones, onChange, vacio = "" }) {
  const { abierto, setAbierto, ref } = useMenu();
  const [busqueda, setBusqueda] = useState("");
  const menuId = useId();
  const actual = value == null ? "" : String(value);
  const activo = actual !== "" && actual !== String(vacio);
  const elegida = opciones.find((o) => String(o.value) === actual);
  const termino = busqueda.trim().toLowerCase();
  const visibles = termino ? opciones.filter((o) => String(o.label).toLowerCase().includes(termino)) : opciones;
  const abrir = () => { setBusqueda(""); setAbierto((v) => !v); };
  return <div className="fb-filtro" ref={ref}>
    <BotonFiltro icono={icono} etiqueta={etiqueta} valorTexto={elegida?.label ?? actual} activo={activo} abierto={abierto}
      menuId={menuId} onAbrir={abrir} onQuitar={() => onChange(vacio)} />
    {abierto && <div className="fb-menu" id={menuId} role="listbox" aria-label={etiqueta}>
      {opciones.length > 8 && <input className="fb-menu-buscar" autoFocus aria-label={`Buscar en ${etiqueta}`} placeholder="Buscar…"
        value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />}
      <div className="fb-menu-opciones">
        {visibles.map((o) => {
          const elegido = String(o.value) === actual;
          return <button key={o.value} type="button" role="option" aria-selected={elegido}
            className={`fb-opcion${elegido ? " is-elegida" : ""}`}
            onClick={() => { onChange(elegido ? vacio : o.value); setAbierto(false); }}>
            {o.color && <span className="fb-punto" style={{ background: o.color }} />}
            <span>{o.label}</span>
            {elegido && <Check size={15} aria-hidden="true" />}
          </button>;
        })}
        {!visibles.length && <p className="fb-menu-vacio">Sin coincidencias</p>}
      </div>
    </div>}
  </div>;
}

/** Filtro de encendido/apagado (por ejemplo "Mostrar inactivos"). */
export function FiltroInterruptor({ etiqueta, icono: Icono, activo, onChange }) {
  return <button type="button" aria-pressed={Boolean(activo)} className={`fb-chip fb-toggle${activo ? " is-activo" : ""}`} onClick={() => onChange(!activo)}>
    <span className="fb-chip-main">
      {Icono && <Icono size={15} aria-hidden="true" />}
      <span className="fb-chip-label">{etiqueta}</span>
      {activo && <Check size={14} aria-hidden="true" />}
    </span>
  </button>;
}

/** Filtro de una sola fecha. */
export function FiltroFecha({ etiqueta, value, onChange }) {
  const { abierto, setAbierto, ref } = useMenu();
  const menuId = useId();
  return <div className="fb-filtro" ref={ref}>
    <BotonFiltro icono={CalendarDays} etiqueta={etiqueta} valorTexto={corta(value)} activo={Boolean(value)} abierto={abierto}
      menuId={menuId} onAbrir={() => setAbierto((v) => !v)} onQuitar={() => onChange("")} />
    {abierto && <div className="fb-menu fb-menu-fechas" id={menuId} role="dialog" aria-label={etiqueta}>
      <div className="fb-rango fb-rango-uno"><label>{etiqueta}<input type="date" value={value || ""} onChange={(e) => { onChange(e.target.value); setAbierto(false); }} /></label></div>
    </div>}
  </div>;
}

/** Filtro de rango de fechas con atajos. Con tipo="month" filtra por meses (sin atajos). */
export function FiltroFechas({ etiqueta, desde, hasta, onChange, tipo = "date" }) {
  const { abierto, setAbierto, ref } = useMenu();
  const menuId = useId();
  const porMes = tipo === "month";
  const atajos = porMes ? [] : atajosFecha();
  const atajo = atajos.find((a) => a.desde === desde && a.hasta === hasta);
  const fmt = porMes ? mesCorto : corta;
  const texto = atajo ? atajo.label : desde && hasta ? `${fmt(desde)} – ${fmt(hasta)}` : desde ? `desde ${fmt(desde)}` : `hasta ${fmt(hasta)}`;
  return <div className="fb-filtro" ref={ref}>
    <BotonFiltro icono={CalendarDays} etiqueta={etiqueta} valorTexto={texto} activo={Boolean(desde || hasta)} abierto={abierto}
      menuId={menuId} onAbrir={() => setAbierto((v) => !v)} onQuitar={() => onChange({ desde: "", hasta: "" })} />
    {abierto && <div className="fb-menu fb-menu-fechas" id={menuId} role="dialog" aria-label={etiqueta}>
      {!porMes && <div className="fb-atajos">{atajos.map((a) => <button key={a.id} type="button" className={atajo?.id === a.id ? "is-elegida" : ""}
        onClick={() => { onChange({ desde: a.desde, hasta: a.hasta }); setAbierto(false); }}>{a.label}</button>)}</div>}
      <div className="fb-rango">
        <label>Desde<input type={tipo} value={desde || ""} max={hasta || undefined} onChange={(e) => onChange({ desde: e.target.value, hasta })} /></label>
        <label>Hasta<input type={tipo} value={hasta || ""} min={desde || undefined} onChange={(e) => onChange({ desde, hasta: e.target.value })} /></label>
      </div>
    </div>}
  </div>;
}
