import { useState } from "react";

import { ESTADOS_QA, PRIORIDADES_QA, TIPOS_QA, formatearFechaQa } from "../estadosQa";

export default function CasoQa({ caso, resultado, onRegistrar }) {
  const estado = resultado?.estado || "pendiente";
  const info = ESTADOS_QA[estado];
  const [abierto, setAbierto] = useState(false);
  const [modoNotas, setModoNotas] = useState(null); // "fallido" | "bloqueado"
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const registrar = async (nuevoEstado, textoNotas = "") => {
    setGuardando(true);
    setError("");
    try {
      await onRegistrar(caso.id, nuevoEstado, textoNotas);
      setModoNotas(null);
      setNotas("");
      if (nuevoEstado === "aprobado") setAbierto(false);
    } catch (e) {
      setError(e.message || "No se pudo guardar el resultado.");
    } finally {
      setGuardando(false);
    }
  };

  const pedirNotas = (tipo) => {
    setModoNotas(tipo);
    setNotas(resultado?.estado === tipo ? resultado.notas || "" : "");
    setAbierto(true);
  };

  return (
    <article className={`qa-caso ${info.clase}`} id={caso.id}>
      <header className="qa-caso-encabezado">
        <button
          type="button"
          className="qa-caso-toggle"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
        >
          <i className={`bi ${info.icono} qa-caso-icono`} title={info.etiqueta} aria-label={info.etiqueta}></i>
          <span className="qa-caso-id">{caso.id}</span>
          <span className="qa-caso-titulo">{caso.titulo}</span>
          <i className={`bi ${abierto ? "bi-chevron-up" : "bi-chevron-down"} ms-auto text-muted`}></i>
        </button>
        <div className="qa-caso-etiquetas">
          {caso.prioridad && <span className={`badge qa-prioridad-${caso.prioridad}`}>{PRIORIDADES_QA[caso.prioridad] || caso.prioridad}</span>}
          {caso.tipo && <span className="badge text-bg-light border">{TIPOS_QA[caso.tipo] || caso.tipo}</span>}
          {resultado?.estado && resultado.estado !== "pendiente" && (
            <span className="small text-muted">
              {info.etiqueta} por {resultado.nombrePor || resultado.por} · {formatearFechaQa(resultado.fecha)}
            </span>
          )}
        </div>
      </header>

      {abierto && (
        <div className="qa-caso-cuerpo">
          {caso.usuario && (
            <div className="qa-caso-usuario"><i className="bi bi-person-badge me-2"></i>Entra como: <strong>{caso.usuario}</strong></div>
          )}
          {caso.nota && <div className="alert alert-warning py-2 small mb-3"><i className="bi bi-info-circle me-2"></i>{caso.nota}</div>}

          {caso.precondiciones?.length > 0 && (
            <div className="mb-3">
              <div className="qa-caso-subtitulo">Antes de empezar</div>
              <ul className="mb-0">{caso.precondiciones.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          )}

          <div className="row g-3">
            <div className="col-12 col-lg-7">
              <div className="qa-caso-subtitulo">Pasos</div>
              <ol className="qa-caso-pasos">{caso.pasos.map((p) => <li key={p}>{p}</li>)}</ol>
            </div>
            <div className="col-12 col-lg-5">
              <div className="qa-caso-subtitulo">Resultado esperado</div>
              <ul className="qa-caso-esperado">{caso.esperado.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          </div>

          {resultado?.notas && !modoNotas && (
            <div className={`qa-caso-notas ${info.clase}`}>
              <div className="qa-caso-subtitulo mb-1">Notas del probador</div>
              <div className="qa-caso-notas-texto">{resultado.notas}</div>
            </div>
          )}

          {modoNotas ? (
            <div className="qa-caso-formulario">
              <label className="form-label fw-semibold" htmlFor={`notas-${caso.id}`}>
                {modoNotas === "fallido" ? "¿Qué falló? Describe lo que pasó y lo que esperabas" : "¿Qué te impide probarlo?"}
              </label>
              <textarea
                id={`notas-${caso.id}`}
                className="form-control mb-2"
                rows={3}
                maxLength={2000}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder={modoNotas === "fallido" ? "Ej. En el paso 3 apareció «Error del servidor» en lugar del mensaje de éxito." : "Ej. Falta un dato previo / el caso anterior falló."}
                autoFocus
              />
              <div className="d-flex gap-2 justify-content-end">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setModoNotas(null)} disabled={guardando}>Cancelar</button>
                <button
                  type="button"
                  className={`btn btn-sm ${modoNotas === "fallido" ? "btn-danger" : "btn-warning"}`}
                  onClick={() => registrar(modoNotas, notas)}
                  disabled={guardando || !notas.trim()}
                >
                  Guardar como {ESTADOS_QA[modoNotas].etiqueta.toLowerCase()}
                </button>
              </div>
            </div>
          ) : (
            <div className="qa-caso-acciones">
              <button type="button" className="btn btn-success" onClick={() => registrar("aprobado")} disabled={guardando || estado === "aprobado"}>
                <i className="bi bi-check-lg me-1"></i>Aprobar
              </button>
              <button type="button" className="btn btn-outline-danger" onClick={() => pedirNotas("fallido")} disabled={guardando}>
                <i className="bi bi-x-lg me-1"></i>Falló
              </button>
              <button type="button" className="btn btn-outline-warning" onClick={() => pedirNotas("bloqueado")} disabled={guardando}>
                <i className="bi bi-slash-circle me-1"></i>Bloqueado
              </button>
              {estado !== "pendiente" && (
                <button type="button" className="btn btn-link text-muted ms-auto" onClick={() => registrar("pendiente")} disabled={guardando}>
                  <i className="bi bi-arrow-counterclockwise me-1"></i>Regresar a pendiente
                </button>
              )}
            </div>
          )}
          {error && <div className="alert alert-danger py-2 small mt-2 mb-0">{error}</div>}

          {resultado?.historial?.length > 1 && (
            <details className="qa-caso-historial">
              <summary>Historial ({resultado.historial.length})</summary>
              <ul className="mb-0">
                {[...resultado.historial].reverse().map((h) => (
                  <li key={`${h.fecha}-${h.estado}`}>
                    <strong>{ESTADOS_QA[h.estado]?.etiqueta || h.estado}</strong> · {h.por} · {formatearFechaQa(h.fecha)}
                    {h.notas && <div className="text-muted">{h.notas}</div>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </article>
  );
}
