import { Link, Navigate, useParams } from "react-router-dom";
import { getUser, hasPermission } from "../../auth/services/authService";
import Markdown from "../components/Markdown";
import { temas } from "../manual";
import "../ayuda.css";

export default function AyudaTemaPage() {
  const { slug } = useParams();
  const tema = temas.find((item) => item.slug === slug);

  if (!tema) return <Navigate to="/ayuda" replace />;

  const user = getUser();
  const puedeAbrir = tema.ruta && (!tema.permisos.length || tema.permisos.some((p) => hasPermission(user, p)));

  return (
    <article key={slug} className="ayuda ayuda-articulo">
      <nav className="ayuda-migas" aria-label="Ubicación">
        <Link to="/ayuda">Ayuda</Link>
        <span aria-hidden="true">/</span>
        <span>{tema.capitulo}</span>
      </nav>
      <header className="ayuda-articulo-titulo">
        <h1 className="page-title">{tema.titulo}</h1>
        {puedeAbrir && <Link to={tema.ruta} className="btn btn-primary">Abrir pantalla</Link>}
      </header>
      <Markdown texto={tema.cuerpo} />
    </article>
  );
}
