import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { rhPost, rhPut } from "../services/rh";
import { EmpleadoSelect, EstadoBadge, Fila, Panel, TipoSelect } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { fecha, hoy, moneda, nombreCompleto, numeroONulo } from "../utils/formato";

const contratoVacio = () => ({ tipo: "INDEFINIDO", fechaInicio: hoy(), fechaFin: "", salario: "", periodicidad: "QUINCENAL", notas: "" });
const contratoPayload = (form, empleadoId) => ({
  ...form, empleadoId: Number(empleadoId), fechaFin: form.fechaFin || null, salario: numeroONulo(form.salario),
});

export default function EquipoTab({ rh, empleado, expedientes, puedeVerDirectorio }) {
  const { manage, busy, ejecutar, employees, tipos, employeeId, setEmployeeId } = rh;
  const [search, setSearch] = useState("");
  const filtrados = useMemo(
    () => employees.filter((e) => nombreCompleto(e).toLowerCase().includes(search.toLowerCase())),
    [employees, search],
  );
  return (
    <div className="rh-grid rh-grid-sidebar">
      <Panel titulo="Directorio">
        <input className="rh-search" placeholder="Buscar persona" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="rh-list">
          {filtrados.map((e) => (
            <button className={`rh-person ${String(e.id) === String(employeeId) ? "selected" : ""}`} key={e.id} onClick={() => setEmployeeId(String(e.id))}>
              <span className="rh-avatar">{e.nombre?.[0]}{e.apellidoPaterno?.[0]}</span>
              <span><strong>{nombreCompleto(e)}</strong><small>{expedientes.find((p) => p.empleadoId === e.id)?.puesto || "Sin puesto"}</small></span>
            </button>
          ))}
        </div>
      </Panel>
      <div className="rh-stack">
        {!employeeId ? (
          <section className="rh-panel rh-empty">Selecciona una persona para abrir su expediente laboral.</section>
        ) : (
          <>
            {/* La clave reinicia el formulario cuando llega el expediente de otra persona o se guarda por primera vez. */}
            <Expediente key={`${empleado.profile?.empleadoId ?? "-"}:${empleado.profile?.id ?? "nuevo"}`}
              rh={rh} empleado={empleado} puedeVerDirectorio={puedeVerDirectorio} />
            <Contratos rh={rh} contracts={empleado.contracts} />
            {manage && empleado.contracts.some((c) => c.estado === "BORRADOR") && (
              <CorregirContrato rh={rh} contracts={empleado.contracts} />
            )}
            <Saldos manage={manage} busy={busy} ejecutar={ejecutar} tipos={tipos} employeeId={employeeId}
              balances={empleado.balances} allocations={empleado.allocations} />
          </>
        )}
      </div>
    </div>
  );
}

function Expediente({ rh, empleado, puedeVerDirectorio }) {
  const { manage, busy, ejecutar, employees, employeeId } = rh;
  const [profile, setProfile] = useState(empleado.profile);
  const set = (key) => campo(profile, setProfile, key);
  const guardar = (e) => {
    e.preventDefault();
    ejecutar(() => rhPut(`/empleados/${employeeId}/expediente`, { ...profile, jefeId: profile.jefeId ? Number(profile.jefeId) : null }));
  };
  return (
    <Panel titulo="Expediente laboral" acciones={puedeVerDirectorio && <Link to={`/empleados/${employeeId}`}>Editar datos generales</Link>}>
      <form className="rh-form" onSubmit={guardar}>
        <div className="rh-fields">
          <label>Puesto<input value={profile.puesto || ""} disabled={!manage} onChange={set("puesto")} /></label>
          <label>Fecha de ingreso<input type="date" value={profile.fechaIngreso || ""} disabled={!manage} onChange={set("fechaIngreso")} /></label>
        </div>
        <label>Jefatura
          <EmpleadoSelect employees={employees} excluir={employeeId} placeholder="Sin asignar" value={profile.jefeId || ""}
            disabled={!manage} onChange={(v) => setProfile({ ...profile, jefeId: v })} />
        </label>
        <div className="rh-fields">
          <label>Contacto de emergencia<input value={profile.contactoEmergencia || ""} disabled={!manage} onChange={set("contactoEmergencia")} /></label>
          <label>Teléfono de emergencia<input value={profile.telefonoEmergencia || ""} disabled={!manage} onChange={set("telefonoEmergencia")} /></label>
        </div>
        <label>Notas internas<textarea value={profile.notas || ""} disabled={!manage} onChange={set("notas")} /></label>
        {manage && <button className="rh-primary" disabled={busy}>Guardar expediente</button>}
      </form>
    </Panel>
  );
}

function Contratos({ rh, contracts }) {
  const { manage, busy, ejecutar, employeeId } = rh;
  const [form, setForm] = useState(contratoVacio);
  const set = (key) => campo(form, setForm, key);
  const crear = (e) => {
    e.preventDefault();
    ejecutar(async () => { await rhPost("/contratos", contratoPayload(form, employeeId)); setForm(contratoVacio()); });
  };
  return (
    <Panel titulo="Contratos">
      {contracts.map((c) => (
        <Fila key={c.id} titulo={`${c.tipo} · ${c.periodicidad || "Sin periodicidad"}`}
          detalle={`${fecha(c.fechaInicio)} – ${fecha(c.fechaFin)} · ${moneda(c.salario)}`}>
          <div>
            <EstadoBadge estado={c.estado} />
            {manage && c.estado === "BORRADOR" && (
              <button className="rh-link" disabled={busy} onClick={() => ejecutar(() => rhPost(`/contratos/${c.id}/activar`))}>Activar</button>
            )}
            {manage && c.estado === "ACTIVO" && (
              <button className="rh-link" disabled={busy} onClick={() => ejecutar(() => rhPost(`/contratos/${c.id}/finalizar?fechaFin=${hoy()}`))}>Finalizar hoy</button>
            )}
          </div>
        </Fila>
      ))}
      {manage && (
        <form className="rh-form rh-form-inset" onSubmit={crear}>
          <h3>Nuevo contrato</h3>
          <div className="rh-fields">
            <label>Tipo<input required value={form.tipo} onChange={set("tipo")} /></label>
            <label>Periodicidad<input value={form.periodicidad} onChange={set("periodicidad")} /></label>
          </div>
          <div className="rh-fields">
            <label>Inicio<input type="date" required value={form.fechaInicio} onChange={set("fechaInicio")} /></label>
            <label>Fin<input type="date" value={form.fechaFin} onChange={set("fechaFin")} /></label>
          </div>
          <label>Salario de referencia (MXN)<input type="number" min="0" step="0.01" value={form.salario} onChange={set("salario")} /></label>
          <button className="rh-secondary" disabled={busy}>Guardar borrador</button>
        </form>
      )}
    </Panel>
  );
}

function CorregirContrato({ rh, contracts }) {
  const { busy, ejecutar, employeeId } = rh;
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(null);
  const set = (key) => campo(form, setForm, key);
  const elegir = (id) => {
    const c = contracts.find((item) => String(item.id) === id);
    setEditId(id);
    setForm(c ? { tipo: c.tipo, fechaInicio: c.fechaInicio, fechaFin: c.fechaFin || "", salario: c.salario ?? "", periodicidad: c.periodicidad || "", notas: c.notas || "" } : null);
  };
  const guardar = (e) => {
    e.preventDefault();
    ejecutar(async () => { await rhPut(`/contratos/${editId}`, contratoPayload(form, employeeId)); setEditId(""); setForm(null); });
  };
  return (
    <Panel titulo="Corregir contrato en borrador">
      <form className="rh-form" onSubmit={guardar}>
        <label>Contrato
          <select required value={editId} onChange={(e) => elegir(e.target.value)}>
            <option value="">Selecciona un borrador</option>
            {contracts.filter((c) => c.estado === "BORRADOR").map((c) => (
              <option key={c.id} value={c.id}>#{c.id} · {c.tipo} · {fecha(c.fechaInicio)}</option>
            ))}
          </select>
        </label>
        {form && (
          <>
            <div className="rh-fields">
              <label>Tipo<input required value={form.tipo} onChange={set("tipo")} /></label>
              <label>Periodicidad<input value={form.periodicidad} onChange={set("periodicidad")} /></label>
              <label>Inicio<input type="date" required value={form.fechaInicio} onChange={set("fechaInicio")} /></label>
              <label>Fin<input type="date" value={form.fechaFin} onChange={set("fechaFin")} /></label>
              <label>Salario<input type="number" min="0" step="0.01" value={form.salario} onChange={set("salario")} /></label>
            </div>
            <label>Notas<textarea value={form.notas} onChange={set("notas")} /></label>
            <button className="rh-primary" disabled={busy}>Guardar corrección</button>
          </>
        )}
      </form>
    </Panel>
  );
}

function Saldos({ manage, busy, ejecutar, tipos, employeeId, balances, allocations }) {
  const vacio = () => ({ tipoId: "", ejercicio: new Date().getFullYear(), dias: "", motivo: "" });
  const [form, setForm] = useState(vacio);
  const set = (key) => campo(form, setForm, key);
  const asignar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      await rhPost("/asignaciones", {
        ...form, empleadoId: Number(employeeId), tipoId: Number(form.tipoId), ejercicio: Number(form.ejercicio), dias: Number(form.dias),
      });
      setForm(vacio());
    });
  };
  return (
    <Panel titulo="Días disponibles">
      {balances.map((b) => (
        <div className="rh-balance" key={b.tipoId}>
          <span>{b.nombre}</span>
          <strong>{b.requiereSaldo ? `${b.diasDisponibles} días` : "No requiere saldo"}</strong>
        </div>
      ))}
      {manage && (
        <form className="rh-form rh-form-inset" onSubmit={asignar}>
          <h3>Asignar días</h3>
          <div className="rh-fields">
            <label>Tipo<TipoSelect tipos={tipos} soloConSaldo required value={form.tipoId} onChange={(v) => setForm({ ...form, tipoId: v })} /></label>
            <label>Ejercicio<input type="number" value={form.ejercicio} onChange={set("ejercicio")} /></label>
            <label>Días<input type="number" min="0.01" step="0.01" required value={form.dias} onChange={set("dias")} /></label>
          </div>
          <label>Motivo<input value={form.motivo} onChange={set("motivo")} /></label>
          <button className="rh-secondary" disabled={busy}>Registrar asignación</button>
        </form>
      )}
      {allocations.length > 0 && <p className="rh-meta">{allocations.length} asignaciones registradas en el historial.</p>}
    </Panel>
  );
}
