// Small fetch wrapper: adds the JWT, parses JSON, and turns API errors into readable messages.
const TOKEN_KEY = "taskflow_token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

function errorMessage(body, status) {
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  // FastAPI/Pydantic validation errors come back as a list.
  if (Array.isArray(detail) && detail.length) {
    return detail.map((d) => `${d.loc?.at(-1) ?? "field"}: ${d.msg}`).join(", ");
  }
  return `Request failed (${status})`;
}

export async function api(path, { method = "GET", body, form, params } = {}) {
  const url = new URL(`/api${path}`, window.location.origin);
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });

  const headers = {};
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) {
    payload = new URLSearchParams(form);
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const res = await fetch(url, { method, headers, body: payload });

  if (res.status === 401 && token) {
    // Token expired or invalid: let the app log the user out.
    window.dispatchEvent(new Event("auth:expired"));
  }
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(errorMessage(data, res.status));
  return data;
}
