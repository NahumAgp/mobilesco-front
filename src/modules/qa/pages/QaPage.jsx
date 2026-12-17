import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import BarraProgresoQa from "../components/BarraProgresoQa";
import { formatearFechaQa } from "../estadosQa";
import { descargarResultadosCsv, iniciarRonda, listarRondas, obtenerEstadoQa } from "../services/qaService";
import "./QaPage.css";

function sumar(modulos = []) {
  return modulos.reduce((acc, { resumen }) => {
    for (const clave of Object.keys(acc)) acc[clave] += resumen?.[clave] || 0;
    return acc;
  }, { total: 0, aprobado: 0, fallido: 0, bloqueado: 0, pendiente: 0 });
}

export default function QaPage() {
  const [estado, setEstado] = useState(null);
  const [rondas, setRondas] = useState([]);
  const [verRondas, setVerRondas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    try {
      setError("");
      const [estadoQa, historial] = await Promise.all([obtenerEstadoQa(), listarRondas()]);
      setEstado(estadoQa);
      setRondas(historial);
    } catch (e) {
      setError(e.message || "No se pudo cargar QA. Verifica que el servicio de QA del laboratorio esté activo.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const nuevaRonda = async () => {
    const nombre = window.prompt(
      "Nombre de la nueva ronda de pruebas (ej. «Versión 2026-12-10»).\nLa ronda actual se archiva con sus resultados y todos los casos vuelven a Pendiente.",
      ""
    );
    if (nombre === null) return;
    try {
      await iniciarRonda(nombre);
      setAviso("Ronda nueva iniciada. Los resultados anteriores quedaron archivados.");
      await cargar();
    } catch (e) {
      setError(e.message || "No se pudo iniciar la ronda.");
    }
  };

  const exportar = async () => {
    try {
      await descargarResultadosCsv();
    } catch (e) {
      setError(e.message);
    }
  };

  const total = sumar(estado?.modulos);

  return (
    <div className="container-xxl py-4 qa-page">
      <div className="qa-lab-cinta" role="note">
        <i className="bi bi-beaker me-2" aria-hidden="true"></i>
        Apartado exclusivo del laboratorio de pruebas. No existe en producción.
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">QA · Pruebas del sistema</h1>
          <p className="text-muted mb-0">
            Sigue los pasos de cada caso en el ERP y marca el resultado. Un caso aprobado queda con palomita verde.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-success" onClick={exportar} disabled={!estado}>
            <i className="bi bi-download me-2"></i>Exportar CSV
          </button>
          {estado?.usuario?.admin && (
            <Link to="/laboratorio" className="btn btn-outline-secondary">
              <i className="bi bi-database-gear me-2"></i>Laboratorio
            </Link>
          )}
          {estado?.usuario?.coordinador && (
            <button type="button" className="btn btn-outline-secondary" onClick={nuevaRonda}>
              <i className="bi bi-arrow-repeat me-2"></i>Nueva ronda
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {aviso && <div className="alert alert-success">{aviso}</div>}
      {cargando && <div className="text-muted">Cargando pruebas…</div>}

      {estado && (
        <>
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between gap-3 mb-3">
                <div>
                  <div className="text-uppercase small text-muted fw-semibold">Ronda actual</div>
                  <div className="h5 mb-0">{estado.ronda.nombre}</div>
                  <div className="small text-muted">
                    Iniciada {formatearFechaQa(estado.ronda.iniciada)} · {estado.ronda.por}
                  </div>
                </div>
                <div className="qa-contadores">
                  <span className="qa-contador qa-estado-aprobado"><i className="bi bi-check-circle-fill"></i>{total.aprobado} aprobados</span>
                  <span className="qa-contador qa-estado-fallido"><i className="bi bi-x-circle-fill"></i>{total.fallido} fallidos</span>
                  <span className="qa-contador qa-estado-bloqueado"><i className="bi bi-slash-circle-fill"></i>{total.bloqueado} bloqueados</span>
                  <span className="qa-contador qa-estado-pendiente"><i className="bi bi-circle"></i>{total.pendiente} pendientes</span>
                </div>
              </div>
              <BarraProgresoQa resumen={total} grande />
            </div>
          </div>

          <div className="row g-3">
            {estado.modulos.map((modulo) => (
              <div className="col-12 col-md-6 col-xl-4" key={modulo.id}>
                <Link to={`/qa/${modulo.id}`} className="card h-100 border-0 shadow-sm qa-modulo-card text-reset text-decoration-none">
                  <div className="card-body">
                    <div className="d-flex align-items-center gap-3 mb-2">
                      <span className="qa-modulo-icono"><i className={`bi ${modulo.icono || "bi-ui-checks"}`}></i></span>
                      <div>
                        <div className="fw-semibold">{modulo.nombre}</div>
                        <div className="small text-muted">{modulo.resumen.total} casos</div>
                      </div>
                      {modulo.resumen.total > 0 && modulo.resumen.aprobado === modulo.resumen.total && (
                        <i className="bi bi-patch-check-fill ms-auto qa-modulo-listo" title="Módulo aprobado completo"></i>
                      )}
                    </div>
                    <p className="small text-muted mb-3">{modulo.descripcion}</p>
                    <BarraProgresoQa resumen={modulo.resumen} />
                    {modulo.resumen.fallido > 0 && (
                      <div className="small qa-texto-fallido mt-2">
                        <i className="bi bi-exclamation-triangle me-1"></i>{modulo.resumen.fallido} con falla por revisar
                      </div>
                    )}
                  </div>
                </Link>
              </div>
            ))}
          </div>

          {rondas.length > 1 && (
            <div className="mt-4">
              <button type="button" className="btn btn-link text-success px-0" onClick={() => setVerRondas((v) => !v)}>
                <i className={`bi ${verRondas ? "bi-chevron-up" : "bi-chevron-down"} me-1`}></i>
                Rondas anteriores ({rondas.length - 1})
              </button>
              {verRondas && (
                <div className="table-responsive">
                  <table className="table table-sm align-middle">
                    <thead>
                      <tr><th>Ronda</th><th>Inició</th><th>Cerró</th><th>Aprobados</th><th>Fallidos</th><th>Bloqueados</th><th>Pendientes</th></tr>
                    </thead>
                    <tbody>
                      {rondas.slice(1).map((r) => (
                        <tr key={r.id}>
                          <td>{r.nombre}</td>
                          <td>{formatearFechaQa(r.iniciada)}</td>
                          <td>{formatearFechaQa(r.cerrada)}</td>
                          <td>{r.resumen.aprobado}</td>
                          <td>{r.resumen.fallido}</td>
                          <td>{r.resumen.bloqueado}</td>
                          <td>{r.resumen.pendiente}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
