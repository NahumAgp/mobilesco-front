import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarOrdenesProduccion } from "../../ordenes-produccion/services/ordenesProduccion";

const surtidos = (orden) => orden.insumos.filter((insumo) => Number(insumo.pendiente) <= 0).length;

export default function OrdenesPorSurtir() {
  const [ordenes, setOrdenes] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all(["LIBERADA", "EN_PROCESO"].map((estado) => listarOrdenesProduccion({ estado, size: 50 })))
      .then((paginas) => setOrdenes(paginas.flatMap((pagina) => pagina.content || []).filter((orden) => surtidos(orden) < orden.insumos.length)))
      .catch((err) => setError(err.message || "No se pudieron cargar las órdenes por surtir."));
  }, []);

  return (
    <section className="almacen-surtir" aria-labelledby="almacen-surtir-titulo">
      <h2 className="almacen-modulos-title" id="almacen-surtir-titulo">Producción por surtir</h2>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {ordenes?.length === 0 && <p>No hay órdenes esperando material.</p>}
      {ordenes?.length > 0 && <ul>{ordenes.map((orden) => (
        <li key={orden.id}>
          <span><strong>{orden.folio}</strong><small>{orden.clienteNombre || "Sin cliente"}</small></span>
          <span>{surtidos(orden)} de {orden.insumos.length} insumos surtidos{orden.tieneFaltantes && <small>Falta existencia</small>}</span>
          <Link className="btn btn-primary" to={`/ordenes-produccion/${orden.id}`} aria-label={`Surtir ${orden.folio}`}>Surtir</Link>
        </li>
      ))}</ul>}
    </section>
  );
}
