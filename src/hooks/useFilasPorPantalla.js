import { useEffect, useRef, useState } from "react";

/*
 * Calcula cuántos registros caben en la pantalla para paginar sin dejar huecos ni forzar scroll.
 *
 * filas = (alto de la ventana − espacio ocupado por encabezado, filtros, encabezado de tabla y
 * paginación) / alto de una fila, limitado entre `minimo` y `maximo`.
 *
 * Al cambiar el tamaño de la ventana se recalcula y se llama `onCambio(nuevo, anterior)`,
 * para que la pantalla ajuste la página y se sigan viendo los mismos registros.
 */
export function calcularFilas({ altoVentana, reservado = 360, altoFila = 54, minimo = 5, maximo = 50 }) {
  const filas = Math.floor((altoVentana - reservado) / altoFila);
  return Math.max(minimo, Math.min(maximo, Number.isFinite(filas) ? filas : minimo));
}

/** Página equivalente al cambiar el tamaño, para conservar el primer registro visible. */
export function paginaEquivalente(pagina, anterior, nuevo) {
  return Math.max(0, Math.floor((pagina * anterior) / nuevo));
}

const altoVentana = () => (typeof window === "undefined" ? 800 : window.innerHeight);

export default function useFilasPorPantalla({ reservado, altoFila, minimo, maximo, onCambio } = {}) {
  const config = { reservado, altoFila, minimo, maximo };
  const [filas, setFilas] = useState(() => calcularFilas({ altoVentana: altoVentana(), ...limpiar(config) }));
  const filasRef = useRef(filas);
  const onCambioRef = useRef(onCambio);
  const configRef = useRef(config);

  useEffect(() => {
    onCambioRef.current = onCambio;
    configRef.current = { reservado, altoFila, minimo, maximo };
  });

  useEffect(() => {
    let temporizador;
    const recalcular = () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => {
        const nuevo = calcularFilas({ altoVentana: altoVentana(), ...limpiar(configRef.current) });
        const anterior = filasRef.current;
        if (nuevo === anterior) return;
        filasRef.current = nuevo;
        setFilas(nuevo);
        onCambioRef.current?.(nuevo, anterior);
      }, 200);
    };
    window.addEventListener("resize", recalcular);
    return () => { clearTimeout(temporizador); window.removeEventListener("resize", recalcular); };
  }, []);

  return filas;
}

function limpiar(objeto) {
  return Object.fromEntries(Object.entries(objeto).filter(([, v]) => v !== undefined));
}
