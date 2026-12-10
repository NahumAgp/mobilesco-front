import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import BarraProgresoQa from "../components/BarraProgresoQa";
import CasoQa from "../components/CasoQa";
import { ESTADOS_QA } from "../estadosQa";
import { obtenerModuloQa, registrarResultado, urlArchivoQa } from "../services/qaService";
import "./QaPage.css";

const FILTROS = [
  ["todos", "Todos"],
  ["pendiente", "Pendientes"],
  ["fallido", "Fallidos"],
  ["bloqueado", "Bloqueados"],
  ["aprobado", "Aprobados"]
];

export default function QaModuloPage() {
  const { moduloId } = useParams();
  const [vista, setVista] = useState(null);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState("todos");

  useEffect(() => {
    let activo = true;
    obtenerModuloQa(moduloId)
      .then((datos) => { if (activo) { setError(""); setVista(datos); } })
      .catch((e) => { if (activo) setError(e.message || "No se pudo cargar el módulo de QA."); });
    return () => { activo = false; };
  }, [moduloId]);

  const onRegistrar = async (casoId, estado, notas) => {
    const { resultado } = await registrarResultado(casoId, estado, notas);
    setVista((actual) => {
      const resultados = { ...actual.resultados, [casoId]: resultado };
      const resumen = { total: 0, aprobado: 0, fallido: 0, bloqueado: 0, pendiente: 0 };
      actual.modulo.secciones.flatMap((s) => s.casos).forEach((c) => {
        resumen.total += 1;
        resumen[resultados[c.id]?.estado || "pendiente"] += 1;
      });
      return { ...actual, resultados, resumen };
    });
  };

  const secciones = useMemo(() => {
    if (!vista) return [];
    return vista.modulo.secciones
      .map((s) => ({
        ...s,
        casos: s.casos.filter((c) => filtro === "todos" || (vista.resultados[c.id]?.estado || "pendiente") === filtro)
      }))
      .filter((s) => s.casos.length > 0);
  }, [vista, filtro]);

  if (error) {
    return (
      <div className="container-xxl py-4 qa-page">
        <Link to="/qa" className="btn btn-link text-success px-0 mb-2"><i className="bi bi-arrow-left me-2"></i>Volver a QA</Link>
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }
  if (!vista) return <div className="container-xxl py-4 text-muted">Cargando casos…</div>;

  const { modulo, resultados, resumen } = vista;

  return (
    <div className="container-xxl py-4 qa-page">
      <Link to="/qa" className="btn btn-link text-success px-0 mb-2 text-decoration-none">
        <i className="bi bi-arrow-left me-2"></i>Volver a QA
      </Link>

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
        <div className="d-flex align-items-center gap-3">
          <span className="qa-modulo-icono"><i className={`bi ${modulo.icono || "bi-ui-checks"}`}></i></span>
          <div>
            <h1 className="h3 mb-1">{modulo.nombre}</h1>
            <p className="text-muted mb-0">{modulo.descripcion}</p>
          </div>
        </div>
        {modulo.ruta && (
          <a href={modulo.ruta} target="_blank" rel="noreferrer" className="btn btn-outline-success">
            <i className="bi bi-box-arrow-up-right me-2"></i>Abrir el módulo en otra pestaña
          </a>
        )}
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <BarraProgresoQa resumen={resumen} grande />
        </div>
      </div>

      {modulo.datosPrueba?.length > 0 && (
        <div className="alert alert-light border mb-3 qa-datos-prueba">
          <div className="fw-semibold mb-1"><i className="bi bi-key me-2"></i>Datos para probar</div>
          <ul className="mb-0">{modulo.datosPrueba.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      )}

      {modulo.archivos?.length > 0 && (
        <div className="alert alert-light border mb-3 qa-archivos">
          <div className="fw-semibold mb-1"><i className="bi bi-paperclip me-2"></i>Archivos de prueba</div>
          <ul className="mb-0">
            {modulo.archivos.map((a) => (
              <li key={a.nombre}>
                <a href={urlArchivoQa(a.nombre)} download={a.nombre}>{a.nombre}</a>
                {a.descripcion && <span className="text-muted"> — {a.descripcion}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="qa-filtros mb-3" role="tablist" aria-label="Filtrar casos por estado">
        {FILTROS.map(([clave, etiqueta]) => (
          <button
            key={clave}
            type="button"
            role="tab"
            aria-selected={filtro === clave}
            className={`btn btn-sm ${filtro === clave ? "btn-success" : "btn-outline-secondary"}`}
            onClick={() => setFiltro(clave)}
          >
            {clave !== "todos" && <i className={`bi ${ESTADOS_QA[clave].icono} me-1`}></i>}
            {etiqueta}
            <span className="ms-1 opacity-75">{clave === "todos" ? resumen.total : resumen[clave]}</span>
          </button>
        ))}
      </div>

      {secciones.length === 0 && <div className="text-muted py-4 text-center">No hay casos con ese estado.</div>}

      {secciones.map((seccion) => (
        <section key={seccion.id} className="mb-4">
          <h2 className="h6 text-uppercase text-muted fw-bold mb-2">{seccion.nombre}</h2>
          <div className="d-grid gap-2">
            {seccion.casos.map((caso) => (
              <CasoQa key={caso.id} caso={caso} resultado={resultados[caso.id]} onRegistrar={onRegistrar} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
