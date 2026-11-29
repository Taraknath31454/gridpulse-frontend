"use client";

import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "@/lib/services/api/api-http-client";

export function useApiResource<T>(load: () => Promise<T>, refreshMs = 0) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ source: typeof load; revision: number; data?: T; error?: string }>({ source: load, revision: -1 });
  useEffect(() => {
    let active = true;
    load().then(
      (data) => { if (active) setState({ source: load, revision, data }); },
      (error) => { if (active) setState({ source: load, revision, error: apiErrorMessage(error) }); },
    );
    return () => { active = false; };
  }, [load, revision]);
  const current = state.source === load && state.revision === revision;
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (!refreshMs) return;
    const update = () => { if (document.visibilityState === "visible") refresh(); };
    const timer = window.setInterval(update, refreshMs);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, [refreshMs, refresh]);
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, loading: !current, refresh };
}
