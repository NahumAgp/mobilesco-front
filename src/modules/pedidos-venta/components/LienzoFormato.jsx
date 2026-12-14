import { useLayoutEffect, useRef, useState } from "react";
import { CARTA } from "../utils/formatosMembretados.js";
import { cajaElemento, idsVisibles, moverElementos, partirId, redimensionar } from "../utils/disenoFormatos.js";

const PX_MM = 96 / 25.4;
const ANCHO_PX = CARTA.ancho * PX_MM;
const ALTO_PX = CARTA.alto * PX_MM;
const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * Hoja a escala con los campos encima. Se arrastran, se estiran desde la esquina y se mueven
 * con las flechas; Ctrl o Mayús + clic selecciona varios.
 */
export default function LienzoFormato({ diseno, fondo, datos, opacidad, zoom, seleccion, onSeleccion, onInicio, onCambio }) {
  const caja = useRef(null);
  const gesto = useRef(null);
  const [ancho, setAncho] = useState(700);
  useLayoutEffect(() => {
    const medir = () => setAncho(caja.current?.clientWidth || 700);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(caja.current);
    return () => observador.disconnect();
  }, []);
  const escala = Math.max(0.3, (ancho / ANCHO_PX) * (zoom / 100));

  const empezar = (e, id, modo) => {
    if (e.button) return;
    e.stopPropagation();
    const varios = e.ctrlKey || e.metaKey || e.shiftKey;
    let ids = seleccion;
    if (modo === "mover") {
      if (varios) ids = seleccion.includes(id) ? seleccion.filter((s) => s !== id) : [...seleccion, id];
      else if (!seleccion.includes(id)) ids = [id];
      onSeleccion(ids);
      if (!ids.includes(id)) return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    gesto.current = { x: e.clientX, y: e.clientY, ids, id, modo, origen: diseno, movido: false };
  };
  const seguir = (e) => {
    const g = gesto.current;
    if (!g) return;
    const dx = (e.clientX - g.x) / (PX_MM * escala);
    const dy = (e.clientY - g.y) / (PX_MM * escala);
    if (!g.movido) {
      // Un clic con pulso tembloroso no debe mover el campo.
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 3) return;
      g.movido = true;
      onInicio();
    }
    onCambio(g.modo === "mover" ? moverElementos(g.origen, g.ids, dx, dy) : redimensionar(g.origen, g.id, dx, dy));
  };
  const soltar = () => { gesto.current = null; };

  const teclas = (e, id) => {
    const flecha = FLECHAS[e.key];
    if (!flecha) return;
    e.preventDefault();
    const ids = seleccion.includes(id) ? seleccion : [id];
    if (ids !== seleccion) onSeleccion(ids);
    const paso = e.shiftKey ? 5 : 0.5;
    onInicio();
    onCambio(moverElementos(diseno, ids, flecha[0] * paso, flecha[1] * paso));
  };

  return <div className="fe-lienzo" ref={caja}>
    <div style={{ width: ANCHO_PX * escala, height: ALTO_PX * escala }}>
      <div className="fe-hoja" style={{ width: ANCHO_PX, height: ALTO_PX, transform: `scale(${escala})` }} onPointerDown={() => onSeleccion([])}>
        <div className="fe-capa" style={{ opacity: opacidad / 100 }} dangerouslySetInnerHTML={{ __html: fondo }} />
        <div className="fe-capa fe-datos" dangerouslySetInnerHTML={{ __html: datos }} />
        {idsVisibles(diseno).map((id) => {
          const [grupo, clave] = partirId(id);
          const c = cajaElemento(diseno, id);
          const activo = seleccion.includes(id);
          const { etiqueta } = diseno[grupo][clave];
          const nombre = grupo === "columnas" ? `Columna ${etiqueta}` : etiqueta;
          return <div key={id} role="button" tabIndex={0} aria-pressed={activo} aria-label={nombre} title={nombre}
            className={`fe-campo${grupo === "columnas" ? " fe-columna" : ""}${activo ? " is-activo" : ""}`}
            style={{ left: `${c.x}mm`, top: `${c.y}mm`, width: `${c.w}mm`, height: `${c.h}mm` }}
            onPointerDown={(e) => empezar(e, id, "mover")} onPointerMove={seguir} onPointerUp={soltar} onPointerCancel={soltar}
            onKeyDown={(e) => teclas(e, id)}>
            {activo && <span className="fe-nombre">{etiqueta}</span>}
            {activo && seleccion.length === 1 && <span className="fe-tirador" aria-hidden="true"
              onPointerDown={(e) => empezar(e, id, "estirar")} onPointerMove={(e) => { e.stopPropagation(); seguir(e); }} onPointerUp={soltar} onPointerCancel={soltar} />}
          </div>;
        })}
      </div>
    </div>
  </div>;
}
