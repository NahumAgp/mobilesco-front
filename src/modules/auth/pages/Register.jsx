import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getInvitation, registerWithInvitation } from "../services/authService";
import GoogleSignIn from "../components/GoogleSignIn.jsx";

const ESTADO_NO_DISPONIBLE = {
  EXPIRED: "Esta invitación venció. Pide al administrador que la renueve.",
  USED: "Esta invitación ya se usó. Inicia sesión con tu cuenta."
};

export default function Register() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tokenEnlace = params.get("token") || "";
  const [invitacion, setInvitacion] = useState(null);
  const [consultando, setConsultando] = useState(Boolean(tokenEnlace));
  const [form, setForm] = useState({
    token: tokenEnlace,
    email: "",
    password: "",
    confirmPassword: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!tokenEnlace) return undefined;
    let activo = true;
    getInvitation(tokenEnlace)
      .then((datos) => {
        if (!activo) return;
        setInvitacion(datos);
        setForm((prev) => ({ ...prev, email: datos.email }));
      })
      .catch((err) => { if (activo) setError(err.message || "No se pudo consultar la invitación."); })
      .finally(() => { if (activo) setConsultando(false); });
    return () => { activo = false; };
  }, [tokenEnlace]);

  const noDisponible = ESTADO_NO_DISPONIBLE[invitacion?.estado];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.password !== form.confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const response = await registerWithInvitation({
        token: form.token.trim(),
        email: form.email,
        password: form.password
      });

      setSuccess(response?.mensaje || "Registro creado y activado correctamente.");
      setTimeout(() => navigate("/login"), 1800);
    } catch (err) {
      setError(err.message || "No se pudo registrar la cuenta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center px-3"
      style={{
        background: "radial-gradient(circle at top, #e7fff6 0%, #f7fafc 45%, #edf7f2 100%)"
      }}
    >
      <div className="card shadow-lg border-0" style={{ width: "100%", maxWidth: 460 }}>
        <div className="card-body p-4 p-md-5">
          <div className="mb-4">
            <div className="text-uppercase text-success fw-bold small mb-2">Registro por invitación</div>
            <h2 className="fw-bold mb-2">{invitacion ? `Hola, ${invitacion.nombre}` : "Crear cuenta"}</h2>
            <p className="text-muted mb-0">
              {invitacion
                ? <>Activa tu acceso con la cuenta <strong>{invitacion.email}</strong>.</>
                : "Usa el token que te compartieron para activar tu acceso."}
            </p>
          </div>

          {consultando && <p className="text-muted">Consultando la invitación...</p>}

          {noDisponible && (
            <>
              <div className="alert alert-warning">{noDisponible}</div>
              <button type="button" className="btn btn-success w-100" onClick={() => navigate("/login")}>
                Ir al inicio de sesión
              </button>
            </>
          )}

          {!consultando && !noDisponible && (
            <>
              {invitacion && (
                <div className="mb-3">
                  <GoogleSignIn
                    email={invitacion.email}
                    onStart={() => { setError(""); setLoading(true); }}
                    onError={setError}
                    onFinish={() => setLoading(false)}
                  />
                  <p className="small text-muted text-center mt-3 mb-0">O crea una contraseña para este correo:</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="d-grid gap-3">
                {!invitacion && (
                  <>
                    <div>
                      <label className="form-label" htmlFor="registro-token">Token de invitación</label>
                      <input
                        id="registro-token"
                        type="text"
                        name="token"
                        className="form-control"
                        value={form.token}
                        onChange={handleChange}
                        disabled={loading}
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label" htmlFor="registro-email">Correo</label>
                      <input
                        id="registro-email"
                        type="email"
                        name="email"
                        className="form-control"
                        value={form.email}
                        onChange={handleChange}
                        disabled={loading}
                        autoComplete="email"
                        required
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="form-label" htmlFor="registro-password">Contraseña</label>
                  <input
                    id="registro-password"
                    type="password"
                    name="password"
                    className="form-control"
                    value={form.password}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={120}
                    required
                  />
                </div>

                <div>
                  <label className="form-label" htmlFor="registro-confirmar">Confirmar contraseña</label>
                  <input
                    id="registro-confirmar"
                    type="password"
                    name="confirmPassword"
                    className="form-control"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="new-password"
                    required
                  />
                </div>

                {error && <div className="alert alert-danger py-2 mb-0" role="alert">{error}</div>}
                {success && <div className="alert alert-success py-2 mb-0" role="status">{success}</div>}

                <button type="submit" className="btn btn-success w-100" disabled={loading}>
                  {loading ? "Registrando..." : "Registrar cuenta"}
                </button>

                <button type="button" className="btn btn-link text-decoration-none" onClick={() => navigate("/login")}>
                  Volver al inicio de sesión
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
