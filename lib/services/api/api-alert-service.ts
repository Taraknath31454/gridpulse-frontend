/**
 * API Alert Service — implements AlertService contract against the real backend.
 *
 * Backend Alert shape:
 *   id, meterId, type (VOLTAGE_SAG | OVERLOAD_WARNING | COMMUNICATION_LOSS |
 *                       FREQUENCY_FLUCTUATION | POWER_FACTOR_WARNING),
 *   severity (HIGH | MEDIUM | LOW | CRITICAL),
 *   status (OPEN | INVESTIGATING | ACKNOWLEDGED | RESOLVED),
 *   description, timestamp (ISO), threshold, currentValue, recommendedAction
 *
 * Frontend AlertIncident shape (extends AlertItem):
 *   id, type (human label), severity (lowercase), status (active/acknowledged/resolved),
 *   meterId, location, description, timestamp (human), workflowStatus (new/investigating/acknowledged/resolved)
 *
 * Workflow mapping (frontend → backend endpoint):
 *   "investigating" → POST /api/alerts/{id}/investigate
 *   "acknowledged"  → POST /api/alerts/{id}/acknowledge
 *   "resolved"      → POST /api/alerts/{id}/resolve
 */

import type { AlertService, AlertIncident, AlertWorkflowStatus } from "@/lib/api/contracts";
import type { AlertItem, AlertSeverity, AlertStatus } from "@/lib/types";
import { http } from "./api-http-client";

type BackendAlertSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
type BackendAlertStatus = "OPEN" | "INVESTIGATING" | "ACKNOWLEDGED" | "RESOLVED";

type BackendAlert = {
  id: string;
  meterId: string;
  type: string;
  severity: BackendAlertSeverity;
  description: string;
  status: BackendAlertStatus;
  timestamp: string;
  threshold: number;
  currentValue: number;
  recommendedAction: string;
};

// Backend alert type → frontend alert type label
const typeLabels: Record<string, AlertItem["type"]> = {
  VOLTAGE_SAG: "Voltage Anomaly",
  OVERLOAD_WARNING: "High Consumption",
  COMMUNICATION_LOSS: "Meter Offline",
  FREQUENCY_FLUCTUATION: "Threshold Breach",
  POWER_FACTOR_WARNING: "Threshold Breach",
  VOLTAGE_ANOMALY: "Voltage Anomaly",
  SUDDEN_USAGE_SPIKE: "Sudden Usage Spike",
  COMMUNICATION_FAILURE: "Communication Failure",
};

function mapType(t: string): AlertItem["type"] {
  return typeLabels[t] ?? "High Consumption";
}

function mapSeverity(s: BackendAlertSeverity): AlertSeverity {
  const map: Record<BackendAlertSeverity, AlertSeverity> = {
    CRITICAL: "critical",
    HIGH: "high",
    MEDIUM: "medium",
    LOW: "low",
  };
  return map[s] ?? "low";
}

function mapAlertStatus(s: BackendAlertStatus): AlertStatus {
  if (s === "RESOLVED") return "resolved";
  if (s === "ACKNOWLEDGED") return "acknowledged";
  return "active";
}

function mapWorkflowStatus(s: BackendAlertStatus): AlertWorkflowStatus {
  const map: Record<BackendAlertStatus, AlertWorkflowStatus> = {
    OPEN: "new",
    INVESTIGATING: "investigating",
    ACKNOWLEDGED: "acknowledged",
    RESOLVED: "resolved",
  };
  return map[s] ?? "new";
}

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function toIncident(a: BackendAlert): AlertIncident {
  return {
    id: a.id,
    type: mapType(a.type),
    severity: mapSeverity(a.severity),
    status: mapAlertStatus(a.status),
    meterId: a.meterId,
    location: `Meter ${a.meterId}`,
    description: a.description,
    timestamp: formatTimestamp(a.timestamp),
    workflowStatus: mapWorkflowStatus(a.status),
  };
}

const workflowEndpoints: Record<AlertWorkflowStatus, string> = {
  new: "", // no-op
  investigating: "investigate",
  acknowledged: "acknowledge",
  resolved: "resolve",
};

export const apiAlertService: AlertService = {
  async getAlerts(): Promise<AlertIncident[]> {
    const data = await http.get<BackendAlert[]>("/api/alerts");
    // Sort: open/investigating first, resolved last
    return data
      .map(toIncident)
      .sort((a, b) => {
        const order: Record<AlertWorkflowStatus, number> = {
          new: 0,
          investigating: 1,
          acknowledged: 2,
          resolved: 3,
        };
        return order[a.workflowStatus] - order[b.workflowStatus];
      });
  },

  async updateStatus(id: string, status: AlertWorkflowStatus): Promise<AlertIncident[]> {
    const endpoint = workflowEndpoints[status];
    if (!endpoint) throw new Error(`No backend endpoint for status: ${status}`);
    await http.post(`/api/alerts/${id}/${endpoint}`);
    // Refresh the full list after transition
    return apiAlertService.getAlerts();
  },
};

