/** Dev: same-origin `/api` via Vite proxy → Flask. Prod: set VITE_API_BASE or default below. */
export const API_BASE = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  return fetch(url, {
    credentials: "include",
    ...init,
  });
}
