import type {
  AlertService,
  AnomalyService,
  ConsumptionService,
  MeterService,
  ReportService,
} from "@/lib/api/contracts";

export type GridPulseServices = {
  meters: MeterService;
  consumption: ConsumptionService;
  alerts: AlertService;
  anomalies: AnomalyService;
  reports: ReportService;
};
