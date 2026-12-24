export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://portoflio-backend-zh7f.onrender.com"
).replace(/\/+$/, "");

const TOKEN_KEYS = {
  cms: "cms_token",
  console: "console_token",
};

const USER_KEYS = {
  cms: "cms_user",
  console: "console_user",
};

const VALID_ROLES = new Set(["cms", "console"]);

function isBrowser() {
  return typeof window !== "undefined";
}

function assertRole(role) {
  if (!VALID_ROLES.has(role)) {
    throw new Error("Invalid environment role.");
  }
}

export function getToken(role) {
  if (!isBrowser() || !VALID_ROLES.has(role)) return null;
  try {
    return window.localStorage.getItem(TOKEN_KEYS[role]);
  } catch {
    return null;
  }
}

export function getStoredUser(role) {
  if (!isBrowser() || !VALID_ROLES.has(role)) return null;
  try {
    const raw = window.localStorage.getItem(USER_KEYS[role]);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.role !== role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setSession(role, token, user) {
  if (!isBrowser() || !VALID_ROLES.has(role)) return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEYS[role], token);
    }
    if (user) {
      // Never persist passwords, emails, or sensitive secrets in browser storage.
      const safeUser = {
        id: user.id ?? user._id ?? null,
        role: user.role ?? role,
      };
      window.localStorage.setItem(USER_KEYS[role], JSON.stringify(safeUser));
    }
  } catch {
    // Ignore storage quota/access errors
  }
}

export function clearSession(role) {
  if (!isBrowser()) return;
  try {
    if (role && VALID_ROLES.has(role)) {
      window.localStorage.removeItem(TOKEN_KEYS[role]);
      window.localStorage.removeItem(USER_KEYS[role]);
      return;
    }
    Object.values(TOKEN_KEYS).forEach((key) => window.localStorage.removeItem(key));
    Object.values(USER_KEYS).forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}

export function getAuthHeaders(role) {
  const token = getToken(role);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Authenticates against the existing POST /api/v1/auth/login endpoint
 * documented in cmsapis.md and consoleapis.md.
 */
export async function loginWithRole({ email, password, role }) {
  assertRole(role);

  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      role,
    }),
  });

  const json = await res.json().catch(() => null);
  const token = json?.token ?? json?.data?.token ?? null;
  const user = json?.user ?? json?.data?.user ?? null;
  const actualRole = String(user?.role ?? "").toLowerCase();
  const expectedRole = String(role).toLowerCase();

  if (!res.ok || !json?.success || !token || actualRole !== expectedRole) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[auth] Login rejected", {
        status: res.status,
        hasSuccess: Boolean(json?.success),
        hasToken: Boolean(token),
        roleReturned: actualRole || null,
        roleExpected: expectedRole,
      });
    }
    const err = new Error("Authentication failed.");
    err.status = res.status;
    throw err;
  }

  setSession(role, token, user);
  return { ...json, token, user }; // { success, message, user: { id, email, role }, token }
}

/**
 * Clears the HTTP-only Token cookie via POST /api/v1/auth/logout
 * and removes stored client session data for the specified role.
 */
export async function logoutSession(role) {
  try {
    await fetch(`${API_BASE}/api/v1/auth/logout`, {
      method: "POST",
    });
  } catch {
    // Always clear local session state even if network logout fails
  } finally {
    clearSession(role);
  }
}

/**
 * Checks backend availability via GET /health.
 */
export async function checkBackendHealth() {
  const res = await fetch(`${API_BASE}/health`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) return false;
  const json = await res.json().catch(() => null);
  return Boolean(json?.success);
}
