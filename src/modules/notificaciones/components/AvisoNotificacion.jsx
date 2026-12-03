import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { marcarNotificacionLeida, obtenerNotificaciones } from "../services/notificaciones";
import "./AvisoNotificacion.css";

/** Muestra la notificación más reciente en cuanto llega, sin tener que recargar. */
export default function AvisoNotificacion() {
  const navigate = useNavigate();
  const [item, setItem] = useState(null);

  useEffect(() => {
    const mostrar = () => obtenerNotificaciones({ page: 0, size: 1, leida: false })
      .then((data) => setItem(data.content?.[0] || null))
      .catch(() => {});
    window.addEventListener("notificaciones:nueva", mostrar);
    return () => window.removeEventListener("notificaciones:nueva", mostrar);
  }, []);

  useEffect(() => {
    if (!item) return undefined;
    const timer = setTimeout(() => setItem(null), 12000);
    return () => clearTimeout(timer);
  }, [item]);

  const abrir = async () => {
    setItem(null);
    navigate(item.ruta || "/notificaciones");
    await marcarNotificacionLeida(item.id).catch(() => {});
    window.dispatchEvent(new Event("notificaciones:actualizar"));
  };

  return (
    <div className="aviso-notificacion" role="status">
      {item && <div>
        <button type="button" onClick={abrir}><strong>{item.titulo}</strong><span>{item.mensaje}</span></button>
        <button type="button" aria-label="Cerrar aviso" onClick={() => setItem(null)}><i className="bi bi-x-lg" aria-hidden="true" /></button>
      </div>}
    </div>
  );
}
