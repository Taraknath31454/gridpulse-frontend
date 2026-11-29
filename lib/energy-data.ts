import type { Reading } from "./services/api/energy-service";

export function dailyEnergy(readings: Reading[]) {
  const days = new Map<string, number>();
  for (const reading of readings) {
    const day = new Date(reading.timestamp).toISOString().slice(0, 10);
    days.set(day, (days.get(day) ?? 0) + reading.energyKwh);
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, energyKwh]) => ({ date, energyKwh }));
}

export function latestReadings(readings: Reading[]) {
  const latest = new Map<string, Reading>();
  for (const reading of readings) {
    const previous = latest.get(reading.meterId);
    if (!previous || Date.parse(reading.timestamp) > Date.parse(previous.timestamp)) latest.set(reading.meterId, reading);
  }
  return [...latest.values()];
}

// Each point is an actual stored reading. Separate series avoid inventing fleet totals
// by adding samples collected at different times.
export function powerSeries(readings: Reading[]) {
  const points = new Map<number, Record<string, number>>();
  const keys = [...new Set(readings.map((item) => item.meterId))].sort();
  const series = keys.map((meterId, index) => ({ meterId, key: `meter${index}` }));
  const keyMap = new Map(series.map((item) => [item.meterId, item.key]));
  for (const reading of [...readings].sort((a, b) => a.id.localeCompare(b.id))) {
    const time = Date.parse(reading.timestamp);
    const point = points.get(time) ?? { time };
    point[keyMap.get(reading.meterId)!] = reading.powerKw;
    points.set(time, point);
  }
  return { series, points: [...points.values()].sort((a, b) => a.time - b.time) };
}
