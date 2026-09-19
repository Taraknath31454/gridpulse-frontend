"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Eye,
  Gauge,
  MapPin,
  Radio,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/ui";
import { useAnomalies } from "@/lib/hooks/use-gridpulse-data";
import { cn } from "@/lib/utils";

type Severity = "Critical" | "High" | "Medium" | "Low";
type Category = "Load spike" | "Pattern drift" | "Voltage deviation" | "Communication gap";
type InvestigationStatus = "Open" | "Investigating" | "Resolved";

type AnomalyRecord = {
  id: string;
  severity: Severity;
  category: Category;
  status: InvestigationStatus;
  meter: string;
  location: string;
  detected: string;
  score: number;
  confidence: number;
  expected: number;
  observed: number;
  unit: string;
  difference: number;
  description: string;
  action: string;
  owner: string;
};

const initialAnomalies: readonly AnomalyRecord[] = [
  {
    id: "ANM-2841",
    severity: "Critical",
    category: "Load spike",
    status: "Open",
    meter: "GP-IND-017",
    location: "Industrial Plant · Bay 4",
    detected: "11:42:18",
    score: 96,
    confidence: 98.4,
    expected: 84.2,
    observed: 146.8,
    unit: "kW",
    difference: 74.3,
    description: "Sustained load acceleration exceeded the learned production-cycle envelope for six consecutive intervals.",
    action: "Verify motor-start sequence on Bay 4, then inspect feeder I-FDR-07 for a latched auxiliary load.",
    owner: "Unassigned",
  },
  {
    id: "ANM-2839",
    severity: "High",
    category: "Voltage deviation",
    status: "Investigating",
    meter: "GP-NTH-008",
    location: "North Substation · Bus B",
    detected: "11:31:06",
    score: 88,
    confidence: 95.1,
    expected: 11.02,
    observed: 10.61,
    unit: "kV",
    difference: -3.7,
    description: "Phase-to-phase voltage remained below the configured quality band after automatic tap compensation.",
    action: "Review transformer tap position and compare phase B telemetry with the upstream protection relay.",
    owner: "A. Kumar",
  },
  {
    id: "ANM-2835",
    severity: "High",
    category: "Pattern drift",
    status: "Open",
    meter: "GP-COM-012",
    location: "Commercial Centre · HVAC",
    detected: "11:14:42",
    score: 83,
    confidence: 93.7,
    expected: 48.6,
    observed: 67.4,
    unit: "kW",
    difference: 38.7,
    description: "HVAC demand diverged from the weather-adjusted weekday profile before the scheduled occupancy window.",
    action: "Validate the building-management schedule and check whether manual override is active on AHU-3.",
    owner: "Unassigned",
  },
  {
    id: "ANM-2828",
    severity: "Medium",
    category: "Communication gap",
    status: "Investigating",
    meter: "GP-RES-026",
    location: "Residence Cluster · Block C",
    detected: "10:48:11",
    score: 69,
    confidence: 91.2,
    expected: 60,
    observed: 17,
    unit: "packets",
    difference: -71.7,
    description: "Telemetry completeness fell below the service objective while the meter heartbeat remained available.",
    action: "Retry the gateway channel, then inspect packet-loss counters for the residence access switch.",
    owner: "NOC queue",
  },
  {
    id: "ANM-2822",
    severity: "Medium",
    category: "Load spike",
    status: "Resolved",
    meter: "GP-CTR-005",
    location: "Central Library · Level 2",
    detected: "10:16:33",
    score: 64,
    confidence: 89.8,
    expected: 31.5,
    observed: 42.9,
    unit: "kW",
    difference: 36.2,
    description: "A brief lighting-load excursion exceeded the occupancy-normalized baseline.",
    action: "No further action. The scheduled auditorium crossover was confirmed and the baseline has been preserved.",
    owner: "S. Rao",
  },
  {
    id: "ANM-2816",
    severity: "Low",
    category: "Pattern drift",
    status: "Resolved",
    meter: "GP-NTH-021",
    location: "Research Annex · Lab 6",
    detected: "09:52:04",
    score: 41,
    confidence: 84.5,
    expected: 22.8,
    observed: 25.4,
    unit: "kW",
    difference: 11.4,
    description: "Low-confidence deviation aligned with a short unscheduled laboratory session.",
    action: "Continue passive monitoring; escalate only if the same signature repeats within 24 hours.",
    owner: "Detection engine",
  },
] as const;

const severities = ["All", "Critical", "High", "Medium", "Low"] as const;
const categories = ["All", "Load spike", "Pattern drift", "Voltage deviation", "Communication gap"] as const;
type SeverityFilter = (typeof severities)[number];
type CategoryFilter = (typeof categories)[number];

const severityStyle: Record<Severity, string> = {
  Critical: "border-[#FF6B5F]/30 bg-[#FF6B5F]/[0.09] text-[#FF928A]",
  High: "border-orange-400/30 bg-orange-400/[0.09] text-orange-300",
  Medium: "border-[#F6B73C]/30 bg-[#F6B73C]/[0.09] text-[#F6C767]",
  Low: "border-[#A0522D]/35 bg-[#A0522D]/[0.10] text-[#F4A460]",
};

const categoryIcon: Record<Category, LucideIcon> = {
  "Load spike": TrendingUp,
  "Pattern drift": Activity,
  "Voltage deviation": Zap,
  "Communication gap": Radio,
};

function Panel({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.section initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.42, delay, ease: [0.22, 1, 0.36, 1] }} className={cn("rounded-2xl border border-[#3C241C]/70 bg-[linear-gradient(145deg,rgba(33,20,15,0.95),rgba(18,11,9,0.98))] shadow-[inset_0_1px_0_rgba(255,245,220,0.025)]", className)}>{children}</motion.section>
  );
}

function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[8px] font-bold uppercase tracking-[0.13em]", severityStyle[severity])}><span className="size-1 rounded-full bg-current shadow-[0_0_8px_currentColor]" />{severity}</span>;
}

function ScoreRing({ value }: { value: number }) {
  const circumference = Math.PI * 2 * 42;
  const offset = circumference - (value / 100) * circumference;
  const tone = value >= 90 ? "#FF6B5F" : value >= 70 ? "#F6B73C" : "#A0522D";
  return (
    <div className="relative grid size-28 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" /><motion.circle cx="50" cy="50" r="42" fill="none" stroke={tone} strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: offset }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} style={{ filter: `drop-shadow(0 0 5px ${tone}66)` }} /></svg>
      <div className="text-center"><p className="font-mono text-2xl font-semibold text-white">{value}</p><p className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.13em] text-slate-500">risk score</p></div>
    </div>
  );
}

function buildSignal(record: AnomalyRecord) {
  const expectedScale = record.expected;
  return Array.from({ length: 14 }, (_, index) => {
    const normal = expectedScale * (0.91 + index * 0.012 + Math.sin(index / 1.8) * 0.025);
    const anomalyWindow = index >= 8 && index <= 11;
    const progress = anomalyWindow ? (index - 7) / 4 : 0;
    const peakDelta = record.observed - record.expected;
    const observed = anomalyWindow ? normal + peakDelta * Math.sin(progress * Math.PI * 0.78) : normal * (1 + Math.sin(index * 1.7) * 0.012);
    return {
      time: `${String(10 + Math.floor(index / 6)).padStart(2, "0")}:${String((index % 6) * 10).padStart(2, "0")}`,
      expected: Number(normal.toFixed(2)),
      observed: Number(observed.toFixed(2)),
    };
  });
}

export default function AnomaliesPage() {
  const reducedMotion = useReducedMotion();
  const { items, updateStatus: updateAnomalyStatus, updatingId, error: anomalyError } = useAnomalies();
  const [selectedId, setSelectedId] = useState(initialAnomalies[0].id);
  const [severity, setSeverity] = useState<SeverityFilter>("All");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  const signal = useMemo(() => buildSignal(selected), [selected]);
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => (severity === "All" || item.severity === severity) && (category === "All" || item.category === category) && (!needle || [item.id, item.meter, item.location, item.category].join(" ").toLowerCase().includes(needle)));
  }, [category, items, query, severity]);
  const activeItems = items.filter((item) => item.status !== "Resolved");
  const criticalCount = activeItems.filter((item) => item.severity === "Critical").length;
  const averageConfidence = activeItems.length ? activeItems.reduce((sum, item) => sum + item.confidence, 0) / activeItems.length : 0;

  async function updateStatus(id: string, status: InvestigationStatus) {
    const updated = await updateAnomalyStatus(id, status);
    if (updated) {
      setFeedback(status === "Investigating" ? `${id} moved to active investigation` : `${id} resolved and added to the audit trail`);
      window.setTimeout(() => setFeedback(null), 2800);
    }
  }

  function selectNextVisible() {
    const queue = visible.length ? visible : items;
    if (!queue.length) return;
    const currentIndex = queue.findIndex((item) => item.id === selected.id);
    const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % queue.length : 0;
    setSelectedId(queue[nextIndex].id);
  }

  return (
    <div className="workspace-stage workspace-anomalies space-y-5 text-slate-100 sm:space-y-6">
      <header className="workspace-route-header flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF8A81]"><span className="size-1.5 rounded-full bg-[#FF6B5F] shadow-[0_0_12px_rgba(255,107,95,0.8)]" />Anomaly intelligence center</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">Detection & investigation</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Explainable model signals, operational context, and a complete response workflow for every abnormal grid event.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.13em] text-emerald-300"><span className="relative flex size-1.5"><span className="absolute size-full animate-ping rounded-full bg-emerald-300 opacity-50" /><span className="relative size-1.5 rounded-full bg-emerald-400" /></span>Model ensemble simulation · 14 ms</span>
      </header>
      {anomalyError && <div role="alert" className="rounded-xl border border-[#FF6B5F]/25 bg-[#FF6B5F]/[0.08] px-4 py-3 text-xs text-[#FFB0A8]">{anomalyError}</div>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "Active anomalies", value: String(activeItems.length), helper: "across 4 detection policies", icon: AlertOctagon, tone: "text-[#FF8A81] bg-[#FF6B5F]/[0.08] border-[#FF6B5F]/20" },
          { label: "Critical priority", value: String(criticalCount), helper: "operator response required", icon: ShieldAlert, tone: "text-[#FF8A81] bg-[#FF6B5F]/[0.08] border-[#FF6B5F]/20" },
          { label: "Mean confidence", value: `${averageConfidence.toFixed(1)}%`, helper: "ensemble classification", icon: BrainCircuit, tone: "text-[#6DB8FF] bg-[#4DA8FF]/[0.08] border-[#4DA8FF]/20" },
          { label: "Detection precision", value: "96.2%", helper: "rolling 30-day validation", icon: Target, tone: "text-emerald-300 bg-emerald-400/[0.08] border-emerald-400/20" },
        ].map((metric, index) => {
          const Icon = metric.icon;
          return <Panel key={metric.label} delay={index * 0.035} className="group p-4 transition hover:-translate-y-0.5 hover:border-[#3B5365] sm:p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">{metric.label}</p><p className="mt-3 font-mono text-2xl font-semibold tracking-[-0.04em] text-white">{metric.value}</p></div><span className={cn("grid size-9 place-items-center rounded-xl border", metric.tone)}><Icon className="size-4" /></span></div><p className="mt-2 text-[10px] text-slate-600">{metric.helper}</p></Panel>;
        })}
      </div>

      <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel className="workspace-primary min-w-0 overflow-hidden p-4 sm:p-5" delay={0.06}>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div><p className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#4DA8FF]">Observed vs expected</p><h3 className="mt-2 text-base font-semibold text-white">Signal deviation analysis</h3><p className="mt-1.5 text-[10px] text-slate-500">Baseline model and measured telemetry for {selected.meter}</p></div>
            <div className="flex flex-wrap items-center gap-3 text-[9px] text-slate-500"><span className="flex items-center gap-1.5"><i className="h-px w-4 bg-[#4DA8FF]" />Expected</span><span className="flex items-center gap-1.5"><i className="h-px w-4 bg-[#FF6B5F]" />Observed</span><span className="flex items-center gap-1.5"><i className="size-2 bg-[#FF6B5F]/20" />Detection window</span></div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.id} initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, y: -5 }} transition={{ duration: reducedMotion ? 0 : 0.22 }} className="mt-4 h-[320px] w-full sm:h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={signal} margin={{ top: 16, right: 10, bottom: 0, left: 2 }} accessibilityLayer>
                  <defs><linearGradient id="observed-coral" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF6B5F" stopOpacity={0.2} /><stop offset="100%" stopColor="#FF6B5F" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.07)" />
                  <XAxis dataKey="time" axisLine={false} tickLine={false} minTickGap={35} dy={10} />
                  <YAxis axisLine={false} tickLine={false} width={48} domain={["auto", "auto"]} />
                  <Tooltip content={<ChartTooltip suffix={` ${selected.unit}`} />} />
                  <ReferenceArea x1={signal[8].time} x2={signal[11].time} fill="#FF6B5F" fillOpacity={0.055} stroke="#FF6B5F" strokeOpacity={0.18} />
                  <Area type="monotone" dataKey="observed" name="Observed" stroke="#FF6B5F" strokeWidth={2.2} fill="url(#observed-coral)" dot={false} activeDot={{ r: 4, fill: "#FF6B5F", stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 750} />
                  <Line type="monotone" dataKey="expected" name="Expected" stroke="#F4A460" strokeWidth={1.7} strokeDasharray="6 5" dot={false} activeDot={{ r: 3, fill: "#F4A460", strokeWidth: 0 }} animationDuration={reducedMotion ? 0 : 650} />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          </AnimatePresence>
          <div className="grid gap-2 border-t border-[#233848]/70 pt-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#233848]/70 bg-[#07111A]/50 p-3"><p className="text-[8px] uppercase tracking-[0.15em] text-slate-600">Expected value</p><p className="mt-2 font-mono text-sm font-semibold text-[#6DB8FF]">{selected.expected} {selected.unit}</p></div>
            <div className="rounded-xl border border-[#FF6B5F]/20 bg-[#FF6B5F]/[0.055] p-3"><p className="text-[8px] uppercase tracking-[0.15em] text-slate-600">Observed value</p><p className="mt-2 font-mono text-sm font-semibold text-[#FF8A81]">{selected.observed} {selected.unit}</p></div>
            <div className="rounded-xl border border-[#F6B73C]/20 bg-[#F6B73C]/[0.055] p-3"><p className="text-[8px] uppercase tracking-[0.15em] text-slate-600">Difference</p><p className="mt-2 font-mono text-sm font-semibold text-[#F6C767]">{selected.difference > 0 ? "+" : ""}{selected.difference}%</p></div>
          </div>
        </Panel>

        <Panel className="workspace-inspector overflow-hidden" delay={0.1}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.id} initial={reducedMotion ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={reducedMotion ? undefined : { opacity: 0, x: -8 }} transition={{ duration: reducedMotion ? 0 : 0.22 }}>
              <div className="flex items-center gap-4 border-b border-[#233848]/70 p-5"><ScoreRing value={selected.score} /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><SeverityBadge severity={selected.severity} /><span className="rounded-full border border-[#233848] px-2 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">{selected.status}</span></div><h3 className="mt-3 truncate text-base font-semibold text-white">{selected.category}</h3><p className="mt-1 font-mono text-[10px] text-slate-500">{selected.id}</p></div></div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-2"><div className="rounded-xl border border-[#4DA8FF]/15 bg-[#4DA8FF]/[0.05] p-3"><p className="text-[8px] uppercase tracking-[0.14em] text-slate-600">Confidence</p><p className="mt-2 font-mono text-lg font-semibold text-[#6DB8FF]">{selected.confidence}%</p></div><div className="rounded-xl border border-[#233848] bg-[#07111A]/45 p-3"><p className="text-[8px] uppercase tracking-[0.14em] text-slate-600">Assigned to</p><p className="mt-2 truncate text-xs font-semibold text-slate-200">{selected.owner}</p></div></div>
                <dl className="mt-4 divide-y divide-[#233848]/60 border-y border-[#233848]/60"><div className="flex items-center justify-between gap-4 py-3"><dt className="flex items-center gap-2 text-[10px] text-slate-500"><Gauge className="size-3" />Meter</dt><dd className="font-mono text-[10px] font-medium text-slate-200">{selected.meter}</dd></div><div className="flex items-start justify-between gap-4 py-3"><dt className="flex items-center gap-2 text-[10px] text-slate-500"><MapPin className="size-3" />Location</dt><dd className="max-w-[190px] text-right text-[10px] font-medium text-slate-200">{selected.location}</dd></div><div className="flex items-center justify-between gap-4 py-3"><dt className="flex items-center gap-2 text-[10px] text-slate-500"><Clock3 className="size-3" />Detected</dt><dd className="font-mono text-[10px] font-medium text-slate-200">Today · {selected.detected}</dd></div></dl>
                <p className="mt-4 text-[11px] leading-5 text-slate-400">{selected.description}</p>
                <div className="mt-4 rounded-xl border border-[#F6B73C]/18 bg-[#F6B73C]/[0.055] p-3.5"><div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.14em] text-[#F6C767]"><Sparkles className="size-3.5" />Recommended action</div><p className="mt-2 text-[10px] leading-5 text-slate-400">{selected.action}</p></div>
                <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" disabled={selected.status !== "Open" || updatingId === selected.id} onClick={() => updateStatus(selected.id, "Investigating")} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#4DA8FF]/30 bg-[#4DA8FF]/10 text-[10px] font-semibold text-[#79BFFF] outline-none transition hover:bg-[#4DA8FF]/15 focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70 disabled:pointer-events-none disabled:opacity-35"><Eye className="size-3.5" />Investigate</button><button type="button" disabled={selected.status === "Resolved" || updatingId === selected.id} onClick={() => updateStatus(selected.id, "Resolved")} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 text-[10px] font-semibold text-emerald-300 outline-none transition hover:bg-emerald-400/15 focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:pointer-events-none disabled:opacity-35"><CheckCircle2 className="size-3.5" />Resolve</button></div>
              </div>
            </motion.div>
          </AnimatePresence>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel className="overflow-hidden" delay={0.14}>
          <div className="border-b border-[#233848]/70 p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div><h3 className="text-sm font-semibold text-white">Anomaly investigation queue</h3><p className="mt-1 text-[10px] text-slate-500">{visible.length} events match the current detection view</p></div><label className="relative block xl:w-64"><Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-600" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search meter or location" aria-label="Search anomalies" className="h-9 w-full rounded-lg border border-[#2A4050] bg-[#07111A] pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-700 focus:border-[#4DA8FF]/60 focus:ring-2 focus:ring-[#4DA8FF]/15" /></label></div>
            <div className="mt-4 space-y-2"><div className="flex gap-1 overflow-x-auto" role="group" aria-label="Filter anomalies by severity">{severities.map((item) => <button key={item} type="button" aria-pressed={severity === item} onClick={() => setSeverity(item)} className={cn("min-w-max rounded-lg border px-3 py-2 text-[9px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70", severity === item ? "border-[#F6B73C]/40 bg-[#F6B73C]/12 text-[#F6C767]" : "border-[#233848] bg-[#07111A]/40 text-slate-500 hover:text-slate-200")}>{item}</button>)}</div><div className="flex gap-1 overflow-x-auto" role="group" aria-label="Filter anomalies by category">{categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={cn("min-w-max rounded-lg border px-3 py-2 text-[9px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70", category === item ? "border-[#4DA8FF]/40 bg-[#4DA8FF]/12 text-[#79BFFF]" : "border-[#233848] bg-[#07111A]/40 text-slate-500 hover:text-slate-200")}>{item}</button>)}</div></div>
          </div>
          <div className="space-y-2 p-3 sm:p-4">
            <AnimatePresence mode="popLayout">
              {visible.map((item) => {
                const Icon = categoryIcon[item.category];
                const active = selected.id === item.id;
                return <motion.button layout key={item.id} type="button" onClick={() => setSelectedId(item.id)} initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, scale: 0.98 }} aria-pressed={active} className={cn("grid w-full gap-3 rounded-xl border p-3.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70 md:grid-cols-[minmax(0,1.4fr)_minmax(180px,0.7fr)_auto] md:items-center", active ? "border-[#4DA8FF]/35 bg-[#4DA8FF]/[0.07]" : "border-[#233848]/65 bg-[#07111A]/35 hover:border-[#3A5263] hover:bg-[#102330]/65")}><div className="flex min-w-0 items-start gap-3"><span className={cn("grid size-9 shrink-0 place-items-center rounded-lg border", severityStyle[item.severity])}><Icon className="size-4" /></span><span className="min-w-0"><span className="flex flex-wrap items-center gap-2"><strong className="text-xs font-semibold text-slate-100">{item.category}</strong><SeverityBadge severity={item.severity} /></span><span className="mt-1.5 block truncate text-[10px] text-slate-500">{item.meter} · {item.location}</span></span></div><span className="grid grid-cols-2 gap-3 text-[9px]"><span><span className="block uppercase tracking-[0.13em] text-slate-700">Score</span><strong className="mt-1 block font-mono text-xs text-[#FF8A81]">{item.score}/100</strong></span><span><span className="block uppercase tracking-[0.13em] text-slate-700">State</span><strong className={cn("mt-1 block text-[10px]", item.status === "Resolved" ? "text-emerald-300" : item.status === "Investigating" ? "text-[#79BFFF]" : "text-[#F6C767]")}>{item.status}</strong></span></span><span className="flex items-center justify-between gap-3 md:justify-end"><span className="font-mono text-[9px] text-slate-600">{item.detected}</span><ChevronRight className={cn("size-4", active ? "text-[#4DA8FF]" : "text-slate-700")} /></span></motion.button>;
              })}
            </AnimatePresence>
            {visible.length === 0 && <div className="grid min-h-44 place-items-center text-center"><div><CheckCircle2 className="mx-auto size-6 text-emerald-400" /><p className="mt-3 text-sm font-semibold text-white">No matching anomalies</p><button type="button" onClick={() => { setSeverity("All"); setCategory("All"); setQuery(""); }} className="mt-2 text-[10px] font-semibold text-[#4DA8FF] hover:text-[#79BFFF]">Clear all filters</button></div></div>}
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5" delay={0.18}>
          <div className="flex items-center gap-2"><Wrench className="size-4 text-[#F6B73C]" /><h3 className="text-sm font-semibold text-white">Detection timeline</h3></div><p className="mt-1.5 text-[10px] text-slate-500">Explainable event sequence for {selected.id}</p>
          <div className="relative mt-5 space-y-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[#2A4050]">
            {[
              { time: "−18 min", title: "Baseline stable", detail: "Telemetry remained inside the learned operating envelope.", tone: "bg-emerald-400" },
              { time: "−06 min", title: "Deviation emerged", detail: "Three consecutive intervals diverged from expectation.", tone: "bg-[#F6B73C]" },
              { time: selected.detected, title: "Policy triggered", detail: `${selected.category} classifier crossed its risk threshold.`, tone: "bg-[#FF6B5F]" },
              { time: "+00:02", title: "Incident routed", detail: "Mock alert adapter routed the event to the operator queue.", tone: "bg-[#4DA8FF]" },
            ].map((event, index) => <motion.div key={event.title} initial={reducedMotion ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reducedMotion ? 0 : 0.16 + index * 0.06 }} className="relative flex gap-3"><span className={cn("relative z-10 mt-1.5 size-[15px] shrink-0 rounded-full border-[5px] border-[#0D1B26] shadow-[0_0_0_1px_rgba(77,168,255,0.2)]", event.tone)} /><div><div className="flex items-center gap-2"><p className="text-[10px] font-semibold text-slate-200">{event.title}</p><span className="font-mono text-[8px] text-slate-700">{event.time}</span></div><p className="mt-1 text-[9px] leading-4 text-slate-600">{event.detail}</p></div></motion.div>)}
          </div>
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#4DA8FF]/15 bg-[#4DA8FF]/[0.055] p-3.5"><BrainCircuit className="mt-0.5 size-4 shrink-0 text-[#6DB8FF]" /><div><p className="text-[10px] font-semibold text-slate-200">Why this was flagged</p><p className="mt-1 text-[9px] leading-5 text-slate-500">Magnitude contributed 52%, persistence 31%, and schedule mismatch 17% to the final anomaly score.</p></div></div>
          <button type="button" onClick={selectNextVisible} disabled={(visible.length ? visible : items).length < 2} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#233848] bg-[#07111A]/40 py-2.5 text-[10px] font-semibold text-slate-400 outline-none transition hover:border-[#4DA8FF]/30 hover:text-[#79BFFF] focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70 disabled:pointer-events-none disabled:opacity-35">Next queued signal <ArrowRight className="size-3.5" /></button>
        </Panel>
      </div>

      <AnimatePresence>{feedback && <motion.div role="status" initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border border-emerald-400/20 bg-[#0D1B26]/95 px-4 py-3 text-xs font-medium text-emerald-100 shadow-2xl backdrop-blur-xl"><CheckCircle2 className="size-4 shrink-0 text-emerald-400" />{feedback}</motion.div>}</AnimatePresence>
    </div>
  );
}
