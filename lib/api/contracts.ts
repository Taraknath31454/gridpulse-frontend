import type { AlertItem, ReportItem, SmartMeter } from "@/lib/types";

export type ConsumptionRange = "Live" | "24H" | "7D" | "30D" | "6M" | "1Y";

export type ConsumptionPoint = {
  label: string;
  demand: number;
  baseline: number;
  anomaly?: number;
};

export type ConsumptionProfile = {
  points: ConsumptionPoint[];
  intervalHours: number;
  resolution: string;
  comparison: string;
};

export type AlertWorkflowStatus = "new" | "investigating" | "acknowledged" | "resolved";
export type AlertIncident = AlertItem & { workflowStatus: AlertWorkflowStatus };

export type AnomalySeverity = "Critical" | "High" | "Medium" | "Low";
export type AnomalyCategory = "Load spike" | "Pattern drift" | "Voltage deviation" | "Communication gap";
export type InvestigationStatus = "Open" | "Investigating" | "Resolved";

export type AnomalyRecord = {
  id: string;
  severity: AnomalySeverity;
  category: AnomalyCategory;
  status: InvestigationStatus;
  meter: string;
  location: string;
  detected: string;
  score: number;
  confidence: number;
  expected: number;
  observed: number;
  unit: string;
  difference: number;
  description: string;
  action: string;
  owner: string;
};

export type ReportKind = "Daily" | "Weekly" | "Monthly" | "Usage" | "Meter" | "Alert";
export type GeneratedReport = Omit<ReportItem, "type"> & { type: ReportKind };

export type ReportRequest = {
  kind: ReportKind;
  title: string;
  period: string;
};

export type MeterService = {
  getMeters(): Promise<SmartMeter[]>;
  getMeterById(id: string): Promise<SmartMeter | null>;
  synchronize(): Promise<SmartMeter[]>;
};

export type ConsumptionService = {
  getConsumption(range: ConsumptionRange): Promise<ConsumptionProfile>;
};

export type AlertService = {
  getAlerts(): Promise<AlertIncident[]>;
  updateStatus(id: string, status: AlertWorkflowStatus): Promise<AlertIncident[]>;
};

export type AnomalyService = {
  getAnomalies(): Promise<AnomalyRecord[]>;
  updateStatus(id: string, status: InvestigationStatus): Promise<AnomalyRecord[]>;
};

export type ReportService = {
  getReports(): Promise<GeneratedReport[]>;
  generateReport(request: ReportRequest): Promise<GeneratedReport[]>;
};
