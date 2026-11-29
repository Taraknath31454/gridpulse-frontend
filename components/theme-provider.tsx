"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type Theme = "light" | "dark" | "system";
const ThemeContext = createContext<{ theme: Theme; resolved: "light" | "dark"; setTheme: (theme: Theme) => void } | null>(null);
function readTheme(): Theme {
  try {
    const value = localStorage.getItem("gridpulse_theme");
    if (value === "light" || value === "dark") return value;
  } catch { /* A blocked preference store must not block the application. */ }
  return "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setPreference] = useState<Theme>("system");
  const [resolved, setResolved] = useState<"light" | "dark">("light");
  const apply = useCallback((preference: Theme) => {
    const next = preference === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : preference;
    document.documentElement.dataset.theme = next;
    setPreference(preference); setResolved(next);
  }, []);
  const setTheme = useCallback((preference: Theme) => {
    try { localStorage.setItem("gridpulse_theme", preference); } catch { /* In-memory switching remains available. */ }
    apply(preference);
  }, [apply]);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => apply(readTheme());
    queueMicrotask(update);
    media.addEventListener("change", update);
    window.addEventListener("storage", update);
    return () => { media.removeEventListener("change", update); window.removeEventListener("storage", update); };
  }, [apply]);
  return <ThemeContext.Provider value={{ theme, resolved, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("Theme provider is required.");
  return theme;
}
