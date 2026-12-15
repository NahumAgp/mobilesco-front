import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getCurrentUser, loginWithGoogle } from "../services/authService";

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/**
 * Botón de Google para entrar o para activar una invitación: el servidor decide
 * cuál de los dos casos es por el correo. Con onCredential se usa la identidad para
 * otra cosa y no se inicia sesión. No se muestra si falta VITE_GOOGLE_CLIENT_ID.
 */
export default function GoogleSignIn({ email, onCredential, onStart, onError, onFinish }) {
  const navigate = useNavigate();
  const container = useRef(null);
  const [scriptFailed, setScriptFailed] = useState(false);
  const handlers = useRef({});

  useEffect(() => {
    handlers.current = { navigate, onCredential, onStart, onError, onFinish };
  });

  useEffect(() => {
    if (!clientId) return undefined;

    const render = () => {
      if (!window.google?.accounts?.id || !container.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        login_hint: email || undefined,
        callback: async ({ credential }) => {
          handlers.current.onStart?.();
          try {
            if (handlers.current.onCredential) {
              await handlers.current.onCredential(credential);
              return;
            }
            await loginWithGoogle(credential);
            localStorage.setItem("user", JSON.stringify(await getCurrentUser()));
            handlers.current.navigate("/tablero");
          } catch (error) {
            handlers.current.onError?.(error.message || "No se pudo verificar tu cuenta de Google");
          } finally {
            handlers.current.onFinish?.();
          }
        }
      });
      container.current.replaceChildren();
      window.google.accounts.id.renderButton(container.current, {
        theme: "outline", size: "large", width: 280, locale: "es"
      });
    };

    if (window.google?.accounts?.id) {
      render();
      return undefined;
    }

    let script = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    const fail = () => setScriptFailed(true);
    script.addEventListener("load", render);
    script.addEventListener("error", fail);
    return () => {
      script.removeEventListener("load", render);
      script.removeEventListener("error", fail);
    };
  }, [email]);

  if (!clientId) return null;
  if (scriptFailed) {
    return <p className="small text-muted text-center mt-3 mb-0">No se pudo cargar el acceso con Google. Usa tu contraseña.</p>;
  }
  return <div ref={container} className="d-flex justify-content-center mt-3" aria-label="Continuar con Google" />;
}
