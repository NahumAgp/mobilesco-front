import { useEffect, useRef, useState } from "react";

import SearchableSelect from "../../../components/ui/SearchableSelect.jsx";
import { buscarInsumos } from "../../insumos/services/insumos.js";
import { ESTADOS_CONCEPTO, ORIGENES, cantidadEnConsumo, formatoMoneda, formatoNumero } from "../utils/cfdi.js";

function opcionInicial(concepto) {
  return concepto.insumoId
    ? [{ id: concepto.insumoId, codigo: concepto.insumoCodigo, nombre: concepto.insumoNombre, unidadMedidaSimbolo: concepto.unidadConsumoSimbolo }]
    : [];
}

/** Una línea del CFDI con su asignación al catálogo interno (insumo, presentación y factor). */
export default function ConceptoCfdiFila({ concepto, unidades, moneda, editable, procesando, onConciliar }) {
  const [insumoId, setInsumoId] = useState(concepto.insumoId ?? "");
  const [opciones, setOpciones] = useState(() => opcionInicial(concepto));
  const [unidadCompraId, setUnidadCompraId] = useState(concepto.unidadCompraId ?? "");
  const [factor, setFactor] = useState(concepto.factorConversion != null ? String(Number(concepto.factorConversion)) : "1");
  const [guardarEquivalencia, setGuardarEquivalencia] = useState(true);
  const [buscando, setBuscando] = useState(false);
  const temporizador = useRef(null);

  useEffect(() => {
    setInsumoId(concepto.insumoId ?? "");
    setOpciones(opcionInicial(concepto));
    setUnidadCompraId(concepto.unidadCompraId ?? "");
    setFactor(concepto.factorConversion != null ? String(Number(concepto.factorConversion)) : "1");
  }, [concepto]);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const buscar = (termino) => {
    clearTimeout(temporizador.current);
    if (!termino || termino.trim().length < 2) return;
    temporizador.current = setTimeout(async () => {
      try {
        setBuscando(true);
        const encontrados = await buscarInsumos(termino, { soloActivos: true });
        setOpciones((actuales) => {
          const seleccionado = actuales.find((o) => String(o.id) === String(insumoId));
          const lista = Array.isArray(encontrados) ? encontrados.filter((i) => !i.conjunto).slice(0, 30) : [];
          return seleccionado && !lista.some((o) => o.id === seleccionado.id) ? [seleccionado, ...lista] : lista;
        });
      } finally {
        setBuscando(false);
      }
    }, 300);
  };

  const seleccionarInsumo = (valor, opcion) => {
    setInsumoId(valor);
    if (opcion && !unidadCompraId) setUnidadCompraId(opcion.unidadMedidaId || opcion.unidadMedida?.id || "");
  };

  const insumoSeleccionado = opciones.find((o) => String(o.id) === String(insumoId));
  const simboloConsumo = insumoSeleccionado?.unidadMedidaSimbolo || insumoSeleccionado?.unidadMedida?.simbolo || concepto.unidadConsumoSimbolo || "";
  const unidadCompra = unidades.find((u) => String(u.id) === String(unidadCompraId));
  const enConsumo = cantidadEnConsumo(concepto.cantidad, factor);
  const factorValido = Number(factor) > 0;
  const puedeConfirmar = editable && insumoId && unidadCompraId && factorValido && !procesando;
  const estado = ESTADOS_CONCEPTO[concepto.estadoConciliacion] || { label: concepto.estadoConciliacion, clase: "text-bg-light" };
  const ignorado = concepto.estadoConciliacion === "IGNORADO";

  return (
    <tr className={concepto.estadoConciliacion === "CONFIRMADO" ? "table-success" : undefined} data-testid={`concepto-${concepto.numeroLinea}`}>
      <td className="text-muted">{concepto.numeroLinea}</td>
      <td style={{ minWidth: 220 }}>
        <div className="fw-semibold">{concepto.descripcion}</div>
        <small className="text-muted">
          {concepto.noIdentificacion ? <>Código proveedor <span className="font-monospace">{concepto.noIdentificacion}</span> · </> : <>Sin código del proveedor · </>}
          SAT {concepto.claveProdServ}
        </small>
      </td>
      <td className="text-nowrap">
        <div>{formatoNumero(concepto.cantidad, 6)} <span className="text-muted">{concepto.claveUnidad}{concepto.unidad ? ` · ${concepto.unidad}` : ""}</span></div>
        <small className="text-muted">{formatoMoneda(concepto.importe, moneda)}</small>
      </td>
      <td style={{ minWidth: 260 }}>
        {ignorado ? (
          <span className="text-muted">No se registrará en inventario</span>
        ) : (
          <SearchableSelect
            value={insumoId}
            options={opciones}
            onChange={seleccionarInsumo}
            onSearchChange={buscar}
            loading={buscando}
            disabled={!editable}
            placeholder="Buscar insumo interno..."
            searchPlaceholder="Código o nombre del insumo"
            emptyText="Escribe al menos 2 letras para buscar"
            getOptionLabel={(o) => (o?.codigo ? `${o.codigo} · ${o.nombre}` : o?.nombre || "")}
          />
        )}
      </td>
      <td style={{ minWidth: 230 }}>
        {!ignorado && (
          <div className="d-flex gap-2 align-items-center">
            <select
              className="form-select form-select-sm"
              aria-label={`Unidad de compra línea ${concepto.numeroLinea}`}
              value={unidadCompraId}
              disabled={!editable}
              onChange={(e) => setUnidadCompraId(e.target.value)}
            >
              <option value="">Presentación</option>
              {unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre} ({u.simbolo})</option>)}
            </select>
            <input
              type="number"
              min="0.000001"
              step="any"
              className={`form-control form-control-sm ${factorValido ? "" : "is-invalid"}`}
              style={{ width: 90 }}
              aria-label={`Factor línea ${concepto.numeroLinea}`}
              title={`${simboloConsumo || "unidades de consumo"} por cada ${unidadCompra?.simbolo || "unidad de compra"}`}
              value={factor}
              disabled={!editable}
              onChange={(e) => setFactor(e.target.value)}
            />
          </div>
        )}
        {!ignorado && enConsumo != null && insumoId && (
          <small className="text-muted">= {formatoNumero(enConsumo, 6)} {simboloConsumo} al recibir</small>
        )}
      </td>
      <td>
        <span className={`badge ${estado.clase}`}>{estado.label}</span>
        {concepto.origenSugerencia && (
          <div className="small text-muted mt-1">
            {ORIGENES[concepto.origenSugerencia] || concepto.origenSugerencia}
            {concepto.puntajeSugerencia != null && concepto.origenSugerencia !== "EQUIVALENCIA" && concepto.origenSugerencia !== "MANUAL"
              ? ` (${Math.round(Number(concepto.puntajeSugerencia) * 100)}%)` : ""}
          </div>
        )}
      </td>
      <td className="text-end" style={{ minWidth: 190 }}>
        {editable && (
          <>
            {!ignorado && (
              <div className="form-check form-check-inline small mb-1">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id={`equivalencia-${concepto.id}`}
                  checked={guardarEquivalencia}
                  onChange={(e) => setGuardarEquivalencia(e.target.checked)}
                />
                <label className="form-check-label" htmlFor={`equivalencia-${concepto.id}`}>Recordar</label>
              </div>
            )}
            <div className="btn-group btn-group-sm">
              {!ignorado && (
                <button
                  className="btn btn-success"
                  disabled={!puedeConfirmar}
                  onClick={() => onConciliar(concepto, {
                    accion: "CONFIRMAR",
                    insumoId: Number(insumoId),
                    unidadCompraId: Number(unidadCompraId),
                    factorConversion: Number(factor),
                    guardarEquivalencia
                  })}
                >
                  Confirmar
                </button>
              )}
              {concepto.estadoConciliacion !== "IGNORADO" ? (
                <button className="btn btn-outline-secondary" disabled={procesando} title="Flete, servicio u otro concepto que no entra al almacén"
                  onClick={() => onConciliar(concepto, { accion: "IGNORAR" })}>
                  No inventariable
                </button>
              ) : (
                <button className="btn btn-outline-secondary" disabled={procesando} onClick={() => onConciliar(concepto, { accion: "PENDIENTE" })}>
                  Revisar de nuevo
                </button>
              )}
            </div>
          </>
        )}
      </td>
    </tr>
  );
}
