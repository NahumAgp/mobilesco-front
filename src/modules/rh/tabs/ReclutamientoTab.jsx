import { useState } from "react";
import { BriefcaseBusiness } from "lucide-react";
import { rhPost } from "../services/rh";
import { Panel } from "../components/Comunes";
import { campo } from "../utils/formulario";
import { fecha } from "../utils/formato";

const ETAPAS = ["NUEVA", "REVISION", "ENTREVISTA", "OFERTA", "CONTRATADA", "DESCARTADA"];
const FINALES = ["CONTRATADA", "DESCARTADA"];
const candidaturaVacia = { nombre: "", email: "", telefono: "", notas: "" };

export default function ReclutamientoTab({ rh, vacancies, vacancyId, setVacancyId, applicants }) {
  const { manage, busy, ejecutar } = rh;
  const seleccionada = vacancies.find((v) => String(v.id) === String(vacancyId));
  const abierta = seleccionada?.estado === "ABIERTA";
  return (
    <div className="rh-grid rh-grid-sidebar">
      <Panel titulo="Vacantes">
        {vacancies.map((v) => (
          <button className={`rh-person ${String(v.id) === String(vacancyId) ? "selected" : ""}`} key={v.id} onClick={() => setVacancyId(String(v.id))}>
            <span className="rh-avatar"><BriefcaseBusiness size={18} /></span>
            <span><strong>{v.titulo}</strong><small>{v.estado} · {fecha(v.fechaApertura)}</small></span>
          </button>
        ))}
        {manage && <NuevaVacante busy={busy} ejecutar={ejecutar} onCreada={(id) => setVacancyId(String(id))} />}
      </Panel>
      <Panel titulo={seleccionada?.titulo || "Candidaturas"}
        acciones={manage && abierta && (
          <button className="rh-secondary" disabled={busy} onClick={() => ejecutar(() => rhPost(`/vacantes/${vacancyId}/cerrar`))}>Cerrar vacante</button>
        )}>
        {!vacancyId ? <p className="rh-empty">Selecciona una vacante.</p> : (
          <>
            <div className="rh-pipeline">
              {ETAPAS.map((stage) => {
                const enEtapa = applicants.filter((c) => c.etapa === stage);
                return (
                  <div className="rh-stage" key={stage}>
                    <h3>{stage} <span>{enEtapa.length}</span></h3>
                    {enEtapa.map((c) => (
                      <article className="rh-candidate" key={c.id}>
                        <strong>{c.nombre}</strong>
                        <small>{c.email || c.telefono || "Sin contacto"}</small>
                        {manage && abierta && !FINALES.includes(c.etapa) && (
                          <select aria-label={`Mover a ${c.nombre}`} value=""
                            onChange={(e) => ejecutar(() => rhPost(`/candidaturas/${c.id}/etapa`, { etapa: e.target.value }))}>
                            <option value="">Mover a…</option>
                            {ETAPAS.slice(1).filter((s) => s !== c.etapa).map((s) => <option key={s}>{s}</option>)}
                          </select>
                        )}
                      </article>
                    ))}
                  </div>
                );
              })}
            </div>
            {manage && abierta && <NuevaCandidatura busy={busy} ejecutar={ejecutar} vacancyId={vacancyId} />}
          </>
        )}
      </Panel>
    </div>
  );
}

function NuevaVacante({ busy, ejecutar, onCreada }) {
  const [form, setForm] = useState({ titulo: "", descripcion: "" });
  const crear = (e) => {
    e.preventDefault();
    ejecutar(async () => { const v = await rhPost("/vacantes", form); onCreada(v.id); setForm({ titulo: "", descripcion: "" }); });
  };
  return (
    <form className="rh-form rh-form-inset" onSubmit={crear}>
      <h3>Nueva vacante</h3>
      <label>Título<input required value={form.titulo} onChange={campo(form, setForm, "titulo")} /></label>
      <label>Descripción<textarea value={form.descripcion} onChange={campo(form, setForm, "descripcion")} /></label>
      <button className="rh-primary" disabled={busy}>Abrir vacante</button>
    </form>
  );
}

function NuevaCandidatura({ busy, ejecutar, vacancyId }) {
  const [form, setForm] = useState(candidaturaVacia);
  const set = (key) => campo(form, setForm, key);
  const crear = (e) => {
    e.preventDefault();
    ejecutar(async () => { await rhPost(`/vacantes/${vacancyId}/candidaturas`, form); setForm(candidaturaVacia); });
  };
  return (
    <form className="rh-form rh-form-inset" onSubmit={crear}>
      <h3>Nueva candidatura</h3>
      <div className="rh-fields">
        <label>Nombre<input required value={form.nombre} onChange={set("nombre")} /></label>
        <label>Correo<input type="email" value={form.email} onChange={set("email")} /></label>
        <label>Teléfono<input value={form.telefono} onChange={set("telefono")} /></label>
      </div>
      <label>Notas<textarea value={form.notas} onChange={set("notas")} /></label>
      <button className="rh-primary" disabled={busy}>Agregar candidatura</button>
    </form>
  );
}
