/**
 * API Meter Service — implements MeterService contract against the real backend.
 *
 * Backend meter shape:
 *   id, deviceName, facility, zone, status (ONLINE/WARNING/OFFLINE),
 *   currentLoad, voltage, frequency, health, lastCommunication (ISO)
 *
 * Frontend SmartMeter shape:
 *   id, name, facility, zone, status (online/warning/offline),
 *   reading, voltage, current, powerFactor, signal, lastSeen,
 *   installed, firmware, model
 */

import type { MeterService } from "@/lib/api/contracts";
import type { SmartMeter, MeterStatus } from "@/lib/types";
import { http } from "./api-http-client";

type BackendMeter = {
  id: string;
  deviceName: string;
  facility: string;
  zone: string;
  status: "ONLINE" | "WARNING" | "OFFLINE";
  currentLoad: number;
  voltage: number;
  frequency: number;
  health: string;
  lastCommunication: string; // ISO-8601 string
};

function mapStatus(s: BackendMeter["status"]): MeterStatus {
  const map: Record<BackendMeter["status"], MeterStatus> = {
    ONLINE: "online",
    WARNING: "warning",
    OFFLINE: "offline",
  };
  return map[s] ?? "offline";
}

function formatLastSeen(iso: string): string {
  try {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return `${diff} sec ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    return `${Math.floor(diff / 3600)} hr ago`;
  } catch {
    return "Unknown";
  }
}

function toSmartMeter(m: BackendMeter): SmartMeter {
  return {
    id: m.id,
    name: m.deviceName,
    facility: m.facility,
    zone: m.zone,
    status: mapStatus(m.status),
    reading: m.currentLoad,
    voltage: m.voltage,
    current: m.currentLoad > 0 && m.voltage > 0 ? Math.round((m.currentLoad * 1000) / m.voltage) : 0,
    powerFactor: m.status === "ONLINE" ? 0.95 : 0,
    signal: m.status === "ONLINE" ? 90 : m.status === "WARNING" ? 75 : 0,
    lastSeen: formatLastSeen(m.lastCommunication),
    installed: "Jan 2025",
    firmware: "v3.8.12",
    model: "GridSense Pro X4",
  };
}

export const apiMeterService: MeterService = {
  async getMeters(): Promise<SmartMeter[]> {
    const data = await http.get<BackendMeter[]>("/api/meters");
    return data.map(toSmartMeter);
  },

  async getMeterById(id: string): Promise<SmartMeter | null> {
    try {
      const data = await http.get<BackendMeter>(`/api/meters/${id}`);
      return toSmartMeter(data);
    } catch {
      return null;
    }
  },

  async synchronize(): Promise<SmartMeter[]> {
    const data = await http.get<BackendMeter[]>("/api/meters");
    return data.map(toSmartMeter);
  },
};

