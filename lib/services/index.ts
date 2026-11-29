import type { GridPulseServices } from "@/lib/services/domain-services";
import {
  mockAlertService,
  mockAnomalyService,
  mockConsumptionService,
  mockMeterService,
  mockReportService,
} from "@/lib/services/mock/mock-domain-services";
import { apiGridPulseServices } from "@/lib/services/api";

const mockGridPulseServices: GridPulseServices = {
  meters: mockMeterService,
  consumption: mockConsumptionService,
  alerts: mockAlertService,
  anomalies: mockAnomalyService,
  reports: mockReportService,
};

// Set NEXT_PUBLIC_DATA_MODE=api in .env.local to use the real GridPulse backend.
// Any other value (or omitted) falls back to the mock adapter.
export const gridPulseServices: GridPulseServices =
  process.env.NEXT_PUBLIC_DATA_MODE === "api"
    ? apiGridPulseServices
    : mockGridPulseServices;
