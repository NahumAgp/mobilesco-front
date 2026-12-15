import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import PageHeader from "../../../../components/Sistema/PageHeader.jsx";
import { FiltroBusqueda, FiltrosBarra } from "../../../../components/ui/FiltrosBarra.jsx";
import { getUser, hasPermission } from "../../../auth/services/authService.js";
import AcomodoEditor from "../components/AcomodoEditor.jsx";
import { guardarAcomodo, obtenerAcomodo, obtenerAlmacenes, obtenerInsumosUbicados } from "../services/almacenes.js";
import { aAcomodo, armarZonas } from "../utils/acomodo.js";
import { coincide, construirMapa, describirLugar, stockBajo } from "../utils/mapaAlmacen.js";
import "./MapaAlmacenPage.css";

const MAX_LISTA = 60;
const cantidad = (valor) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(valor || 0);
const insumosTexto = (n) => `${n} ${n === 1 ? "insumo" : "insumos"}`;

function Casilla({ celda, encontrados, filtrando, elegida, onElegir }) {
  const total = celda.insumos.length;
  const clases = ["mapa-casilla"];
  if (!total) clases.push("is-vacia");
  if (filtrando) clases.push(encontrados ? "is-encontrada" : "is-atenuada");
  if (elegida) clases.push("is-elegida");
  const contenido = `${describirLugar(celda)}: ${total ? insumosTexto(total) : "vacía"}`;
  return (
    <button
      type="button"
      className={clases.join(" ")}
      aria-pressed={elegida}
      aria-label={filtrando && encontrados ? `${contenido}, coinciden ${encontrados}` : contenido}
      title={contenido}
      onClick={() => onElegir(celda)}
    >
      <strong>{celda.etiqueta}</strong>
      {total > 0 && <span>{filtrando && encontrados ? `${encontrados} de ${total}` : total}</span>}
    </button>
  );
}

export default function MapaAlmacenPage() {
  const usuario = getUser();
  const puedeEditar = hasPermission(usuario, "VIEW_INVENTORY") && hasPermission(usuario, "ACTION_INVENTORY_EDIT");
  const puedeAcomodar = hasPermission(usuario, "ACTION_WAREHOUSES_MANAGE");
  const [params, setParams] = useSearchParams();
  const [almacenes, setAlmacenes] = useState(null);
  const [datos, setDatos] = useState({ almacenId: null, insumos: [], acomodo: [] });
  const [acomodando, setAcomodando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorAcomodo, setErrorAcomodo] = useState("");
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [soloBajo, setSoloBajo] = useState(false);
  const [claveElegida, setClaveElegida] = useState(null);
  const detalleRef = useRef(null);

  useEffect(() => {
    let activa = true;
    obtenerAlmacenes({ soloActivos: true })
      .then((lista) => { if (activa) setAlmacenes(lista || []); })
      .catch((e) => { if (activa) setError(e.message || "No se pudieron cargar los almacenes"); });
    return () => { activa = false; };
  }, []);

  // Sin almacén en la dirección se abre el que tiene más insumos.
  const pedido = Number(params.get("almacenId"));
  const almacen = almacenes?.find((a) => a.id === pedido)
    || [...(almacenes || [])].sort((a, b) => b.insumosActivos - a.insumosActivos)[0];
  const almacenId = almacen?.id;

  useEffect(() => {
    if (!almacenId) return undefined;
    let activa = true;
    Promise.all([obtenerInsumosUbicados(almacenId), obtenerAcomodo(almacenId)])
      .then(([insumos, acomodo]) => {
        if (!activa) return;
        setDatos({ almacenId, insumos: insumos || [], acomodo: acomodo || [] });
        setError("");
      })
      .catch((e) => { if (activa) setError(e.message || "No se pudo cargar el mapa"); });
    return () => { activa = false; };
  }, [almacenId]);

  const listo = Boolean(almacenId) && datos.almacenId === almacenId;
  const mapa = useMemo(() => construirMapa(listo ? datos.insumos : []), [listo, datos]);
  const celdas = useMemo(
    () => [...mapa.anaqueles.flatMap((a) => a.filas.flatMap((f) => f.celdas)), mapa.sinUbicar],
    [mapa]
  );
  const filtrando = Boolean(busqueda.trim()) || soloBajo;
  const encontrados = useMemo(() => {
    const porClave = new Map();
    if (!filtrando) return porClave;
    celdas.forEach((celda) => {
      const lista = celda.insumos.filter((insumo) => coincide(insumo, busqueda, soloBajo));
      if (lista.length) porClave.set(celda.clave, lista);
    });
    return porClave;
  }, [celdas, filtrando, busqueda, soloBajo]);

  const elegida = celdas.find((celda) => celda.clave === claveElegida);
  const resultados = [...encontrados.values()].flat();
  let enPanel = resultados;
  if (elegida) enPanel = filtrando ? encontrados.get(elegida.clave) || [] : elegida.insumos;
  let titulo = filtrando ? "Encontrados" : "Contenido";
  if (elegida) titulo = describirLugar(elegida);

  const cambiarAlmacen = (id) => {
    setParams({ almacenId: String(id) }, { replace: true });
    setClaveElegida(null);
  };
  const abrirAcomodo = () => {
    setBusqueda("");
    setSoloBajo(false);
    setClaveElegida(null);
    setErrorAcomodo("");
    setAcomodando(true);
  };
  const guardar = async (zonasNuevas) => {
    setGuardando(true);
    setErrorAcomodo("");
    try {
      const acomodo = await guardarAcomodo(almacenId, aAcomodo(zonasNuevas));
      setDatos((actuales) => ({ ...actuales, acomodo: acomodo || [] }));
      setAcomodando(false);
    } catch (e) {
      setErrorAcomodo(e.message || "No se pudo guardar el acomodo");
    } finally {
      setGuardando(false);
    }
  };
  const elegir = (celda) => {
    const quitar = celda.clave === claveElegida;
    setClaveElegida(quitar ? null : celda.clave);
    // En pantallas angostas el detalle queda debajo del mapa.
    if (!quitar && window.matchMedia?.("(max-width: 991px)").matches) {
      requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  };
  const casilla = (celda) => (
    <Casilla
      key={celda.clave}
      celda={celda}
      encontrados={encontrados.get(celda.clave)?.length || 0}
      filtrando={filtrando}
      elegida={celda.clave === claveElegida}
      onElegir={elegir}
    />
  );
  // Al buscar solo quedan los anaqueles con coincidencias, para no tener que recorrer todo el mapa.
  const tieneEncontrados = (anaquel) => anaquel.filas.some((f) => f.celdas.some((c) => encontrados.has(c.clave)));
  const visibles = new Map((filtrando ? mapa.anaqueles.filter(tieneEncontrados) : mapa.anaqueles).map((a) => [a.codigo, a]));
  const zonas = armarZonas(datos.acomodo, mapa.anaqueles.map((a) => a.codigo))
    .map((zona) => ({ ...zona, anaqueles: zona.anaqueles.map((codigo) => visibles.get(codigo)).filter(Boolean) }))
    .filter((zona) => zona.anaqueles.length > 0);
  const hayParedes = datos.acomodo.some((a) => a.zona);
  const verSinUbicar = filtrando ? encontrados.has(mapa.sinUbicar.clave) : mapa.sinUbicar.insumos.length > 0;
  const resumen = filtrando
    ? `${insumosTexto(resultados.length)} en ${encontrados.size} ${encontrados.size === 1 ? "casilla" : "casillas"}`
    : insumosTexto(mapa.total);

  return (
    <>
      <PageHeader
        title="Mapa del almacén"
        subtitle="Dónde está cada insumo, por anaquel, fila y columna."
        actions={!acomodando && (
          <>
            {puedeAcomodar && listo && mapa.anaqueles.length > 0 && (
              <button type="button" className="btn btn-outline-secondary" onClick={abrirAcomodo}>Acomodar anaqueles</button>
            )}
            <Link className="btn btn-outline-secondary" to="/insumos/almacenes">Ver almacenes</Link>
          </>
        )}
      />

      <div className="mapa-almacenes" role="group" aria-label="Almacén">
        {(almacenes || []).map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.id === almacenId}
            className={a.id === almacenId ? "is-activo" : ""}
            disabled={acomodando && a.id !== almacenId}
            onClick={() => cambiarAlmacen(a.id)}
          >
            {a.nombre} <span>{a.insumosActivos}</span>
          </button>
        ))}
      </div>

      {acomodando && (
        <AcomodoEditor
          acomodo={datos.acomodo}
          anaqueles={mapa.anaqueles}
          guardando={guardando}
          error={errorAcomodo}
          onGuardar={guardar}
          onCancelar={() => setAcomodando(false)}
        />
      )}

      {!acomodando && <FiltrosBarra
        resultados={listo ? resumen : null}
        hayFiltros={filtrando}
        onLimpiar={() => { setBusqueda(""); setSoloBajo(false); }}
      >
        <FiltroBusqueda
          etiqueta="Buscar insumo en el mapa"
          placeholder="Buscar insumo o código"
          value={busqueda}
          onChange={(valor) => { setBusqueda(valor); setClaveElegida(null); }}
        />
        <button
          type="button"
          className={`mapa-bajo${soloBajo ? " is-activo" : ""}`}
          aria-pressed={soloBajo}
          onClick={() => { setSoloBajo(!soloBajo); setClaveElegida(null); }}
        >
          Solo stock bajo
        </button>
      </FiltrosBarra>}

      {error && <div className="alert alert-danger mt-3">{error}</div>}
      {!error && !listo && (
        <p className="text-muted mt-3">{almacenes?.length === 0 ? "No hay almacenes activos." : "Cargando mapa..."}</p>
      )}

      {listo && !error && !acomodando && (
        <div className="mapa-contenido">
          <section className="mapa-plano" aria-label={`Mapa de ${almacen.nombre}`}>
            {zonas.map((zona) => (
              <div key={zona.nombre || "sin-acomodar"} className="mapa-zona">
                {hayParedes && <h2 className="mapa-zona-titulo">{zona.nombre || "Sin acomodar"}</h2>}
                <div className="mapa-anaqueles">
                  {zona.anaqueles.map((anaquel) => {
                    const nombre = describirLugar({ anaquel: anaquel.codigo });
                    return (
                      <section key={anaquel.codigo} className="mapa-anaquel" style={{ "--ancho": Math.min(anaquel.ancho, 6) }} aria-label={nombre}>
                        <h3>{nombre} <span>{anaquel.total}</span></h3>
                        {anaquel.filas.map((fila) => (
                          <div key={fila.fila || "sin-fila"} className="mapa-fila">{fila.celdas.map(casilla)}</div>
                        ))}
                      </section>
                    );
                  })}
                </div>
              </div>
            ))}
            {filtrando && encontrados.size === 0 && <p className="mapa-aviso">Ningún insumo coincide con la búsqueda.</p>}
            {!filtrando && mapa.anaqueles.length === 0 && (
              <p className="mapa-aviso">
                {mapa.total
                  ? "Ningún insumo de este almacén tiene ubicación todavía. Captura ubicación, fila y columna al editar el insumo y aparecerá aquí."
                  : "Este almacén no tiene insumos activos."}
              </p>
            )}
            {verSinUbicar && <div className="mapa-sin-ubicar">{casilla(mapa.sinUbicar)}</div>}
          </section>

          <aside className="mapa-detalle" ref={detalleRef} aria-label="Detalle de la casilla">
            <h2>{titulo}</h2>
            {!elegida && !filtrando && (
              <p className="text-muted mb-0">Elige una casilla para ver lo que guarda, o busca un insumo para encontrar su lugar.</p>
            )}
            {(elegida || filtrando) && enPanel.length === 0 && (
              <p className="text-muted mb-0">{elegida && !elegida.insumos.length ? "Casilla vacía." : "Sin coincidencias."}</p>
            )}
            <ul>
              {enPanel.slice(0, MAX_LISTA).map((insumo) => (
                <li key={insumo.id}>
                  <div>
                    {puedeEditar ? <Link to={`/insumos/${insumo.id}`}>{insumo.nombre}</Link> : <strong>{insumo.nombre}</strong>}
                    <small>{insumo.codigo}{!elegida && ` · ${describirLugar(insumo.lugar)}`}</small>
                  </div>
                  <div className="mapa-existencia">
                    <span>{cantidad(insumo.disponible)} {insumo.unidad}</span>
                    {stockBajo(insumo) && <em>Stock bajo</em>}
                  </div>
                </li>
              ))}
            </ul>
            {enPanel.length > MAX_LISTA && (
              <p className="text-muted small mb-0">Se muestran {MAX_LISTA} de {enPanel.length}. Usa la búsqueda para acotar.</p>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
