import { useState } from "react";
import { descargarPlantillaInsumos, procesarImportacionInsumos } from "../services/insumos.js";

const ACCIONES = {
  NUEVO: { texto: "Nuevo", clase: "text-bg-success" },
  ACTUALIZA: { texto: "Cambia", clase: "text-bg-primary" },
  SIN_CAMBIOS: { texto: "Sin cambios", clase: "text-bg-light border" },
  ERROR: { texto: "Error", clase: "text-bg-danger" },
};

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// Une las partes del resumen que traen algo: «1 nuevo · 2 cambian», sin «0 con error».
const resumen = (partes) => partes.filter(Boolean).join(" · ");

/**
 * Alta y modificación de insumos desde la plantilla de Excel: descarga, vista previa por renglón e importación.
 * Las celdas vacías de un insumo existente no cambian nada; las existencias solo se ajustan si se pide.
 */
export default function CargaMasivaInsumosDialog({ onClose, onImport, puedeAjustarStock = false }) {
  const [archivo, setArchivo] = useState(null);
  const [ajustarExistencias, setAjustarExistencias] = useState(false);
  const [vista, setVista] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [verTodos, setVerTodos] = useState(false);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState("");

  const descargar = async (conInsumos) => {
    setError("");
    setOcupado(conInsumos ? "catalogo" : "plantilla");
    try {
      const blob = await descargarPlantillaInsumos(conInsumos);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = conInsumos ? "insumos-para-editar.xlsx" : "plantilla-insumos.xlsx";
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.message || "No se pudo descargar la plantilla.");
    } finally {
      setOcupado("");
    }
  };

  const revisar = async (ajustar = ajustarExistencias) => {
    if (!archivo) return;
    setOcupado("revisar");
    setError("");
    setResultado(null);
    try {
      setVista(await procesarImportacionInsumos(archivo, { ajustarExistencias: ajustar }));
    } catch (e) {
      setVista(null);
      setError(e.message || "No se pudo revisar el archivo.");
    } finally {
      setOcupado("");
    }
  };

  const importar = async () => {
    const total = vista.nuevos + vista.actualizados;
    if (!window.confirm(`Se van a crear ${vista.nuevos} y modificar ${vista.actualizados} insumos. ¿Continuar?`)) return;
    setOcupado("importar");
    setError("");
    try {
      const datos = await procesarImportacionInsumos(archivo, { confirmar: true, ajustarExistencias });
      setResultado(datos);
      setVista(null);
      if (datos.aplicados > 0) onImport?.(datos);
    } catch (e) {
      setError(e.message || `No se pudieron importar los ${total} insumos.`);
    } finally {
      setOcupado("");
    }
  };

  const datos = resultado || vista;
  const filas = (datos?.filas || []).filter((f) => verTodos || f.accion !== "SIN_CAMBIOS" || f.avisos?.length);
  const porAplicar = vista ? vista.nuevos + vista.actualizados : 0;

  return (
    <div className="modal d-block" role="dialog" aria-modal="true" aria-label="Carga de insumos desde Excel" style={{ background: "#0008" }}>
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5">Carga de insumos desde Excel</h2>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={onClose} />
          </div>
          <div className="modal-body">
            <p className="mb-2">
              Una fila por insumo, con los mismos datos del alta: nombre, descripción, tipo, unidad, almacén,
              ubicación, existencias, mínimo y costo. Sin código se crea; con código (o con un nombre que ya existe)
              se modifica ese insumo y las celdas vacías no cambian nada.
            </p>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <button type="button" className="btn btn-outline-primary" disabled={!!ocupado} onClick={() => descargar(false)}>
                <i className="bi bi-file-earmark-arrow-down me-1" aria-hidden="true" />
                {ocupado === "plantilla" ? "Descargando…" : "Plantilla vacía"}
              </button>
              <button type="button" className="btn btn-outline-primary" disabled={!!ocupado} onClick={() => descargar(true)}>
                <i className="bi bi-file-earmark-spreadsheet me-1" aria-hidden="true" />
                {ocupado === "catalogo" ? "Descargando…" : "Catálogo actual para editar"}
              </button>
            </div>

            <label className="form-label d-block" htmlFor="archivo-insumos">Archivo .xlsx</label>
            <input id="archivo-insumos" type="file" accept=".xlsx" className="form-control" disabled={!!ocupado}
              onChange={(e) => { setArchivo(e.target.files?.[0] || null); setVista(null); setResultado(null); setError(""); }} />

            {puedeAjustarStock && (
              <label className="form-check mt-3">
                <input className="form-check-input" type="checkbox" checked={ajustarExistencias} disabled={!!ocupado}
                  onChange={(e) => {
                    setAjustarExistencias(e.target.checked);
                    if (vista) void revisar(e.target.checked);
                  }} />
                <span className="form-check-label">
                  Ajustar existencias de los insumos que ya existen
                  <span className="d-block text-muted small">
                    Si el «Stock actual» del archivo es distinto, se registra un ajuste de entrada o salida en el kardex.
                  </span>
                </span>
              </label>
            )}

            {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}

            {datos && (
              <div className="mt-3" role="status">
                <div className={`alert ${resultado ? (resultado.errores ? "alert-warning" : "alert-success") : "alert-info"} mb-2`}>
                  {resultado
                    ? resumen([
                        plural(resultado.aplicados, "insumo guardado", "insumos guardados"),
                        resultado.errores > 0 && `${resultado.errores} con error`,
                      ])
                    : resumen([
                        vista.nuevos > 0 && plural(vista.nuevos, "nuevo", "nuevos"),
                        vista.actualizados > 0 && plural(vista.actualizados, "cambia", "cambian"),
                        vista.sinCambios > 0 && `${vista.sinCambios} sin cambios`,
                        vista.errores > 0 && `${vista.errores} con error`,
                      ]) || "El archivo no trae renglones"}
                </div>
                {vista?.errores > 0 && (
                  <p className="small text-muted mb-2">Los renglones con error no se importan; corrígelos en el archivo y vuelve a revisarlo.</p>
                )}
                {datos.sinCambios > 0 && (
                  <label className="form-check small mb-2">
                    <input className="form-check-input" type="checkbox" checked={verTodos} onChange={(e) => setVerTodos(e.target.checked)} />
                    <span className="form-check-label">Mostrar los {datos.sinCambios} sin cambios</span>
                  </label>
                )}
                {filas.length > 0 && (
                  <div className="table-responsive" style={{ maxHeight: "45vh" }}>
                    <table className="table table-sm align-middle">
                      <thead className="table-light" style={{ position: "sticky", top: 0 }}>
                        <tr><th>Fila</th><th>Qué pasa</th><th>Código</th><th>Insumo</th><th>Detalle</th></tr>
                      </thead>
                      <tbody>
                        {filas.map((f) => {
                          const accion = ACCIONES[f.accion] || ACCIONES.ERROR;
                          return (
                            <tr key={f.numero}>
                              <td>{f.numero}</td>
                              <td><span className={`badge ${accion.clase}`}>{accion.texto}</span></td>
                              <td className="small text-nowrap">{f.codigo || "—"}</td>
                              <td>{f.nombre || "—"}</td>
                              <td className="small">
                                {f.errores.map((t) => <div key={t} className="text-danger">{t}</div>)}
                                {f.cambios.map((t) => <div key={t}>{t}</div>)}
                                {f.avisos.map((t) => <div key={t} className="text-warning-emphasis">{t}</div>)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cerrar</button>
            {!resultado && (
              <button type="button" className="btn btn-outline-primary" disabled={!archivo || !!ocupado} onClick={() => revisar()}>
                {ocupado === "revisar" ? "Revisando…" : vista ? "Volver a revisar" : "Revisar archivo"}
              </button>
            )}
            {vista && porAplicar > 0 && (
              <button type="button" className="btn btn-success" disabled={!!ocupado} onClick={importar}>
                {ocupado === "importar" ? "Importando…" : `Importar ${plural(porAplicar, "insumo", "insumos")}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
