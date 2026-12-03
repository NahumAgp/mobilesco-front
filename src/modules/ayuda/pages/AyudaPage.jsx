import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../../components/Sistema/PageHeader";
import { getUser, hasPermission } from "../../auth/services/authService";
import { buscarTemas, capitulos } from "../manual";
import "../ayuda.css";

function ListaTemas({ temas, mostrarCapitulo = false }) {
  return (
    <ul className="ayuda-temas">
      {temas.map((tema) => (
        <li key={tema.slug}>
          <Link to={`/ayuda/${tema.slug}`}>
            <i className={`bi ${tema.icono}`} aria-hidden="true"></i>
            <span>{tema.titulo}{mostrarCapitulo && <small>{tema.capitulo}</small>}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AyudaPage() {
  const [busqueda, setBusqueda] = useState("");
  const user = getUser();
  const visibles = capitulos
    .map((capitulo) => ({
      ...capitulo,
      temas: capitulo.temas.filter(({ permisos }) => !permisos.length || permisos.some((p) => hasPermission(user, p)))
    }))
    .filter((capitulo) => capitulo.temas.length);
  const resultados = busqueda.trim()
    ? buscarTemas(visibles.flatMap((capitulo) => capitulo.temas), busqueda)
    : null;

  return (
    <div className="ayuda">
      <PageHeader
        title="Ayuda"
        subtitle="Instrucciones de las pantallas que usas."
        actions={<Link to="/ayuda/manual" className="btn btn-outline-primary"><i className="bi bi-book me-2" aria-hidden="true"></i>Manual completo</Link>}
      />

      <div className="ayuda-buscador">
        <i className="bi bi-search" aria-hidden="true"></i>
        <input
          type="search"
          className="form-control"
          aria-label="Buscar en la ayuda"
          placeholder="Buscar, por ejemplo: recibir una compra"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>

      {resultados && (
        <section className="ayuda-capitulo" aria-live="polite">
          <h2>{resultados.length ? "Resultados" : "Sin resultados"}</h2>
          {resultados.length
            ? <ListaTemas temas={resultados} mostrarCapitulo />
            : <p>Prueba con menos palabras o con el nombre de la pantalla.</p>}
        </section>
      )}

      {!resultados && (
        <div className="ayuda-capitulos">
          {visibles.map((capitulo) => (
            <section key={capitulo.slug} className="ayuda-capitulo">
              <h2>{capitulo.titulo}</h2>
              <ListaTemas temas={capitulo.temas} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
