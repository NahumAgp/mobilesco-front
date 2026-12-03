import { Link } from "react-router-dom";
import PageHeader from "../../../components/Sistema/PageHeader";
import Markdown from "../components/Markdown";
import { capitulos } from "../manual";
import "../ayuda.css";

export default function ManualPage() {
  return (
    <div className="ayuda ayuda-articulo ayuda-manual">
      <nav className="ayuda-migas" aria-label="Ubicación"><Link to="/ayuda">Ayuda</Link></nav>
      <PageHeader
        title="Manual del ERP Mobilesco"
        actions={(
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <i className="bi bi-printer me-2" aria-hidden="true"></i>Imprimir o guardar en PDF
          </button>
        )}
      />
      <nav aria-label="Contenido">
        <ol className="ayuda-contenido">
          {capitulos.map((capitulo) => <li key={capitulo.slug}><a href={`#${capitulo.slug}`}>{capitulo.titulo}</a></li>)}
        </ol>
      </nav>
      {capitulos.map((capitulo) => (
        <section key={capitulo.slug} id={capitulo.slug} className="ayuda-manual-capitulo">
          <h2>{capitulo.titulo}</h2>
          <p>{capitulo.descripcion}</p>
          {capitulo.temas.map((tema) => (
            <section key={tema.slug}>
              <h3>{tema.titulo}</h3>
              <Markdown texto={tema.cuerpo} nivel={4} />
            </section>
          ))}
        </section>
      ))}
    </div>
  );
}
