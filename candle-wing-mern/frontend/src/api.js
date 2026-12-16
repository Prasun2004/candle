export const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export function media(src) {
  if (!src) return "";
  if (src.startsWith("http") || src.startsWith("/hero") || src.startsWith("/gift") || src.startsWith("/peony") || src.startsWith("/amber")) return src;
  return `${API}${src}`;
}

export function getToken() {
  return localStorage.getItem("cw_token") || "";
}

export function setToken(token) {
  if (token) localStorage.setItem("cw_token", token);
  else localStorage.removeItem("cw_token");
}

export async function api(path, { json, form, method } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form) {
    body = form;
  }
  const res = await fetch(`${API}${path}`, { method: method || (body ? "POST" : "GET"), headers, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || "Request failed");
    error.status = res.status;
    throw error;
  }
  return data;
}
