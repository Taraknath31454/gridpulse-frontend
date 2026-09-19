import type { GridPulseServices } from "@/lib/services/domain-services";
import {
  mockAlertService,
  mockAnomalyService,
  mockConsumptionService,
  mockMeterService,
  mockReportService,
} from "@/lib/services/mock/mock-domain-services";

// Swap this bundle for API service adapters after the API Gateway is introduced.
export const gridPulseServices: GridPulseServices = {
  meters: mockMeterService,
  consumption: mockConsumptionService,
  alerts: mockAlertService,
  anomalies: mockAnomalyService,
  reports: mockReportService,
};
