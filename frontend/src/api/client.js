// One place that talks to the backend. In development Vite forwards /api to
// http://localhost:5000 (see vite.config.js). For a separate live API server
// set VITE_API_URL=https://api.yourdomain.com when building.
const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const TOKEN_KEY = "ag_token";

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode */
  }
};

// Product images are stored as "/uploads/…" on the backend.
export const assetUrl = (path) => (!path ? "" : /^https?:\/\//.test(path) ? path : `${API_URL}${path}`);

// Saves a file the API sends back (e.g. a CSV export), with the admin token.
export async function apiDownload(path, filename, { query } = {}) {
  const url = new URL(`${API_URL}/api${path}`, window.location.origin);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });
  const token = getToken();
  const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || `Download failed (${response.status})`, response.status, data);
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data || {};
  }
}

// api("/products", { query: { page: 2 } }), api("/orders/checkout", { method: "POST", body: {...} })
// body may be a FormData (file uploads) or any JSON value.
export async function api(path, { method = "GET", body, query, signal } = {}) {
  const url = new URL(`${API_URL}/api${path}`, window.location.origin);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });

  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Can't reach the server. Is the backend running?", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) setToken("");
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status, data);
  }
  return data;
}
