import type {
  AlertIncident,
  AlertService,
  AlertWorkflowStatus,
  AnomalyRecord,
  AnomalyService,
  ConsumptionRange,
  ConsumptionService,
  GeneratedReport,
  InvestigationStatus,
  MeterService,
  ReportRequest,
  ReportService,
} from "@/lib/api/contracts";
import { alerts, reports, smartMeters } from "@/lib/mock-data";
import { mockAnomalies, mockConsumptionProfiles } from "@/lib/services/mock/mock-domain-data";

const clone = <T,>(value: T): T => structuredClone(value);
const wait = (milliseconds = 180) => new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

function initialAlertStatus(item: (typeof alerts)[number]): AlertWorkflowStatus {
  if (item.status === "resolved") return "resolved";
  if (item.status === "acknowledged") return "acknowledged";
  return item.severity === "critical" ? "new" : "investigating";
}

let alertStore: AlertIncident[] = alerts.map((item) => ({ ...item, workflowStatus: initialAlertStatus(item) }));
let anomalyStore: AnomalyRecord[] = clone(mockAnomalies);
let reportStore: GeneratedReport[] = reports.map((report) => ({ ...report }));
let reportSequence = 2500;

export const mockMeterService: MeterService = {
  async getMeters() {
    return clone(smartMeters);
  },
  async getMeterById(id) {
    return clone(smartMeters.find((meter) => meter.id === id) ?? null);
  },
  async synchronize() {
    await wait(420);
    return clone(smartMeters);
  },
};

export const mockConsumptionService: ConsumptionService = {
  async getConsumption(range: ConsumptionRange) {
    await wait(90);
    return clone(mockConsumptionProfiles[range]);
  },
};

const allowedAlertTransitions: Record<AlertWorkflowStatus, AlertWorkflowStatus[]> = {
  new: ["investigating", "acknowledged", "resolved"],
  investigating: ["acknowledged", "resolved"],
  acknowledged: ["resolved"],
  resolved: [],
};

export const mockAlertService: AlertService = {
  async getAlerts() {
    return clone(alertStore);
  },
  async updateStatus(id, status) {
    const current = alertStore.find((incident) => incident.id === id);
    if (!current) throw new Error("Incident not found");
    if (!allowedAlertTransitions[current.workflowStatus].includes(status)) {
      throw new Error(`Cannot move ${current.workflowStatus} incident to ${status}`);
    }
    await wait();
    alertStore = alertStore.map((incident) => incident.id === id ? { ...incident, workflowStatus: status } : incident);
    return clone(alertStore);
  },
};

export const mockAnomalyService: AnomalyService = {
  async getAnomalies() {
    return clone(anomalyStore);
  },
  async updateStatus(id: string, status: InvestigationStatus) {
    const current = anomalyStore.find((item) => item.id === id);
    if (!current) throw new Error("Anomaly not found");
    if (current.status === "Resolved" || (current.status === "Investigating" && status === "Open")) {
      throw new Error("Resolved and active investigations cannot be moved backward");
    }
    await wait();
    anomalyStore = anomalyStore.map((item) => item.id === id ? { ...item, status, owner: status === "Investigating" ? "A. Kumar" : item.owner } : item);
    return clone(anomalyStore);
  },
};

export const mockReportService: ReportService = {
  async getReports() {
    return clone(reportStore);
  },
  async generateReport(request: ReportRequest) {
    await wait(420);
    reportSequence += 1;
    const report: GeneratedReport = {
      id: `RPT-${reportSequence}`,
      name: request.title,
      type: request.kind,
      period: request.period,
      generatedAt: new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date()),
      size: `${(0.9 + (reportSequence % 8) * 0.2).toFixed(1)} MB`,
      status: "ready",
    };
    reportStore = [report, ...reportStore];
    return clone(reportStore);
  },
};
