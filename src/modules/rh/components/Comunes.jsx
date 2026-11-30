import { nombreCompleto } from "../utils/formato";

export function EstadoBadge({ estado }) {
  return <span className={`rh-status rh-status-${String(estado).toLowerCase()}`}>{estado}</span>;
}

export function Panel({ titulo, acciones, className = "", children }) {
  return (
    <section className={`rh-panel ${className}`.trim()}>
      {acciones ? (
        <div className="rh-panel-header"><div className="rh-panel-title">{titulo}</div>{acciones}</div>
      ) : (
        titulo && <div className="rh-panel-title">{titulo}</div>
      )}
      {children}
    </section>
  );
}

export function Fila({ titulo, detalle, children }) {
  return (
    <div className="rh-list-row">
      <div><strong>{titulo}</strong>{detalle && <small>{detalle}</small>}</div>
      {children}
    </div>
  );
}

/** Select de empleados. `excluir` oculta un id (por ejemplo, la propia persona al elegir jefatura). */
export function EmpleadoSelect({ employees, value, onChange, placeholder = "Selecciona", excluir, ...props }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} {...props}>
      <option value="">{placeholder}</option>
      {employees.filter((e) => String(e.id) !== String(excluir)).map((e) => (
        <option key={e.id} value={e.id}>{nombreCompleto(e)}</option>
      ))}
    </select>
  );
}

export function TipoSelect({ tipos, value, onChange, soloConSaldo = false, ...props }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} {...props}>
      <option value="">Selecciona</option>
      {tipos.filter((t) => t.activo && (!soloConSaldo || t.requiereSaldo)).map((t) => (
        <option key={t.id} value={t.id}>{t.nombre}</option>
      ))}
    </select>
  );
}
