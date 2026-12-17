import { useMemo, useState } from "react";
import { fondoColor } from "../../../../utils/fondoColor.js";
import useUrlsDeArchivos from "../../../../hooks/useUrlsDeArchivos.js";
import { TIPOS_FOTO, validarFoto } from "../../../colores/utils/fotoColor.js";
import { crearCodigoColorDisponible, crearRefBorrador, normalizarComparacion } from "../ProductosCompletos/components/codigosBorrador.js";

const HEX_VALIDO = /^#[0-9A-Fa-f]{6}$/;

/**
 * Color nuevo desde el asistente, completo: nombre, hex, foto general (opcional), una foto por
 * material (formaica, polipropileno… o cualquier otro) y en qué cajas del producto va. Queda como
 * borrador: el color y sus fotos se guardan al crear los productos.
 */
export default function NuevoColorModal({
  show,
  colores = [],
  materiales = [],
  materialesDelProducto = [],
  materialInicial = "",
  onClose,
  onSave,
}) {
  if (!show) return null;
  return (
    <Formulario
      key={materialInicial || "general"}
      colores={colores}
      materiales={materiales}
      materialesDelProducto={materialesDelProducto}
      materialInicial={materialInicial}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function Formulario({ colores, materiales, materialesDelProducto, materialInicial, onClose, onSave }) {
  const [ref] = useState(() => crearRefBorrador("color"));
  const [nombre, setNombre] = useState("");
  const [hex, setHex] = useState("#808080");
  const [descripcion, setDescripcion] = useState("");
  const [fotoGeneral, setFotoGeneral] = useState(null);
  // { materialKey: File }
  const [fotos, setFotos] = useState({});
  // Materiales con renglón de foto: los del producto y los que se agreguen.
  const [conRenglon, setConRenglon] = useState(() => materialesDelProducto);
  const [enMateriales, setEnMateriales] = useState(() => (materialInicial ? [materialInicial] : []));
  const [otro, setOtro] = useState("");
  const [errores, setErrores] = useState({});

  const codigo = useMemo(() => crearCodigoColorDisponible(nombre, colores, ref), [nombre, colores, ref]);
  const duplicado = nombre.trim()
    && colores.find((color) => normalizarComparacion(color.nombre) === normalizarComparacion(nombre));
  const previas = useUrlsDeArchivos(useMemo(() => ({ ...fotos, ...(fotoGeneral ? { general: fotoGeneral } : {}) }), [fotos, fotoGeneral]));

  const renglones = materiales.filter((material) => conRenglon.includes(material.key));
  const disponibles = materiales.filter((material) => !conRenglon.includes(material.key));

  function tomarFoto(event, alElegir) {
    const archivo = event.target.files?.[0];
    event.target.value = "";
    if (!archivo) return;
    const problema = validarFoto(archivo);
    setErrores((prev) => ({ ...prev, foto: problema }));
    if (!problema) alElegir(archivo);
  }

  function guardar(event) {
    event.preventDefault();
    event.stopPropagation();
    const siguientes = {};
    if (!nombre.trim()) siguientes.nombre = "El nombre es obligatorio";
    else if (duplicado) siguientes.nombre = `Ya existe el color ${duplicado.nombre}`;
    if (!codigo) siguientes.nombre = siguientes.nombre || "No fue posible generar un código";
    if (!HEX_VALIDO.test(hex)) siguientes.hex = "Usa el formato #RRGGBB";
    if (Object.keys(siguientes).length) {
      setErrores(siguientes);
      return;
    }
    onSave({
      borrador: {
        ref,
        id: ref,
        nombre: nombre.trim().toUpperCase(),
        codigo,
        hex: hex.toUpperCase(),
        descripcion: descripcion.trim(),
        activo: true,
        _pending: true,
      },
      fotoGeneral,
      fotos,
      enMateriales,
    });
  }

  const muestraGeneral = fondoColor({ hex, urlImagen: previas.general }, "#ccc");

  return (
    <div
      className="modal fade show modelos-modal-popout wizard-draft-modal"
      style={{ display: "block", backgroundColor: "rgba(15, 23, 42, 0.42)", zIndex: 1080 }}
      role="dialog"
      aria-label="Nuevo color"
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title"><i className="bi bi-palette me-2" aria-hidden="true"></i>Nuevo color</h5>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={onClose}></button>
          </div>
          <form onSubmit={guardar}>
            <div className="modal-body">
              <div className="row g-3">
                <div className="col-md-5">
                  <label className="form-label fw-semibold" htmlFor="nc-nombre">Nombre *</label>
                  <input
                    id="nc-nombre"
                    className={`form-control ${errores.nombre ? "is-invalid" : ""}`}
                    value={nombre}
                    onChange={(event) => setNombre(event.target.value)}
                    autoFocus
                  />
                  <div className="invalid-feedback">{errores.nombre}</div>
                </div>
                <div className="col-md-2">
                  <label className="form-label fw-semibold" htmlFor="nc-codigo">Código</label>
                  <input id="nc-codigo" className="form-control fw-semibold" value={codigo} readOnly />
                </div>
                <div className="col-md-5">
                  <label className="form-label fw-semibold" htmlFor="nc-hex">Color (hex) *</label>
                  <div className="d-flex gap-2">
                    <input
                      type="color"
                      className="form-control form-control-color"
                      aria-label="Elegir color"
                      value={HEX_VALIDO.test(hex) ? hex : "#808080"}
                      onChange={(event) => setHex(event.target.value.toUpperCase())}
                    />
                    <input
                      id="nc-hex"
                      className={`form-control ${errores.hex ? "is-invalid" : ""}`}
                      value={hex}
                      onChange={(event) => setHex(event.target.value.toUpperCase())}
                    />
                  </div>
                  {errores.hex && <div className="text-danger small mt-1">{errores.hex}</div>}
                </div>

                <div className="col-12">
                  <div className="ncm-seccion">
                    <div className="ncm-titulo">Foto general <small className="text-muted">(opcional: se usa en los materiales sin foto)</small></div>
                    <div className="d-flex align-items-center gap-3">
                      <span className="ncm-muestra" style={muestraGeneral} />
                      <input id="nc-foto-general" type="file" className="d-none" accept={TIPOS_FOTO.join(",")}
                        aria-label="Foto general del color" onChange={(event) => tomarFoto(event, setFotoGeneral)} />
                      <label htmlFor="nc-foto-general" className="btn btn-sm btn-outline-primary mb-0">
                        <i className="bi bi-camera me-1" aria-hidden="true"></i>{fotoGeneral ? "Cambiar foto" : "Subir foto"}
                      </label>
                      {fotoGeneral && (
                        <button type="button" className="btn btn-sm btn-link text-danger" onClick={() => setFotoGeneral(null)}>Quitar</button>
                      )}
                      {!fotoGeneral && <small className="text-muted">Sin foto se ve el hex.</small>}
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <div className="ncm-seccion">
                    <div className="ncm-titulo">Fotos por material <small className="text-muted">(la textura del color en cada material)</small></div>
                    {renglones.length === 0 && <div className="text-muted small mb-2">Agrega un material para subir su foto.</div>}
                    {renglones.map((material) => {
                      const id = `nc-foto-${material.key}`.replace(/[^\w-]/g, "_");
                      const delProducto = materialesDelProducto.includes(material.key);
                      return (
                        <div key={material.key} className="ncm-renglon">
                          <span className="ncm-muestra" style={fondoColor({ hex, urlImagen: previas[material.key] || previas.general }, "#ccc")} />
                          <div className="flex-fill">
                            <div className="fw-semibold small">{material.nombre}</div>
                            <small className="text-muted">{fotos[material.key] ? "Foto nueva" : previas.general ? "Usa la foto general" : "Solo color"}</small>
                          </div>
                          {delProducto && (
                            <div className="form-check form-switch mb-0 me-2">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                id={`${id}-usa`}
                                checked={enMateriales.includes(material.key)}
                                onChange={(event) => setEnMateriales((prev) => event.target.checked
                                  ? [...prev, material.key]
                                  : prev.filter((key) => key !== material.key))}
                              />
                              <label className="form-check-label small" htmlFor={`${id}-usa`}>Usar en {material.nombre}</label>
                            </div>
                          )}
                          <input id={id} type="file" className="d-none" accept={TIPOS_FOTO.join(",")}
                            aria-label={`Foto en ${material.nombre}`}
                            onChange={(event) => tomarFoto(event, (archivo) => setFotos((prev) => ({ ...prev, [material.key]: archivo })))} />
                          <label htmlFor={id} className="btn btn-sm btn-outline-primary mb-0">
                            <i className="bi bi-camera me-1" aria-hidden="true"></i>{fotos[material.key] ? "Cambiar" : "Foto"}
                          </label>
                          {fotos[material.key] && (
                            <button type="button" className="btn btn-sm btn-link text-danger px-1"
                              aria-label={`Quitar foto en ${material.nombre}`}
                              onClick={() => setFotos((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== material.key)))}>
                              <i className="bi bi-x-lg" aria-hidden="true"></i>
                            </button>
                          )}
                        </div>
                      );
                    })}
                    <div className="d-flex gap-2 mt-2">
                      <select className="form-select form-select-sm" style={{ maxWidth: "240px" }}
                        aria-label="Otro material para foto" value={otro} onChange={(event) => setOtro(event.target.value)}>
                        <option value="">Otro material…</option>
                        {disponibles.map((material) => <option key={material.key} value={material.key}>{material.nombre}</option>)}
                      </select>
                      <button type="button" className="btn btn-sm btn-outline-secondary" disabled={!otro}
                        onClick={() => { setConRenglon((prev) => [...prev, otro]); setOtro(""); }}>
                        + Agregar material
                      </button>
                    </div>
                    {errores.foto && <div className="text-danger small mt-1">{errores.foto}</div>}
                  </div>
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold" htmlFor="nc-descripcion">Descripción</label>
                  <textarea id="nc-descripcion" className="form-control" rows={2} value={descripcion}
                    onChange={(event) => setDescripcion(event.target.value)} />
                </div>
              </div>
            </div>
            <div className="modal-footer justify-content-between">
              <span className="badge text-bg-warning">Se guarda al crear los productos</span>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-light" onClick={onClose}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Guardar color</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
