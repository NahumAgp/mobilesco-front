import { useState } from "react";
import { Link } from "react-router-dom";
import TareaArea from "../components/TareaArea.jsx";
import useTrabajoArea from "../hooks/useTrabajoArea";
import { agruparOperaciones, claveOperacion, estaAtrasada, nombreArea, numero } from "../utils/trabajoArea";
import "./ordenesProduccion.css";
import "./trabajoArea.css";

export default function TableroAreaPage() {
  const { tareas, resumen, error, cargando, cargar } = useTrabajoArea();
  const [seleccion, setSeleccion] = useState("");
  const abiertas = tareas.filter((tarea) => tarea.estado !== "TERMINADA");
  const operaciones = agruparOperaciones(tareas);
  const variasAreas = new Set(tareas.map((tarea) => tarea.area)).size > 1;
  const listas = abiertas.filter((tarea) => Number(tarea.cantidadDisponible) > 0
    && (!seleccion || claveOperacion(tarea) === seleccion));
  const indicadores = [
    ["Piezas listas para trabajar", operaciones.reduce((total, grupo) => total + grupo.listas, 0)],
    ["Registradas hoy", resumen.piezasHoy],
    ["Registradas esta semana", resumen.piezasSemana],
    ["Órdenes atrasadas", new Set(abiertas.filter(estaAtrasada).map((tarea) => tarea.ordenId)).size],
  ];

  return (
    <div className="op-page">
      <header className="op-header">
        <div>
          <h1>{nombreArea(resumen.area || "Producción")}</h1>
          <p>{new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link className="btn btn-outline-primary" to="/ordenes-produccion/avances">Ver todas las tareas</Link>
      </header>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {cargando ? <p role="status">Cargando tablero…</p> : <>
        <dl className="tablero-area-indicadores">{indicadores.map(([etiqueta, valor]) => (
          <div key={etiqueta}><dt>{etiqueta}</dt><dd>{numero(valor)}</dd></div>
        ))}</dl>
        <div className="tablero-area-columnas">
          <section aria-labelledby="tablero-area-listas">
            <h2 id="tablero-area-listas">Listo para trabajar</h2>
            {listas.length
              ? <div className="tareas-area">{listas.slice(0, 8).map((tarea) => (
                <TareaArea key={tarea.operacionId} tarea={tarea} mostrarArea={variasAreas} onRegistrado={cargar} />
              ))}</div>
              : <div className="op-card op-empty">{seleccion ? "Esta operación no tiene piezas listas." : "No hay piezas listas por ahora. Te avisaremos cuando llegue trabajo."}</div>}
          </section>
          <aside>
            <section aria-labelledby="tablero-area-operaciones">
              <h2 id="tablero-area-operaciones">Operaciones</h2>
              <div className="op-card tablero-area-operaciones">
                {operaciones.map((grupo) => (
                  <button type="button" key={grupo.clave} aria-pressed={seleccion === grupo.clave}
                    onClick={() => setSeleccion((actual) => actual === grupo.clave ? "" : grupo.clave)}>
                    <span><strong>{grupo.operacion}</strong><small>{grupo.listas > 0 ? `${numero(grupo.listas)} ${grupo.listas === 1 ? "lista" : "listas"}` : "Sin piezas listas"}</small></span>
                    <span className="tarea-area-barra"><span style={{ width: `${Math.min(100, 100 * grupo.completadas / Math.max(1, grupo.planeadas))}%` }} /></span>
                    <small>{numero(grupo.completadas)} de {numero(grupo.planeadas)} piezas{variasAreas ? ` · ${grupo.area}` : ""}</small>
                  </button>
                ))}
                {!operaciones.length && <p className="op-empty">Sin órdenes liberadas.</p>}
              </div>
            </section>
            <section aria-labelledby="tablero-area-recientes">
              <h2 id="tablero-area-recientes">Últimos avances</h2>
              <ul className="op-card tablero-area-recientes">
                {resumen.recientes.map((avance) => (
                  <li key={avance.id}>
                    <span><strong>{avance.operacion}: {numero(avance.cantidad)} {Number(avance.cantidad) === 1 ? "pieza" : "piezas"}</strong><small>{avance.ordenFolio} · {avance.producto}</small></span>
                    <time>{new Date(avance.fecha).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                  </li>
                ))}
                {!resumen.recientes.length && <li>Aún no hay avances registrados.</li>}
              </ul>
            </section>
          </aside>
        </div>
      </>}
    </div>
  );
}
