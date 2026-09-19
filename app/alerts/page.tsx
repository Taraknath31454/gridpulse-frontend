"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Clock3,
  Gauge,
  MapPin,
  Radio,
  Search,
  ServerOff,
  ShieldAlert,
  SlidersHorizontal,
  Target,
  TimerReset,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useAlerts } from "@/lib/hooks/use-gridpulse-data";
import type { AlertIncident, AlertWorkflowStatus } from "@/lib/api/contracts";
import type { AlertItem, AlertSeverity } from "@/lib/types";
import { cn } from "@/lib/utils";

type IncidentStatus = AlertWorkflowStatus;
type StatusFilter = "all" | IncidentStatus;
type SeverityFilter = "all" | AlertSeverity;
type CategoryFilter = "all" | AlertItem["type"];
type Incident = AlertIncident;

type DetectionDetail = {
  icon: LucideIcon;
  metric: string;
  threshold: string;
  current: string;
  action: string;
  rule: string;
};

const severityMeta: Record<AlertSeverity, { label: string; color: string; soft: string; note: string }> = {
  critical: { label: "Critical", color: "#FF6B5E", soft: "bg-[#FF6B5E]/[0.08]", note: "Immediate containment" },
  high: { label: "High", color: "#FF9466", soft: "bg-[#FF9466]/[0.08]", note: "Expedited response" },
  medium: { label: "Medium", color: "#F6B73C", soft: "bg-[#F6B73C]/[0.08]", note: "Review this shift" },
  low: { label: "Low", color: "#A0522D", soft: "bg-[#A0522D]/[0.10]", note: "Monitor condition" },
};

const statusMeta: Record<IncidentStatus, { label: string; className: string }> = {
  new: { label: "New", className: "border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.08] text-[#FF8B80]" },
  investigating: { label: "Investigating", className: "border-[#F6B73C]/35 bg-[#F6B73C]/[0.08] text-[#F6B73C]" },
  acknowledged: { label: "Acknowledged", className: "border-[#A0522D]/40 bg-[#A0522D]/[0.10] text-[#F4A460]" },
  resolved: { label: "Resolved", className: "border-emerald-400/30 bg-emerald-400/[0.07] text-emerald-300" },
};

const detectionDetails: Record<AlertItem["type"], DetectionDetail> = {
  "High Consumption": {
    icon: Gauge,
    metric: "Sustained active load",
    threshold: "> 50.0 kW / 20 min",
    current: "51.3 kW / 25 min",
    action: "Inspect workshop equipment schedule and shed non-critical downstream load if demand persists.",
    rule: "LOAD-SUSTAIN-05",
  },
  "Sudden Usage Spike": {
    icon: Zap,
    metric: "Baseline deviation",
    threshold: "> +20% / 10 min",
    current: "+38% / 6 min",
    action: "Validate Lab 307 process start-up, then isolate the affected feeder if the rise is unplanned.",
    rule: "DELTA-RATE-02",
  },
  "Meter Offline": {
    icon: ServerOff,
    metric: "Missed heartbeats",
    threshold: "> 3 packets / 45 sec",
    current: "18 packets / 18 min",
    action: "Check gateway reachability and auxiliary power before dispatching field maintenance.",
    rule: "HEARTBEAT-01",
  },
  "Voltage Anomaly": {
    icon: Activity,
    metric: "Phase voltage",
    threshold: "207–244 V safe band",
    current: "246.8 V",
    action: "Verify tap position and adjacent phase readings; escalate if voltage remains above 244 V.",
    rule: "VOLT-BAND-03",
  },
  "Threshold Breach": {
    icon: ShieldAlert,
    metric: "Power factor",
    threshold: "≥ 0.92",
    current: "0.89",
    action: "Review reactive load contribution and confirm capacitor-bank switching sequence.",
    rule: "PF-QUALITY-04",
  },
  "Communication Failure": {
    icon: Radio,
    metric: "Packet loss",
    threshold: "< 5% / 5 min",
    current: "27% / 4 min",
    action: "Inspect gateway channel quality and retry the secure MQTT session.",
    rule: "COMMS-LOSS-02",
  },
};

const statusFilters: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All incidents" },
  { value: "new", label: "New" },
  { value: "investigating", label: "Investigating" },
  { value: "acknowledged", label: "Acknowledged" },
  { value: "resolved", label: "Resolved" },
];

const severityOptions: Array<{ value: SeverityFilter; label: string }> = [
  { value: "all", label: "Severity: all" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const categoryOptions = Object.keys(detectionDetails) as AlertItem["type"][];

function cleanText(value: string) {
  return value.replaceAll("\u00c2\u00b7", "\u00b7").replaceAll("\u00e2\u20ac\u201c", "\u2013");
}

function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const meta = severityMeta[severity];
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 border px-2 font-mono text-[8px] font-bold uppercase tracking-[0.13em]", meta.soft)} style={{ borderColor: `${meta.color}55`, color: meta.color }}>
      <span className="size-1.5" style={{ backgroundColor: meta.color }} />{meta.label}
    </span>
  );
}

function WorkflowBadge({ status }: { status: IncidentStatus }) {
  const meta = statusMeta[status];
  return <span className={cn("inline-flex h-6 items-center border px-2 font-mono text-[8px] font-bold uppercase tracking-[0.12em]", meta.className)}>{meta.label}</span>;
}

function SeveritySummary({
  severity,
  count,
  openCount,
  delay,
}: {
  severity: AlertSeverity;
  count: number;
  openCount: number;
  delay: number;
}) {
  const meta = severityMeta[severity];
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={cn("relative overflow-hidden border-r border-t border-[#263A49] bg-[#0D1B26] p-4 last:border-r-0 lg:border-t-0", meta.soft)}
    >
      <span className="absolute inset-x-0 top-0 h-0.5" style={{ backgroundColor: meta.color }} />
      <div className="flex items-start justify-between">
        <div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: meta.color }}>{meta.label}</p><p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.06em] text-white">{String(count).padStart(2, "0")}</p></div>
        <ShieldAlert className="size-4" style={{ color: meta.color }} aria-hidden="true" />
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-[#263A49] pt-2 font-mono text-[8px] uppercase tracking-[0.1em]"><span className="text-[#607687]">{meta.note}</span><span style={{ color: meta.color }}>{openCount} open</span></div>
    </motion.div>
  );
}

function ActionButton({
  children,
  onClick,
  primary = false,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 border px-3 font-mono text-[8px] font-bold uppercase tracking-[0.11em] outline-none transition focus-visible:ring-2 focus-visible:ring-white",
        primary ? "border-[#F6B73C] bg-[#F6B73C] text-[#07111A] hover:bg-[#FFD071]" : "border-[#304858] bg-[#0A1721] text-[#9DB0BC] hover:border-[#4DA8FF]/60 hover:text-white",
        disabled && "cursor-not-allowed opacity-45",
      )}
    >
      {children}
    </motion.button>
  );
}

function IncidentRow({
  incident,
  onStatusChange,
  updating,
}: {
  incident: Incident;
  onStatusChange: (id: string, status: IncidentStatus) => void;
  updating: boolean;
}) {
  const meta = severityMeta[incident.severity];
  const detail = detectionDetails[incident.type];
  const Icon = detail.icon;
  const resolved = incident.workflowStatus === "resolved";

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.99 }}
      transition={{ duration: 0.24 }}
      className="relative border border-[#263A49] bg-[#0D1B26] transition hover:border-[#3A5669]"
      aria-labelledby={`${incident.id}-title`}
    >
      <span className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: meta.color }} />
      <div className="grid gap-0 2xl:grid-cols-[minmax(320px,1.25fr)_minmax(410px,1.35fr)_220px]">
        <div className="p-4 sm:p-5 2xl:border-r 2xl:border-[#263A49]">
          <div className="flex items-start gap-3">
            <div className={cn("grid size-10 shrink-0 place-items-center border", meta.soft)} style={{ borderColor: `${meta.color}44`, color: meta.color }}><Icon className="size-[17px]" /></div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[8px] font-bold tracking-[0.14em] text-[#4DA8FF]">{incident.id}</span><SeverityBadge severity={incident.severity} /><WorkflowBadge status={incident.workflowStatus} /></div>
              <h3 id={`${incident.id}-title`} className="mt-2 text-sm font-semibold text-white">{incident.type}</h3>
              <p className="mt-1.5 text-[10px] leading-5 text-[#8296A4]">{incident.description}</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#263A49] pt-3 sm:grid-cols-3">
            <div><dt className="font-mono text-[8px] uppercase tracking-[0.13em] text-[#506575]">Meter</dt><dd className="mt-1 font-mono text-[9px] font-bold text-[#9DCBFF]">{incident.meterId}</dd></div>
            <div><dt className="font-mono text-[8px] uppercase tracking-[0.13em] text-[#506575]">Location</dt><dd className="mt-1 flex items-center gap-1 truncate text-[9px] text-[#9DB0BC]"><MapPin className="size-2.5 shrink-0" />{cleanText(incident.location)}</dd></div>
            <div className="col-span-2 sm:col-span-1"><dt className="font-mono text-[8px] uppercase tracking-[0.13em] text-[#506575]">Detected</dt><dd className="mt-1 flex items-center gap-1 font-mono text-[9px] text-[#9DB0BC]"><Clock3 className="size-2.5" />{cleanText(incident.timestamp)}</dd></div>
          </dl>
        </div>

        <div className="border-y border-[#263A49] 2xl:border-y-0 2xl:border-r">
          <div className="grid grid-cols-1 divide-y divide-[#263A49] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-3.5"><p className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.13em] text-[#607687]"><Target className="size-3 text-[#4DA8FF]" />Detected metric</p><p className="mt-2 text-[10px] font-semibold text-[#DCE6EC]">{detail.metric}</p><p className="mt-1 font-mono text-[8px] text-[#506575]">RULE {detail.rule}</p></div>
            <div className="p-3.5"><p className="font-mono text-[8px] uppercase tracking-[0.13em] text-[#607687]">Configured threshold</p><p className="mt-2 font-mono text-[10px] font-semibold text-[#9DCBFF]">{detail.threshold}</p></div>
            <div className={cn("p-3.5", meta.soft)}><p className="font-mono text-[8px] uppercase tracking-[0.13em] text-[#607687]">Current reading</p><p className="mt-2 font-mono text-[11px] font-bold" style={{ color: meta.color }}>{detail.current}</p></div>
          </div>
          <div className="flex gap-2 border-t border-[#263A49] bg-[#0A1721] p-3.5"><Wrench className="mt-0.5 size-3 shrink-0 text-[#F6B73C]" /><div><p className="font-mono text-[8px] font-bold uppercase tracking-[0.13em] text-[#F6B73C]">Recommended action</p><p className="mt-1.5 text-[9px] leading-4 text-[#8296A4]">{detail.action}</p></div></div>
        </div>

        <div className="flex flex-col justify-between bg-[#0A1721] p-4">
          <div><p className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-[#506575]">Operator workflow</p><p className="mt-2 text-[9px] leading-4 text-[#718798]">Update incident state. Changes are reflected in the queue immediately.</p></div>
          <div className="mt-4 flex flex-wrap gap-2 2xl:flex-col">
            {incident.workflowStatus === "new" && <ActionButton disabled={updating} onClick={() => onStatusChange(incident.id, "investigating")}><Wrench className="size-3" />Investigate</ActionButton>}
            {(incident.workflowStatus === "new" || incident.workflowStatus === "investigating") && <ActionButton disabled={updating} onClick={() => onStatusChange(incident.id, "acknowledged")}><Check className="size-3" />Acknowledge</ActionButton>}
            {!resolved && <ActionButton disabled={updating} primary onClick={() => onStatusChange(incident.id, "resolved")}><CheckCircle2 className="size-3" />Resolve</ActionButton>}
            {resolved && <div className="flex items-center gap-2 border border-emerald-400/25 bg-emerald-400/[0.06] px-3 py-2 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-emerald-300"><CheckCircle2 className="size-3.5" /> Incident closed</div>}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default function AlertsPage() {
  const reducedMotion = useReducedMotion();
  const { incidents, updateStatus: updateIncidentStatus, updatingId, error: alertError } = useAlerts();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [severity, setSeverity] = useState<SeverityFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const severityCounts = useMemo(() => ({
    critical: incidents.filter((item) => item.severity === "critical").length,
    high: incidents.filter((item) => item.severity === "high").length,
    medium: incidents.filter((item) => item.severity === "medium").length,
    low: incidents.filter((item) => item.severity === "low").length,
  }), [incidents]);
  const openSeverityCounts = useMemo(() => ({
    critical: incidents.filter((item) => item.severity === "critical" && item.workflowStatus !== "resolved").length,
    high: incidents.filter((item) => item.severity === "high" && item.workflowStatus !== "resolved").length,
    medium: incidents.filter((item) => item.severity === "medium" && item.workflowStatus !== "resolved").length,
    low: incidents.filter((item) => item.severity === "low" && item.workflowStatus !== "resolved").length,
  }), [incidents]);
  const statusCounts = useMemo(() => ({
    all: incidents.length,
    new: incidents.filter((item) => item.workflowStatus === "new").length,
    investigating: incidents.filter((item) => item.workflowStatus === "investigating").length,
    acknowledged: incidents.filter((item) => item.workflowStatus === "acknowledged").length,
    resolved: incidents.filter((item) => item.workflowStatus === "resolved").length,
  }), [incidents]);

  const visibleIncidents = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return incidents.filter((incident) => {
      const statusMatches = status === "all" || incident.workflowStatus === status;
      const severityMatches = severity === "all" || incident.severity === severity;
      const categoryMatches = category === "all" || incident.type === category;
      const queryMatches = !normalized || [incident.id, incident.type, incident.meterId, incident.location, incident.description, detectionDetails[incident.type].metric].join(" ").toLowerCase().includes(normalized);
      return statusMatches && severityMatches && categoryMatches && queryMatches;
    });
  }, [category, incidents, query, severity, status]);

  const hasFilters = status !== "all" || severity !== "all" || category !== "all" || query !== "";

  async function updateStatus(id: string, nextStatus: IncidentStatus) {
    const target = incidents.find((incident) => incident.id === id);
    if (!target) return;
    const updated = await updateIncidentStatus(id, nextStatus);
    if (updated) {
      setFeedback(`${target.id} moved to ${statusMeta[nextStatus].label.toLowerCase()}`);
      window.setTimeout(() => setFeedback(null), 2400);
    }
  }

  function resetFilters() {
    setStatus("all"); setSeverity("all"); setCategory("all"); setQuery("");
  }

  return (
    <div className="workspace-stage workspace-alerts space-y-5 text-[#DCE6EC]">
      <motion.header
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="workspace-route-header relative overflow-hidden border border-[#263A49] bg-[#07111A] px-5 py-5 sm:px-6"
        style={{ backgroundImage: "linear-gradient(rgba(77,168,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(77,168,255,.035) 1px, transparent 1px)", backgroundSize: "28px 28px" }}
      >
        <span className="absolute inset-y-0 left-0 w-1 bg-[#FF6B5E]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#FF8B80]"><CircleDot className="size-3" /> Incident command / Anomaly response</div>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-3xl">Grid Incident Center</h1>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-[#8296A4]">Triage detected conditions, compare live readings with policy thresholds, and coordinate operator response.</p>
          </div>
          <div className="grid grid-cols-2 border border-[#263A49] bg-[#0A1721] sm:grid-cols-3">
            <div className="border-r border-[#263A49] px-3 py-2.5"><p className="font-mono text-[7px] uppercase tracking-[0.15em] text-[#506575]">Engine</p><p className="mt-1 flex items-center gap-1.5 font-mono text-[9px] text-emerald-300"><span className="size-1.5 bg-emerald-400" /> Mock active</p></div>
            <div className="border-r border-[#263A49] px-3 py-2.5"><p className="font-mono text-[7px] uppercase tracking-[0.15em] text-[#506575]">Policies</p><p className="mt-1 font-mono text-[9px] text-[#9DCBFF]">06 active</p></div>
            <div className="col-span-2 border-t border-[#263A49] px-3 py-2.5 sm:col-span-1 sm:border-t-0"><p className="font-mono text-[7px] uppercase tracking-[0.15em] text-[#506575]">Latest scan</p><p className="mt-1 font-mono text-[9px] text-[#9DB0BC]">12 sec ago</p></div>
          </div>
        </div>
      </motion.header>
      {alertError && <div role="alert" className="border border-[#FF6B5E]/30 bg-[#FF6B5E]/[0.08] px-4 py-3 text-xs text-[#FFB0A8]">{alertError}</div>}

      <section aria-label="Incident severity summary" className="grid overflow-hidden border border-[#263A49] bg-[#07111A] grid-cols-2 lg:grid-cols-4">
        {(["critical", "high", "medium", "low"] as const).map((level, index) => <SeveritySummary key={level} severity={level} count={severityCounts[level]} openCount={openSeverityCounts[level]} delay={index * 0.04} />)}
      </section>

      <section className="workspace-primary border border-[#263A49] bg-[#0D1B26]" aria-labelledby="incident-queue-title">
        <div className="border-b border-[#263A49] bg-[#0A1721] p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-[#607687]">Operations queue / Prioritized</p>
              <div className="mt-1 flex items-center gap-3"><h2 id="incident-queue-title" className="text-base font-semibold text-white">Detected incidents</h2><span className="border border-[#2A4050] bg-[#102330] px-2 py-0.5 font-mono text-[9px] text-[#4DA8FF]">{visibleIncidents.length}/{incidents.length}</span></div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[300px_150px_210px_auto]">
              <label className="group relative"><span className="sr-only">Search incidents</span><Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#607687] group-focus-within:text-[#F6B73C]" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="SEARCH INCIDENT, METER, LOCATION" className="h-10 w-full border border-[#2A4050] bg-[#07111A] pl-9 pr-8 font-mono text-[8px] tracking-[0.08em] text-white outline-none placeholder:text-[#506575] hover:border-[#4DA8FF]/50 focus:border-[#F6B73C] focus:ring-1 focus:ring-[#F6B73C]" />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear incident search" className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center text-[#718798] hover:text-white"><X className="size-3" /></button>}</label>
              <label className="relative"><span className="sr-only">Filter severity</span><select value={severity} onChange={(event) => setSeverity(event.target.value as SeverityFilter)} className="h-10 w-full appearance-none border border-[#2A4050] bg-[#07111A] px-3 pr-8 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[#9DB0BC] outline-none focus:border-[#F6B73C] focus:ring-1 focus:ring-[#F6B73C]">{severityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#607687]" /></label>
              <label className="relative"><span className="sr-only">Filter incident type</span><select value={category} onChange={(event) => setCategory(event.target.value as CategoryFilter)} className="h-10 w-full appearance-none border border-[#2A4050] bg-[#07111A] px-3 pr-8 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-[#9DB0BC] outline-none focus:border-[#F6B73C] focus:ring-1 focus:ring-[#F6B73C]"><option value="all">Category: all</option>{categoryOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#607687]" /></label>
              <button type="button" onClick={resetFilters} disabled={!hasFilters} className="inline-flex h-10 items-center justify-center gap-2 border border-[#2A4050] px-3 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[#8296A4] outline-none transition hover:border-[#F6B73C]/60 hover:text-[#F6B73C] focus-visible:ring-2 focus-visible:ring-[#F6B73C] disabled:cursor-not-allowed disabled:opacity-35"><SlidersHorizontal className="size-3" />Reset</button>
            </div>
          </div>

          <div className="mt-4 flex gap-0 overflow-x-auto border border-[#2A4050] bg-[#07111A]" role="tablist" aria-label="Incident workflow state">
            {statusFilters.map((filter) => {
              const selected = status === filter.value;
              return <button key={filter.value} type="button" role="tab" aria-selected={selected} onClick={() => setStatus(filter.value)} className={cn("relative flex h-9 min-w-max flex-1 items-center justify-center gap-2 border-r border-[#2A4050] px-3 font-mono text-[8px] font-bold uppercase tracking-[0.1em] outline-none last:border-r-0 focus-visible:ring-2 focus-visible:ring-[#F6B73C]", selected ? "bg-[#F6B73C] text-[#07111A]" : "text-[#718798] hover:bg-[#102330] hover:text-white")}><span>{filter.label}</span><span className={cn("px-1.5 py-0.5", selected ? "bg-[#07111A]/10" : "bg-[#102330] text-[#607687]")}>{statusCounts[filter.value]}</span></button>;
            })}
          </div>
        </div>

        <div className="space-y-3 p-3 sm:p-4">
          <AnimatePresence mode="popLayout">
            {visibleIncidents.length ? visibleIncidents.map((incident) => <IncidentRow key={incident.id} incident={incident} onStatusChange={updateStatus} updating={updatingId === incident.id} />) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-72 place-items-center text-center"><div><CheckCircle2 className="mx-auto size-7 text-emerald-300" /><h3 className="mt-4 text-sm font-semibold text-white">No incidents in this scope</h3><p className="mt-2 text-xs text-[#718798]">The current workflow and detection filters returned no records.</p><button type="button" onClick={resetFilters} className="mt-5 border border-[#F6B73C]/55 px-4 py-2 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#F6B73C] hover:bg-[#F6B73C] hover:text-[#07111A]">Clear filters</button></div></motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="flex flex-col gap-2 border-t border-[#263A49] bg-[#07111A] px-4 py-3 font-mono text-[8px] uppercase tracking-[0.12em] text-[#607687] sm:flex-row sm:items-center sm:justify-between"><span>Queue synchronized · Priority then detection time</span><span className="flex items-center gap-2 text-[#4DA8FF]"><Radio className="size-3" /> Mock alert adapter / active</span></div>
      </section>

      <section className="grid border border-[#263A49] bg-[#07111A] lg:grid-cols-[1.3fr_0.7fr]" aria-label="Response performance">
        <div className="border-b border-[#263A49] p-5 lg:border-b-0 lg:border-r">
          <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-[#607687]">Response SLA / Current shift</p><h3 className="mt-2 text-sm font-semibold text-white">Operator response health</h3></div><span className="font-mono text-2xl font-semibold text-[#4DA8FF]">91.4%</span></div>
          <div className="mt-5 flex h-2 gap-1" aria-label="Response SLA 91.4 percent">{Array.from({ length: 20 }, (_, index) => <motion.span key={index} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reducedMotion ? 0 : index * 0.025 }} className={cn("flex-1", index < 18 ? "bg-[#4DA8FF]" : "bg-[#203543]")} />)}</div>
          <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[8px] uppercase tracking-[0.08em] text-[#607687]"><span>Median <b className="ml-1 font-semibold text-[#BAC8D0]">4m 12s</b></span><span className="text-center">Target <b className="ml-1 font-semibold text-[#BAC8D0]">&lt;5m</b></span><span className="text-right">Escalated <b className="ml-1 font-semibold text-[#FF8B80]">01</b></span></div>
        </div>
        <div className="flex items-center gap-4 bg-[#0D1B26] p-5"><div className="grid size-11 shrink-0 place-items-center border border-[#F6B73C]/30 bg-[#F6B73C]/[0.07] text-[#F6B73C]"><TimerReset className="size-5" /></div><div><p className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-[#F6B73C]">Next policy evaluation</p><p className="mt-2 text-sm font-semibold text-white">00:00:12</p><p className="mt-1 text-[9px] text-[#718798]">124 endpoints · 6 active rules</p></div><ArrowRight className="ml-auto size-4 text-[#4DA8FF]" /></div>
      </section>

      <AnimatePresence>
        {feedback && <motion.div role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 border border-[#4DA8FF]/40 bg-[#07111A]/95 px-4 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[#DCE6EC] shadow-2xl backdrop-blur-xl"><CheckCircle2 className="size-4 shrink-0 text-emerald-300" />{feedback}</motion.div>}
      </AnimatePresence>
    </div>
  );
}
