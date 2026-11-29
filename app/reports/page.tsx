"use client";

import { useCallback, useMemo, useState } from "react";
import { Download, FileBarChart, Gauge, Layers, Zap } from "lucide-react";
import { Card, EmptyState, LoadingState, StatCard } from "@/components/ui";
import { EnergyChart, PowerChart } from "@/components/energy-charts";
import { DataError, dateTime, RefreshButton } from "@/components/data-feedback";
import { useApiResource } from "@/lib/hooks/use-api-resource";
import { energyService, type Reading, type UsageSummary } from "@/lib/services/api/energy-service";
import { formatNumber } from "@/lib/utils";

type Filter = { meter: string; from: string; to: string };
function summarize(readings: Reading[]): UsageSummary {
  return {
    meterId: "", currentPower: 0, readingCount: readings.length,
    totalEnergy: readings.reduce((sum, item) => sum + item.energyKwh, 0),
    averagePower: readings.length ? readings.reduce((sum, item) => sum + item.powerKw, 0) / readings.length : 0,
    peakPower: readings.reduce((peak, item) => Math.max(peak, item.powerKw), 0),
    averageVoltage: readings.length ? readings.reduce((sum, item) => sum + item.voltage, 0) / readings.length : 0,
    averageFrequency: readings.length ? readings.reduce((sum, item) => sum + item.frequency, 0) / readings.length : 0,
  };
}

export default function ReportsPage() {
  const meters = useApiResource(energyService.meters);
  const [filter, setFilter] = useState<Filter>({ meter: "", from: "", to: "" });
  const [draft, setDraft] = useState(filter);
  const [validation, setValidation] = useState("");
  const [page, setPage] = useState(0);
  const load = useCallback(async () => {
    if (filter.meter) return energyService.report(filter.meter, filter.from, filter.to);
    const all = await energyService.readings();
    const from = filter.from ? Date.parse(`${filter.from}T00:00:00.000Z`) : -Infinity;
    const to = filter.to ? Date.parse(`${filter.to}T23:59:59.999Z`) : Infinity;
    const readings = all.filter((item) => Date.parse(item.timestamp) >= from && Date.parse(item.timestamp) <= to);
    return { readings, summary: summarize(readings) };
  }, [filter]);
  const report = useApiResource(load);
  const readings = useMemo(() => [...(report.data?.readings ?? [])].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)), [report.data]);
  const summary = report.data?.summary;
  const chartMeter = filter.meter || [...new Set(readings.map((item) => item.meterId))].sort()[0];
  const totalPages = Math.max(1, Math.ceil(readings.length / 25));
  const currentPage = Math.min(page, totalPages - 1);
  function apply(event: React.FormEvent) {
    event.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) { setValidation("Start date must be before the end date."); return; }
    setValidation(""); setPage(0); setFilter({ ...draft });
  }
  function download() {
    const columns: (keyof Reading)[] = ["id", "meterId", "timestamp", "powerKw", "energyKwh", "voltage", "frequency", "powerFactor"];
    const escape = (value: string | number) => `"${String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
    const csv = [columns.join(","), ...readings.map((item) => columns.map((key) => escape(item[key])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "gridpulse-usage.csv"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="page-stack">
    <div className="page-heading"><div><h2>Usage reports</h2><p>Actual readings and summaries. Date filters use UTC.</p></div><div className="button-row"><RefreshButton onClick={() => { meters.refresh(); report.refresh(); }} loading={report.loading || meters.loading} /><button className="action-button primary" onClick={download} disabled={!readings.length || report.loading}><Download size={16} />Export CSV</button></div></div>
    <Card className="report-filters"><form onSubmit={apply}><label>Meter<select aria-label="Meter" value={draft.meter} onChange={(event) => setDraft({ ...draft, meter: event.target.value })}><option value="">All meters</option>{meters.data?.map((meter) => <option value={meter.id} key={meter.id}>{meter.id} · {meter.deviceName}</option>)}</select></label><label>From (UTC)<input type="date" value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })} /></label><label>To (UTC)<input type="date" min={draft.from || undefined} value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} /></label><button type="submit" className="action-button" disabled={report.loading}>Apply filters</button></form></Card>
    {validation && <DataError message={validation} />}{meters.error && <DataError message={`Meter list: ${meters.error}`} retry={meters.refresh} />}{report.error && <DataError message={report.error} retry={report.refresh} />}
    <div className="kpi-grid"><StatCard label="Recorded energy" value={summary?.totalEnergy} suffix="kWh" decimals={2} icon={Layers} tone="emerald" helper="Sum of interval readings" /><StatCard label="Average sampled power" value={summary?.readingCount ? summary.averagePower : undefined} suffix="kW" decimals={2} icon={Zap} tone="blue" helper="Mean of recorded samples" /><StatCard label="Peak sampled power" value={summary?.readingCount ? summary.peakPower : undefined} suffix="kW" decimals={2} icon={Gauge} tone="amber" helper="Highest single meter sample" /><StatCard label="Stored readings" value={summary?.readingCount} icon={FileBarChart} tone="emerald" helper="Within the applied filters" /></div>
    <div className="report-charts"><Card className="chart-panel"><div className="panel-heading"><div><h3>Power consumption <span>kW</span></h3><p>{chartMeter ? `${chartMeter} · recorded samples · local time` : "Recorded samples"}</p></div></div>{report.loading ? <LoadingState label="Loading readings…" /> : report.error ? <EmptyState title="Readings unavailable" description="Use Retry to reconnect." /> : <PowerChart readings={readings.filter((reading) => reading.meterId === chartMeter)} />}</Card><Card className="chart-panel"><div className="panel-heading"><div><h3>Energy usage <span>kWh</span></h3><p>Filtered readings · interval energy by UTC day</p></div></div>{report.loading ? <LoadingState label="Loading energy…" /> : report.error ? <EmptyState title="Energy unavailable" description="Use Retry to reconnect." /> : <EnergyChart readings={readings} />}</Card></div>
    <Card><div className="table-toolbar"><div><h3>Recorded readings</h3><p className="muted-text">{filter.meter || "All meters"} · newest first · timestamps shown in local time</p></div><span className="result-count">{summary ? `${summary.readingCount} readings` : "—"}</span></div>{report.loading ? <LoadingState label="Loading report…" /> : report.error ? <EmptyState title="Report unavailable" description="Use Retry to reconnect." /> : !readings.length ? <EmptyState title="No readings in this period" description="Choose another meter or date range." /> : <><div className="table-scroll"><table className="data-table"><thead><tr><th>Reading / meter</th><th>Recorded at</th><th>Power (kW)</th><th>Energy (kWh)</th><th>Voltage (V)</th><th>Frequency (Hz)</th><th>Power factor</th></tr></thead><tbody>{readings.slice(currentPage * 25, (currentPage + 1) * 25).map((reading) => <tr key={reading.id}><td><strong className="monospace">{reading.id}</strong><span className="cell-secondary">{reading.meterId}</span></td><td className="cell-date">{dateTime(reading.timestamp)}</td>{[reading.powerKw, reading.energyKwh, reading.voltage, reading.frequency, reading.powerFactor].map((value, index) => <td key={index} className="numeric">{formatNumber(value, 3)}</td>)}</tr>)}</tbody></table></div><div className="pagination"><span>Page {currentPage + 1} of {totalPages}</span><div className="button-row"><button className="action-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button><button className="action-button" disabled={currentPage + 1 >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button></div></div></>}</Card>
  </div>;
}
