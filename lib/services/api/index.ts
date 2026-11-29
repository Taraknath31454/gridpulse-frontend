/**
 * API service bundle — combines API-backed adapters for meters, alerts, and anomalies
 * with mock adapters for consumption and reports (not connected to backend).
 */

import type { GridPulseServices } from "@/lib/services/domain-services";
import { apiMeterService } from "./api-meter-service";
import { apiAlertService } from "./api-alert-service";
import { apiAnomalyService } from "./api-anomaly-service";
import { mockConsumptionService, mockReportService } from "@/lib/services/mock/mock-domain-services";

export const apiGridPulseServices: GridPulseServices = {
  meters: apiMeterService,
  consumption: mockConsumptionService, // Energy usage charts stay mock
  alerts: apiAlertService,
  anomalies: apiAnomalyService,
  reports: mockReportService, // Reports stay mock
};

