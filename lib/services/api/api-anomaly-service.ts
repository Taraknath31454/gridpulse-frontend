/**
 * API Anomaly Service — implements AnomalyService contract against the real backend.
 *
 * Backend Anomaly shape:
 *   id, meterId, type (LOAD_SPIKE_ANOMALY | ZERO_CONSUMPTION_ANOMALY | OFF_PEAK_SURGE),
 *   severity (HIGH | MEDIUM | LOW | CRITICAL),
 *   expectedValue, actualValue, differencePercent, confidence,
 *   status (OPEN | INVESTIGATING | RESOLVED),
 *   timestamp (ISO), recommendedAction
 *
 * Frontend AnomalyRecord shape:
 *   id, severity (Critical|High|Medium|Low), category, status (Open|Investigating|Resolved),
 *   meter, location, detected, score (0-100), confidence (0-100),
 *   expected, observed, unit, difference, description, action, owner
 *
 * Workflow mapping:
 *   "Investigating" → POST /api/anomalies/{id}/investigate
 *   "Resolved"      → POST /api/anomalies/{id}/resolve
 */

import type { AnomalyService, AnomalyRecord, InvestigationStatus, AnomalyCategory, AnomalySeverity } from "@/lib/api/contracts";
import { http } from "./api-http-client";

type BackendSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
type BackendAnomalyStatus = "OPEN" | "INVESTIGATING" | "RESOLVED";

type BackendAnomaly = {
  id: string;
  meterId: string;
  type: string;
  severity: BackendSeverity;
  expectedValue: number;
  actualValue: number;
  differencePercent: number;
  confidence: number;
  status: BackendAnomalyStatus;
  timestamp: string;
  recommendedAction: string;
};

function mapSeverity(s: BackendSeverity): AnomalySeverity {
  const map: Record<BackendSeverity, AnomalySeverity> = {
    CRITICAL: "Critical",
    HIGH: "High",
    MEDIUM: "Medium",
    LOW: "Low",
  };
  return map[s] ?? "Low";
}

function mapStatus(s: BackendAnomalyStatus): InvestigationStatus {
  const map: Record<BackendAnomalyStatus, InvestigationStatus> = {
    OPEN: "Open",
    INVESTIGATING: "Investigating",
    RESOLVED: "Resolved",
  };
  return map[s] ?? "Open";
}

const typeToCategory: Record<string, AnomalyCategory> = {
  LOAD_SPIKE_ANOMALY: "Load spike",
  ZERO_CONSUMPTION_ANOMALY: "Communication gap",
  OFF_PEAK_SURGE: "Load spike",
  VOLTAGE_SPIKE: "Voltage deviation",
  VOLTAGE_DIP: "Voltage deviation",
  PATTERN_DRIFT: "Pattern drift",
};

function mapCategory(type: string): AnomalyCategory {
  return typeToCategory[type] ?? "Pattern drift";
}

// Derive a confidence-weighted anomaly score (0-100)
function toScore(differencePercent: number, confidence: number): number {
  return Math.min(99, Math.round(Math.abs(differencePercent) * confidence));
}

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function toAnomalyRecord(a: BackendAnomaly): AnomalyRecord {
  const unit = a.type.includes("VOLTAGE") ? "kV" : "kW";
  return {
    id: a.id,
    severity: mapSeverity(a.severity),
    category: mapCategory(a.type),
    status: mapStatus(a.status),
    meter: a.meterId,
    location: `Meter ${a.meterId} · Grid Zone`,
    detected: formatTime(a.timestamp),
    score: toScore(a.differencePercent, a.confidence),
    confidence: Math.round(a.confidence * 100),
    expected: a.expectedValue,
    observed: a.actualValue,
    unit,
    difference: parseFloat(a.differencePercent.toFixed(1)),
    description: `${a.type.replaceAll("_", " ")} detected on meter ${a.meterId}. Expected ${a.expectedValue} ${unit}, observed ${a.actualValue} ${unit}.`,
    action: a.recommendedAction,
    owner: a.status === "INVESTIGATING" ? "NOC queue" : "Unassigned",
  };
}

const workflowEndpoints: Record<InvestigationStatus, string> = {
  Open: "",
  Investigating: "investigate",
  Resolved: "resolve",
};

export const apiAnomalyService: AnomalyService = {
  async getAnomalies(): Promise<AnomalyRecord[]> {
    const data = await http.get<BackendAnomaly[]>("/api/anomalies");
    return data.map(toAnomalyRecord);
  },

  async updateStatus(id: string, status: InvestigationStatus): Promise<AnomalyRecord[]> {
    const endpoint = workflowEndpoints[status];
    if (!endpoint) throw new Error(`No backend endpoint for anomaly status: ${status}`);
    await http.post(`/api/anomalies/${id}/${endpoint}`);
    return apiAnomalyService.getAnomalies();
  },
};

