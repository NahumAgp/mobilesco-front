const moneda = (valor) => Number(valor || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN" });
const decimal = (valor, max = 4) => Number(valor || 0).toLocaleString("es-MX", { maximumFractionDigits: max });

/** Desglose de un complemento fabricado dentro de la lista de insumos de un producto. */
export default function ComplementoDesglose({ item }) {
  if (!item?.conjunto) return null;
  const componentes = item.componentes || [];
  const operaciones = item.operacionesComplemento || [];
  const manoObra = Number(item.costoManoObraUnitario || 0);
  return (
    <details className="small mt-1">
      <summary className="text-muted">
        Complemento por pieza: materiales {item.costoMaterialesUnitario != null ? moneda(item.costoMaterialesUnitario) : "pendiente"}
        {manoObra > 0 && <> + mano de obra {moneda(manoObra)} ({decimal(item.minutosManoObraUnitario, 2)} min)</>}
      </summary>
      <table className="table table-sm table-borderless mb-1 mt-1">
        <tbody>
          {componentes.map((c) => (
            <tr key={`m-${c.insumoId}`}>
              <td>{c.nombre}</td>
              <td className="text-end text-nowrap">
                {c.rendimiento ? `${decimal(c.consumo)} / ${decimal(c.rendimiento)} pzas` : `${decimal(c.cantidad, 6)}`}
                {c.mermaPorcentaje ? ` +${decimal(c.mermaPorcentaje, 2)}%` : ""} {c.unidadMedida}
              </td>
              <td className="text-end text-nowrap">
                {c.costoCotizacion > 0 ? moneda(c.cantidad * c.costoCotizacion) : <span className="text-danger">Sin costo</span>}
              </td>
            </tr>
          ))}
          {operaciones.map((op) => (
            <tr key={`o-${op.operacionId}`}>
              <td><i className="bi bi-gear me-1" aria-hidden="true" />{op.nombre}</td>
              <td className="text-end text-nowrap">{decimal(op.minutosTotales, 2)} min</td>
              <td className="text-end text-nowrap">{moneda(op.importe)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
