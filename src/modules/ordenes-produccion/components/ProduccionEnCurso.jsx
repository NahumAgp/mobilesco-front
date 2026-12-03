import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarOrdenesProduccion } from "../services/ordenesProduccion";
import { avancePorArea, estaAtrasada, fechaCorta, nombreArea, numero } from "../utils/trabajoArea";
import "./produccionEnCurso.css";

const ESTADOS = [["EN_PROCESO", "En proceso"], ["LIBERADA", "Liberada"], ["BORRADOR", "Borrador"]];
const VISIBLES = 8;

const productos = ({ partidas }) => {
  const [primera, ...resto] = partidas;
  if (!primera) return "Sin productos";
  return `${numero(primera.cantidadPlaneada)} × ${primera.nombre}${resto.length ? ` y ${resto.length} más` : ""}`;
};

/** Órdenes abiertas y su avance. Se vuelve a consultar cada vez que cambia `actualizado`. */
export default function ProduccionEnCurso({ actualizado }) {
  const [grupos, setGrupos] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    Promise.all(ESTADOS.map(([estado]) => listarOrdenesProduccion({ estado, size: 50 })))
      .then((paginas) => { if (vigente) { setGrupos(paginas); setError(""); } })
      .catch((err) => { if (vigente) setError(err.message || "No se pudieron cargar las órdenes de producción."); });
    return () => { vigente = false; };
  }, [actualizado]);

  const ordenes = (grupos || []).flatMap((pagina) => [...(pagina.content || [])]
    .sort((a, b) => (a.fechaCompromiso || "9999").localeCompare(b.fechaCompromiso || "9999")));
  const atrasadas = ordenes.filter(estaAtrasada).length;

  return (
    <section className="tab-card produccion-curso" aria-labelledby="produccion-curso-titulo">
      <header>
        <div>
          <h2 id="produccion-curso-titulo">Producción</h2>
          {grupos && <p>
            {numero(grupos[0].totalElements)} en proceso, {numero(grupos[1].totalElements)} por iniciar, {numero(grupos[2].totalElements)} por liberar
            {atrasadas > 0 && <strong>, {numero(atrasadas)} con atraso</strong>}
          </p>}
        </div>
        <Link to="/ordenes-produccion">Ver todas</Link>
      </header>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {!grupos && !error && <p role="status">Cargando órdenes…</p>}
      {grupos && !ordenes.length && <p>No hay órdenes de producción abiertas.</p>}
      <ul>{ordenes.slice(0, VISIBLES).map((orden) => {
        const avance = Math.min(100, Number(orden.porcentajeFabricacion || 0));
        return (
          <li key={orden.id}>
            <Link to={`/ordenes-produccion/${orden.id}`}>
              <span className="produccion-curso-orden">
                <strong>{orden.folio}</strong>
                <span>{orden.clienteNombre || "Sin cliente"}</span>
                <small>{productos(orden)}</small>
              </span>
              <span className="produccion-curso-avance">
                <span className="produccion-curso-barra"><span style={{ width: `${avance}%` }} /></span>
                <strong>{Math.floor(avance)}%</strong>
                <small>{avancePorArea(orden).map(({ area, porcentaje }) => <span key={area}>{nombreArea(area)} {porcentaje}%</span>)}</small>
              </span>
              <span className="produccion-curso-estado">
                <span className={`es-${orden.estado.toLowerCase()}`}>{ESTADOS.find(([estado]) => estado === orden.estado)?.[1]}</span>
                {orden.fechaCompromiso && <small className={estaAtrasada(orden) ? "es-atrasada" : ""}>Entrega {fechaCorta(orden.fechaCompromiso)}</small>}
              </span>
            </Link>
          </li>
        );
      })}</ul>
    </section>
  );
}
