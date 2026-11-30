import { useState } from "react";
import { rhPost, rhPut } from "../services/rh";
import { Fila, Panel } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { fecha, hoy } from "../utils/formato";

const tipoVacio = { codigo: "", nombre: "", requiereSaldo: false, diasNaturales: false, pagada: false, activo: true };
const OPCIONES = [["requiereSaldo", "Requiere asignación"], ["diasNaturales", "Días naturales"], ["pagada", "Pagada"], ["activo", "Activa"]];

const describir = (t) => [
  t.codigo,
  t.requiereSaldo ? "Con asignación" : "No requiere saldo",
  t.diasNaturales ? "Días naturales" : "Días hábiles",
  t.pagada ? "Pagada" : "No pagada",
  t.activo ? "Activo" : "Inactivo",
].join(" · ");

export default function ConfiguracionTab({ rh, holidays }) {
  return (
    <div className="rh-grid rh-grid-two">
      <TiposAusencia rh={rh} />
      <Feriados rh={rh} holidays={holidays} />
    </div>
  );
}

function TiposAusencia({ rh }) {
  const { manage, busy, ejecutar, tipos } = rh;
  const [form, setForm] = useState(tipoVacio);
  const [editingId, setEditingId] = useState(null);
  const limpiar = () => { setEditingId(null); setForm(tipoVacio); };
  const editar = (t) => {
    setEditingId(t.id);
    setForm({ codigo: t.codigo, nombre: t.nombre, requiereSaldo: t.requiereSaldo, diasNaturales: t.diasNaturales, pagada: t.pagada, activo: t.activo });
  };
  const guardar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      if (editingId) await rhPut(`/tipos-ausencia/${editingId}`, form);
      else await rhPost("/tipos-ausencia", form);
      limpiar();
    });
  };
  return (
    <Panel titulo="Tipos de ausencia">
      {tipos.map((t) => (
        <Fila key={t.id} titulo={t.nombre} detalle={describir(t)}>
          {manage && <button className="rh-link" onClick={() => editar(t)}>Editar</button>}
        </Fila>
      ))}
      {manage && (
        <form className="rh-form rh-form-inset" onSubmit={guardar}>
          <h3>{editingId ? "Editar tipo" : "Nuevo tipo"}</h3>
          <div className="rh-fields">
            <label>Código<input required maxLength={30} disabled={!!editingId} value={form.codigo} onChange={campo(form, setForm, "codigo")} /></label>
            <label>Nombre<input required maxLength={100} value={form.nombre} onChange={campo(form, setForm, "nombre")} /></label>
          </div>
          <div className="rh-checks">
            {OPCIONES.map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" checked={form[key]} onChange={campo(form, setForm, key, (e) => e.target.checked)} /> {label}
              </label>
            ))}
          </div>
          <button className="rh-primary" disabled={busy}>Guardar tipo</button>
          {editingId && <button className="rh-link" type="button" onClick={limpiar}>Cancelar edición</button>}
        </form>
      )}
    </Panel>
  );
}

function Feriados({ rh, holidays }) {
  const { manage, busy, ejecutar } = rh;
  const [form, setForm] = useState(() => ({ fecha: hoy(), nombre: "" }));
  const guardar = (e) => {
    e.preventDefault();
    ejecutar(async () => { await rhPost("/feriados", form); setForm({ fecha: hoy(), nombre: "" }); });
  };
  return (
    <Panel titulo="Feriados">
      {holidays.slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).map((f) => (
        <div className="rh-list-row" key={f.id}><strong>{f.nombre}</strong><span>{fecha(f.fecha)}</span></div>
      ))}
      {manage && (
        <form className="rh-form rh-form-inset" onSubmit={guardar}>
          <h3>Agregar feriado</h3>
          <div className="rh-fields">
            <label>Fecha<input type="date" required value={form.fecha} onChange={campo(form, setForm, "fecha")} /></label>
            <label>Nombre<input required value={form.nombre} onChange={campo(form, setForm, "nombre")} /></label>
          </div>
          <button className="rh-primary" disabled={busy}>Guardar</button>
        </form>
      )}
    </Panel>
  );
}
