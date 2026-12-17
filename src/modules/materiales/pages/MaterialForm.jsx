// pages/Materiales/components/MaterialForm.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { materialGateway } from "../services/materialGateway.js";
import Toast from "../../../components/ui/Toast.jsx";
import "../../../styles/fichaCatalogo.css";
import "./MaterialesPage.css";
import { useGeneratedCatalogCode } from "../../../hooks/useGeneratedCatalogCode.js";
import ColoresDelMaterial from "../components/ColoresDelMaterial.jsx";

export default function MaterialForm({ 
  materialId,     // para la página
  material,       // para el modal
  onSave,         // para el modal
  onCancel,       // para el modal
  errores: erroresExternos = {}  // para el modal
}) {
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [erroresBackend, setErroresBackend] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [guardando, setGuardando] = useState(false);
  
  const navigate = useNavigate();
  
  const esModal = Boolean(onSave);
  const esEdicion = Boolean(materialId) || Boolean(material);

  const [formData, setFormData] = useState({
    codigo: "",
    nombre: "",
    descripcion: "",
    activo: true
  });
  const { codigoGenerado, generandoCodigo } = useGeneratedCatalogCode(
    formData.nombre,
    !esEdicion,
    materialGateway.obtenerCodigoSugerido
  );

  useEffect(() => {
    const cargar = async () => {
      if (esModal && material) {
        setFormData({ ...material });
        return;
      }

      if (!esModal && materialId) {
        try {
          const data = await materialGateway.obtenerMaterialPorId(materialId);
          setFormData({ ...data });
        } catch (error) {
          console.error("Error cargando:", error);
        }
      }
    };
    cargar();
  }, [materialId, material, esModal]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));

    if (erroresBackend[name]) {
      setErroresBackend(prev => {
        const copia = { ...prev };
        delete copia[name];
        return copia;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (guardando) return;
    try {
      setGuardando(true);
      setErroresBackend({});
      setErrorGeneral("");
      const payload = {
        ...formData,
        nombre: formData.nombre?.trim() || "",
        descripcion: formData.descripcion?.trim() || null
      };
      if (esEdicion) {
        payload.codigo = formData.codigo?.trim().toUpperCase() || "";
      } else {
        delete payload.codigo;
      }

      let respuesta;
      if (esEdicion) {
        const id = material?.id || materialId;
        respuesta = await materialGateway.actualizarMaterial(id, payload);
      } else {
        respuesta = await materialGateway.crearMaterial(payload);
      }

      if (esModal) {
        onSave(respuesta);
      } else {
        setToastType("success");
        setToastMessage(esEdicion ? "¡Material actualizado con éxito!" : "¡Material registrado con éxito!");
        setTimeout(() => navigate("/materiales"), 1500);
      }

    } catch (error) {
      if (error.errors) {
        setErroresBackend(error.errors);
      } else {
        if (esModal) {
          setErrorGeneral(error.message || "No se pudo guardar el material");
        } else {
          setToastType("danger");
          setToastMessage(error.message || "Error al guardar los datos");
        }
      }
    } finally {
      setGuardando(false);
    }
  }

  async function handleEliminar() {
    const confirmacion = window.confirm("Seguro que deseas eliminar este material?");
    if (!confirmacion) return;

    try {
      const id = material?.id || materialId;
      await materialGateway.eliminarMaterial(id);
      setToastType("success");
      setToastMessage("Material eliminado correctamente");
      setTimeout(() => navigate("/materiales"), 1500);
    } catch (error) {
      setToastType("danger");
      setToastMessage(error.message || "Error al eliminar el material");
    }
  }

  const inputClass = (field) => `form-control ${(erroresBackend[field] || erroresExternos[field]) ? "is-invalid" : "border-soft"}`;

  const handleCancel = () => {
    if (esModal) {
      onCancel();
    } else {
      navigate("/materiales");
    }
  };

  const nombreVisible = formData.nombre?.trim() || "Nuevo material";
  const codigoVisible = esEdicion ? formData.codigo : codigoGenerado;
  const largoDescripcion = (formData.descripcion || "").length;

  const campos = (
    <div className="row g-3">
      <div className="col-md-8">
        <label className="form-label" htmlFor="mf-nombre">
          Nombre <span className="text-danger">*</span>
        </label>
        <input
          id="mf-nombre"
          type="text"
          name="nombre"
          className={inputClass("nombre")}
          value={formData.nombre}
          onChange={handleChange}
          placeholder="Ej: Formaica, Panelart, Polipropileno…"
          autoFocus={esModal}
        />
        <div className="invalid-feedback">{erroresBackend.nombre || erroresExternos.nombre}</div>
        <div className="form-text">Solo el material, sin color: el color se elige aparte en cada producto.</div>
      </div>

      <div className="col-md-4">
        <label className="form-label" htmlFor="mf-codigo">
          Código <span className="text-danger">*</span>
        </label>
        <div className="cf-code">
          <input
            id="mf-codigo"
            type="text"
            name="codigo"
            className={`${inputClass("codigo")} ${!esEdicion ? "bg-light text-secondary" : ""}`}
            value={codigoVisible || ""}
            onChange={handleChange}
            readOnly={!esEdicion}
            maxLength="3"
            placeholder={generandoCodigo ? "Generando..." : "Automatico"}
          />
          {!esEdicion && <span className="cf-code-auto"><i className="bi bi-magic me-1" aria-hidden="true"></i>Automático</span>}
        </div>
        <div className="invalid-feedback d-block">{erroresBackend.codigo || erroresExternos.codigo}</div>
      </div>

      <div className="col-12">
        <label className="form-label" htmlFor="mf-descripcion">
          Descripción <span className="text-muted fw-normal">(opcional)</span>
        </label>
        <textarea
          id="mf-descripcion"
          name="descripcion"
          className={inputClass("descripcion")}
          value={formData.descripcion || ""}
          onChange={handleChange}
          rows={esModal ? 2 : 3}
          maxLength={500}
          placeholder="Descripción detallada del material..."
        />
        <div className="invalid-feedback">{erroresBackend.descripcion || erroresExternos.descripcion}</div>
        <div className="form-text text-end">{largoDescripcion}/500</div>
      </div>

      <div className="col-12">
        <div className="form-check form-switch d-flex align-items-center gap-2 mb-0">
          <input
            className="form-check-input"
            type="checkbox"
            role="switch"
            name="activo"
            checked={formData.activo}
            onChange={handleChange}
            id={esModal ? "mf-activo-modal" : "mf-activo"}
          />
          <label className="form-check-label" htmlFor={esModal ? "mf-activo-modal" : "mf-activo"}>
            <strong>{formData.activo ? "Activo" : "Inactivo"}</strong>
            <span className="text-muted ms-2 small">
              {formData.activo ? "Se puede elegir en productos y colores" : "No aparece para elegir"}
            </span>
          </label>
        </div>
      </div>
    </div>
  );

  const botonGuardar = (
    <button type="submit" className="btn materiales-brand-primary px-4 fw-bold" disabled={guardando}>
      {guardando ? "Guardando..." : esEdicion ? "Guardar Cambios" : "Guardar"}
    </button>
  );

  if (esModal) {
    return (
      <form onSubmit={handleSubmit} noValidate className="cf">
        {errorGeneral && <div className="alert alert-danger py-2">{errorGeneral}</div>}
        {campos}
        <div className="d-flex justify-content-end gap-2 mt-4">
          <button type="button" className="btn btn-light" onClick={handleCancel}>
            Cancelar
          </button>
          {botonGuardar}
        </div>
      </form>
    );
  }

  return (
    <div className="cf container-fluid py-3">
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      <header className="cf-header">
        <div>
          <div className="cf-eyebrow">Catálogo · Materiales</div>
          <h1 className="cf-title">
            <span className="cf-modo-icono" aria-hidden="true"><i className="bi bi-layers"></i></span>
            {esEdicion ? nombreVisible : "Nuevo material"}
            {esEdicion && (
              <span className={`badge rounded-pill ${formData.activo ? "text-bg-success" : "text-bg-secondary"} fs-6 fw-semibold`}>
                {formData.activo ? "Activo" : "Inactivo"}
              </span>
            )}
          </h1>
          <p className="cf-subtitle">Los materiales son los mismos en todo el sistema: productos, colores e insumos.</p>
        </div>
        <button type="button" className="btn btn-outline-secondary" onClick={handleCancel}>
          <i className="bi bi-arrow-left me-1" aria-hidden="true"></i>Volver
        </button>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        <section className="cf-card" aria-labelledby="mf-datos">
          <div className="cf-card-head">
            <h2 className="cf-card-title" id="mf-datos"><i className="bi bi-box-seam" aria-hidden="true"></i>Datos del material</h2>
          </div>
          {campos}
        </section>

        {esEdicion && (material?.id || materialId) && (
          <ColoresDelMaterial materialId={material?.id || materialId} nombreMaterial={nombreVisible} />
        )}

        <div className="cf-acciones">
          <span className="cf-acciones-estado">
            {esEdicion ? `Código ${formData.codigo || "—"}` : "El código se genera con el nombre"}
          </span>
          {esEdicion && (
            <button type="button" className="btn btn-outline-danger" onClick={handleEliminar}>
              <i className="bi bi-trash3 me-1" aria-hidden="true"></i>Eliminar
            </button>
          )}
          <button type="button" className="btn btn-light" onClick={handleCancel}>
            Cancelar
          </button>
          {botonGuardar}
        </div>
      </form>
    </div>
  );
}

