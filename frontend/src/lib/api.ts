import type { Observation, TreatmentGuide, TrendSummary, User } from "../types/crop";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8102/api/v1";

export const getToken = () => localStorage.getItem("cropdoctor_token");
export const setToken = (t: string | null) =>
  t ? localStorage.setItem("cropdoctor_token", t) : localStorage.removeItem("cropdoctor_token");

function parseDetail(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "detail" in err) {
    const d = (err as { detail: unknown }).detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d) && d.length > 0) {
      return d.map((item) => (typeof item?.msg === "string" ? item.msg : JSON.stringify(item))).join("; ");
    }
  }
  return fallback;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(parseDetail(err, res.statusText || `Error ${res.status}`));
  }
  return res.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<{ access_token: string; user: User }> {
  return apiFetch("/auth/login", { method: "POST", body: new URLSearchParams({ username: email, password }) });
}

export async function register(email: string, full_name: string, password: string): Promise<User> {
  return apiFetch("/auth/register", { method: "POST", body: JSON.stringify({ email, full_name, password }) });
}

export const getMe = () => apiFetch<User>("/auth/me");
export const getObservations = () => apiFetch<Observation[]>("/observations");
export const getTreatments = (q = "") => apiFetch<TreatmentGuide[]>(`/treatments${q ? `?disease=${encodeURIComponent(q)}` : ""}`);
export const getTrends = () => apiFetch<TrendSummary>("/trends");

export async function diagnoseLeaf(form: FormData): Promise<Observation> {
  return apiFetch("/diagnose", { method: "POST", body: form });
}

export async function submitReview(
  obsId: number,
  review_status: string,
  expert_label: string | null,
  expert_notes: string
): Promise<Observation> {
  return apiFetch(`/observations/${obsId}/review`, {
    method: "PATCH",
    body: JSON.stringify({ review_status, expert_label, expert_notes }),
  });
}

export async function fetchOverlayBlobUrl(obsId: number): Promise<string> {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_BASE}/observations/${obsId}/overlay`, { headers });
  if (!res.ok) throw new Error(`Overlay fetch failed (${res.status})`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
