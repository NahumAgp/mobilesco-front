import { porcentaje } from "../estadosQa";

// Barra apilada: aprobados / fallidos / bloqueados sobre el total de casos.
export default function BarraProgresoQa({ resumen, grande = false }) {
  const { total = 0, aprobado = 0, fallido = 0, bloqueado = 0 } = resumen || {};
  const probados = aprobado + fallido + bloqueado;
  return (
    <div className={`qa-progreso ${grande ? "qa-progreso-grande" : ""}`}>
      <div
        className="qa-progreso-barra"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={aprobado}
        aria-label={`${aprobado} de ${total} casos aprobados`}
      >
        <span className="qa-progreso-aprobado" style={{ width: `${porcentaje(aprobado, total)}%` }} />
        <span className="qa-progreso-fallido" style={{ width: `${porcentaje(fallido, total)}%` }} />
        <span className="qa-progreso-bloqueado" style={{ width: `${porcentaje(bloqueado, total)}%` }} />
      </div>
      <div className="qa-progreso-leyenda">
        <span><strong>{porcentaje(aprobado, total)}%</strong> aprobado</span>
        <span className="text-muted">{probados} de {total} probados</span>
      </div>
    </div>
  );
}
