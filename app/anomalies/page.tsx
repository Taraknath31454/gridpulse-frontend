"use client";

import { useMemo, useState } from "react";
import { ScanSearch, Search } from "lucide-react";
import { Card, EmptyState, LoadingState } from "@/components/ui";
import { useAuth } from "@/components/login-gate";
import { Badge, DataError, dateTime, RefreshButton } from "@/components/data-feedback";
import { useApiResource } from "@/lib/hooks/use-api-resource";
import { apiErrorMessage } from "@/lib/services/api/api-http-client";
import { energyService, type EnergyAnomaly } from "@/lib/services/api/energy-service";
import { formatNumber } from "@/lib/utils";

const powerTypes = new Set(["LOAD_SPIKE_ANOMALY", "ZERO_CONSUMPTION_ANOMALY", "OFF_PEAK_SURGE"]);

export default function AnomaliesPage() {
  const resource = useApiResource(energyService.anomalies);
  const { session } = useAuth();
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const items = useMemo(() => [...(resource.data ?? [])]
    .filter((item) => (!severity || item.severity === severity) && (!status || item.status === status) &&
      `${item.id} ${item.meterId} ${item.type} ${item.recommendedAction}`.toLowerCase().includes(search.toLowerCase().trim()))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp) || a.id.localeCompare(b.id)),
    [resource.data, search, severity, status]);

  async function transition(item: EnergyAnomaly, action: "investigate" | "resolve") {
    if (session.role !== "ADMIN" || updating) return;
    setUpdating(item.id); setError(null); setNotice("");
    try {
      const next = await energyService.updateAnomaly(item.id, action);
      setNotice(`Anomaly ${next.id} is ${next.status.toLowerCase()}.`);
      resource.refresh();
    } catch (reason) { setError(apiErrorMessage(reason)); }
    finally { setUpdating(null); }
  }

  return <div className="page-stack">
    <div className="page-heading"><div><h2>Anomaly detection</h2><p>Backend-detected deviations and recorded evidence.{session.role === "USER" && " Your account has read-only access."}</p></div><RefreshButton onClick={resource.refresh} loading={resource.loading} /></div>
    {resource.error && <DataError message={resource.error} retry={resource.refresh} />}
    {error && <DataError message={error} />}{notice && <p className="success-banner" role="status">{notice}</p>}
    <Card>
      <div className="table-toolbar">
        <div className="search-input"><Search size={17} /><label className="sr-only" htmlFor="anomaly-search">Search anomalies</label><input id="anomaly-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search anomaly, meter or action…" /></div>
        <div className="filter-group">
          <label className="sr-only" htmlFor="anomaly-severity">Filter anomaly severity</label><select id="anomaly-severity" value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="">All severities</option>{["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((value) => <option key={value}>{value}</option>)}</select>
          <label className="sr-only" htmlFor="anomaly-status">Filter anomaly status</label><select id="anomaly-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{["OPEN", "INVESTIGATING", "RESOLVED"].map((value) => <option key={value}>{value}</option>)}</select>
        </div>
      </div>
      {resource.loading ? <LoadingState label="Loading anomalies…" /> : resource.error ? <EmptyState title="Anomalies unavailable" description="Use Retry to reconnect to the service." /> : !items.length ? <EmptyState icon={ScanSearch} title={resource.data?.length ? "No matching anomalies" : "No anomalies recorded"} description={resource.data?.length ? "Try different search terms or filters." : "Detected abnormal readings will appear here."} /> : <div className="alert-list">
        {items.map((item) => <article className="alert-item" key={item.id}>
          <div className="alert-item-header"><div className="alert-heading"><span className={`alert-dot severity-${item.severity.toLowerCase()}`} /><h3>{item.type.replaceAll("_", " ").toLowerCase()}</h3><Badge value={item.severity} /><Badge value={item.status} /></div><time dateTime={item.timestamp}>{dateTime(item.timestamp)}</time></div>
          <dl className="anomaly-readings">
            <div><dt>Meter</dt><dd>{item.meterId}</dd></div>
            <div><dt>Expected</dt><dd>{formatNumber(item.expectedValue, 3)}{powerTypes.has(item.type) ? " kW" : ""}</dd></div>
            <div><dt>Observed</dt><dd>{formatNumber(item.actualValue, 3)}{powerTypes.has(item.type) ? " kW" : ""}</dd></div>
            <div><dt>Difference</dt><dd>{formatNumber(item.differencePercent, 2)}%</dd></div>
            <div><dt>Confidence</dt><dd>{formatNumber(item.confidence * 100, 1)}%</dd></div>
          </dl>
          <p className="recommended-action"><strong>Recommended action</strong>{item.recommendedAction || "No action provided by the service."}</p>
          <div className="alert-item-footer"><span className="monospace muted-text">{item.id}</span>
            {session.role === "ADMIN" && item.status !== "RESOLVED" && <div className="button-row">
              {item.status === "OPEN" && <button className="action-button" disabled={!!updating || resource.loading} onClick={() => transition(item, "investigate")}>Investigate</button>}
              <button className="action-button primary" disabled={!!updating || resource.loading} onClick={() => transition(item, "resolve")}>{updating === item.id ? "Updating…" : "Resolve"}</button>
            </div>}
          </div>
        </article>)}
        <p className="list-count">{items.length} of {resource.data?.length} recorded anomalies</p>
      </div>}
    </Card>
  </div>;
}
