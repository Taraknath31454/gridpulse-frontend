"use client";

import { useMemo, useState } from "react";
import { Bell, CheckCheck, Search } from "lucide-react";
import { Card, EmptyState, LoadingState } from "@/components/ui";
import { useAuth } from "@/components/login-gate";
import { Badge, DataError, dateTime, RefreshButton } from "@/components/data-feedback";
import { useApiResource } from "@/lib/hooks/use-api-resource";
import { apiErrorMessage } from "@/lib/services/api/api-http-client";
import { energyService, type EnergyAlert } from "@/lib/services/api/energy-service";
import { formatNumber } from "@/lib/utils";

export default function AlertsPage() {
  const resource = useApiResource(energyService.alerts);
  const { session } = useAuth();
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const alerts = useMemo(() => [...(resource.data ?? [])].filter((alert) => (!severity || alert.severity === severity) && (!status || alert.status === status) && `${alert.id} ${alert.meterId} ${alert.description} ${alert.type}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)), [resource.data, search, severity, status]);
  async function transition(alert: EnergyAlert, action: "investigate" | "acknowledge" | "resolve") {
    if (session.role !== "ADMIN" || updating) return;
    setUpdating(alert.id); setError(null); setNotice("");
    try { const updated = await energyService.updateAlert(alert.id, action); setNotice(`Alert ${updated.id} is ${updated.status.toLowerCase()}.`); resource.refresh(); }
    catch (reason) { setError(apiErrorMessage(reason)); }
    finally { setUpdating(null); }
  }
  const unresolved = resource.data?.filter((alert) => alert.status !== "RESOLVED").length;
  return <div className="page-stack">
    <div className="page-heading"><div><h2>Alerts & incidents</h2><p>Threshold warnings, evidence and response status.{session.role === "USER" && " Your account has read-only access."}</p></div><RefreshButton onClick={resource.refresh} loading={resource.loading} /></div>
    <div className="alert-summary"><span className="summary-icon"><Bell size={19} /></span><div><strong>{unresolved === undefined ? "—" : unresolved} unresolved alerts</strong><p>{resource.data ? `${resource.data.filter((alert) => alert.severity === "CRITICAL" && alert.status !== "RESOLVED").length} critical incidents require attention` : "Awaiting alert data"}</p></div><CheckCheck size={21} className="summary-check" /></div>
    {resource.error && <DataError message={resource.error} retry={resource.refresh} />}{error && <DataError message={error} />}{notice && <p className="success-banner" role="status">{notice}</p>}
    <Card><div className="table-toolbar"><div className="search-input"><Search size={17} /><label htmlFor="alert-search" className="sr-only">Search alerts</label><input id="alert-search" placeholder="Search alert, meter or warning…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><div className="filter-group"><label htmlFor="alert-severity" className="sr-only">Filter severity</label><select id="alert-severity" value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="">All severities</option>{["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((value) => <option key={value}>{value}</option>)}</select><label htmlFor="alert-status" className="sr-only">Filter alert status</label><select id="alert-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{["OPEN", "INVESTIGATING", "ACKNOWLEDGED", "RESOLVED"].map((value) => <option key={value}>{value}</option>)}</select></div></div>
      {resource.loading ? <LoadingState label="Loading alerts…" /> : resource.error ? <EmptyState title="Alerts unavailable" description="Refresh once the service is available." /> : !alerts.length ? <EmptyState icon={Bell} title={resource.data?.length ? "No matching alerts" : "No alerts recorded"} description={resource.data?.length ? "Try different filters." : "New threshold warnings will appear here."} /> : <div className="alert-list">{alerts.map((alert) => <article className="alert-item" key={alert.id}><div className="alert-item-header"><div className="alert-heading"><span className={`alert-dot severity-${alert.severity.toLowerCase()}`} /><h3>{alert.type.replaceAll("_", " ").toLowerCase()}</h3><Badge value={alert.severity} /><Badge value={alert.status} /></div><time dateTime={alert.timestamp}>{dateTime(alert.timestamp)}</time></div><p className="alert-description">{alert.description}</p><div className="alert-evidence"><span>Meter <strong>{alert.meterId}</strong></span><span>Observed <strong>{formatNumber(alert.currentValue, 3)}</strong></span><span>Threshold <strong>{formatNumber(alert.threshold, 3)}</strong></span>{alert.readingId && <span>Reading <strong>{alert.readingId}</strong></span>}</div><p className="recommended-action"><strong>Recommended action</strong>{alert.recommendedAction || "No action provided by the service."}</p><div className="alert-item-footer"><span className="monospace muted-text">{alert.id}</span>{session.role === "ADMIN" && alert.status !== "RESOLVED" && <div className="button-row">{alert.status === "OPEN" && <button className="action-button" disabled={!!updating || resource.loading} onClick={() => transition(alert, "investigate")}>Investigate</button>}{["OPEN", "INVESTIGATING"].includes(alert.status) && <button className="action-button" disabled={!!updating || resource.loading} onClick={() => transition(alert, "acknowledge")}>Acknowledge</button>}<button className="action-button primary" disabled={!!updating || resource.loading} onClick={() => transition(alert, "resolve")}>{updating === alert.id ? "Updating…" : "Resolve"}</button></div>}</div></article>)}</div>}
    </Card>
  </div>;
}
