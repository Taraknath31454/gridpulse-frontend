export type MeterStatus = "online" | "warning" | "offline";

export type AlertSeverity = "critical" | "high" | "medium" | "low";

export type AlertStatus = "active" | "acknowledged" | "resolved";

export type SmartMeter = {
  id: string;
  name: string;
  facility: string;
  zone: string;
  status: MeterStatus;
  reading: number;
  voltage: number;
  current: number;
  powerFactor: number;
  signal: number;
  lastSeen: string;
  installed: string;
  firmware: string;
  model: string;
};

export type AlertItem = {
  id: string;
  type:
    | "High Consumption"
    | "Sudden Usage Spike"
    | "Meter Offline"
    | "Voltage Anomaly"
    | "Threshold Breach"
    | "Communication Failure";
  severity: AlertSeverity;
  status: AlertStatus;
  meterId: string;
  location: string;
  description: string;
  timestamp: string;
};

export type EnergyPoint = {
  time: string;
  usage: number;
  baseline?: number;
  predicted?: number;
  anomaly?: number | null;
};

export type FacilityUsage = {
  name: string;
  shortName: string;
  usage: number;
  previous: number;
  share: number;
  efficiency: number;
  color: string;
};

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: "meter" | "alert" | "report" | "system";
};

export type ReportItem = {
  id: string;
  name: string;
  type: "Daily" | "Weekly" | "Monthly" | "Meter" | "Alert";
  period: string;
  generatedAt: string;
  size: string;
  status: "ready" | "processing";
};
