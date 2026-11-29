"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bell, Layers, RadioTower, Zap } from "lucide-react";
import { Card, EmptyState, LoadingState, StatCard } from "@/components/ui";
import { EnergyChart, MeterStatusChart, PowerChart } from "@/components/energy-charts";
import { Badge, DataError, dateTime, RefreshButton } from "@/components/data-feedback";
import { useApiResource } from "@/lib/hooks/use-api-resource";
import { energyService } from "@/lib/services/api/energy-service";
import { latestReadings } from "@/lib/energy-data";

export default function OverviewPage() {
  const meters = useApiResource(energyService.meters, 30000);
  const usage = useApiResource(energyService.readings, 30000);
  const alerts = useApiResource(energyService.alerts, 30000);
  const [selected, setSelected] = useState("");
  const meterIds = [...new Set(usage.data?.map((reading) => reading.meterId) ?? [])].sort();
  const selectedId = meterIds.includes(selected) ? selected : meterIds[0] ?? "";
  const readings = usage.data?.filter((reading) => reading.meterId === selectedId) ?? [];
  const recentAlerts = [...(alerts.data ?? [])].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, 4);
  const refresh = () => { meters.refresh(); usage.refresh(); alerts.refresh(); };
  return (
    <div className="page-stack">
      <div className="page-heading"><div><h2>Energy overview</h2><p>Your meters, recorded energy and alerts. Refreshes every 30 seconds while visible.</p></div><RefreshButton onClick={refresh} loading={meters.loading || usage.loading || alerts.loading} /></div>
      {meters.error && <DataError message={`Meters: ${meters.error}`} retry={meters.refresh} />}
      {usage.error && <DataError message={`Usage: ${usage.error}`} retry={usage.refresh} />}
      {alerts.error && <DataError message={`Alerts: ${alerts.error}`} retry={alerts.refresh} />}
      <div className="kpi-grid">
        <StatCard label="Meters" value={meters.data?.length} helper={meters.data ? `${meters.data.filter((meter) => meter.status === "ONLINE").length} online · ${meters.data.filter((meter) => meter.status === "OFFLINE").length} offline` : "Awaiting meter data"} icon={RadioTower} tone="emerald" />
        <StatCard label="Latest recorded power" value={usage.data?.length ? latestReadings(usage.data).reduce((sum, item) => sum + item.powerKw, 0) : undefined} suffix="kW" decimals={2} helper="Latest sample per meter · times may differ" icon={Zap} tone="blue" />
        <StatCard label="Recorded energy" value={usage.data?.reduce((sum, item) => sum + item.energyKwh, 0)} suffix="kWh" decimals={2} helper="All stored interval readings" icon={Layers} tone="emerald" />
        <StatCard label="Open alerts" value={alerts.data?.filter((alert) => alert.status !== "RESOLVED").length} helper="Unresolved incidents" icon={Bell} tone="amber" />
      </div>
      <div className="overview-charts">
        <Card className="chart-panel"><div className="panel-heading"><div><h3>Power consumption <span>kW</span></h3><p>Recorded samples · local time</p></div><label className="sr-only" htmlFor="power-meter">Power chart meter</label><select id="power-meter" className="compact-select" value={selectedId} onChange={(event) => setSelected(event.target.value)} disabled={!meterIds.length}>{meterIds.length ? meterIds.map((id) => <option key={id}>{id}</option>) : <option value="">No readings</option>}</select></div>{usage.loading ? <LoadingState label="Loading readings…" /> : usage.error ? <EmptyState title="Readings unavailable" description="Use Retry above to reconnect." /> : <PowerChart readings={readings} />}</Card>
        <Card className="chart-panel"><div className="panel-heading"><div><h3>Meter status distribution</h3><p>Current registered meter status</p></div></div>{meters.loading ? <LoadingState label="Loading meters…" /> : meters.error ? <EmptyState title="Meter status unavailable" description="Use Retry above to reconnect." /> : <MeterStatusChart meters={meters.data ?? []} />}</Card>
      </div>
      <div className="overview-bottom">
        <Card className="chart-panel"><div className="panel-heading"><div><h3>Energy usage <span>kWh</span></h3><p>All meters · interval energy by UTC day</p></div><Link href="/reports" className="text-link">Reports<ArrowUpRight size={14} /></Link></div>{usage.loading ? <LoadingState label="Loading energy…" /> : usage.error ? <EmptyState title="Energy data unavailable" description="Use Retry above to reconnect." /> : <EnergyChart readings={usage.data ?? []} />}</Card>
        <Card className="chart-panel"><div className="panel-heading"><div><h3>Recent alerts</h3><p>Latest recorded incidents</p></div><Link href="/alerts" className="text-link">View all<ArrowUpRight size={14} /></Link></div>{alerts.loading ? <LoadingState label="Loading alerts…" /> : alerts.error ? <EmptyState title="Alerts unavailable" description="Use Retry above to reconnect." /> : recentAlerts.length ? <div className="recent-alerts">{recentAlerts.map((alert) => <Link href="/alerts" key={alert.id} className="recent-alert"><span className={`alert-dot severity-${alert.severity.toLowerCase()}`} /><div><div className="recent-alert-title"><strong>{alert.type.replaceAll("_", " ").toLowerCase()}</strong><Badge value={alert.severity} /></div><p>{alert.description}</p><small>{alert.meterId} · {dateTime(alert.timestamp)}</small></div></Link>)}</div> : <EmptyState title="No alerts recorded" description="New incidents will appear here." />}</Card>
      </div>
    </div>
  );
}
