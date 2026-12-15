import React, { useState } from "react";

import { enlaceInvitacion } from "../utils/invitaciones.js";

/** Enlace listo para copiar y aviso de si además salió el correo. */
export default function EnlaceInvitacion({ invitacion }) {
  const [aviso, setAviso] = useState("");
  if (!invitacion?.token) return null;
  const enlace = enlaceInvitacion(invitacion.token);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setAviso("Enlace copiado.");
    } catch {
      setAviso("No se pudo copiar. Selecciona el enlace y cópialo a mano.");
    }
  };

  return (
    <div className="alert alert-success mb-0">
      <div className="fw-semibold mb-1">Invitación lista para {invitacion.email}</div>
      <div className="small mb-2">
        {invitacion.correoEnviado
          ? "Ya le enviamos el enlace por correo. También puedes copiarlo y compartirlo."
          : "El correo no se envió. Copia el enlace y compártelo con la persona."}
      </div>
      <div className="d-flex gap-2 align-items-center">
        <input className="form-control form-control-sm" aria-label="Enlace de invitación" value={enlace} readOnly
          onFocus={(event) => event.target.select()} />
        <button type="button" className="btn btn-sm btn-outline-success text-nowrap" onClick={copiar}>
          Copiar enlace
        </button>
      </div>
      {aviso && <div className="small mt-2" role="status">{aviso}</div>}
    </div>
  );
}
