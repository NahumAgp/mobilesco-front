import React, { useCallback, useEffect, useState } from "react";

import CatalogPagination from "../../../components/ui/CatalogPagination.jsx";
import EnlaceInvitacion from "../../auth/components/EnlaceInvitacion.jsx";
import { cancelInvitation, createInvitation, getInvitations, renewInvitation } from "../../auth/services/authService";

const TAMANO_PAGINA = 10;
const FORM_INICIAL = {
  nombre: "", apellidoPaterno: "", apellidoMaterno: "", telefono: "", email: "", puesto: "", rol: ""
};
const CAMPOS = [
  ["nombre", "Nombre", "Nombre(s)", "text"],
  ["apellidoPaterno", "Apellido paterno", "Apellido paterno", "text"],
  ["apellidoMaterno", "Apellido materno", "Opcional", "text"],
  ["telefono", "Teléfono", "10 dígitos", "tel"],
  ["email", "Correo", "correo@empresa.com", "email"],
  ["puesto", "Puesto", "Ej. Jefe de Almacén", "text"]
];
const ESTADOS = {
  PENDING: ["Pendiente", "text-bg-warning"],
  EXPIRED: ["Vencida", "text-bg-secondary"],
  USED: ["Aceptada", "text-bg-success"]
};

function formatearFecha(valor) {
  return valor ? new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(new Date(valor)) : "";
}

function detalleVigencia(invitacion) {
  if (invitacion.estado === "USED") return `Entró el ${formatearFecha(invitacion.usedAt)}`;
  return `${invitacion.estado === "EXPIRED" ? "Venció" : "Vence"} el ${formatearFecha(invitacion.expiresAt)}`;
}

export default function InvitacionesPanel({ roles, onSuccess, onError }) {
  const [form, setForm] = useState(FORM_INICIAL);
  const [ocupado, setOcupado] = useState(false);
  const [reciente, setReciente] = useState(null);
  const [porCancelar, setPorCancelar] = useState(null);
  const [pagina, setPagina] = useState(0);
  const [lista, setLista] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [errorLista, setErrorLista] = useState("");

  const cargar = useCallback(async (numero) => {
    try {
      const respuesta = await getInvitations({ page: numero, size: TAMANO_PAGINA });
      // Al cancelar la última de la página final, esa página deja de existir.
      if (numero > 0 && respuesta.content.length === 0) {
        setPagina(numero - 1);
        return;
      }
      setLista(respuesta);
      setErrorLista("");
    } catch (err) {
      setErrorLista(err.message || "No se pudieron cargar las invitaciones.");
    }
  }, []);

  useEffect(() => { cargar(pagina); }, [cargar, pagina]);

  const ejecutar = async (accion, mensaje, mensajeError) => {
    setOcupado(true);
    try {
      const resultado = await accion();
      setReciente(resultado || null);
      setPorCancelar(null);
      onSuccess(mensaje);
      await cargar(pagina);
      return true;
    } catch (err) {
      onError(err, mensajeError);
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const crear = async (event) => {
    event.preventDefault();
    if (await ejecutar(() => createInvitation(form), "Invitación creada.", "No se pudo crear la invitación.")) {
      setForm(FORM_INICIAL);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-xl-9">
        <form onSubmit={crear} className="d-grid gap-3">
          <div className="row g-3">
            {CAMPOS.map(([name, label, placeholder, type]) => (
              <div className="col-12 col-md-6" key={name}>
                <label className="form-label" htmlFor={`invitacion-${name}`}>{label}</label>
                <input
                  id={`invitacion-${name}`}
                  type={type}
                  className="form-control"
                  value={form[name]}
                  onChange={(event) => setForm((prev) => ({ ...prev, [name]: event.target.value }))}
                  placeholder={placeholder}
                  required={name !== "apellidoMaterno"}
                />
              </div>
            ))}
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="invitacion-rol">Rol</label>
              <select
                id="invitacion-rol"
                className="form-select"
                value={form.rol}
                onChange={(event) => setForm((prev) => ({ ...prev, rol: event.target.value }))}
                required
              >
                <option value="">Selecciona un rol</option>
                {roles.filter((rol) => rol !== "ADMIN" && rol !== "EMPLOYEE").map((rol) => (
                  <option key={rol} value={rol}>{rol}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="d-flex justify-content-end">
            <button type="submit" className="btn btn-success px-4" disabled={ocupado}>
              {ocupado ? "Procesando..." : "Enviar invitación"}
            </button>
          </div>
        </form>

        {reciente && <div className="mt-4"><EnlaceInvitacion key={reciente.token} invitacion={reciente} /></div>}

        <h3 className="h6 fw-bold mt-4 mb-2">Invitaciones enviadas</h3>
        {errorLista && <div className="alert alert-danger py-2">{errorLista}</div>}
        {!errorLista && lista.content.length === 0 && <p className="text-muted">Todavía no hay invitaciones.</p>}
        {lista.content.length > 0 && (
          <div className="table-responsive">
            <table className="table align-middle">
              <thead>
                <tr><th>Persona</th><th>Rol</th><th>Estado</th><th className="text-end">Acciones</th></tr>
              </thead>
              <tbody>
                {lista.content.map((item) => {
                  const [texto, clase] = ESTADOS[item.estado] || [item.estado, "text-bg-light"];
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="fw-semibold">{[item.nombre, item.apellidoPaterno].filter(Boolean).join(" ")}</div>
                        <div className="small text-muted text-break">{item.email}</div>
                      </td>
                      <td>{item.rol}</td>
                      <td>
                        <span className={`badge ${clase}`}>{texto}</span>
                        <div className="small text-muted">{detalleVigencia(item)}</div>
                      </td>
                      <td className="text-end">
                        {item.estado !== "USED" && porCancelar !== item.id && (
                          <div className="d-flex flex-wrap justify-content-end gap-2">
                            <button type="button" className="btn btn-sm btn-outline-success" disabled={ocupado}
                              onClick={() => ejecutar(() => renewInvitation(item.id), "Invitación renovada.", "No se pudo renovar la invitación.")}>
                              {item.estado === "EXPIRED" ? "Renovar" : "Reenviar"}
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-danger" disabled={ocupado}
                              onClick={() => setPorCancelar(item.id)}>
                              Cancelar
                            </button>
                          </div>
                        )}
                        {porCancelar === item.id && (
                          <div className="d-flex flex-wrap justify-content-end align-items-center gap-2">
                            <span className="small">El enlace dejará de funcionar.</span>
                            <button type="button" className="btn btn-sm btn-danger" disabled={ocupado}
                              onClick={() => ejecutar(() => cancelInvitation(item.id), "Invitación cancelada.", "No se pudo cancelar la invitación.")}>
                              Sí, cancelar
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPorCancelar(null)}>
                              Conservar
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {lista.totalPages > 1 && (
          <CatalogPagination
            currentPage={pagina}
            totalPages={lista.totalPages}
            totalElements={lista.totalElements}
            pageSize={TAMANO_PAGINA}
            currentCount={lista.content.length}
            itemLabel="invitaciones"
            ariaLabel="Paginación de invitaciones"
            onPageChange={setPagina}
            className="mt-3"
          />
        )}
      </div>
    </div>
  );
}
