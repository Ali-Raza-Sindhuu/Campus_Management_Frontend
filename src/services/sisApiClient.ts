const API_BASE = (import.meta.env.VITE_SIS_API_BASE_URL || "http://localhost:8000/api").replace(/\/$/, "");
const TOKEN_KEY = "northbridge-sis-access-token";

export type SISApiError = { error: string; details?: unknown };
export function getSISAccessToken() { return localStorage.getItem(TOKEN_KEY); }
export function setSISAccessToken(token: string) { localStorage.setItem(TOKEN_KEY, token); }
export function clearSISAccessToken() { localStorage.removeItem(TOKEN_KEY); }

export async function sisApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSISAccessToken();
  const response = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = payload as SISApiError;
    throw new Error(error.error || `SIS API request failed (${response.status})`);
  }
  return payload as T;
}

export async function sisLogin(email: string, password: string) {
  const result = await sisApi<{ accessToken: string; user: { id: string; email: string; fullName: string; role: string } }>("/auth/login", {
    method: "POST", body: JSON.stringify({ email, password }),
  });
  setSISAccessToken(result.accessToken);
  return result.user;
}
