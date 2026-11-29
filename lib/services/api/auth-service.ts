/**
 * Auth service — calls POST /api/auth/login and stores the JWT.
 */

import { http, setStoredToken, getStoredToken, clearStoredToken } from "./api-http-client";

type LoginResponse = { token: string };

export type Session = { username: string; role: "ADMIN" | "USER"; expiresAt: number };

// Claims drive presentation only. Gateway and services remain the security boundary.
export function readSession(token = getStoredToken()): Session | null {
  if (!token) return null;
  try {
    if (token.split(".").length !== 3) return null;
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (c) => c.charCodeAt(0))));
    if (typeof claims.sub !== "string" || !claims.sub.trim() ||
        !["ADMIN", "USER"].includes(claims.role) || claims.iss !== "gridpulse-auth-service" ||
        !Number.isFinite(claims.iat) || claims.iat > Date.now() / 1000 + 30 ||
        !Number.isFinite(claims.exp) || claims.exp <= claims.iat || claims.exp * 1000 <= Date.now()) return null;
    return { username: claims.sub, role: claims.role, expiresAt: claims.exp * 1000 };
  } catch { return null; }
}

export const authService = {
  async login(username: string, password: string): Promise<string> {
    clearStoredToken();
    const { token } = await http.post<LoginResponse>("/api/auth/login", {
      username,
      password,
    });
    setStoredToken(token);
    return token;
  },

  isLoggedIn(): boolean {
    return getStoredToken() !== null;
  },
};

