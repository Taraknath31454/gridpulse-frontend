"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { authService, readSession, type Session } from "@/lib/services/api/auth-service";
import { ApiError, apiErrorMessage, clearStoredToken } from "@/lib/services/api/api-http-client";
import { GridPulseLogo } from "@/components/ui";

const AuthContext = createContext<{ session: Session; logout: () => void } | null>(null);
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("Authentication is required.");
  return auth;
}

/** LoginGate restores the tab's JWT session and returns to login on 401 or expiry. */
export function LoginGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  function logout() { clearStoredToken(); setSession(null); }
  useEffect(() => {
    const onUnauthorized = () => { clearStoredToken(); setSession(null); };
    queueMicrotask(() => {
      const restored = readSession();
      if (!restored) clearStoredToken();
      setSession(restored); setReady(true);
    });
    window.addEventListener("gridpulse:unauthorized", onUnauthorized);
    return () => window.removeEventListener("gridpulse:unauthorized", onUnauthorized);
  }, []);
  useEffect(() => {
    if (!session) return;
    // Recheck when a sleeping tab becomes visible again.
    const check = () => { if (!readSession()) { clearStoredToken(); setSession(null); } };
    const timer = window.setTimeout(check, Math.min(session.expiresAt - Date.now() + 20, 2147483647));
    document.addEventListener("visibilitychange", check);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", check); };
  }, [session]);
  if (!ready) return <div className="login-page" role="status"><Loader2 className="animate-spin" aria-label="Loading session" /></div>;
  if (!session) return <LoginOverlay onSuccess={setSession} />;
  return <AuthContext.Provider value={{ session, logout }}>{children}</AuthContext.Provider>;
}

function LoginOverlay({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true); setError(null);
    try {
      const token = await authService.login(username.trim(), password);
      const session = readSession(token);
      if (!session) { clearStoredToken(); throw new Error("Invalid session"); }
      setPassword(""); onSuccess(session);
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 401
        ? "Username or password is incorrect." : apiErrorMessage(reason));
    } finally { setLoading(false); }
  }
  return (
    <main className="login-page">
      <div className="login-card">
        <GridPulseLogo />
        <div className="login-heading"><div className="login-lock"><LockKeyhole size={23} /></div><h1>Welcome back</h1><p>Sign in to your energy workspace.</p></div>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={255} autoFocus /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <p className="error-banner" role="alert">{error}</p>}
          <button className="action-button primary" disabled={loading} type="submit">{loading ? <Loader2 size={17} className="animate-spin" /> : <LockKeyhole size={16} />}{loading ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="login-footer"><ShieldCheck size={15} /> Secure access for ADMIN and USER accounts</p>
      </div>
      <p className="login-caption">GridPulse · Smart energy monitoring</p>
    </main>
  );
}
