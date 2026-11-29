import { http } from "./api-http-client";

// These types mirror the existing Meter, Usage and Alert service responses.
export type Meter = {
  id: string; deviceName: string; facility: string; zone: string;
  status: "ONLINE" | "WARNING" | "OFFLINE";
  currentLoad: number; voltage: number; frequency: number;
  health: "HEALTHY" | "DEGRADED" | "CRITICAL"; lastCommunication: string;
};
export type Reading = {
  id: string; meterId: string; timestamp: string; powerKw: number;
  energyKwh: number; voltage: number; frequency: number; powerFactor: number;
};
export type EnergyAlert = {
  id: string; meterId: string; type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "INVESTIGATING" | "ACKNOWLEDGED" | "RESOLVED";
  description: string; timestamp: string; threshold: number; currentValue: number;
  recommendedAction: string; readingId: string | null;
};
export type UsageSummary = {
  meterId: string; currentPower: number; averagePower: number; peakPower: number;
  totalEnergy: number; averageVoltage: number; averageFrequency: number; readingCount: number;
};
export type UsageReport = {
  meterId: string; from: string | null; to: string | null;
  summary: UsageSummary; readings: Reading[];
};
export type EnergyAnomaly = {
  id: string; meterId: string; type: string; severity: EnergyAlert["severity"];
  status: "OPEN" | "INVESTIGATING" | "RESOLVED";
  expectedValue: number; actualValue: number; differencePercent: number;
  confidence: number; timestamp: string; recommendedAction: string;
};
const meterPath = (id: string) => `/api/meters/${encodeURIComponent(id)}`;
export const energyService = {
  meters: () => http.get<Meter[]>("/api/meters"),
  meter: (id: string) => http.get<Meter>(meterPath(id)),
  createMeter: (meter: Meter) => http.post<Meter>("/api/meters", meter),
  updateMeter: (meter: Meter) => http.put<Meter>(meterPath(meter.id), meter),
  deleteMeter: (id: string) => http.delete(meterPath(id)),
  readings: () => http.get<Reading[]>("/api/usage"),
  alerts: () => http.get<EnergyAlert[]>("/api/alerts"),
  anomalies: () => http.get<EnergyAnomaly[]>("/api/anomalies"),
  updateAnomaly: (id: string, action: "investigate" | "resolve") =>
    http.post<EnergyAnomaly>(`/api/anomalies/${encodeURIComponent(id)}/${action}`),
  updateAlert: (id: string, action: "investigate" | "acknowledge" | "resolve") =>
    http.post<EnergyAlert>(`/api/alerts/${encodeURIComponent(id)}/${action}`),
  report: (id: string, from: string, to: string) => {
    const query = new URLSearchParams();
    if (from) query.set("from", `${from}T00:00:00.000Z`);
    if (to) query.set("to", `${to}T23:59:59.999999Z`);
    return http.get<UsageReport>(`/api/usage/meter/${encodeURIComponent(id)}/report?${query}`);
  },
};
