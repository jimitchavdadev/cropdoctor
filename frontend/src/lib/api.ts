import type { Observation, TreatmentGuide, TrendSummary, User } from "../types/crop";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8102/api/v1";

export const getToken = () => localStorage.getItem("cropdoctor_token");
export const setToken = (t: string | null) =>
  t ? localStorage.setItem("cropdoctor_token", t) : localStorage.removeItem("cropdoctor_token");

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(init.body instanceof FormData) && !(init.body instanceof URLSearchParams)) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<{ access_token: string; user: User }> {
  return apiFetch("/auth/login", { method: "POST", body: new URLSearchParams({ username: email, password }) });
}

export async function register(email: string, full_name: string, password: string, role: string): Promise<User> {
  return apiFetch("/auth/register", { method: "POST", body: JSON.stringify({ email, full_name, password, role }) });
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

export function overlayImageUrl(obsId: number): string {
  return `${API_BASE}/observations/${obsId}/overlay`;
}
