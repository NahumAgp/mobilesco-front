import { Link } from "react-router-dom";
import { urlImagen } from "../manual";

// Sólo cubre el Markdown que usa el manual: ###, listas, tablas, notas, imágenes, negritas, código y enlaces.
function enLinea(texto) {
  return texto.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(#[^)]+\))/).map((parte, i) => {
    if (parte.startsWith("**")) return <strong key={i}>{parte.slice(2, -2)}</strong>;
    if (parte.startsWith("`")) return <code key={i}>{parte.slice(1, -1)}</code>;
    const enlace = parte.match(/^\[([^\]]+)\]\(#([^)]+)\)$/);
    return enlace ? <Link key={i} to={`/ayuda/${enlace[2]}`}>{enlace[1]}</Link> : parte;
  });
}

const celdas = (linea) => linea.replace(/^\||\|$/g, "").split("|").map((celda) => celda.trim());

function Bloque({ texto, nivel }) {
  const lineas = texto.split("\n");
  const Titulo = `h${nivel}`;
  const imagen = texto.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (imagen) {
    return (
      <figure>
        <img src={urlImagen(imagen[2])} alt={imagen[1]} />
        <figcaption>{imagen[1]}</figcaption>
      </figure>
    );
  }
  if (texto.startsWith("### ")) return <Titulo>{enLinea(texto.slice(4))}</Titulo>;
  if (texto.startsWith("> ")) return <p className="ayuda-nota">{enLinea(texto.slice(2))}</p>;
  if (texto.startsWith("- ")) {
    return <ul>{lineas.map((linea) => <li key={linea}>{enLinea(linea.slice(2))}</li>)}</ul>;
  }
  if (/^\d+\. /.test(texto)) {
    return <ol>{lineas.map((linea) => <li key={linea}>{enLinea(linea.replace(/^\d+\. /, ""))}</li>)}</ol>;
  }
  if (texto.startsWith("|")) {
    const [cabecera, , ...filas] = lineas;
    return (
      <div className="table-responsive">
        <table className="table ayuda-tabla">
          <thead><tr>{celdas(cabecera).map((celda) => <th key={celda} scope="col">{celda}</th>)}</tr></thead>
          <tbody>
            {filas.map((fila) => (
              <tr key={fila}>{celdas(fila).map((celda, i) => <td key={i}>{enLinea(celda)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return <p>{enLinea(lineas.join(" "))}</p>;
}

export default function Markdown({ texto, nivel = 2 }) {
  return texto.split(/\n{2,}/).map((bloque, i) => <Bloque key={i} texto={bloque.trim()} nivel={nivel} />);
}
