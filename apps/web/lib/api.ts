const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getToken() { if (typeof window === "undefined") return null; return localStorage.getItem("ms_access"); }
export function authHeaders(): Record<string, string> {
  const t = getToken();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: { ...authHeaders(), ...(opts.headers || {}) }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message || res.statusText;
    throw new Error(msg);
  }
  return (json?.data ?? json) as T;
}

export const apiBase = API;