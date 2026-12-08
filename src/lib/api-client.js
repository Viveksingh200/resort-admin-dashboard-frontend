const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";
const AUTH_STORAGE_KEY = "resortia_auth_session_v1";

function readAuthToken() {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    return parsed?.token || "";
  } catch {
    return "";
  }
}

export function hasBackendToken() {
  return Boolean(API_BASE_URL && readAuthToken());
}

export async function syncWithBackend(task) {
  if (!hasBackendToken()) return null;
  try {
    return await task();
  } catch {
    return null;
  }
}

async function apiRequest(path, options = {}) {
  const token = readAuthToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const error = new Error(
      typeof payload === "object" && payload?.message
        ? payload.message
        : `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.errors = typeof payload === "object" ? payload?.errors : undefined;
    throw error;
  }

  return payload;
}

export const apiClient = {
  get: (path) => apiRequest(path),
  post: (path, body) =>
    apiRequest(path, { method: "POST", body: JSON.stringify(body ?? {}) }),
  put: (path, body) =>
    apiRequest(path, { method: "PUT", body: JSON.stringify(body ?? {}) }),
  patch: (path, body) =>
    apiRequest(path, { method: "PATCH", body: JSON.stringify(body ?? {}) }),
  delete: (path) => apiRequest(path, { method: "DELETE" }),
};
