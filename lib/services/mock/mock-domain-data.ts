import type { AnomalyRecord, ConsumptionProfile, ConsumptionRange } from "@/lib/api/contracts";

export const mockConsumptionProfiles: Record<ConsumptionRange, ConsumptionProfile> = {
  Live: {
    intervalHours: 0.25,
    resolution: "15 min samples",
    comparison: "adaptive operating baseline",
    points: [
      ["14:00", 706, 688], ["14:15", 718, 697], ["14:30", 731, 704], ["14:45", 742, 712],
      ["15:00", 756, 721], ["15:15", 772, 730], ["15:30", 805, 742], ["15:45", 824, 751],
      ["16:00", 846, 762, 846], ["16:15", 813, 770], ["16:30", 779, 765], ["Now", 742, 758],
    ].map(([label, demand, baseline, anomaly]) => ({ label: String(label), demand: Number(demand), baseline: Number(baseline), ...(anomaly ? { anomaly: Number(anomaly) } : {}) })),
  },
  "24H": {
    intervalHours: 2,
    resolution: "2 hour mean",
    comparison: "learned weekday profile",
    points: [
      ["00:00", 382, 410], ["02:00", 348, 390], ["04:00", 325, 370], ["06:00", 421, 430],
      ["08:00", 612, 570], ["10:00", 728, 650], ["12:00", 684, 680], ["14:00", 758, 700],
      ["16:00", 846, 735, 846], ["18:00", 792, 750], ["20:00", 648, 640], ["22:00", 518, 520],
    ].map(([label, demand, baseline, anomaly]) => ({ label: String(label), demand: Number(demand), baseline: Number(baseline), ...(anomaly ? { anomaly: Number(anomaly) } : {}) })),
  },
  "7D": {
    intervalHours: 24,
    resolution: "daily mean demand",
    comparison: "previous operating week",
    points: [
      ["Mon", 558, 574], ["Tue", 596, 562], ["Wed", 532, 551], ["Thu", 641, 578, 641],
      ["Fri", 618, 605], ["Sat", 448, 472], ["Sun", 411, 428],
    ].map(([label, demand, baseline, anomaly]) => ({ label: String(label), demand: Number(demand), baseline: Number(baseline), ...(anomaly ? { anomaly: Number(anomaly) } : {}) })),
  },
  "30D": {
    intervalHours: 72,
    resolution: "3 day rolling mean",
    comparison: "weather-normalized target",
    points: [
      ["01 Aug", 526, 544], ["04 Aug", 551, 548], ["07 Aug", 579, 555], ["10 Aug", 612, 563],
      ["13 Aug", 647, 571, 647], ["16 Aug", 603, 576], ["19 Aug", 584, 568], ["22 Aug", 559, 561],
      ["25 Aug", 572, 566], ["28 Aug", 548, 559],
    ].map(([label, demand, baseline, anomaly]) => ({ label: String(label), demand: Number(demand), baseline: Number(baseline), ...(anomaly ? { anomaly: Number(anomaly) } : {}) })),
  },
  "6M": {
    intervalHours: 730,
    resolution: "monthly mean demand",
    comparison: "season-adjusted budget",
    points: [
      ["Mar", 493, 508], ["Apr", 527, 521], ["May", 584, 548], ["Jun", 622, 571, 622],
      ["Jul", 601, 586], ["Aug", 566, 574],
    ].map(([label, demand, baseline, anomaly]) => ({ label: String(label), demand: Number(demand), baseline: Number(baseline), ...(anomaly ? { anomaly: Number(anomaly) } : {}) })),
  },
  "1Y": {
    intervalHours: 730,
    resolution: "monthly mean demand",
    comparison: "previous-year normalized curve",
    points: [
      ["Sep", 512, 526], ["Oct", 489, 503], ["Nov", 471, 482], ["Dec", 438, 451],
      ["Jan", 447, 459], ["Feb", 465, 472], ["Mar", 493, 486], ["Apr", 527, 508],
      ["May", 584, 535], ["Jun", 622, 558, 622], ["Jul", 601, 578], ["Aug", 566, 574],
    ].map(([label, demand, baseline, anomaly]) => ({ label: String(label), demand: Number(demand), baseline: Number(baseline), ...(anomaly ? { anomaly: Number(anomaly) } : {}) })),
  },
};

export const mockAnomalies: AnomalyRecord[] = [
  { id: "ANM-2841", severity: "Critical", category: "Load spike", status: "Open", meter: "GP-IND-017", location: "Industrial Plant · Bay 4", detected: "11:42:18", score: 96, confidence: 98.4, expected: 84.2, observed: 146.8, unit: "kW", difference: 74.3, description: "Sustained load acceleration exceeded the learned production-cycle envelope for six consecutive intervals.", action: "Verify motor-start sequence on Bay 4, then inspect feeder I-FDR-07 for a latched auxiliary load.", owner: "Unassigned" },
  { id: "ANM-2839", severity: "High", category: "Voltage deviation", status: "Investigating", meter: "GP-NTH-008", location: "North Substation · Bus B", detected: "11:31:06", score: 88, confidence: 95.1, expected: 11.02, observed: 10.61, unit: "kV", difference: -3.7, description: "Phase-to-phase voltage remained below the configured quality band after automatic tap compensation.", action: "Review transformer tap position and compare phase B telemetry with the upstream protection relay.", owner: "A. Kumar" },
  { id: "ANM-2835", severity: "High", category: "Pattern drift", status: "Open", meter: "GP-COM-012", location: "Commercial Centre · HVAC", detected: "11:14:42", score: 83, confidence: 93.7, expected: 48.6, observed: 67.4, unit: "kW", difference: 38.7, description: "HVAC demand diverged from the weather-adjusted weekday profile before the scheduled occupancy window.", action: "Validate the building-management schedule and check whether manual override is active on AHU-3.", owner: "Unassigned" },
  { id: "ANM-2828", severity: "Medium", category: "Communication gap", status: "Investigating", meter: "GP-RES-026", location: "Residence Cluster · Block C", detected: "10:48:11", score: 69, confidence: 91.2, expected: 60, observed: 17, unit: "packets", difference: -71.7, description: "Telemetry completeness fell below the service objective while the meter heartbeat remained available.", action: "Retry the gateway channel, then inspect packet-loss counters for the residence access switch.", owner: "NOC queue" },
  { id: "ANM-2822", severity: "Medium", category: "Load spike", status: "Resolved", meter: "GP-CTR-005", location: "Central Library · Level 2", detected: "10:16:33", score: 64, confidence: 89.8, expected: 31.5, observed: 42.9, unit: "kW", difference: 36.2, description: "A brief lighting-load excursion exceeded the occupancy-normalized baseline.", action: "No further action. The scheduled auditorium crossover was confirmed and the baseline has been preserved.", owner: "S. Rao" },
  { id: "ANM-2816", severity: "Low", category: "Pattern drift", status: "Resolved", meter: "GP-NTH-021", location: "Research Annex · Lab 6", detected: "09:52:04", score: 41, confidence: 84.5, expected: 22.8, observed: 25.4, unit: "kW", difference: 11.4, description: "Low-confidence deviation aligned with a short unscheduled laboratory session.", action: "Continue passive monitoring; escalate only if the same signature repeats within 24 hours.", owner: "Detection engine" },
];
