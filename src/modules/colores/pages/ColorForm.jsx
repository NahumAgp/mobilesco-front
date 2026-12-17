import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { colorGateway } from "../services/colorGateway.js";
import Toast from "../../../components/ui/Toast.jsx";
import "./ColorPage.css";
import "../../../styles/fichaCatalogo.css";
import { useGeneratedCatalogCode } from "../../../hooks/useGeneratedCatalogCode.js";
import ColorPickerEditor from "../components/ColorPickerEditor.jsx";
import ColorMuestra from "../../../components/ui/ColorMuestra.jsx";
import { fondoColor, urlFotoColor } from "../../../utils/fondoColor.js";
import { getUser, hasPermission } from "../../auth/services/authService";
import FotosPorMaterial from "../components/FotosPorMaterial.jsx";
import { TIPOS_FOTO, filasFotosMaterial, validarFoto } from "../utils/fotoColor.js";
import { obtenerMaterialesActivos } from "../../materiales/services/materiales.js";

export default function ColorForm({ colorId, color, onSave, onCancel, errores: erroresExternos = {} }) {
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [erroresBackend, setErroresBackend] = useState({});

  const navigate = useNavigate();

  const esModal = Boolean(onSave);
  const esEdicion = Boolean(colorId) || Boolean(color);

  const [formData, setFormData] = useState({
    codigo: "",
    nombre: "",
    descripcion: "",
    hex: "#FF107A"
  });
  // "hex": el color de siempre; "foto": tela, chapa o textura subida como imagen.
  const [modo, setModo] = useState("hex");
  const [fotoGuardada, setFotoGuardada] = useState("");
  const [fotoNueva, setFotoNueva] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState("");
  const [errorFoto, setErrorFoto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const inputFotoRef = useRef(null);
  // Fotos por material: las guardadas, las nuevas (materialId → archivo) y las que se quitarán al guardar.
  const [fotosMaterial, setFotosMaterial] = useState([]);
  const [fotosMaterialNuevas, setFotosMaterialNuevas] = useState({});
  const [fotosMaterialQuitar, setFotosMaterialQuitar] = useState([]);
  const [materiales, setMateriales] = useState([]);
  const [errorMateriales, setErrorMateriales] = useState("");
  const [arrastrando, setArrastrando] = useState(false);
  const usuario = getUser();
  const puedeCrearMaterial = hasPermission(usuario, "ACTION_MATERIALS_CREATE");
  const puedeVerMateriales = hasPermission(usuario, "VIEW_MATERIALS");
  const { codigoGenerado, generandoCodigo } = useGeneratedCatalogCode(
    formData.nombre,
    !esEdicion,
    colorGateway.obtenerCodigoSugerido
  );

  const mapColorToForm = (data = {}) => ({
    codigo: data.codigo || "",
    nombre: data.nombre || "",
    descripcion: data.descripcion || "",
    hex: data.hex || "#FF107A"
  });

  const cargarFoto = (data = {}) => {
    setFotoGuardada(data.urlImagen || "");
    setModo(data.urlImagen ? "foto" : "hex");
    setFotosMaterial(Array.isArray(data.imagenesPorMaterial) ? data.imagenesPorMaterial : []);
    setFotosMaterialNuevas({});
    setFotosMaterialQuitar([]);
  };

  useEffect(() => {
    let vigente = true;
    obtenerMaterialesActivos()
      .then((lista) => {
        if (!vigente) return;
        const items = Array.isArray(lista) ? lista : lista?.content || [];
        setMateriales([...items].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es")));
      })
      .catch(() => vigente && setErrorMateriales("No se pudieron cargar los materiales."));
    return () => { vigente = false; };
  }, []);

  function elegirFotoMaterial(materialId, archivo) {
    setFotosMaterialNuevas((prev) => ({ ...prev, [materialId]: archivo }));
    setFotosMaterialQuitar((prev) => prev.filter((id) => id !== materialId));
  }

  // Una foto nueva se descarta; una guardada se marca para quitarse al guardar.
  function quitarFotoMaterial(materialId) {
    if (fotosMaterialNuevas[materialId]) {
      setFotosMaterialNuevas((prev) => {
        const copia = { ...prev };
        delete copia[materialId];
        return copia;
      });
      return;
    }
    setFotosMaterialQuitar((prev) => (prev.includes(materialId) ? prev : [...prev, materialId]));
  }

  useEffect(() => {
    const cargar = async () => {
      if (esModal && color) {
        setFormData(mapColorToForm(color));
        cargarFoto(color);
        return;
      }

      if (!esModal && colorId) {
        try {
          const data = await colorGateway.obtenerColorPorId(colorId);
          setFormData(mapColorToForm(data));
          cargarFoto(data);
        } catch (error) {
          console.error("Error cargando:", error);
        }
      }
    };

    cargar();
  }, [colorId, color, esModal]);

  useEffect(() => {
    if (!fotoNueva) {
      setVistaPrevia("");
      return undefined;
    }
    const url = URL.createObjectURL(fotoNueva);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [fotoNueva]);

  function agregarMaterialCreado(material) {
    setMateriales((prev) => [...prev, material]
      .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es")));
  }

  function recibirFotoGeneral(archivo) {
    if (!archivo) return;
    const problema = validarFoto(archivo);
    setErrorFoto(problema);
    if (problema) return;
    setFotoNueva(archivo);
  }

  function elegirFoto(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    recibirFotoGeneral(archivo);
  }



  // Primero descarta la foto recién elegida; si no hay, quita la que ya estaba guardada.
  function quitarFotoElegida() {
    if (fotoNueva) setFotoNueva(null);
    else setFotoGuardada("");
    setErrorFoto("");
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    if (erroresBackend[name]) {
      setErroresBackend((prev) => {
        const copia = { ...prev };
        delete copia[name];
        return copia;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (guardando) return;

    const fotoFinal = fotoNueva || fotoGuardada;
    if (modo === "foto" && !fotoFinal) {
      setErrorFoto("Elige la foto del color o cambia a «Color».");
      return;
    }

    setGuardando(true);
    try {
      setErroresBackend({});

      const dataToSend = {
        nombre: formData.nombre?.trim() || "",
        descripcion: formData.descripcion?.trim() || "",
        hex: formData.hex?.trim() || ""
      };
      if (esEdicion) {
        dataToSend.codigo = formData.codigo?.toString().trim() || "";
      }

      let respuesta;
      if (esEdicion) {
        const id = color?.id || colorId;
        respuesta = await colorGateway.actualizarColor(id, dataToSend);
      } else {
        respuesta = await colorGateway.crearColor(dataToSend);
      }

      const idGuardado = respuesta?.id || color?.id || colorId;
      try {
        if (modo === "foto" && fotoNueva) {
          respuesta = await colorGateway.subirFotoColor(idGuardado, fotoNueva);
        } else if (modo === "hex" && respuesta?.urlImagen) {
          respuesta = await colorGateway.quitarFotoColor(idGuardado);
        }
        for (const materialId of fotosMaterialQuitar) {
          if (!fotosMaterialNuevas[materialId]) {
            respuesta = await colorGateway.quitarFotoMaterialColor(idGuardado, materialId);
          }
        }
        for (const [materialId, archivo] of Object.entries(fotosMaterialNuevas)) {
          respuesta = await colorGateway.subirFotoMaterialColor(idGuardado, materialId, archivo);
        }
      } catch (errorDeFoto) {
        // El color ya quedó guardado; solo falló la foto. Se queda en el formulario para reintentar.
        setErrorFoto(errorDeFoto.message || "No se pudo guardar la foto.");
        if (!esModal) {
          setToastType("warning");
          setToastMessage("El color se guardó, pero la foto no. Revisa el archivo e inténtalo de nuevo.");
          if (!esEdicion && idGuardado) {
            navigate(`/colores/${idGuardado}`, { replace: true });
          }
        }
        return;
      }

      if (esModal) {
        onSave(respuesta);
      } else {
        setToastType("success");
        setToastMessage(esEdicion ? "Color actualizado con exito" : "Color registrado con exito");
        setTimeout(() => navigate("/colores"), 1500);
      }
    } catch (error) {
      if (error.errors) {
        setErroresBackend(error.errors);
      } else if (esModal) {
        console.error("Error en modal:", error);
      } else {
        setToastType("danger");
        setToastMessage(error.message || "Error al guardar los datos");
      }
    } finally {
      setGuardando(false);
    }
  }

  const inputClass = (field) =>
    `form-control ${(erroresBackend[field] || erroresExternos[field]) ? "is-invalid" : "border-soft"}`;

  const handleCancel = () => {
    if (esModal) {
      onCancel();
    } else {
      navigate("/colores");
    }
  };

  const handleEliminar = async () => {
    if (!esEdicion || esModal) return;

    const confirmado = window.confirm("¿Seguro que deseas eliminar este color?");
    if (!confirmado) return;

    const id = color?.id || colorId;
    if (!id) {
      setToastType("danger");
      setToastMessage("No se encontro el ID del color para eliminar.");
      return;
    }

    try {
      await colorGateway.eliminarColor(id);
      setToastType("success");
      setToastMessage("Color eliminado con exito");
      setTimeout(() => navigate("/colores"), 1200);
    } catch (error) {
      setToastType("danger");
      setToastMessage(error.message || "No se pudo eliminar el color");
    }
  };

  const fotoGeneral = modo === "foto" ? (vistaPrevia || urlFotoColor(fotoGuardada)) : "";
  const filasPreview = filasFotosMaterial({
    guardadas: fotosMaterial,
    nuevas: fotosMaterialNuevas,
    quitadas: fotosMaterialQuitar,
    materiales,
  });
  const nombreVisible = formData.nombre?.trim() || "Nuevo color";
  const codigoVisible = esEdicion ? formData.codigo : codigoGenerado;
  const cambiosPendientes = Object.keys(fotosMaterialNuevas).length + fotosMaterialQuitar.length
    + (fotoNueva ? 1 : 0);

  return (
    <div className={`cf ${esModal ? "" : "container-fluid py-3 colores-page-shell"}`}>
      {!esModal && <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />}

      {!esModal && (
        <header className="cf-header">
          <div>
            <div className="cf-eyebrow">Catálogo · Colores</div>
            <h1 className="cf-title">
              <ColorMuestra hex={formData.hex} urlImagen={fotoGeneral} width={28} height={28} radius={8} />
              {esEdicion ? nombreVisible : "Nuevo color"}
            </h1>
            <p className="cf-subtitle">
              Un color sólido (hex) y, si quieres, fotos de cómo se ve en cada material.
            </p>
          </div>
          <button type="button" className="btn btn-outline-secondary" onClick={handleCancel}>
            <i className="bi bi-arrow-left me-1" aria-hidden="true"></i>Volver
          </button>
        </header>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-4">
          <div className="col-lg-8">
            <section className="cf-card" aria-labelledby="cf-datos">
              <div className="cf-card-head">
                <div>
                  <h2 className="cf-card-title" id="cf-datos"><span className="cf-step">1</span>Datos del color</h2>
                </div>
              </div>
              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label" htmlFor="cf-nombre">
                    Nombre <span className="text-danger">*</span>
                  </label>
                  <input
                    id="cf-nombre"
                    type="text"
                    name="nombre"
                    className={inputClass("nombre")}
                    value={formData.nombre}
                    onChange={handleChange}
                    placeholder="Ej: Rosa Intenso"
                    maxLength={30}
                  />
                  <div className="invalid-feedback">{erroresBackend.nombre || erroresExternos.nombre}</div>
                </div>

                <div className="col-md-5">
                  <label className="form-label" htmlFor="cf-codigo">
                    Código <span className="text-danger">*</span>
                  </label>
                  <div className="cf-code">
                    <input
                      id="cf-codigo"
                      type="text"
                      name="codigo"
                      className={`${inputClass("codigo")} ${!esEdicion ? "bg-light text-secondary" : ""}`}
                      value={codigoVisible}
                      onChange={handleChange}
                      readOnly={!esEdicion}
                      maxLength="10"
                      placeholder={generandoCodigo ? "Generando..." : "Automatico"}
                    />
                    {!esEdicion && <span className="cf-code-auto"><i className="bi bi-magic me-1" aria-hidden="true"></i>Automático</span>}
                  </div>
                  <div className="invalid-feedback d-block">{erroresBackend.codigo || erroresExternos.codigo}</div>
                </div>

                <div className="col-12">
                  <label className="form-label" htmlFor="cf-descripcion">
                    Descripción <span className="text-muted fw-normal">(opcional)</span>
                  </label>
                  <textarea
                    id="cf-descripcion"
                    name="descripcion"
                    className={inputClass("descripcion")}
                    value={formData.descripcion}
                    onChange={handleChange}
                    placeholder="Descripcion opcional del color"
                    rows="2"
                    maxLength={255}
                  />
                  <div className="invalid-feedback">{erroresBackend.descripcion || erroresExternos.descripcion}</div>
                </div>
              </div>
            </section>

            <section className="cf-card" aria-labelledby="cf-apariencia">
              <div className="cf-card-head">
                <div>
                  <h2 className="cf-card-title" id="cf-apariencia"><span className="cf-step">2</span>¿Cómo se muestra?</h2>
                  <p className="cf-card-sub">Se usa en productos, catálogo y hoja de costos.</p>
                </div>
              </div>

              <div className="cf-modos" role="radiogroup" aria-label="Cómo se muestra el color">
                <label className="cf-modo">
                  <input
                    type="radio"
                    name="modoColor"
                    aria-label="Color"
                    checked={modo === "hex"}
                    onChange={() => { setModo("hex"); setErrorFoto(""); }}
                  />
                  <span className="cf-modo-icono"><i className="bi bi-palette" aria-hidden="true"></i></span>
                  <span>
                    <strong>Color sólido</strong>
                    <small>Solo el hexadecimal</small>
                  </span>
                  <i className="bi bi-check-circle-fill cf-modo-check" aria-hidden="true"></i>
                </label>
                <label className="cf-modo">
                  <input
                    type="radio"
                    name="modoColor"
                    aria-label="Foto"
                    checked={modo === "foto"}
                    onChange={() => setModo("foto")}
                  />
                  <span className="cf-modo-icono"><i className="bi bi-image" aria-hidden="true"></i></span>
                  <span>
                    <strong>Foto</strong>
                    <small>Tela, chapa o textura</small>
                  </span>
                  <i className="bi bi-check-circle-fill cf-modo-check" aria-hidden="true"></i>
                </label>
              </div>

              <input
                ref={inputFotoRef}
                type="file"
                accept={TIPOS_FOTO.join(",")}
                className="d-none"
                onChange={elegirFoto}
                aria-label="Foto del color"
              />

              {modo === "foto" && (
                <>
                  <div
                    className={`cf-drop${arrastrando ? " is-over" : ""}`}
                    role="button"
                    tabIndex={0}
                    aria-label={vistaPrevia || fotoGuardada ? "Cambiar foto general" : "Subir foto general"}
                    onClick={() => inputFotoRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        inputFotoRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
                    onDragLeave={() => setArrastrando(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setArrastrando(false);
                      recibirFotoGeneral(e.dataTransfer.files?.[0]);
                    }}
                  >
                    {vistaPrevia || fotoGuardada ? (
                      <img
                        src={vistaPrevia || urlFotoColor(fotoGuardada)}
                        alt={`Foto del color ${formData.nombre || ""}`.trim()}
                        className="cf-drop-thumb"
                      />
                    ) : (
                      <span className="cf-drop-thumb"><i className="bi bi-image" aria-hidden="true"></i></span>
                    )}
                    <span className="cf-drop-texto">
                      <strong>{vistaPrevia || fotoGuardada ? "Cambiar foto" : "Sube o arrastra la foto"}</strong>
                      <small>JPG, PNG o WEBP · hasta 20 MB. Se usa si el material no tiene foto propia.</small>
                      {(vistaPrevia || fotoGuardada) && (
                        <span className="d-block mt-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={(e) => { e.stopPropagation(); quitarFotoElegida(); }}
                          >
                            <i className="bi bi-trash3 me-1" aria-hidden="true"></i>Quitar foto
                          </button>
                        </span>
                      )}
                    </span>
                  </div>
                  {errorFoto && <div className="cf-error mb-3">{errorFoto}</div>}
                  <div className="cf-sub-label">
                    Color aproximado <span className="text-muted fw-normal">(se usa donde no cabe la foto, como el PDF)</span>
                  </div>
                </>
              )}

              <ColorPickerEditor
                value={formData.hex}
                onChange={(hex) => setFormData((prev) => ({ ...prev, hex }))}
                error={erroresBackend.hex || erroresExternos.hex}
              />
              {modo === "hex" && fotoGuardada && (
                <div className="cf-aviso">
                  <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
                  Al guardar se quitará la foto general y el color se mostrará con este hex.
                </div>
              )}
              {modo === "hex" && errorFoto && <div className="cf-error">{errorFoto}</div>}
            </section>

            <section className="cf-card" aria-labelledby="cf-materiales">
              <div className="cf-card-head">
                <div>
                  <h2 className="cf-card-title" id="cf-materiales">
                    <span className="cf-step">3</span>Fotos por material
                    <span className="text-muted fw-normal fs-6">(opcional)</span>
                  </h2>
                  <p className="cf-card-sub">
                    Para ver la textura de este color en cada material: la variante en ese material muestra su foto.
                    Si un material no tiene foto, se usa la foto general o el color.
                  </p>
                </div>
              </div>
              <FotosPorMaterial
                materiales={materiales}
                guardadas={fotosMaterial}
                nuevas={fotosMaterialNuevas}
                quitadas={fotosMaterialQuitar}
                hex={formData.hex}
                onElegir={elegirFotoMaterial}
                onQuitar={quitarFotoMaterial}
                onMaterialCreado={agregarMaterialCreado}
                puedeCrearMaterial={puedeCrearMaterial}
                puedeVerMateriales={puedeVerMateriales}
                errorMateriales={errorMateriales}
              />
            </section>
          </div>

          <aside className="col-lg-4" aria-label="Vista previa">
            <div className="cf-card cf-preview">
              <div className="cf-eyebrow">Vista previa</div>
              <div className="cf-preview-muestra" style={fondoColor({ hex: formData.hex, urlImagen: fotoGeneral })} />
              <p className="cf-preview-nombre">{nombreVisible}</p>
              <div className="cf-chips">
                {codigoVisible && <span className="cf-chip"><i className="bi bi-upc" aria-hidden="true"></i>{codigoVisible}</span>}
                <span className="cf-chip">
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: formData.hex, border: "1px solid #ccc" }} />
                  {formData.hex}
                </span>
                {fotoGeneral && <span className="cf-chip"><i className="bi bi-image" aria-hidden="true"></i>Con foto</span>}
              </div>

              <div className="cf-sub-label mb-1">Así se verá en cada material</div>
              {filasPreview.length === 0 ? (
                <p className="cf-preview-nota mt-0">
                  Todos los materiales se mostrarán con {fotoGeneral ? "la foto general" : "el color sólido"}.
                </p>
              ) : (
                <ul className="cf-preview-lista">
                  {filasPreview.map((fila) => (
                    <li key={fila.materialId}>
                      <span
                        className="cf-mini"
                        style={fondoColor({ hex: formData.hex, urlImagen: fila.pendiente ? "" : fila.url })}
                      />
                      <span className="text-truncate">{fila.nombre}</span>
                      <span className="cf-fuente">{fila.pendiente ? "Foto nueva" : "Foto propia"}</span>
                    </li>
                  ))}
                  <li>
                    <span className="cf-mini" style={fondoColor({ hex: formData.hex, urlImagen: fotoGeneral })} />
                    <span>Otros materiales</span>
                    <span className="cf-fuente">{fotoGeneral ? "Foto general" : "Color sólido"}</span>
                  </li>
                </ul>
              )}
            </div>
          </aside>
        </div>

        <div className="cf-acciones">
          <span className="cf-acciones-estado">
            {cambiosPendientes > 0
              ? `${cambiosPendientes} ${cambiosPendientes === 1 ? "foto pendiente" : "fotos pendientes"} de guardar`
              : "Los cambios se aplican al guardar"}
          </span>
          {!esModal && esEdicion && (
            <button type="button" className="btn btn-outline-danger" onClick={handleEliminar}>
              <i className="bi bi-trash3 me-1" aria-hidden="true"></i>Eliminar
            </button>
          )}
          <button type="button" className="btn btn-light" onClick={handleCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn colores-brand-primary px-4 fw-bold" disabled={guardando}>
            {guardando ? "Guardando..." : esEdicion ? "Guardar Cambios" : "Guardar"}
          </button>
        </div>
      </form>
    </div>
  );
}


