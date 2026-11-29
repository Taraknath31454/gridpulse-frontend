/**
 * Authenticated HTTP client for the GridPulse API Gateway.
 * Reads NEXT_PUBLIC_API_BASE_URL from environment.
 * Attaches the JWT from sessionStorage on every request.
 */

const BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "gridpulse_jwt";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window !== "undefined") {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearStoredToken(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    // A late response from an old session must not clear a newer login.
    if (response.status === 401 && getStoredToken() === token) {
      clearStoredToken();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("gridpulse:unauthorized"));
      }
    }
    const body = await response.text().catch(() => "");
    throw new ApiError(response.status, body || `HTTP ${response.status}`);
  }

  // 204 No Content or empty body
  const text = await response.text();
  if (!text) return undefined as unknown as T;
  return JSON.parse(text) as T;
}

export const http = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: (path: string) => apiFetch<void>(path, { method: "DELETE" }),
};

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session ended. Please sign in again.";
    if (error.status === 403) return "You do not have permission to perform this action.";
    if (error.status === 404) return "This record no longer exists. Refresh and try again.";
    if (error.status === 409) return "This record conflicts with existing data. Refresh or use a unique ID.";
    if (error.status === 400 || error.status === 422) {
      try {
        const body = JSON.parse(error.message);
        if (typeof body.detail === "string") return body.detail.slice(0, 300);
        if (Array.isArray(body.errors)) {
          const details = body.errors.map((item: { field?: string; defaultMessage?: string }) =>
            item.field && item.defaultMessage ? `${item.field}: ${item.defaultMessage}` : "").filter(Boolean);
          if (details.length) return details.join(". ").slice(0, 500);
        }
      } catch { /* A non-JSON response uses the safe message below. */ }
      return "Check the supplied values and try again.";
    }
    if (error.status >= 500) return "A service is unavailable. Please try again shortly.";
  }
  return "Unable to connect. Check your connection and try again.";
}

