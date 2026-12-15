import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerLogoDocumentoUrl } from "../../../utils/documentLogo.js";
import {
  obtenerInsumoPorId,
  crearInsumo,
  actualizarInsumo,
  eliminarInsumo,
  ajustarStock
} from "../services/insumos.js";
import { obtenerTiposInsumo } from "../services/tiposInsumo.js";
import { obtenerAlmacenes } from "../../almacen/almacenes/services/almacenes.js";
import { obtenerUnidadesMedida, crearUnidadMedida } from "../../unidades-medida/services/unidadMedidas.js";
import { getUser } from "../../auth/services/authService.js";
import Toast from "../../../components/ui/Toast.jsx";
import { Ean13BarcodeSvg } from "../components/barcode/Ean13Barcode.jsx";
import { obtenerBitsEan13 } from "../components/barcode/ean13Utils.js";
import {
  puedeAjustarStockManual,
  puedeGestionarCatalogoInsumos
} from "../utils/costosPermisos.js";
import { describirOrigenCosto, EXPLICACION_COSTO_COTIZACION } from "../utils/costosAlertas.js";
import "./InsumoForm.css";

export default function InsumoForm({ 
  insumoId,     // para la página
  insumo,       // para el modal
  onSave,       // para el modal
  onCancel,     // para el modal
  onStockAdjusted,
  errores: erroresExternos = {}  // para el modal
}) {
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [erroresBackend, setErroresBackend] = useState({});
  const [unidadesMedida, setUnidadesMedida] = useState([]);
  const [tiposInsumo, setTiposInsumo] = useState([]);
  const [almacenes, setAlmacenes] = useState([]);
  const [mostrarCrearUnidad, setMostrarCrearUnidad] = useState(false);
  const [creandoUnidad, setCreandoUnidad] = useState(false);
  const [nuevaUnidadRapida, setNuevaUnidadRapida] = useState({
    nombre: "",
    simbolo: "",
    tipo: ""
  });
  const [erroresUnidadRapida, setErroresUnidadRapida] = useState({});
  const [ajusteStock, setAjusteStock] = useState(null);
  const [guardandoAjuste, setGuardandoAjuste] = useState(false);
  const [erroresAjuste, setErroresAjuste] = useState({});
  const barcodePreviewRef = useRef(null);
  
  const navigate = useNavigate();
  
  const esModal = Boolean(onSave);
  const esEdicion = Boolean(insumoId) || Boolean(insumo);
  const usuarioActual = getUser();
  const puedeGestionarInsumos = puedeGestionarCatalogoInsumos(usuarioActual);
  const puedeAjustarStock = puedeAjustarStockManual(usuarioActual);

  const [costoActual, setCostoActual] = useState(null);
  const [formData, setFormData] = useState({
    codigoBarras: "",
    nombre: "",
    descripcion: "",
    tipoInsumo: "",
    almacenId: "",
    ubicacion: "",
    fila: "",
    columna: "",
    unidadMedidaId: "",
    stockActual: 0,
    stockMinimo: 0,
    puedeEliminar: false,
    activo: true
  });

  // Cargar unidades de medida para el select
  useEffect(() => {
    const cargarUnidades = async () => {
      try {
        const data = await obtenerUnidadesMedida();
        if (data.content) {
          setUnidadesMedida(data.content);
        } else if (Array.isArray(data)) {
          setUnidadesMedida(data);
        }
      } catch (error) {
        console.error("Error cargando unidades de medida:", error);
      }
    };
    cargarUnidades();
  }, []);

  useEffect(() => {
    const cargarTipos = async () => {
      try {
        const data = await obtenerTiposInsumo({ soloActivos: true });
        const lista = Array.isArray(data) ? data : data?.content || [];
        setTiposInsumo(lista.filter(Boolean));
      } catch (error) {
        console.error("Error cargando tipos de insumo:", error);
      }
    };
    cargarTipos();
  }, []);

  useEffect(() => {
    let activo = true;
    obtenerAlmacenes({ soloActivos: true })
      .then((data) => {
        if (!activo) return;
        const lista = (Array.isArray(data) ? data : []).filter((almacen) => almacen?.id);
        setAlmacenes(lista);
        // Un insumo nuevo arranca en Generales; la encargada lo cambia si vive en otro almacén.
        const generales = lista.find((almacen) => almacen.nombre?.toLowerCase() === "generales") || lista[0];
        if (generales) {
          setFormData((prev) => (prev.almacenId ? prev : { ...prev, almacenId: generales.id }));
        }
      })
      .catch((error) => console.error("Error cargando almacenes:", error));
    return () => { activo = false; };
  }, []);

  // Cargar datos del insumo si estamos editando
  useEffect(() => {
    const cargar = async () => {
      if (esModal && insumo) {
        setFormData({
          codigoBarras: insumo.codigoBarras || "",
          nombre: insumo.nombre || "",
          descripcion: insumo.descripcion || "",
          tipoInsumo: insumo.tipoInsumo || "",
          almacenId: insumo.almacenId || "",
          ubicacion: insumo.ubicacion || "",
          fila: insumo.fila || "",
          columna: insumo.columna || "",
          unidadMedidaId: insumo.unidadMedida?.id || "",
          stockActual: insumo.stockActual || 0,
          stockMinimo: insumo.stockMinimo || 0,
          puedeEliminar: insumo.puedeEliminar || false,
          activo: insumo.activo ?? true
        });
        setCostoActual(insumo);
        return;
      }

      if (!esModal && insumoId) {
        try {
          const data = await obtenerInsumoPorId(insumoId);
          setFormData({
            codigoBarras: data.codigoBarras || "",
            nombre: data.nombre || "",
            descripcion: data.descripcion || "",
            tipoInsumo: data.tipoInsumo || "",
            almacenId: data.almacenId || "",
            ubicacion: data.ubicacion || "",
            fila: data.fila || "",
            columna: data.columna || "",
            unidadMedidaId: data.unidadMedida?.id || "",
            stockActual: data.stockActual || 0,
            stockMinimo: data.stockMinimo || 0,
            puedeEliminar: data.puedeEliminar || false,
            activo: data.activo ?? true
          });
          setCostoActual(data);
        } catch (error) {
          console.error("Error cargando:", error);
        }
      }
    };
    cargar();
  }, [insumoId, insumo, esModal]);

  const limpiarNuevaUnidad = () => {
    setNuevaUnidadRapida({
      nombre: "",
      simbolo: "",
      tipo: ""
    });
    setErroresUnidadRapida({});
  };

  const handleNuevaUnidadChange = (field, value) => {
    setNuevaUnidadRapida((prev) => ({
      ...prev,
      [field]: value
    }));

    setErroresUnidadRapida((prev) => {
      const copia = { ...prev };
      delete copia[field];
      return copia;
    });
  };

  const guardarUnidadRapida = async () => {
    const errores = {};

    if (!nuevaUnidadRapida.nombre.trim()) errores.nombre = "El nombre es obligatorio";
    if (!nuevaUnidadRapida.simbolo.trim()) errores.simbolo = "El simbolo es obligatorio";

    if (Object.keys(errores).length > 0) {
      setErroresUnidadRapida(errores);
      return;
    }

    try {
      setCreandoUnidad(true);
      const creada = await crearUnidadMedida({
        nombre: nuevaUnidadRapida.nombre.trim(),
        simbolo: nuevaUnidadRapida.simbolo.trim(),
        tipo: nuevaUnidadRapida.tipo.trim() || null
      });

      setUnidadesMedida((prev) => [creada, ...prev]);
      setFormData((prev) => ({
        ...prev,
        unidadMedidaId: String(creada.id)
      }));
      limpiarNuevaUnidad();
      setMostrarCrearUnidad(false);
      setToastType("success");
      setToastMessage("Unidad de medida creada y seleccionada");
    } catch (error) {
      setErroresUnidadRapida(error.errors || {});
      setToastType("danger");
      setToastMessage(error.message || "Error al crear la unidad de medida");
    } finally {
      setCreandoUnidad(false);
    }
  };

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : 
              (type === "number" ? parseFloat(value) || 0 : value)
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
    if (esModal) {
      e.stopPropagation();
    }

    try {
      setErroresBackend({});

      if (!puedeGestionarInsumos) {
        setToastType("danger");
        setToastMessage("No tienes permisos para guardar insumos");
        return;
      }

      let respuesta;
      const payload = { ...formData };
      payload.tipoInsumo = payload.tipoInsumo || null;
      payload.almacenId = payload.almacenId ? Number(payload.almacenId) : null;
      if (esEdicion) {
        delete payload.stockActual;
      }

      if (esEdicion) {
        const id = insumo?.id || insumoId;
        respuesta = await actualizarInsumo(id, payload);
      } else {
        respuesta = await crearInsumo(payload);
      }

      if (esModal) {
        onSave(respuesta);
      } else {
        setToastType("success");
        setToastMessage(esEdicion ? "¡Insumo actualizado con éxito!" : "¡Insumo registrado con éxito!");
        setFormData((prev) => ({
          ...prev,
          codigoBarras: respuesta?.codigoBarras || prev.codigoBarras
        }));
        setTimeout(() => navigate(esEdicion ? "/insumos" : `/insumos/${respuesta.id}`), 1500);
      }

    } catch (error) {
      if (error.errors) {
        setErroresBackend(error.errors);
      } else {
        setToastType("danger");
        setToastMessage(error.message || "Error al guardar los datos");
      }
    }
  }

  const inputClass = (field) => `form-control ${(erroresBackend[field] || erroresExternos[field]) ? "is-invalid" : "border-soft"}`;
  const selectClass = (field) => `form-select ${(erroresBackend[field] || erroresExternos[field]) ? "is-invalid" : "border-soft"}`;

  const handleCancel = () => {
    if (esModal) {
      onCancel();
    } else {
      navigate("/insumos");
    }
  };

  const handleEliminarDefinitivo = async () => {
    if (!esEdicion || !puedeGestionarInsumos || !formData.puedeEliminar) return;

    const confirmacion = window.confirm("Seguro que deseas eliminar definitivamente este insumo?");
    if (!confirmacion) return;

    try {
      await eliminarInsumo(insumo?.id || insumoId);
      setToastType("success");
      setToastMessage("Insumo eliminado definitivamente");
      window.setTimeout(() => navigate("/insumos"), 900);
    } catch (error) {
      setToastType("danger");
      setToastMessage(error.message || "No se pudo eliminar el insumo");
    }
  };

  const abrirAjusteStock = () => {
    setErroresAjuste({});
    setAjusteStock({
      nuevoStock: String(formData.stockActual ?? 0),
      motivo: ""
    });
  };

  const cerrarAjusteStock = () => {
    if (!guardandoAjuste) {
      setAjusteStock(null);
      setErroresAjuste({});
    }
  };

  const confirmarAjusteStock = async (event) => {
    event.preventDefault();
    if (!ajusteStock || !esEdicion) return;

    const stockAnterior = Number(formData.stockActual ?? 0);
    const stockNuevo = Number(ajusteStock.nuevoStock);
    const motivo = ajusteStock.motivo.trim();
    const siguientesErrores = {};

    if (!Number.isFinite(stockNuevo) || stockNuevo < 0) {
      siguientesErrores.nuevoStock = "Ingresa una cantidad válida, igual o mayor a cero.";
    } else if (stockNuevo === stockAnterior) {
      siguientesErrores.nuevoStock = "La nueva cantidad debe ser diferente al stock actual.";
    }
    if (!motivo) {
      siguientesErrores.motivo = "Escribe el motivo del ajuste.";
    }

    if (Object.keys(siguientesErrores).length > 0) {
      setErroresAjuste(siguientesErrores);
      return;
    }

    const diferencia = stockNuevo - stockAnterior;
    const tipo = diferencia > 0 ? "ENTRADA" : "SALIDA";
    const confirmado = window.confirm(
      `El stock cambiará de ${stockAnterior.toFixed(2)} a ${stockNuevo.toFixed(2)}. ` +
      `El movimiento quedará registrado en Kardex con el motivo: "${motivo}". ¿Confirmas el ajuste?`
    );
    if (!confirmado) return;

    try {
      setGuardandoAjuste(true);
      const respuesta = await ajustarStock(
        insumo?.id || insumoId,
        Math.abs(diferencia),
        tipo,
        motivo
      );
      const stockActualizado = respuesta?.stockActual ?? stockNuevo;
      setFormData((prev) => ({ ...prev, stockActual: stockActualizado }));
      setToastType("success");
      setToastMessage("Stock actualizado y movimiento registrado en Kardex.");
      setAjusteStock(null);
      setErroresAjuste({});
      await onStockAdjusted?.(respuesta);
    } catch (error) {
      setToastType("danger");
      setToastMessage(error.message || "No se pudo actualizar el stock.");
    } finally {
      setGuardandoAjuste(false);
    }
  };

  const imprimirEtiqueta = async () => {
    const bits = obtenerBitsEan13(formData.codigoBarras);
    if (!bits) return;

    const moduleWidth = 2.4;
    const barcodeWidth = 95 * moduleWidth;
    const barcodeHeight = 78;
    const rects = bits
      .split("")
      .map((bit, index) =>
        bit === "1"
          ? `<rect x="${index * moduleWidth}" y="0" width="${moduleWidth}" height="${barcodeHeight}" fill="#111827"></rect>`
          : ""
      )
      .join("");

    const ventana = window.open("", "_blank", "width=420,height=360");
    if (!ventana) return;
    const logo = (await obtenerLogoDocumentoUrl()).replaceAll("&", "&amp;").replaceAll('"', "&quot;");

    ventana.document.write(`
      <!doctype html>
          <html>
        <head>
          <title>Etiqueta ${formData.codigoBarras}</title>
          <style>
            @page { size: 76mm 38mm; margin: 0; }
            body { margin: 0; font-family: Arial, sans-serif; color: #111827; }
            .label { width: 76mm; min-height: 38mm; box-sizing: border-box; padding: 2mm 5mm; text-align: center; }
            .logo { width: 28mm; height: 5mm; object-fit: contain; margin-bottom: 1mm; }
            .name { font-size: 12px; font-weight: 700; margin-bottom: 2mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .code { font-family: monospace; font-size: 11px; letter-spacing: 1.4px; margin-top: 1mm; }
            svg { width: 100%; height: 18mm; }
          </style>
        </head>
        <body>
          <div class="label">
            <img class="logo" src="${logo}" alt="Mobilesco" />
            <div class="name">${formData.nombre || "Insumo"}</div>
            <svg viewBox="0 0 ${barcodeWidth} ${barcodeHeight}" role="img">
              <rect width="${barcodeWidth}" height="${barcodeHeight}" fill="#ffffff"></rect>
              ${rects}
            </svg>
            <div class="code">${formData.codigoBarras}</div>
          </div>
          <script>
            window.onload = function () {
              window.print();
              window.onafterprint = function () { window.close(); };
            };
          </script>
        </body>
      </html>
    `);
    ventana.document.close();
  };

  const descargarEtiquetaPng = async () => {
    const svg = barcodePreviewRef.current?.querySelector("svg");
    if (!svg) return;

    const width = Number(svg.getAttribute("width")) || 280;
    const height = Number(svg.getAttribute("height")) || 110;
    const scale = 2;

    const svgClone = svg.cloneNode(true);
    svgClone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svgClone.setAttribute("width", String(width));
    svgClone.setAttribute("height", String(height));

    const svgText = new XMLSerializer().serializeToString(svgClone);
    const svgBlob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = svgUrl;

      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });

      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;

      const context = canvas.getContext("2d");
      if (!context) return;

      context.scale(scale, scale);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      const pngBlob = await new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), "image/png");
      });

      if (!pngBlob) return;

      const pngUrl = URL.createObjectURL(pngBlob);
      const nombreArchivo = (formData.nombre || "insumo")
        .trim()
        .replace(/[\\/:*?"<>|]+/g, "")
        .replace(/\s+/g, "-")
        .toLowerCase();
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = `${nombreArchivo}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(pngUrl);
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  };

  const formShellClass = `insumo-form-shell ${esModal ? "" : "container py-4"}`;

  return (
    <div className={formShellClass}>
      <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage("")} />

      {!puedeGestionarInsumos && (
        <div className="alert alert-info">
          Puedes consultar el insumo, pero solo Almacen, Dev/Admin y Subdireccion administrativa pueden crear, editar o eliminar.
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="card shadow-sm border-0 mb-4 insumo-form-card">
          <div className="card-body">
            <fieldset className="border-0 p-0 m-0" disabled={!puedeGestionarInsumos}>
            <div className="insumo-section-card insumo-section-card--base mb-3">
              <div className="insumo-section-head">
                <div>
                  <div className="insumo-section-kicker">Datos generales</div>
                  <h6 className="mb-0">Identificación y descripción</h6>
                </div>
                <i className="bi bi-box-seam"></i>
              </div>
              <div className="row g-3">
                <div className="col-lg-4">
                  <label className="form-label fw-semibold">
                    Nombre del Insumo <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    name="nombre"
                    className={inputClass("nombre")}
                    value={formData.nombre}
                    onChange={handleChange}
                    placeholder="Ej: Tornillos, Tubo, Tela..."
                  />
                  <div className="invalid-feedback">{erroresBackend.nombre || erroresExternos.nombre}</div>
                </div>

                <div className="col-lg-4">
                  <label className="form-label fw-semibold">
                    Unidad de Medida <span className="text-danger">*</span>
                  </label>
                  <div className="insumo-unidad-select-group">
                    <select
                      name="unidadMedidaId"
                      className={`${selectClass("unidadMedidaId")} insumo-unidad-select`}
                      value={formData.unidadMedidaId}
                      onChange={handleChange}
                    >
                      <option value="">Selecciona una unidad...</option>
                      {unidadesMedida.map((um) => (
                        <option key={um.id} value={um.id}>
                          {um.nombre} ({um.simbolo})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-outline-secondary insumo-unidad-add-btn"
                      onClick={() => setMostrarCrearUnidad((prev) => !prev)}
                      aria-label="Crear nueva unidad de medida"
                      title="Crear nueva unidad de medida"
                    >
                      <i className="bi bi-plus-lg"></i>
                    </button>
                  </div>
                  <div className="invalid-feedback">{erroresBackend.unidadMedidaId || erroresExternos.unidadMedidaId}</div>
                  {mostrarCrearUnidad && (
                    <div className="insumo-unidad-quick-create mt-3">
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                        <div className="fw-bold text-secondary">
                          <i className="bi bi-rulers me-2"></i>
                          Nueva unidad de medida
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => {
                            limpiarNuevaUnidad();
                            setMostrarCrearUnidad(false);
                          }}
                        >
                          Cerrar
                        </button>
                      </div>

                      <div className="row g-2">
                        <div className="col-md-5">
                          <label className="form-label fw-semibold">Nombre *</label>
                          <input
                            className={`form-control ${erroresUnidadRapida.nombre ? "is-invalid" : ""}`}
                            value={nuevaUnidadRapida.nombre}
                            onChange={(e) => handleNuevaUnidadChange("nombre", e.target.value)}
                            placeholder="Kilogramo"
                          />
                          <div className="invalid-feedback">{erroresUnidadRapida.nombre}</div>
                        </div>
                        <div className="col-md-3">
                          <label className="form-label fw-semibold">Simbolo *</label>
                          <input
                            className={`form-control ${erroresUnidadRapida.simbolo ? "is-invalid" : ""}`}
                            value={nuevaUnidadRapida.simbolo}
                            onChange={(e) => handleNuevaUnidadChange("simbolo", e.target.value)}
                            placeholder="kg"
                          />
                          <div className="invalid-feedback">{erroresUnidadRapida.simbolo}</div>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label fw-semibold">Tipo</label>
                          <input
                            className="form-control"
                            value={nuevaUnidadRapida.tipo}
                            onChange={(e) => handleNuevaUnidadChange("tipo", e.target.value)}
                            placeholder="Peso, pieza..."
                          />
                        </div>
                        <div className="col-12 d-flex justify-content-end gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={limpiarNuevaUnidad}
                          >
                            Limpiar
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={guardarUnidadRapida}
                            disabled={creandoUnidad}
                          >
                            {creandoUnidad ? "Creando..." : "Crear unidad"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="col-lg-4">
                  <label className="form-label fw-semibold">
                    Tipo de Insumo <span className="text-muted">(Opcional)</span>
                  </label>
                  <select
                    name="tipoInsumo"
                    className={selectClass("tipoInsumo")}
                    value={formData.tipoInsumo}
                    onChange={handleChange}
                  >
                    <option value="">Selecciona un tipo...</option>
                    {tiposInsumo.map((tipo) => (
                      <option key={tipo.id || tipo.codigo} value={tipo.codigo}>
                        {tipo.nombre}
                      </option>
                    ))}
                  </select>
                  <div className="form-text">Si no aplica, puedes dejarlo vacío.</div>
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold">Descripción</label>
                  <textarea
                    name="descripcion"
                    className={inputClass("descripcion")}
                    value={formData.descripcion || ""}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Descripción detallada del insumo..."
                  />
                  <div className="invalid-feedback">{erroresBackend.descripcion || erroresExternos.descripcion}</div>
                </div>
              </div>
            </div>

            <div className="insumo-section-card insumo-section-card--location mb-3">
              <div className="insumo-section-head">
                <div>
                  <div className="insumo-section-kicker">Ubicación</div>
                  <h6 className="mb-0">Dónde se guarda el insumo</h6>
                </div>
                <i className="bi bi-geo-alt"></i>
              </div>
              <div className="row g-3">
                <div className="col-lg-4">
                  <label className="form-label fw-semibold" htmlFor="insumo-almacen">Almacén</label>
                  <select
                    id="insumo-almacen"
                    name="almacenId"
                    className={selectClass("almacenId")}
                    value={formData.almacenId}
                    onChange={handleChange}
                  >
                    {!formData.almacenId && <option value="">Selecciona un almacén...</option>}
                    {formData.almacenId && !almacenes.some((almacen) => String(almacen.id) === String(formData.almacenId)) && (
                      <option value={formData.almacenId}>{costoActual?.almacenNombre || "Almacén actual"}</option>
                    )}
                    {almacenes.map((almacen) => (
                      <option key={almacen.id} value={almacen.id}>
                        {almacen.nombre}
                      </option>
                    ))}
                  </select>
                  <div className="invalid-feedback">{erroresBackend.almacenId || erroresExternos.almacenId}</div>
                </div>

                <div className="col-lg-4">
                  <label className="form-label fw-semibold">Ubicación</label>
                  <input
                    type="text"
                    name="ubicacion"
                    className={inputClass("ubicacion")}
                    value={formData.ubicacion}
                    onChange={handleChange}
                    placeholder="Ej: Estante 3, anaquel B..."
                  />
                </div>

                <div className="col-md-6 col-lg-2">
                  <label className="form-label fw-semibold">Fila</label>
                  <input
                    type="text"
                    name="fila"
                    className={inputClass("fila")}
                    value={formData.fila}
                    onChange={handleChange}
                    placeholder="A01"
                  />
                </div>

                <div className="col-md-6 col-lg-2">
                  <label className="form-label fw-semibold">Columna</label>
                  <input
                    type="text"
                    name="columna"
                    className={inputClass("columna")}
                    value={formData.columna}
                    onChange={handleChange}
                    placeholder="B02"
                  />
                </div>
              </div>
            </div>

            <div className="insumo-section-card insumo-section-card--inventory">
              <div className="insumo-section-head">
                <div>
                  <div className="insumo-section-kicker">Inventario</div>
                  <h6 className="mb-0">Stock y estado</h6>
                </div>
                <i className="bi bi-archive"></i>
              </div>
              <div className="row g-3 align-items-end">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Stock Actual</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="stockActual"
                    className={inputClass("stockActual")}
                    value={formData.stockActual}
                    readOnly={esEdicion}
                    onChange={handleChange}
                  />
                  {esEdicion ? (
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
                      <small className="text-muted">
                        Todo ajuste queda registrado en Kardex.
                      </small>
                      {puedeAjustarStock && (
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={abrirAjusteStock}
                        >
                          <i className="bi bi-arrow-left-right me-1"></i>
                          Ajustar stock
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">Stock Mínimo</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="stockMinimo"
                    className={inputClass("stockMinimo")}
                    value={formData.stockMinimo}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold" htmlFor="insumoCostoCotizacion">Costo de cotización</label>
                  <input
                    id="insumoCostoCotizacion"
                    type="text"
                    className="form-control"
                    value={Number(costoActual?.costoCotizacion || 0) > 0
                      ? new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(costoActual.costoCotizacion))
                      : "Sin costo"}
                    readOnly
                    disabled
                  />
                  <small className="text-muted d-block mt-1">
                    {esEdicion ? `${describirOrigenCosto(costoActual)}. ` : ""}{EXPLICACION_COSTO_COTIZACION}
                  </small>
                </div>

                <div className="col-12">
                  <div className="insumo-active-strip">
                    <div className="form-check form-switch mb-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        name="activo"
                        checked={formData.activo}
                        onChange={handleChange}
                        id="activoSwitch"
                        style={{ width: "40px", height: "20px", cursor: "pointer" }}
                      />
                    </div>
                    <div className="ms-3">
                      <label className="form-check-label fw-semibold d-block" htmlFor="activoSwitch" style={{ cursor: "pointer" }}>
                        Insumo {formData.activo ? "Activo" : "Inactivo"}
                      </label>
                      <small className="text-muted">
                        {formData.activo
                          ? "El insumo está habilitado para su uso"
                          : "El insumo está deshabilitado"}
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </fieldset>
          </div>
        </div>

        {formData.codigoBarras && (
          <div className="card insumo-barcode-card mb-4">
            <div className="card-header insumo-barcode-header py-3 d-flex align-items-center justify-content-between">
              <h5 className="mb-0 text-secondary">
                <i className="bi bi-upc-scan me-2"></i>Codigo de barras
              </h5>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={descargarEtiquetaPng}>
                  <i className="bi bi-download me-1"></i>
                  Descargar PNG
                </button>
                <button type="button" className="btn btn-outline-success btn-sm" onClick={imprimirEtiqueta}>
                  <i className="bi bi-printer me-1"></i>
                  Imprimir etiqueta
                </button>
              </div>
            </div>
            <div className="card-body">
              <div className="row g-3 align-items-center">
                <div className="col-md-5">
                  <div className="insumo-barcode-preview" ref={barcodePreviewRef}>
                    <Ean13BarcodeSvg
                      value={formData.codigoBarras}
                      title={formData.nombre || "Insumo"}
                    />
                    <div className="insumo-barcode-number">{formData.codigoBarras}</div>
                  </div>
                </div>
                <div className="col-md-7">
                  <label className="form-label fw-semibold">Numero de codigo de barras</label>
                  <input
                    type="text"
                    className="form-control border-soft"
                    value={formData.codigoBarras}
                    readOnly
                  />
                  <small className="text-muted d-block mt-2">
                    Se genera automaticamente al crear el insumo y queda listo para imprimir etiquetas.
                  </small>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="insumo-form-actions d-flex justify-content-end align-items-center">
          <div className="gap-2 d-flex flex-wrap justify-content-end">
            {esEdicion && puedeGestionarInsumos && formData.puedeEliminar && (
              <button
                type="button"
                className="btn btn-outline-danger px-4"
                onClick={handleEliminarDefinitivo}
              >
                <i className="bi bi-trash me-1"></i>
                Eliminar
              </button>
            )}
            <button 
              type="button" 
              className="btn btn-light px-4" 
              onClick={handleCancel}
            >
              Cancelar
            </button>
            {puedeGestionarInsumos && (
              <button
                type="submit"
                className="btn btn-primary px-5 fw-bold"
              >
                {esEdicion ? 'Guardar Cambios' : 'Guardar'}
              </button>
            )}
          </div>
        </div>
      </form>

      {ajusteStock && (
        <>
          <div className="modal-backdrop fade show"></div>
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ajusteStockTitulo"
          >
            <div className="modal-dialog modal-dialog-centered">
              <form className="modal-content border-0 shadow-lg" onSubmit={confirmarAjusteStock} noValidate>
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title mb-1" id="ajusteStockTitulo">Ajustar stock</h5>
                    <small className="text-muted">{formData.nombre}</small>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    onClick={cerrarAjusteStock}
                    disabled={guardandoAjuste}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="alert alert-light border d-flex align-items-center justify-content-between mb-3">
                    <span className="text-muted">Stock actual</span>
                    <strong>{Number(formData.stockActual ?? 0).toFixed(2)}</strong>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold" htmlFor="nuevoStockAjuste">
                      Nueva cantidad *
                    </label>
                    <input
                      id="nuevoStockAjuste"
                      type="number"
                      min="0"
                      step="0.01"
                      className={`form-control ${erroresAjuste.nuevoStock ? "is-invalid" : ""}`}
                      value={ajusteStock.nuevoStock}
                      onChange={(event) => {
                        setAjusteStock((actual) => ({ ...actual, nuevoStock: event.target.value }));
                        setErroresAjuste((actual) => ({ ...actual, nuevoStock: "" }));
                      }}
                      placeholder="0.00"
                      autoFocus
                      required
                    />
                    <div className="invalid-feedback">{erroresAjuste.nuevoStock}</div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold" htmlFor="motivoAjusteStock">
                      Motivo del ajuste *
                    </label>
                    <textarea
                      id="motivoAjusteStock"
                      className={`form-control ${erroresAjuste.motivo ? "is-invalid" : ""}`}
                      rows="3"
                      maxLength="500"
                      value={ajusteStock.motivo}
                      onChange={(event) => {
                        setAjusteStock((actual) => ({ ...actual, motivo: event.target.value }));
                        setErroresAjuste((actual) => ({ ...actual, motivo: "" }));
                      }}
                      placeholder="Ej. Conteo físico de inventario"
                      required
                    />
                    <div className="invalid-feedback">{erroresAjuste.motivo}</div>
                  </div>

                  <div className="small text-muted">
                    <i className="bi bi-journal-check me-1"></i>
                    Se guardarán en Kardex el usuario, la fecha, el stock anterior, el nuevo stock y el motivo.
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={cerrarAjusteStock} disabled={guardandoAjuste}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={guardandoAjuste}>
                    {guardandoAjuste ? "Actualizando..." : "Revisar y confirmar"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

