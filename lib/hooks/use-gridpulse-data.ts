"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AlertIncident,
  AlertWorkflowStatus,
  AnomalyRecord,
  ConsumptionProfile,
  ConsumptionRange,
  GeneratedReport,
  InvestigationStatus,
  ReportRequest,
} from "@/lib/api/contracts";
import { alerts, reports, smartMeters } from "@/lib/mock-data";
import { mockAnomalies, mockConsumptionProfiles } from "@/lib/services/mock/mock-domain-data";
import { gridPulseServices } from "@/lib/services";

const initialIncidents: AlertIncident[] = alerts.map((item) => ({
  ...item,
  workflowStatus: item.status === "resolved" ? "resolved" : item.status === "acknowledged" ? "acknowledged" : item.severity === "critical" ? "new" : "investigating",
}));

export function useMeters() {
  const [meters, setMeters] = useState(() => smartMeters.map((meter) => ({ ...meter })));
  const [synchronizing, setSynchronizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const synchronize = useCallback(async () => {
    setSynchronizing(true);
    setError(null);
    try {
      setMeters(await gridPulseServices.meters.synchronize());
    } catch {
      setError("Unable to synchronize mock meter telemetry.");
    } finally {
      setSynchronizing(false);
    }
  }, []);

  return { meters, synchronizing, synchronize, error };
}

export function useConsumption(range: ConsumptionRange) {
  const [profile, setProfile] = useState<ConsumptionProfile>(() => structuredClone(mockConsumptionProfiles[range]));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError(null);
    });
    gridPulseServices.consumption.getConsumption(range)
      .then((next) => { if (active) setProfile(next); })
      .catch(() => { if (active) setError("Unable to load the selected mock telemetry window."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [range]);

  return { profile, loading, error };
}

export function useAlerts() {
  const [incidents, setIncidents] = useState<AlertIncident[]>(() => structuredClone(initialIncidents));
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { gridPulseServices.alerts.getAlerts().then(setIncidents).catch(() => setError("Unable to load mock incidents.")); }, []);

  const updateStatus = useCallback(async (id: string, status: AlertWorkflowStatus) => {
    setUpdatingId(id);
    setError(null);
    try {
      setIncidents(await gridPulseServices.alerts.updateStatus(id, status));
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update the incident.");
      return false;
    } finally {
      setUpdatingId(null);
    }
  }, []);

  return { incidents, updateStatus, updatingId, error };
}

export function useAnomalies() {
  const [items, setItems] = useState<AnomalyRecord[]>(() => structuredClone(mockAnomalies));
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { gridPulseServices.anomalies.getAnomalies().then(setItems).catch(() => setError("Unable to load mock anomalies.")); }, []);

  const updateStatus = useCallback(async (id: string, status: InvestigationStatus) => {
    setUpdatingId(id);
    setError(null);
    try {
      setItems(await gridPulseServices.anomalies.updateStatus(id, status));
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update the anomaly.");
      return false;
    } finally {
      setUpdatingId(null);
    }
  }, []);

  return { items, updateStatus, updatingId, error };
}

export function useReports() {
  const [history, setHistory] = useState<GeneratedReport[]>(() => reports.map((report) => ({ ...report })));
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { gridPulseServices.reports.getReports().then(setHistory).catch(() => setError("Unable to load generated reports.")); }, []);

  const generateReport = useCallback(async (request: ReportRequest) => {
    setGenerating(true);
    setError(null);
    try {
      const next = await gridPulseServices.reports.generateReport(request);
      setHistory(next);
      return next[0];
    } catch {
      setError("Report generation failed. Try the simulated request again.");
      return null;
    } finally {
      setGenerating(false);
    }
  }, []);

  return { history, generating, generateReport, error };
}
