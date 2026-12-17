import { useMemo, useState } from "react";
import { fondoColor } from "../../../../utils/fondoColor.js";
import useUrlsDeArchivos from "../../../../hooks/useUrlsDeArchivos.js";
import { TIPOS_FOTO, validarFoto } from "../../../colores/utils/fotoColor.js";
import { crearCodigoColorDisponible, crearRefBorrador, normalizarComparacion } from "../ProductosCompletos/components/codigosBorrador.js";

const HEX_VALIDO = /^#[0-9A-Fa-f]{6}$/;

/**
 * Color nuevo desde el asistente: nombre, hex y, opcional, su foto en el material del selector donde
 * se pidió (sin foto va en color sólido). Queda como borrador: el color y su foto se guardan al
 * crear los productos.
 */
export default function NuevoColorModal({
  show,
  colores = [],
  materiales = [],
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
      materialInicial={materialInicial}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function Formulario({ colores, materiales, materialInicial, onClose, onSave }) {
  const [ref] = useState(() => crearRefBorrador("color"));
  const [nombre, setNombre] = useState("");
  const [hex, setHex] = useState("#808080");
  const [descripcion, setDescripcion] = useState("");
  // Foto del color en el material del selector (opcional).
  const [foto, setFoto] = useState(null);
  const materialNombre = materiales.find((material) => material.key === materialInicial)?.nombre || "el material";
  const enMateriales = materialInicial ? [materialInicial] : [];
  const [errores, setErrores] = useState({});

  const codigo = useMemo(() => crearCodigoColorDisponible(nombre, colores, ref), [nombre, colores, ref]);
  const duplicado = nombre.trim()
    && colores.find((color) => normalizarComparacion(color.nombre) === normalizarComparacion(nombre));
  const archivos = useMemo(() => (foto ? { foto } : {}), [foto]);
  const previas = useUrlsDeArchivos(archivos);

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
      foto,
      enMateriales,
    });
  }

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
                    <div className="ncm-titulo">Foto en {materialNombre} <small className="text-muted">(opcional: sin foto va en color sólido)</small></div>
                    <div className="ncm-renglon">
                      <span className="ncm-muestra" style={fondoColor({ hex, urlImagen: previas.foto }, "#ccc")} />
                      <div className="flex-fill small text-muted">{foto ? "Foto nueva" : "Color sólido"}</div>
                      <input id="nc-foto" type="file" className="d-none" accept={TIPOS_FOTO.join(",")}
                        aria-label={`Foto en ${materialNombre}`}
                        onChange={(event) => tomarFoto(event, setFoto)} />
                      <label htmlFor="nc-foto" className="btn btn-sm btn-outline-primary mb-0 text-nowrap">
                        <i className="bi bi-plus-lg me-1" aria-hidden="true"></i>{foto ? "Cambiar foto" : "Foto"}
                      </label>
                      {foto && (
                        <button type="button" className="btn btn-sm btn-link text-danger px-1"
                          aria-label={`Quitar foto en ${materialNombre}`} onClick={() => setFoto(null)}>
                          <i className="bi bi-x-lg" aria-hidden="true"></i>
                        </button>
                      )}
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
