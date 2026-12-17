import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { formatearFechaQa } from "../estadosQa";
import {
  obtenerEstadoLaboratorio,
  obtenerTrabajoLaboratorio,
  pedirAccionLaboratorio
} from "../services/laboratorioService";
import "./QaPage.css";

const ACCIONES_LAB = {
  reiniciar: {
    titulo: "Reiniciar en blanco",
    icono: "bi-eraser",
    descripcion: "Deja la base vacía: solo el esquema, los catálogos iniciales y los usuarios demo. Borra también los archivos subidos.",
    aviso: "Se borrará todo lo capturado en el laboratorio. Antes se guarda una copia automática por si necesitas regresar."
  },
  duplicar: {
    titulo: "Duplicar producción",
    icono: "bi-files",
    descripcion: "Reemplaza el laboratorio con una copia de la base y los archivos de producción de este momento.",
    aviso: "El laboratorio tendrá datos REALES de clientes, precios y empleados, y se entra con los usuarios y contraseñas de producción. Antes se guarda una copia automática del laboratorio."
  },
  guardar: {
    titulo: "Guardar copia",
    icono: "bi-save",
    descripcion: "Guarda la base y los archivos actuales del laboratorio para regresar a este punto después.",
    aviso: ""
  },
  restablecer: {
    titulo: "Restablecer copia",
    icono: "bi-arrow-counterclockwise",
    descripcion: "Regresa el laboratorio a una copia guardada.",
    aviso: "Se reemplaza todo lo que hay ahora en el laboratorio por la copia. Si quieres conservar lo actual, guárdalo antes."
  }
};

const ESTADOS_TRABAJO = {
  en_espera: { etiqueta: "En espera", clase: "qa-estado-pendiente", icono: "bi-hourglass" },
  en_curso: { etiqueta: "En curso", clase: "qa-estado-bloqueado", icono: "bi-arrow-repeat" },
  listo: { etiqueta: "Listo", clase: "qa-estado-aprobado", icono: "bi-check-circle-fill" },
  error: { etiqueta: "Falló", clase: "qa-estado-fallido", icono: "bi-x-circle-fill" },
  interrumpido: { etiqueta: "Interrumpido", clase: "qa-estado-fallido", icono: "bi-slash-circle-fill" }
};

const NOMBRE_COPIA = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;

function formatearTamano(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function describirTrabajo(trabajo) {
  const accion = ACCIONES_LAB[trabajo.accion]?.titulo || trabajo.accion;
  return trabajo.nombre ? `${accion} · ${trabajo.nombre}` : accion;
}

function EstadoTrabajo({ estado }) {
  const info = ESTADOS_TRABAJO[estado] || ESTADOS_TRABAJO.en_espera;
  return (
    <span className={`qa-contador ${info.clase}`}>
      <i className={`bi ${info.icono}`}></i>{info.etiqueta}
    </span>
  );
}

export default function LaboratorioPage() {
  const [estado, setEstado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [confirmando, setConfirmando] = useState(null); // { accion, nombre }
  const [textoConfirmacion, setTextoConfirmacion] = useState("");
  const [nombreCopia, setNombreCopia] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [detalle, setDetalle] = useState(null); // trabajo con bitácora
  const seguido = useRef(null); // id del trabajo cuya bitácora se muestra

  const cargar = useCallback(async () => {
    try {
      const vista = await obtenerEstadoLaboratorio();
      setEstado(vista);
      setError("");
      const id = seguido.current || vista.actual?.id;
      if (id) setDetalle(await obtenerTrabajoLaboratorio(id));
    } catch (e) {
      setError(e.message || "No se pudo consultar el laboratorio.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // Mientras hay una acción en curso se consulta seguido para mostrar el avance.
  const ocupado = Boolean(estado?.actual);
  useEffect(() => {
    const intervalo = setInterval(cargar, ocupado ? 2000 : 10000);
    return () => clearInterval(intervalo);
  }, [cargar, ocupado]);

  // Al empezar una acción nueva se sigue su bitácora.
  useEffect(() => {
    if (estado?.actual) seguido.current = estado.actual.id;
  }, [estado?.actual]);

  const abrirConfirmacion = (accion, nombre = "") => {
    setConfirmando({ accion, nombre });
    setTextoConfirmacion("");
    setError("");
  };

  const confirmar = async () => {
    if (!confirmando) return;
    setEnviando(true);
    try {
      const trabajo = await pedirAccionLaboratorio(confirmando.accion, {
        nombre: confirmando.nombre,
        confirmacion: textoConfirmacion.trim()
      });
      seguido.current = trabajo.id;
      setDetalle(trabajo);
      setConfirmando(null);
      setNombreCopia("");
      await cargar();
    } catch (e) {
      setError(e.message || "No se pudo enviar la acción.");
    } finally {
      setEnviando(false);
    }
  };

  const verBitacora = async (id) => {
    seguido.current = id;
    try {
      setDetalle(await obtenerTrabajoLaboratorio(id));
    } catch (e) {
      setError(e.message);
    }
  };

  const nombreValido = NOMBRE_COPIA.test(nombreCopia.trim());
  const copiaExiste = estado?.copias?.some((c) => c.nombre === nombreCopia.trim());
  const deshabilitado = !estado?.ejecutor?.activo || ocupado || enviando;
  const confirmacionLista = confirmando?.accion !== "duplicar" || textoConfirmacion.trim() === "DUPLICAR";

  return (
    <div className="container-xxl py-4 qa-page">
      <div className="qa-lab-cinta" role="note">
        <i className="bi bi-beaker me-2" aria-hidden="true"></i>
        Apartado exclusivo del laboratorio de pruebas. No existe en producción.
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Laboratorio · Datos de prueba</h1>
          <p className="text-muted mb-0">
            Deja el laboratorio en blanco, cópiale producción o guarda y restablece copias. Solo administradores.
          </p>
        </div>
        <Link to="/qa" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left me-2"></i>Volver a QA
        </Link>
      </div>

      {cargando && <div className="text-muted">Consultando el laboratorio…</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {estado && !estado.ejecutor.activo && (
        <div className="alert alert-warning" role="alert">
          <strong>El ejecutor del laboratorio no está encendido</strong>, así que los botones no pueden hacer nada.
          En el servidor se enciende con <code>sudo systemctl start mobilesco-lab-ejecutor</code>
          {" "}(en una computadora local, con <code>./lab/lab.sh vigilar</code>).
        </div>
      )}

      {estado?.actual && (
        <div className="alert alert-info d-flex align-items-center gap-2" role="status">
          <span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
          <div>
            <strong>{describirTrabajo(estado.actual)}</strong>
            {estado.actual.estado === "en_espera" ? " — en espera del ejecutor…" : " — trabajando…"}
            <div className="small">
              Pedido por {estado.actual.nombrePor || estado.actual.por}. El sistema del laboratorio se apaga mientras tanto;
              al terminar puede pedirte iniciar sesión otra vez.
            </div>
          </div>
        </div>
      )}

      {estado && (
        <>
          <div className="row g-3 mb-4">
            {["reiniciar", "duplicar", "guardar"].map((accion) => {
              const info = ACCIONES_LAB[accion];
              return (
                <div className="col-12 col-lg-4" key={accion}>
                  <div className="card h-100 border-0 shadow-sm">
                    <div className="card-body d-flex flex-column">
                      <div className="d-flex align-items-center gap-3 mb-2">
                        <span className="qa-modulo-icono"><i className={`bi ${info.icono}`}></i></span>
                        <h2 className="h6 mb-0">{info.titulo}</h2>
                      </div>
                      <p className="small text-muted">{info.descripcion}</p>
                      {accion === "guardar" ? (
                        <div className="mt-auto">
                          <label className="form-label small" htmlFor="lab-nombre-copia">Nombre de la copia</label>
                          <div className="input-group">
                            <input
                              id="lab-nombre-copia"
                              className="form-control"
                              placeholder="antes-de-ventas"
                              maxLength={60}
                              value={nombreCopia}
                              onChange={(e) => setNombreCopia(e.target.value.replace(/\s/g, "-"))}
                            />
                            <button
                              type="button"
                              className="btn btn-success"
                              disabled={deshabilitado || !nombreValido}
                              onClick={() => abrirConfirmacion("guardar", nombreCopia.trim())}
                            >
                              Guardar
                            </button>
                          </div>
                          <div className="form-text">Letras, números, punto, guion o guion bajo.</div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={`btn mt-auto ${accion === "duplicar" ? "btn-outline-danger" : "btn-outline-secondary"}`}
                          disabled={deshabilitado}
                          onClick={() => abrirConfirmacion(accion)}
                        >
                          {info.titulo}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {confirmando && (
            <div className={`alert ${confirmando.accion === "duplicar" ? "alert-danger" : "alert-warning"} mb-4`} role="dialog" aria-label="Confirmar acción">
              <h2 className="h6">
                ¿{describirTrabajo(confirmando)}?
              </h2>
              {confirmando.accion === "guardar" && copiaExiste && (
                <p className="mb-2">Ya existe una copia llamada <strong>{confirmando.nombre}</strong>: se reemplazará.</p>
              )}
              {ACCIONES_LAB[confirmando.accion].aviso && <p className="mb-2">{ACCIONES_LAB[confirmando.accion].aviso}</p>}
              {confirmando.accion !== "guardar" && (
                <p className="mb-2 small">Tarda unos minutos y el laboratorio no se puede usar mientras tanto.</p>
              )}
              {confirmando.accion === "duplicar" && (
                <div className="mb-2">
                  <label className="form-label small" htmlFor="lab-confirmacion">Escribe DUPLICAR para confirmar</label>
                  <input
                    id="lab-confirmacion"
                    className="form-control"
                    style={{ maxWidth: 240 }}
                    autoComplete="off"
                    value={textoConfirmacion}
                    onChange={(e) => setTextoConfirmacion(e.target.value)}
                  />
                </div>
              )}
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className={`btn ${confirmando.accion === "duplicar" ? "btn-danger" : "btn-success"}`}
                  disabled={enviando || !confirmacionLista || deshabilitado}
                  onClick={confirmar}
                >
                  {enviando ? "Enviando…" : `Sí, ${ACCIONES_LAB[confirmando.accion].titulo.toLowerCase()}`}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setConfirmando(null)}>
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <h2 className="h6 mb-1">Copias guardadas</h2>
              <p className="small text-muted">
                Las <em>automáticas</em> se guardan solas antes de reiniciar o duplicar; se conservan las últimas 5.
              </p>
              {estado.copias.length === 0 ? (
                <div className="text-muted small">Todavía no hay copias guardadas.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr><th>Copia</th><th>Guardada</th><th>Tamaño</th><th></th></tr>
                    </thead>
                    <tbody>
                      {estado.copias.map((copia) => (
                        <tr key={copia.nombre}>
                          <td>
                            {copia.nombre}
                            {copia.automatica && <span className="badge text-bg-light ms-2">automática</span>}
                          </td>
                          <td>{formatearFechaQa(copia.fecha)}</td>
                          <td>{formatearTamano(copia.bytes)}</td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success"
                              disabled={deshabilitado}
                              onClick={() => abrirConfirmacion("restablecer", copia.nombre)}
                              aria-label={`Restablecer ${copia.nombre}`}
                            >
                              <i className="bi bi-arrow-counterclockwise me-1"></i>Restablecer
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h2 className="h6 mb-3">Acciones recientes</h2>
              {estado.trabajos.length === 0 ? (
                <div className="text-muted small">Todavía no se ha hecho ninguna acción desde esta pantalla.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle">
                    <thead>
                      <tr><th>Acción</th><th>Pidió</th><th>Inició</th><th>Terminó</th><th>Estado</th><th></th></tr>
                    </thead>
                    <tbody>
                      {estado.trabajos.map((t) => (
                        <tr key={t.id} className={detalle?.id === t.id ? "table-active" : ""}>
                          <td>{describirTrabajo(t)}</td>
                          <td>{t.nombrePor || t.por}</td>
                          <td>{formatearFechaQa(t.inicio || t.pedido)}</td>
                          <td>{formatearFechaQa(t.fin)}</td>
                          <td><EstadoTrabajo estado={t.estado} /></td>
                          <td className="text-end">
                            <button type="button" className="btn btn-sm btn-link text-success" onClick={() => verBitacora(t.id)}>
                              Ver detalle
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {detalle && (
                <div className="mt-3">
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                    <strong>{describirTrabajo(detalle)}</strong>
                    <EstadoTrabajo estado={detalle.estado} />
                  </div>
                  <pre className="qa-lab-bitacora" aria-label="Detalle de la acción">
                    {detalle.log || (detalle.estado === "en_espera" ? "Esperando al ejecutor…" : "Sin salida todavía.")}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
