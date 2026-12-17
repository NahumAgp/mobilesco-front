import { useEffect, useState } from "react";
import ConfirmationDialog from "../../../components/ui/ConfirmationDialog.jsx";
import {
  eliminarModelo,
  quitarModeloDeLista,
  revisarEliminacionModelo
} from "../services/modelos.js";
import { describirMovimientos, plural } from "../utils/eliminacion.js";

/**
 * Confirma la eliminación de un modelo. Si no tiene ventas ni movimientos se borra con todos sus productos;
 * si los tiene, ofrece quitarlo de la lista (queda inactivo y conserva su historial).
 */
export default function EliminarModeloDialog({ modelo, onCerrar, onEliminado, onError }) {
  const [revision, setRevision] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const modeloId = modelo?.id;

  useEffect(() => {
    if (!modeloId) return undefined;
    let vigente = true;
    setRevision(null);
    revisarEliminacionModelo(modeloId)
      .then((datos) => {
        if (vigente) setRevision(datos);
      })
      .catch((error) => {
        if (!vigente) return;
        onError?.(error?.message || "No se pudo revisar si el modelo se puede eliminar.");
        onCerrar?.();
      });
    return () => {
      vigente = false;
    };
  }, [modeloId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!modeloId) return null;

  const nombre = [modelo.codigo, modelo.nombre].filter(Boolean).join(" · ") || `#${modeloId}`;
  const cargando = !revision;
  const puedeEliminar = Boolean(revision?.puedeEliminar);

  let titulo = "Eliminar modelo";
  let mensaje = "Revisando ventas y movimientos del modelo…";
  let etiqueta = "Eliminar";
  if (revision && puedeEliminar) {
    titulo = `¿Eliminar el modelo ${nombre}?`;
    mensaje = revision.productos > 0
      ? `Se borrará junto con ${plural(revision.productos, "producto", "productos")} (variantes, insumos, operaciones e imágenes). No se puede deshacer.`
      : "Se borrará el modelo. No se puede deshacer.";
  } else if (revision) {
    titulo = `No se puede eliminar ${nombre}`;
    mensaje = `Tiene ${describirMovimientos(revision)}. ¿Quieres quitarlo de la lista? Quedará inactivo, igual que sus productos, y conservará su historial.`;
    etiqueta = "Quitar de la lista";
  }

  const confirmar = async () => {
    setProcesando(true);
    try {
      if (puedeEliminar) {
        await eliminarModelo(modeloId);
        onEliminado?.("Modelo eliminado");
      } else {
        await quitarModeloDeLista(modeloId);
        onEliminado?.("Modelo quitado de la lista");
      }
    } catch (error) {
      onError?.(error?.message || "No se pudo eliminar el modelo.");
      onCerrar?.();
    } finally {
      setProcesando(false);
    }
  };

  return (
    <ConfirmationDialog
      open
      title={titulo}
      message={mensaje}
      confirmLabel={etiqueta}
      variant="danger"
      loading={cargando || procesando}
      onConfirm={confirmar}
      onCancel={onCerrar}
    />
  );
}
