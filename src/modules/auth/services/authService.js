import request from "../../../services/api";
import { API_PATHS } from "../../../config/apiPaths";

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
}

// ============================
// LOGIN
// ============================
export async function login(credentials) {

  const data = await request(API_PATHS.AUTH_LOGIN, {
    method: "POST",
    body: JSON.stringify(credentials)
  });

  saveSessionTokens(data);

  return data;
}

function saveSessionTokens(data) {
  localStorage.setItem("token", data.accessToken);
  if (data.refreshToken) {
    localStorage.setItem("refreshToken", data.refreshToken);
  } else {
    localStorage.removeItem("refreshToken");
  }

}

export async function loginWithGoogle(idToken) {
  const data = await request(API_PATHS.AUTH_GOOGLE, {
    method: "POST", body: JSON.stringify({ idToken })
  });
  saveSessionTokens(data);
  return data;
}

export function requestPasswordRecovery(email) {
  return request(API_PATHS.AUTH_PASSWORD_RECOVERY, { method: "POST", body: JSON.stringify({ email }) });
}

/** Devuelve { token, email }: el token autoriza fijar una contraseña nueva, no inicia sesión. */
export function verifyRecoveryWithGoogle(idToken) {
  return request(API_PATHS.AUTH_PASSWORD_RECOVERY_GOOGLE, { method: "POST", body: JSON.stringify({ idToken }) });
}

export function resetPassword(token, password) {
  return request(API_PATHS.AUTH_PASSWORD_RESET, { method: "POST", body: JSON.stringify({ token, password }) });
}

// ============================
// REGISTRO POR INVITACION
// ============================
export async function registerWithInvitation(payload) {
  return request(API_PATHS.AUTH_REGISTER, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getInvitation(token) {
  return request(API_PATHS.AUTH_INVITATION, { method: "POST", body: JSON.stringify({ token }) });
}

// ============================
// OBTENER USUARIO ACTUAL
// ============================
export function getCurrentUser() {
  return request(API_PATHS.AUTH_ME);
}

let currentUserSyncPromise = null;

export function syncCurrentUser() {
  if (!isAuthenticated()) {
    return Promise.resolve(null);
  }

  if (!currentUserSyncPromise) {
    currentUserSyncPromise = getCurrentUser()
      .then((user) => {
        const nextSnapshot = JSON.stringify(user);
        const previousSnapshot = localStorage.getItem("user");
        localStorage.setItem("user", nextSnapshot);
        if (previousSnapshot !== nextSnapshot) {
          window.dispatchEvent(new Event("userUpdated"));
        }
        return user;
      })
      .finally(() => {
        currentUserSyncPromise = null;
      });
  }

  return currentUserSyncPromise;
}

// ============================
// ROLES DISPONIBLES
// ============================
export function getAvailableRoles() {
  return request(API_PATHS.AUTH_ROLES);
}

export function getPermissions() {
  return request(API_PATHS.AUTH_PERMISOS);
}

export function getRolesConfig(params = {}) {
  return request(`${API_PATHS.AUTH_ROLES_CONFIG}${buildQuery(params)}`);
}

export function createRole(payload) {
  return request(API_PATHS.AUTH_ROLES_CONFIG, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateRole(id, payload) {
  return request(`${API_PATHS.AUTH_ROLES_CONFIG}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export function getAccessUsers(params = {}) {
  return request(`${API_PATHS.AUTH_USUARIOS}${buildQuery(params)}`);
}

export function createAccessUser(payload) {
  return request(API_PATHS.AUTH_USUARIOS, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateAccessUser(id, payload) {
  return request(`${API_PATHS.AUTH_USUARIOS}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export function deactivateAccessUser(id) {
  return request(`${API_PATHS.AUTH_USUARIOS}/${id}/desactivar`, {
    method: "POST"
  });
}

const FULL_ACCESS_ROLES = new Set([
  "ADMIN",
  "DIRECTOR_GENERAL",
  "SUBDIRECCION_ADMINISTRATIVA"
]);

function normalizeRole(role) {
  return String(role || "").trim().toUpperCase().replaceAll(" ", "_").replace(/^ROLE_/, "");
}

export function hasFullAccessRole(user) {
  return (user?.roles || []).some((role) => FULL_ACCESS_ROLES.has(normalizeRole(role)));
}

export function hasPermission(user, permission) {
  if (!permission) {
    return true;
  }

  if (hasFullAccessRole(user)) {
    return true;
  }

  return (user?.permisos || []).includes(permission);
}

// ============================
// INVITACIONES
// ============================
export function createInvitation(payload) {
  return request(API_PATHS.AUTH_INVITACIONES, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getInvitations(params = {}) {
  return request(`${API_PATHS.AUTH_INVITACIONES}${buildQuery(params)}`);
}

export function renewInvitation(id) {
  return request(`${API_PATHS.AUTH_INVITACIONES}/${id}/renovar`, { method: "POST" });
}

export function cancelInvitation(id) {
  return request(`${API_PATHS.AUTH_INVITACIONES}/${id}`, { method: "DELETE" });
}

export function getPendingUsers(params = {}) {
  return request(`${API_PATHS.AUTH_PENDIENTES}${buildQuery(params)}`);
}

export function approvePendingUser(id) {
  return request(`${API_PATHS.AUTH_PENDIENTES}/${id}/aprobar`, {
    method: "POST"
  });
}


// ============================
// LOGOUT
// ============================
export async function logout() {

  const refreshToken = localStorage.getItem("refreshToken");
  const csrfToken = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("XSRF-TOKEN="))
    ?.slice("XSRF-TOKEN=".length);

  try {
    await request(API_PATHS.AUTH_LOGOUT, {
      method: "POST",
      headers: csrfToken
        ? { "X-CSRF-TOKEN": decodeURIComponent(csrfToken) }
        : {},
      body: refreshToken ? JSON.stringify({ refreshToken }) : undefined
    });

  } catch (error) {

    console.warn("Error en logout backend:", error);

  }

  // limpiar sesión local
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  window.location.href = "/login"; // 🔥 agregado
}


// ============================
// TOKEN
// ============================
export function getToken() {
  return localStorage.getItem("token");
}


// ============================
// USUARIO LOCAL
// ============================
export function getUser() {

  const user = localStorage.getItem("user");

  return user ? JSON.parse(user) : null;

}


// ============================
// AUTENTICACIÓN
// ============================
export function isAuthenticated() {

  const token = localStorage.getItem("token");

  if (!token || token === "null" || token === "undefined") {
    return false;
  }

  return true;

}
