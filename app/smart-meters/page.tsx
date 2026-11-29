"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Eye, Pencil, Plus, RadioTower, Search, Trash2, X } from "lucide-react";
import { Card, EmptyState, LoadingState } from "@/components/ui";
import { useAuth } from "@/components/login-gate";
import { Badge, DataError, dateTime, RefreshButton } from "@/components/data-feedback";
import { useApiResource } from "@/lib/hooks/use-api-resource";
import { apiErrorMessage } from "@/lib/services/api/api-http-client";
import { energyService, type Meter } from "@/lib/services/api/energy-service";
import { formatNumber } from "@/lib/utils";

export default function SmartMetersPage() {
  const resource = useApiResource(energyService.meters);
  const { session } = useAuth();
  const admin = session.role === "ADMIN";
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<Meter | null>(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const [deleting, setDeleting] = useState<Meter | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const editor = useRef<HTMLDialogElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const detailsDialog = useRef<HTMLDialogElement>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const loadDetails = useCallback(() => viewing ? energyService.meter(viewing) : Promise.resolve(null), [viewing]);
  const details = useApiResource(loadDetails);
  const meters = useMemo(() => (resource.data ?? []).filter((meter) => (!status || meter.status === status) && `${meter.id} ${meter.deviceName} ${meter.facility} ${meter.zone}`.toLowerCase().includes(search.toLowerCase())), [resource.data, search, status]);
  function openEditor(meter: Meter | null) { if (!admin) return; setEditing(meter); setEditorVersion((value) => value + 1); setError(null); editor.current?.showModal(); }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!admin || saving) return;
    const data = new FormData(event.currentTarget);
    const communication = new Date(`${data.get("lastCommunication")}Z`);
    if (!Number.isFinite(communication.getTime())) { setError("Enter a valid communication time in UTC."); return; }
    if (["id", "deviceName", "facility", "zone"].some((field) => !String(data.get(field) ?? "").trim())) {
      setError("Meter ID, device name, facility and zone are required."); return;
    }
    const meter: Meter = {
      id: String(data.get("id")).trim(), deviceName: String(data.get("deviceName")).trim(),
      facility: String(data.get("facility")).trim(), zone: String(data.get("zone")).trim(),
      status: data.get("status") as Meter["status"], health: data.get("health") as Meter["health"],
      currentLoad: Number(data.get("currentLoad")), voltage: Number(data.get("voltage")), frequency: Number(data.get("frequency")),
      lastCommunication: communication.toISOString(),
    };
    setSaving(true); setError(null);
    try {
      if (editing) await energyService.updateMeter(meter); else await energyService.createMeter(meter);
      editor.current?.close(); setNotice(editing ? "Meter updated." : "Meter created."); resource.refresh();
    } catch (reason) { setError(apiErrorMessage(reason)); }
    finally { setSaving(false); }
  }
  async function remove() {
    if (!admin || !deleting || saving) return;
    setSaving(true); setError(null);
    try { await energyService.deleteMeter(deleting.id); confirmation.current?.close(); setNotice("Meter deleted."); resource.refresh(); }
    catch (reason) { setError(apiErrorMessage(reason)); }
    finally { setSaving(false); }
  }
  return <div className="page-stack">
    <div className="page-heading"><div><h2>Meter management</h2><p>Monitor your fleet and device health.{!admin && " Your account has read-only access."}</p></div><div className="button-row"><RefreshButton onClick={resource.refresh} loading={resource.loading} />{admin && <button className="action-button primary" onClick={() => openEditor(null)}><Plus size={16} />Add meter</button>}</div></div>
    {notice && <p className="success-banner" role="status">{notice}</p>}{resource.error && <DataError message={resource.error} retry={resource.refresh} />}
    <Card><div className="table-toolbar"><div className="search-input"><Search size={17} /><label htmlFor="meter-search" className="sr-only">Search meters</label><input id="meter-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, name, facility…" /></div><div className="filter-group"><label htmlFor="meter-status" className="sr-only">Filter meter status</label><select id="meter-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{["ONLINE", "WARNING", "OFFLINE"].map((value) => <option key={value}>{value}</option>)}</select><span className="result-count">{resource.data ? `${meters.length} meters` : "—"}</span></div></div>
      {resource.loading ? <LoadingState label="Loading meters…" /> : resource.error ? <EmptyState title="Meters unavailable" description="Refresh once your connection is restored." /> : !meters.length ? <EmptyState icon={RadioTower} title={resource.data?.length ? "No matching meters" : "No meters registered"} description={resource.data?.length ? "Try another search or status." : "An administrator can register your first meter."} /> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Meter</th><th>Facility / zone</th><th>Status</th><th>Load</th><th>Voltage / frequency</th><th>Health</th><th>Last communication</th><th className="align-right">Actions</th></tr></thead><tbody>{meters.map((meter) => <tr key={meter.id}><td><strong>{meter.deviceName}</strong><span className="cell-secondary monospace">{meter.id}</span></td><td>{meter.facility}<span className="cell-secondary">{meter.zone}</span></td><td><Badge value={meter.status} /></td><td className="numeric">{formatNumber(meter.currentLoad, 2)} <small>kW</small></td><td className="numeric">{formatNumber(meter.voltage, 2)} V<span className="cell-secondary">{formatNumber(meter.frequency, 2)} Hz</span></td><td><Badge value={meter.health} /></td><td className="cell-date">{dateTime(meter.lastCommunication)}</td><td><div className="row-actions"><button className="icon-button" aria-label={`View ${meter.id}`} onClick={() => { setViewing(meter.id); details.refresh(); detailsDialog.current?.showModal(); }}><Eye size={16} /></button>{admin && <><button className="icon-button" aria-label={`Edit ${meter.id}`} onClick={() => openEditor(meter)}><Pencil size={16} /></button><button className="icon-button danger" aria-label={`Delete ${meter.id}`} onClick={() => { setDeleting(meter); setError(null); confirmation.current?.showModal(); }}><Trash2 size={16} /></button></>}</div></td></tr>)}</tbody></table></div>}
    </Card>
    <dialog ref={detailsDialog} className="form-dialog" aria-labelledby="meter-details-title" onClose={() => setViewing(null)}>
      <div className="dialog-heading"><div><h3 id="meter-details-title">Meter details</h3><p>{viewing}</p></div><button className="icon-button" aria-label="Close meter details" onClick={() => detailsDialog.current?.close()}><X size={20} /></button></div>
      {details.loading ? <LoadingState label="Loading meter details…" /> : details.error ? <DataError message={details.error} retry={details.refresh} /> : details.data && <dl className="meter-details">
        <div><dt>Device name</dt><dd>{details.data.deviceName}</dd></div><div><dt>Meter ID</dt><dd className="monospace">{details.data.id}</dd></div>
        <div><dt>Facility</dt><dd>{details.data.facility}</dd></div><div><dt>Zone</dt><dd>{details.data.zone}</dd></div>
        <div><dt>Status</dt><dd><Badge value={details.data.status} /></dd></div><div><dt>Health</dt><dd><Badge value={details.data.health} /></dd></div>
        <div><dt>Current load</dt><dd>{formatNumber(details.data.currentLoad, 3)} kW</dd></div><div><dt>Voltage</dt><dd>{formatNumber(details.data.voltage, 3)} V</dd></div>
        <div><dt>Frequency</dt><dd>{formatNumber(details.data.frequency, 3)} Hz</dd></div><div><dt>Last communication</dt><dd>{dateTime(details.data.lastCommunication)}</dd></div>
      </dl>}
      <div className="dialog-actions"><button className="action-button" onClick={() => detailsDialog.current?.close()}>Close</button></div>
    </dialog>
    {admin && <>
      <dialog ref={editor} className="form-dialog" aria-labelledby="meter-form-title" onCancel={(event) => { if (saving) event.preventDefault(); }}><div className="dialog-heading"><div><h3 id="meter-form-title">{editing ? "Edit meter" : "Add meter"}</h3><p>Use values from the physical meter.</p></div><button className="icon-button" aria-label="Close meter form" disabled={saving} onClick={() => editor.current?.close()}><X size={20} /></button></div>
        <form key={editorVersion} onSubmit={save} className="form-stack"><fieldset disabled={saving}><div className="form-grid">
          <label>Meter ID<input name="id" defaultValue={editing?.id} readOnly={!!editing} required maxLength={255} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" placeholder="Unique meter ID" /></label>
          <label>Device name<input name="deviceName" defaultValue={editing?.deviceName} required maxLength={255} /></label>
          <label>Facility<input name="facility" defaultValue={editing?.facility} required maxLength={255} /></label>
          <label>Zone<input name="zone" defaultValue={editing?.zone} required maxLength={255} /></label>
          <label>Status<select name="status" defaultValue={editing?.status ?? "ONLINE"}>{["ONLINE", "WARNING", "OFFLINE"].map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Health<select name="health" defaultValue={editing?.health ?? "HEALTHY"}>{["HEALTHY", "DEGRADED", "CRITICAL"].map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Current load (kW)<input name="currentLoad" type="number" min="0" step="any" defaultValue={editing?.currentLoad} required /></label>
          <label>Voltage (V)<input name="voltage" type="number" min="0" step="any" defaultValue={editing?.voltage} required /></label>
          <label>Frequency (Hz)<input name="frequency" type="number" min="0" step="any" defaultValue={editing?.frequency} required /></label>
          <label>Last communication (UTC)<input name="lastCommunication" type="datetime-local" step="0.001" defaultValue={editing?.lastCommunication ? new Date(editing.lastCommunication).toISOString().slice(0, 23) : undefined} required /></label>
        </div></fieldset>{error && <DataError message={error} />}<div className="dialog-actions"><button type="button" className="action-button" disabled={saving} onClick={() => editor.current?.close()}>Cancel</button><button className="action-button primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save meter"}</button></div></form>
      </dialog>
      <dialog ref={confirmation} className="form-dialog small-dialog" aria-labelledby="delete-meter-title" onCancel={(event) => { if (saving) event.preventDefault(); }}><div className="dialog-heading"><div><h3 id="delete-meter-title">Delete meter?</h3><p>Remove {deleting?.id} from the meter registry. Existing readings and alerts remain stored.</p></div></div>{error && <DataError message={error} />}<div className="dialog-actions"><button className="action-button" disabled={saving} onClick={() => confirmation.current?.close()}>Cancel</button><button className="action-button danger-button" disabled={saving} onClick={remove}>{saving ? "Deleting…" : "Delete meter"}</button></div></dialog>
    </>}
  </div>;
}
