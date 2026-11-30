import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import "./estado-selector.css";

/*
 * Etiqueta de estado con color (estilo ClickUp). Al hacer clic abre un menú con los estados
 * disponibles. El menú usa posición fija para no quedar recortado dentro de tablas con scroll.
 * opciones: [{ value, label, color }]
 */
export default function EstadoSelector({ value, opciones, onChange, disabled = false, etiqueta = "Estado", tamano = "md" }) {
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState(null);
  const botonRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const actual = opciones.find((o) => o.value === value) || { value, label: value, color: "#9aa5a1" };

  useLayoutEffect(() => {
    if (!abierto || !botonRef.current) return;
    const r = botonRef.current.getBoundingClientRect();
    const alto = opciones.length * 36 + 12;
    const arriba = r.bottom + alto + 8 > window.innerHeight && r.top > alto;
    setPosicion({ left: Math.min(r.left, window.innerWidth - 220), top: arriba ? r.top - alto - 4 : r.bottom + 4 });
  }, [abierto, opciones.length]);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrar = () => setAbierto(false);
    const fuera = (e) => { if (!menuRef.current?.contains(e.target) && !botonRef.current?.contains(e.target)) cerrar(); };
    const tecla = (e) => { if (e.key === "Escape") { cerrar(); botonRef.current?.focus(); } };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", cerrar, true);
    window.addEventListener("resize", cerrar);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", cerrar, true);
      window.removeEventListener("resize", cerrar);
    };
  }, [abierto]);

  const estilo = { "--estado-color": actual.color };
  if (disabled) {
    return <span className={`estado-tag estado-tag-${tamano}`} style={estilo}><span className="estado-punto" />{actual.label}</span>;
  }

  return <>
    <button ref={botonRef} type="button" className={`estado-tag estado-tag-${tamano} is-editable${abierto ? " is-abierto" : ""}`} style={estilo}
      aria-label={`${etiqueta}: ${actual.label}`} aria-haspopup="listbox" aria-expanded={abierto} aria-controls={menuId}
      onClick={(e) => { e.stopPropagation(); setAbierto((v) => !v); }}>
      <span className="estado-punto" />{actual.label}<ChevronDown size={14} aria-hidden="true" />
    </button>
    {abierto && <div ref={menuRef} id={menuId} className="estado-menu" role="listbox" aria-label={etiqueta}
      style={posicion ? { top: posicion.top, left: posicion.left } : { visibility: "hidden" }} onClick={(e) => e.stopPropagation()}>
      {opciones.map((o) => {
        const elegido = o.value === value;
        return <button key={o.value} type="button" role="option" aria-selected={elegido} className={`estado-opcion${elegido ? " is-elegida" : ""}`}
          onClick={() => { setAbierto(false); if (!elegido) onChange(o.value); }}>
          <span className="estado-punto" style={{ "--estado-color": o.color }} />
          <span>{o.label}</span>
          {elegido && <Check size={15} aria-hidden="true" />}
        </button>;
      })}
    </div>}
  </>;
}
