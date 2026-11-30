import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { requestPasswordRecovery, resetPassword } from "../services/authService";
import "./Login.css";

export default function PasswordRecovery() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (token && password !== confirm) { setMessage("Las contraseñas no coinciden."); return; }
    setBusy(true);
    try {
      if (token) {
        await resetPassword(token, password);
        setMessage("Contraseña actualizada. Ya puedes iniciar sesión.");
      } else {
        await requestPasswordRecovery(email);
        setMessage("Si existe una cuenta local activa con ese correo, recibirás un enlace en tu buzón.");
      }
    } catch (error) { setMessage(error.message || "No se pudo procesar la solicitud."); }
    finally { setBusy(false); }
  }

  return <div className="login-page"><div className="login-shell"><section className="login-form-panel">
    <div className="login-brand"><img src="/logo-mobilesco-firmeza.svg" alt="Mobilesco" /></div>
    <h1 className="login-title">{token ? "Nueva contraseña" : "Recuperar contraseña"}</h1>
    <div className="login-card"><form className="login-form" onSubmit={submit}>
      {token ? <>
        <div className="login-field"><label htmlFor="new-password">Nueva contraseña</label><input id="new-password" className="login-input" type="password" minLength={8} maxLength={120} required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></div>
        <div className="login-field"><label htmlFor="confirm-password">Confirmar contraseña</label><input id="confirm-password" className="login-input" type="password" required autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} /></div>
      </> : <div className="login-field"><label htmlFor="recovery-email">Correo de la cuenta</label><input id="recovery-email" className="login-input" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div>}
      {message && <div className="login-message" role="status">{message}</div>}
      <button className="login-button" type="submit" disabled={busy}>{busy ? "Procesando..." : token ? "Guardar contraseña" : "Enviar enlace"}</button>
      <p className="small mt-3">Si entras con Google, recupera tu contraseña desde <a href="https://accounts.google.com/signin/recovery">tu cuenta de Google</a>.</p>
      <Link to="/login" className="login-link">Volver al inicio de sesión</Link>
    </form></div>
  </section><aside className="login-visual-panel" aria-hidden="true" /></div></div>;
}
