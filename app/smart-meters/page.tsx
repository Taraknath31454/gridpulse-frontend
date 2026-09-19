"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bolt,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Clock3,
  Cpu,
  Gauge,
  RadioTower,
  RefreshCw,
  Search,
  Server,
  SignalHigh,
  SlidersHorizontal,
  TriangleAlert,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { alerts, meterHistory, smartMeters } from "@/lib/mock-data";
import { useMeters } from "@/lib/hooks/use-gridpulse-data";
import type { MeterStatus, SmartMeter } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

type StatusFilter = "all" | MeterStatus | "critical";
type ConsumptionFilter = "all" | "low" | "nominal" | "high";
type AnomalyFilter = "all" | "with" | "clear";
type HistoryRange = "LIVE" | "24H" | "7D";

type ReadingPoint = {
  time: string;
  usage: number;
  voltage: number;
};

const dailyProfile = [
  { time: "00:00", factor: 0.48, voltageOffset: -1.2 },
  { time: "03:00", factor: 0.4, voltageOffset: -0.7 },
  { time: "06:00", factor: 0.55, voltageOffset: 0.2 },
  { time: "09:00", factor: 0.84, voltageOffset: 1.1 },
  { time: "12:00", factor: 0.93, voltageOffset: 0.5 },
  { time: "15:00", factor: 1.08, voltageOffset: 1.8 },
  { time: "18:00", factor: 0.96, voltageOffset: 0.8 },
  { time: "21:00", factor: 0.7, voltageOffset: -0.4 },
  { time: "NOW", factor: 1, voltageOffset: 0 },
];

const weeklyProfile = [
  { time: "MON", factor: 0.88, voltageOffset: -0.8 },
  { time: "TUE", factor: 0.94, voltageOffset: 0.4 },
  { time: "WED", factor: 0.9, voltageOffset: -0.2 },
  { time: "THU", factor: 1.05, voltageOffset: 1.1 },
  { time: "FRI", factor: 1, voltageOffset: 0 },
  { time: "SAT", factor: 0.68, voltageOffset: -1.3 },
  { time: "SUN", factor: 0.61, voltageOffset: -0.9 },
];

const historyRanges: readonly HistoryRange[] = ["LIVE", "24H", "7D"];

function cleanText(value: string) {
  return value.replaceAll("\u00c2\u00b7", "\u00b7").replaceAll("\u00e2\u20ac\u201c", "\u2013");
}

function meterIndex(meter: SmartMeter) {
  return Math.max(0, smartMeters.findIndex((item) => item.id === meter.id));
}

function meterFrequency(meter: SmartMeter) {
  if (meter.status === "offline") return 0;
  const index = meterIndex(meter);
  return Number((49.92 + (index % 4) * 0.03 - (meter.status === "warning" ? 0.11 : 0)).toFixed(2));
}

function meterEnergy(meter: SmartMeter) {
  if (meter.status === "offline") return 0;
  return Number((meter.reading * (6.8 + meterIndex(meter) * 0.42)).toFixed(1));
}

function meterAnomalies(meter: SmartMeter) {
  return alerts.filter((alert) => alert.meterId === meter.id && alert.status !== "resolved");
}

function isCriticalMeter(meter: SmartMeter) {
  return meterAnomalies(meter).some((alert) => alert.severity === "critical");
}

function createHistory(meter: SmartMeter, range: HistoryRange): ReadingPoint[] {
  if (meter.status === "offline") {
    const source = range === "LIVE" ? meterHistory : range === "24H" ? dailyProfile : weeklyProfile;
    return source.map((point) => ({ time: point.time, usage: 0, voltage: 0 }));
  }

  if (range === "LIVE") {
    const scale = meter.reading / meterHistory[meterHistory.length - 1].usage;
    return meterHistory.map((point) => ({
      time: point.time,
      usage: Number((point.usage * scale).toFixed(1)),
      voltage: Number((meter.voltage + point.voltage - 232).toFixed(1)),
    }));
  }

  const profile = range === "24H" ? dailyProfile : weeklyProfile;
  return profile.map((point) => ({
    time: point.time,
    usage: Number((meter.reading * point.factor).toFixed(1)),
    voltage: Number((meter.voltage + point.voltageOffset).toFixed(1)),
  }));
}

function meterHealth(meter: SmartMeter) {
  if (meter.status === "offline") return 28;
  if (isCriticalMeter(meter)) return 52;
  if (meter.status === "warning") return 73;
  return Math.min(99, Math.round(88 + meter.signal * 0.1));
}

const statusTone: Record<MeterStatus, string> = {
  online: "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300",
  warning: "border-[#F6B73C]/30 bg-[#F6B73C]/[0.08] text-[#F6B73C]",
  offline: "border-[#FF6B5E]/30 bg-[#FF6B5E]/[0.08] text-[#FF8B80]",
};

function MeterBadge({ meter }: { meter: SmartMeter }) {
  const critical = isCriticalMeter(meter);
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 border px-2 font-mono text-[9px] font-bold uppercase tracking-[0.12em]",
        critical ? "border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] text-[#FF8B80]" : statusTone[meter.status],
      )}
    >
      <span className={cn("size-1.5", critical ? "bg-[#FF6B5E]" : meter.status === "online" ? "bg-emerald-400" : meter.status === "warning" ? "bg-[#F6B73C]" : "bg-[#FF6B5E]")} />
      {critical ? "critical" : meter.status}
    </span>
  );
}

function SummaryCell({
  label,
  value,
  note,
  tone,
  icon: Icon,
}: {
  label: string;
  value: number;
  note: string;
  tone: "blue" | "green" | "amber" | "coral";
  icon: typeof Server;
}) {
  const colors = {
    blue: "text-[#4DA8FF] border-[#4DA8FF]/35 bg-[#4DA8FF]/[0.08]",
    green: "text-emerald-300 border-emerald-400/30 bg-emerald-400/[0.07]",
    amber: "text-[#F6B73C] border-[#F6B73C]/30 bg-[#F6B73C]/[0.07]",
    coral: "text-[#FF7B6E] border-[#FF6B5E]/30 bg-[#FF6B5E]/[0.07]",
  }[tone];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative min-h-28 border-r border-t border-[#263A49] bg-[#0D1B26]/85 p-4 last:border-r-0 lg:border-t-0"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#718798]">{label}</p>
          <p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.06em] text-white">{String(value).padStart(2, "0")}</p>
        </div>
        <span className={cn("grid size-8 place-items-center border", colors)}>
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-[10px] text-[#718798]">{note}</p>
    </motion.div>
  );
}

function MeterMobileCard({ meter, onOpen }: { meter: SmartMeter; onOpen: (trigger: HTMLButtonElement) => void }) {
  const anomalyCount = meterAnomalies(meter).length;
  return (
    <motion.button
      layout
      type="button"
      onClick={(event) => onOpen(event.currentTarget)}
      whileTap={{ scale: 0.99 }}
      className="group w-full border border-[#263A49] bg-[#0D1B26] p-4 text-left outline-none transition hover:border-[#4DA8FF]/45 hover:bg-[#102330] focus-visible:ring-2 focus-visible:ring-[#F6B73C]"
      aria-label={`Inspect ${meter.id}, ${meter.name}`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#263A49] pb-3">
        <div className="min-w-0">
          <p className="font-mono text-[9px] tracking-[0.16em] text-[#4DA8FF]">{meter.id}</p>
          <p className="mt-1 truncate text-sm font-semibold text-[#F4F7F9]">{meter.name}</p>
          <p className="mt-1 truncate text-[10px] text-[#718798]">{meter.facility} · {cleanText(meter.zone)}</p>
        </div>
        <MeterBadge meter={meter} />
      </div>
      <div className="grid grid-cols-2 divide-x divide-y divide-[#263A49] border-b border-[#263A49] sm:grid-cols-4 sm:divide-y-0">
        {[
          ["LIVE LOAD", `${formatNumber(meter.reading, 1)} kW`],
          ["VOLTAGE", `${formatNumber(meter.voltage, 1)} V`],
          ["FREQUENCY", `${meterFrequency(meter).toFixed(2)} Hz`],
          ["POWER FACTOR", meter.powerFactor.toFixed(2)],
        ].map(([label, value]) => (
          <div key={label} className="px-2 py-3 first:pl-0 last:pr-0">
            <p className="font-mono text-[8px] tracking-[0.12em] text-[#607687]">{label}</p>
            <p className="mt-1 font-mono text-[11px] font-semibold text-[#DCE6EC]">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[9px]">
        <span className="flex items-center gap-1.5 text-[#718798]"><Clock3 className="size-3" />Packet {meter.lastSeen}</span>
        <span className={cn("flex items-center gap-1 font-mono font-bold", anomalyCount ? "text-[#FF8B80]" : "text-[#718798]")}>{anomalyCount} anomalies <ChevronRight className="size-3 transition group-hover:translate-x-0.5" /></span>
      </div>
    </motion.button>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="relative min-w-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none border border-[#2A4050] bg-[#091620] px-3 pr-8 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#9DB0BC] outline-none transition hover:border-[#4DA8FF]/50 focus:border-[#F6B73C] focus:ring-1 focus:ring-[#F6B73C]"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#607687]" />
    </label>
  );
}

export default function SmartMetersPage() {
  const reducedMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [facilityFilter, setFacilityFilter] = useState("all");
  const [consumptionFilter, setConsumptionFilter] = useState<ConsumptionFilter>("all");
  const [anomalyFilter, setAnomalyFilter] = useState<AnomalyFilter>("all");
  const [selectedMeter, setSelectedMeter] = useState<SmartMeter | null>(null);
  const [historyRange, setHistoryRange] = useState<HistoryRange>("LIVE");
  const { meters, synchronizing: isSyncing, synchronize, error: meterError } = useMeters();
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const facilities = useMemo(() => Array.from(new Set(meters.map((meter) => meter.facility))).sort(), [meters]);
  const criticalMeters = useMemo(() => meters.filter(isCriticalMeter), [meters]);
  const counts = useMemo(() => ({
    total: meters.length,
    online: meters.filter((meter) => meter.status === "online" && !isCriticalMeter(meter)).length,
    offline: meters.filter((meter) => meter.status === "offline").length,
    warning: meters.filter((meter) => meter.status === "warning" && !isCriticalMeter(meter)).length,
    critical: criticalMeters.length,
  }), [criticalMeters, meters]);

  const filteredMeters = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return meters.filter((meter) => {
      const anomalies = meterAnomalies(meter);
      const critical = isCriticalMeter(meter);
      const statusMatches = statusFilter === "all" || (statusFilter === "critical" ? critical : meter.status === statusFilter && !critical);
      const facilityMatches = facilityFilter === "all" || meter.facility === facilityFilter;
      const consumptionMatches = consumptionFilter === "all" || (consumptionFilter === "low" && meter.reading < 40) || (consumptionFilter === "nominal" && meter.reading >= 40 && meter.reading <= 60) || (consumptionFilter === "high" && meter.reading > 60);
      const anomalyMatches = anomalyFilter === "all" || (anomalyFilter === "with" ? anomalies.length > 0 : anomalies.length === 0);
      const searchMatches = !normalized || `${meter.id} ${meter.name} ${meter.facility} ${cleanText(meter.zone)} ${meter.model}`.toLowerCase().includes(normalized);
      return statusMatches && facilityMatches && consumptionMatches && anomalyMatches && searchMatches;
    });
  }, [anomalyFilter, consumptionFilter, facilityFilter, meters, query, statusFilter]);

  const hasFilters = query !== "" || statusFilter !== "all" || facilityFilter !== "all" || consumptionFilter !== "all" || anomalyFilter !== "all";
  const chartData = useMemo(() => selectedMeter ? createHistory(selectedMeter, historyRange) : [], [historyRange, selectedMeter]);
  const selectedAlerts = useMemo(() => selectedMeter ? alerts.filter((alert) => alert.meterId === selectedMeter.id) : [], [selectedMeter]);
  const peakUsage = chartData.length ? Math.max(...chartData.map((point) => point.usage)) : 0;

  function openMeter(meter: SmartMeter, trigger: HTMLElement) {
    lastTriggerRef.current = trigger;
    setHistoryRange("LIVE");
    setSelectedMeter(meter);
  }

  function closeMeter() {
    setSelectedMeter(null);
  }

  useEffect(() => {
    if (!selectedMeter) return;
    const bodyWasLocked = document.body.classList.contains("overflow-hidden");
    const trigger = lastTriggerRef.current;
    if (!bodyWasLocked) document.body.classList.add("overflow-hidden");
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedMeter(null);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (!bodyWasLocked) document.body.classList.remove("overflow-hidden");
      window.removeEventListener("keydown", handleKeyDown);
      window.requestAnimationFrame(() => trigger?.focus());
    };
  }, [selectedMeter]);

  function clearFilters() {
    setQuery("");
    setStatusFilter("all");
    setFacilityFilter("all");
    setConsumptionFilter("all");
    setAnomalyFilter("all");
  }

  return (
    <div className="workspace-stage workspace-smart-meters space-y-5 text-[#DCE6EC]">
      <motion.header
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="workspace-route-header relative overflow-hidden border border-[#263A49] bg-[#07111A] px-5 py-5 sm:px-6"
        style={{ backgroundImage: "linear-gradient(rgba(77,168,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(77,168,255,.035) 1px, transparent 1px)", backgroundSize: "28px 28px" }}
      >
        <span className="absolute inset-y-0 left-0 w-px bg-[var(--gp-cyan)] shadow-[0_0_16px_rgba(34,217,238,0.7)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#4DA8FF]">
              <CircleDot className="size-3" /> Field Network / Node Registry
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-3xl">Smart Meter Network</h1>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-[#8296A4]">Live endpoint supervision, power-quality telemetry and anomaly context across the campus distribution network.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="border-l border-[#263A49] pl-3">
              <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#607687]">Gateway state</p>
              <p className="mt-1 flex items-center gap-2 font-mono text-[10px] text-emerald-300"><span className="size-1.5 bg-emerald-400" /> GP-CAMPUS-01 / NOMINAL</p>
            </div>
            <button
              type="button"
              onClick={synchronize}
              disabled={isSyncing}
              className="inline-flex h-10 items-center gap-2 border border-[var(--gp-cyan)]/60 bg-[var(--gp-cyan)] px-4 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#041018] outline-none transition hover:bg-[#77F3FF] focus-visible:ring-2 focus-visible:ring-white disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw className={cn("size-3.5", isSyncing && "animate-spin")} />{isSyncing ? "Polling nodes" : "Sync telemetry"}
            </button>
          </div>
        </div>
      </motion.header>

      {meterError && <p role="alert" className="border border-[#FF6B5E]/30 bg-[#FF6B5E]/[0.08] px-4 py-3 text-xs text-[#FF8B80]">{meterError}</p>}

      <section aria-label="Network summary" className="workspace-readout grid overflow-hidden border border-[#263A49] bg-[#07111A] grid-cols-2 lg:grid-cols-5">
        <SummaryCell label="Total nodes" value={counts.total} note="Registered endpoints" icon={Server} tone="blue" />
        <SummaryCell label="Online" value={counts.online} note="Within operating band" icon={Wifi} tone="green" />
        <SummaryCell label="Offline" value={counts.offline} note="Heartbeat unavailable" icon={WifiOff} tone="coral" />
        <SummaryCell label="Warning" value={counts.warning} note="Requires observation" icon={AlertTriangle} tone="amber" />
        <SummaryCell label="Critical" value={counts.critical} note="Immediate action" icon={TriangleAlert} tone="coral" />
      </section>

      <section className="workspace-primary border border-[#263A49] bg-[#0D1B26]" aria-labelledby="meter-registry-title">
        <div className="border-b border-[#263A49] bg-[#0A1721] p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-[#607687]">Asset registry / Live channel</p>
              <div className="mt-1 flex items-center gap-3">
                <h2 id="meter-registry-title" className="text-base font-semibold text-white">Network endpoints</h2>
                <span className="border border-[#2A4050] bg-[#102330] px-2 py-0.5 font-mono text-[9px] text-[#4DA8FF]">{filteredMeters.length}/{meters.length}</span>
              </div>
            </div>
            <label className="group relative w-full xl:w-[360px]">
              <span className="sr-only">Search meter network</span>
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#607687] transition group-focus-within:text-[#F6B73C]" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="SEARCH NODE ID, NAME OR LOCATION"
                className="h-10 w-full border border-[#2A4050] bg-[#07111A] pl-9 pr-9 font-mono text-[9px] tracking-[0.08em] text-white outline-none placeholder:text-[#506575] hover:border-[#4DA8FF]/50 focus:border-[#F6B73C] focus:ring-1 focus:ring-[#F6B73C]"
              />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center text-[#718798] hover:text-white focus-visible:ring-2 focus-visible:ring-[#F6B73C]"><X className="size-3" /></button>}
            </label>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-[1fr_1.25fr_1.15fr_1.05fr_auto]">
            <SelectField label="Status filter" value={statusFilter} onChange={(value) => setStatusFilter(value as StatusFilter)}>
              <option value="all">Status: all</option><option value="online">Online</option><option value="warning">Warning</option><option value="offline">Offline</option><option value="critical">Critical</option>
            </SelectField>
            <SelectField label="Facility filter" value={facilityFilter} onChange={setFacilityFilter}>
              <option value="all">Facility: all</option>{facilities.map((facility) => <option key={facility} value={facility}>{facility}</option>)}
            </SelectField>
            <SelectField label="Consumption filter" value={consumptionFilter} onChange={(value) => setConsumptionFilter(value as ConsumptionFilter)}>
              <option value="all">Consumption: all</option><option value="low">Low · below 40 kW</option><option value="nominal">Nominal · 40–60 kW</option><option value="high">High · above 60 kW</option>
            </SelectField>
            <SelectField label="Anomaly filter" value={anomalyFilter} onChange={(value) => setAnomalyFilter(value as AnomalyFilter)}>
              <option value="all">Anomaly: all</option><option value="with">With anomaly</option><option value="clear">Clear</option>
            </SelectField>
            <button type="button" onClick={clearFilters} disabled={!hasFilters} className="inline-flex h-10 items-center justify-center gap-2 border border-[#2A4050] px-3 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#8296A4] outline-none transition hover:border-[#F6B73C]/60 hover:text-[#F6B73C] focus-visible:ring-2 focus-visible:ring-[#F6B73C] disabled:cursor-not-allowed disabled:opacity-35"><SlidersHorizontal className="size-3" /> Reset</button>
          </div>
        </div>

        {filteredMeters.length === 0 ? (
          <div className="grid min-h-72 place-items-center p-8 text-center">
            <div><Search className="mx-auto size-7 text-[#4DA8FF]" /><h3 className="mt-4 text-sm font-semibold text-white">No endpoints in this scope</h3><p className="mt-2 text-xs text-[#718798]">Adjust the filters or search another node identifier.</p><button type="button" onClick={clearFilters} className="mt-5 border border-[#F6B73C]/50 px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#F6B73C] hover:bg-[#F6B73C] hover:text-[#07111A]">Clear filters</button></div>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[1320px] border-collapse text-left">
                <caption className="sr-only">Live smart meter telemetry directory</caption>
                <thead className="bg-[#07111A] font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-[#607687]">
                  <tr>{["Meter / endpoint", "Facility / location", "Live load", "Voltage", "Frequency", "Power factor", "Status", "Last packet", "Anomalies", ""].map((heading) => <th key={heading || "action"} scope="col" className={cn("border-b border-r border-[#263A49] px-4 py-3 last:border-r-0", ["Live load", "Voltage", "Frequency", "Power factor", "Anomalies"].includes(heading) && "text-right")}><span className={heading ? "" : "sr-only"}>{heading || "Inspect"}</span></th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#203543]">
                  {filteredMeters.map((meter) => {
                    const anomalyCount = meterAnomalies(meter).length;
                    return (
                      <motion.tr key={meter.id} layout className="group bg-[#0D1B26] transition hover:bg-[#102330] focus-within:bg-[#102330]">
                        <td className="border-r border-[#203543] px-4 py-3.5"><button type="button" onClick={(event) => openMeter(meter, event.currentTarget)} className="block text-left outline-none focus-visible:ring-2 focus-visible:ring-[#F6B73C]"><span className="block font-mono text-[9px] font-bold tracking-[0.12em] text-[#4DA8FF]">{meter.id}</span><span className="mt-1 block text-[11px] font-semibold text-[#E5EDF2]">{meter.name}</span></button></td>
                        <td className="border-r border-[#203543] px-4 py-3.5"><p className="text-[10px] font-medium text-[#BAC8D0]">{meter.facility}</p><p className="mt-1 max-w-44 truncate text-[9px] text-[#607687]">{cleanText(meter.zone)}</p></td>
                        <td className="border-r border-[#203543] px-4 py-3.5 text-right font-mono text-[11px] font-semibold text-white">{formatNumber(meter.reading, 1)} <span className="text-[8px] text-[#607687]">kW</span></td>
                        <td className="border-r border-[#203543] px-4 py-3.5 text-right font-mono text-[10px] text-[#9DCBFF]">{formatNumber(meter.voltage, 1)} V</td>
                        <td className="border-r border-[#203543] px-4 py-3.5 text-right font-mono text-[10px] text-[#9DCBFF]">{meterFrequency(meter).toFixed(2)} Hz</td>
                        <td className={cn("border-r border-[#203543] px-4 py-3.5 text-right font-mono text-[10px]", meter.powerFactor >= 0.93 ? "text-[#BAC8D0]" : "text-[#F6B73C]")}>{meter.powerFactor.toFixed(2)}</td>
                        <td className="border-r border-[#203543] px-4 py-3.5"><MeterBadge meter={meter} /></td>
                        <td className="border-r border-[#203543] px-4 py-3.5"><span className="font-mono text-[9px] text-[#8296A4]">{meter.lastSeen}</span><span className="mt-1 block font-mono text-[8px] text-[#506575]">SIG {meter.signal}%</span></td>
                        <td className="border-r border-[#203543] px-4 py-3.5 text-right"><span className={cn("font-mono text-[11px] font-bold", anomalyCount ? "text-[#FF7B6E]" : "text-[#718798]")}>{String(anomalyCount).padStart(2, "0")}</span></td>
                        <td className="px-3 py-3.5"><button type="button" onClick={(event) => openMeter(meter, event.currentTarget)} aria-label={`Inspect ${meter.id}`} className="grid size-8 place-items-center border border-[#2A4050] text-[#718798] outline-none transition hover:border-[#F6B73C] hover:text-[#F6B73C] focus-visible:ring-2 focus-visible:ring-[#F6B73C]"><ArrowUpRight className="size-3.5" /></button></td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="grid gap-3 p-3 xl:hidden">{filteredMeters.map((meter) => <MeterMobileCard key={meter.id} meter={meter} onOpen={(trigger) => openMeter(meter, trigger)} />)}</div>
          </>
        )}
        <div className="flex flex-col gap-2 border-t border-[#263A49] bg-[#07111A] px-4 py-3 font-mono text-[8px] uppercase tracking-[0.13em] text-[#607687] sm:flex-row sm:items-center sm:justify-between">
          <span>Showing {filteredMeters.length} nodes · Telemetry cadence 15 sec</span>
          <span className="flex items-center gap-2 text-[#4DA8FF]"><SignalHigh className="size-3" /> MQTT stream authenticated</span>
        </div>
      </section>

      <AnimatePresence>
        {selectedMeter && (
          <div className="fixed inset-0 z-[70]">
            <motion.button type="button" aria-label="Close meter inspection drawer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeMeter} className="absolute inset-0 bg-[#02070B]/80 backdrop-blur-[2px]" />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="meter-inspection-title"
              initial={reducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: reducedMotion ? 0.01 : 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 flex w-full max-w-[820px] flex-col border-l border-[#304858] bg-[#07111A] shadow-[-24px_0_70px_rgba(0,0,0,.5)]"
            >
              <div className="relative shrink-0 border-b border-[#263A49] bg-[#0A1721] px-4 py-4 sm:px-6">
                <span className="absolute inset-y-0 left-0 w-1 bg-[#F6B73C]" />
                <div className="flex items-start gap-4">
                  <div className="grid size-10 shrink-0 place-items-center border border-[#4DA8FF]/35 bg-[#4DA8FF]/[0.08] text-[#4DA8FF]"><Cpu className="size-4" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-[#4DA8FF]">Endpoint inspection / {selectedMeter.id}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2"><h2 id="meter-inspection-title" className="text-lg font-semibold text-white">{selectedMeter.name}</h2><MeterBadge meter={selectedMeter} /></div>
                    <p className="mt-1 text-[10px] text-[#718798]">{selectedMeter.facility} · {cleanText(selectedMeter.zone)}</p>
                  </div>
                  <button ref={closeButtonRef} type="button" onClick={closeMeter} aria-label="Close meter inspection" className="grid size-9 shrink-0 place-items-center border border-[#2A4050] text-[#8296A4] outline-none transition hover:border-[#F6B73C] hover:text-[#F6B73C] focus-visible:ring-2 focus-visible:ring-[#F6B73C]"><X className="size-4" /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                <section aria-labelledby="live-telemetry-title">
                  <div className="flex items-center justify-between"><h3 id="live-telemetry-title" className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#8296A4]">Live telemetry</h3><span className="flex items-center gap-2 font-mono text-[8px] text-emerald-300"><span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping bg-emerald-400 opacity-40" /><span className="relative inline-flex size-1.5 bg-emerald-400" /></span>15 SEC STREAM</span></div>
                  <div className="mt-3 grid grid-cols-2 border border-[#263A49] bg-[#0D1B26] sm:grid-cols-3">
                    {[
                      ["ACTIVE POWER", `${formatNumber(selectedMeter.reading, 1)} kW`, Bolt, "text-white"],
                      ["VOLTAGE", `${formatNumber(selectedMeter.voltage, 1)} V`, Activity, "text-[#9DCBFF]"],
                      ["CURRENT", `${formatNumber(selectedMeter.current, 1)} A`, Gauge, "text-[#9DCBFF]"],
                      ["FREQUENCY", `${meterFrequency(selectedMeter).toFixed(2)} Hz`, RadioTower, "text-[#9DCBFF]"],
                      ["POWER FACTOR", selectedMeter.powerFactor.toFixed(2), SignalHigh, selectedMeter.powerFactor >= 0.93 ? "text-emerald-300" : "text-[#F6B73C]"],
                      ["ENERGY TODAY", `${formatNumber(meterEnergy(selectedMeter), 1)} kWh`, Bolt, "text-[#F6B73C]"],
                    ].map(([label, value, Icon, color]) => {
                      const TelemetryIcon = Icon as typeof Bolt;
                      return <div key={label as string} className="border-b border-r border-[#263A49] p-3.5 sm:p-4"><div className="flex items-center gap-2 font-mono text-[8px] tracking-[0.13em] text-[#607687]"><TelemetryIcon className="size-3 text-[#4DA8FF]" />{label as string}</div><p className={cn("mt-2 font-mono text-base font-semibold tracking-[-0.035em]", color as string)}>{value as string}</p></div>;
                    })}
                  </div>
                </section>

                <section className="mt-5 border border-[#263A49] bg-[#0D1B26]" aria-labelledby="history-title">
                  <div className="flex flex-col gap-3 border-b border-[#263A49] bg-[#0A1721] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div><h3 id="history-title" className="text-xs font-semibold text-white">Active power history</h3><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-[#607687]">Gateway samples / calibrated kW</p></div>
                    <div className="flex border border-[#2A4050] bg-[#07111A]" role="group" aria-label="History range">{historyRanges.map((range) => <button key={range} type="button" onClick={() => setHistoryRange(range)} aria-pressed={historyRange === range} className={cn("min-w-14 border-r border-[#2A4050] px-3 py-2 font-mono text-[8px] font-bold outline-none last:border-r-0 focus-visible:ring-2 focus-visible:ring-[#F6B73C]", historyRange === range ? "bg-[#F6B73C] text-[#07111A]" : "text-[#718798] hover:text-white")}>{range}</button>)}</div>
                  </div>
                  <div className="h-[270px] p-3" role="img" aria-label={`${historyRange} active power history for ${selectedMeter.name}`}>
                    <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 18, right: 14, left: -18, bottom: 0 }}><defs><linearGradient id="meter-blue-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E35336" stopOpacity={0.28} /><stop offset="100%" stopColor="#E35336" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid stroke="#3C241C" strokeDasharray="2 5" vertical={false} /><XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "#887268", fontSize: 9, fontFamily: "monospace" }} /><YAxis axisLine={false} tickLine={false} width={48} tick={{ fill: "#887268", fontSize: 9, fontFamily: "monospace" }} tickFormatter={(value: number) => `${value}k`} /><Tooltip contentStyle={{ background: "#120B09", border: "1px solid #624033", borderRadius: 0, fontSize: 10 }} labelStyle={{ color: "#C4AFA2", fontFamily: "monospace" }} itemStyle={{ color: "#F4A460", fontFamily: "monospace" }} formatter={(value) => [`${Number(value).toFixed(1)} kW`, "Active power"]} />{peakUsage > 0 && <ReferenceLine y={peakUsage} stroke="#F6B73C" strokeDasharray="4 4" label={{ value: `PEAK ${peakUsage.toFixed(1)} kW`, fill: "#F6B73C", fontSize: 8, position: "insideTopRight" }} />}<Area type="monotone" dataKey="usage" stroke="#E35336" strokeWidth={2} fill="url(#meter-blue-fill)" activeDot={{ r: 4, fill: "#F4A460", stroke: "#110A08", strokeWidth: 2 }} animationDuration={reducedMotion ? 0 : 800} /></AreaChart></ResponsiveContainer>
                  </div>
                </section>

                <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.08fr]">
                  <section className="border border-[#263A49] bg-[#0D1B26] p-4" aria-labelledby="health-title">
                    <div className="flex items-start justify-between"><div><h3 id="health-title" className="text-xs font-semibold text-white">Segmented health</h3><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-[#607687]">Composite diagnostic</p></div><span className={cn("font-mono text-2xl font-semibold", meterHealth(selectedMeter) >= 85 ? "text-emerald-300" : meterHealth(selectedMeter) >= 60 ? "text-[#F6B73C]" : "text-[#FF7B6E]")}>{meterHealth(selectedMeter)}<small className="text-[9px] text-[#607687]">/100</small></span></div>
                    <div className="mt-4 flex gap-1" aria-label={`Health score ${meterHealth(selectedMeter)} out of 100`}>{Array.from({ length: 12 }, (_, index) => <span key={index} className={cn("h-2 flex-1", index < Math.round(meterHealth(selectedMeter) / 8.34) ? meterHealth(selectedMeter) >= 85 ? "bg-emerald-400" : meterHealth(selectedMeter) >= 60 ? "bg-[#F6B73C]" : "bg-[#FF6B5E]" : "bg-[#203543]")} />)}</div>
                    <div className="mt-5 space-y-3">{[
                      ["Connectivity", selectedMeter.signal, `${selectedMeter.signal}%`],
                      ["Power quality", Math.round(selectedMeter.powerFactor * 100), `${Math.round(selectedMeter.powerFactor * 100)}%`],
                      ["Voltage stability", selectedMeter.status === "offline" ? 0 : selectedMeter.status === "warning" ? 72 : 96, selectedMeter.status === "warning" ? "Observe" : "Stable"],
                      ["Firmware posture", selectedMeter.firmware === "v3.8.12" ? 100 : 76, selectedMeter.firmware === "v3.8.12" ? "Current" : "Update"],
                    ].map(([label, value, detail]) => <div key={label as string}><div className="mb-1.5 flex justify-between font-mono text-[8px] uppercase tracking-[0.1em]"><span className="text-[#718798]">{label as string}</span><span className="text-[#BAC8D0]">{detail as string}</span></div><div className="h-1 bg-[#203543]"><motion.div initial={{ width: 0 }} animate={{ width: `${value as number}%` }} className={cn("h-full", (value as number) >= 85 ? "bg-emerald-400" : (value as number) >= 60 ? "bg-[#F6B73C]" : "bg-[#FF6B5E]")} /></div></div>)}</div>
                  </section>

                  <section className="border border-[#263A49] bg-[#0D1B26]" aria-labelledby="identity-title">
                    <div className="border-b border-[#263A49] bg-[#0A1721] px-4 py-3"><h3 id="identity-title" className="text-xs font-semibold text-white">Device identity</h3></div>
                    <dl className="divide-y divide-[#203543]">{[
                      ["Model", selectedMeter.model], ["Firmware", selectedMeter.firmware], ["Installed", selectedMeter.installed], ["Protocol", "MQTT / LoRaWAN"], ["Gateway", "GP-CAMPUS-01"], ["Last packet", selectedMeter.lastSeen],
                    ].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-4 px-4 py-3"><dt className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#607687]">{label}</dt><dd className="text-right font-mono text-[9px] text-[#BAC8D0]">{value}</dd></div>)}</dl>
                  </section>
                </div>

                <section className="mt-5 border border-[#263A49] bg-[#0D1B26]" aria-labelledby="events-title">
                  <div className="flex items-center justify-between border-b border-[#263A49] bg-[#0A1721] px-4 py-3"><div><h3 id="events-title" className="text-xs font-semibold text-white">Recent endpoint events</h3><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-[#607687]">Device + anomaly audit trail</p></div><span className="font-mono text-[9px] text-[#4DA8FF]">{selectedAlerts.length + 2} EVENTS</span></div>
                  <div className="divide-y divide-[#203543]">
                    {selectedAlerts.map((alert) => <div key={alert.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[100px_1fr_auto]"><span className="font-mono text-[8px] text-[#FF7B6E]">{alert.id}</span><div><p className="text-[10px] font-semibold text-[#DCE6EC]">{alert.type}</p><p className="mt-1 text-[9px] leading-4 text-[#718798]">{alert.description}</p></div><span className="font-mono text-[8px] text-[#607687]">{cleanText(alert.timestamp)}</span></div>)}
                    <div className="grid gap-2 px-4 py-3 sm:grid-cols-[100px_1fr_auto]"><span className="font-mono text-[8px] text-[#4DA8FF]">SYS-HEART</span><div><p className="text-[10px] font-semibold text-[#DCE6EC]">Telemetry packet received</p><p className="mt-1 text-[9px] text-[#718798]">CRC valid · sequence synchronized · secure channel</p></div><span className="font-mono text-[8px] text-[#607687]">{selectedMeter.lastSeen}</span></div>
                    <div className="grid gap-2 px-4 py-3 sm:grid-cols-[100px_1fr_auto]"><span className="font-mono text-[8px] text-emerald-300">SYS-DIAG</span><div><p className="text-[10px] font-semibold text-[#DCE6EC]">Automated health check</p><p className="mt-1 text-[9px] text-[#718798]">Endpoint diagnostics completed with score {meterHealth(selectedMeter)}/100</p></div><span className="font-mono text-[8px] text-[#607687]">12 min ago</span></div>
                  </div>
                </section>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#263A49] bg-[#0A1721] px-4 py-3 sm:px-6"><span className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#607687]"><RadioTower className="size-3 text-[#4DA8FF]" /> Read-only telemetry inspection</span><button type="button" onClick={closeMeter} className="border border-[#F6B73C]/55 px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#F6B73C] outline-none hover:bg-[#F6B73C] hover:text-[#07111A] focus-visible:ring-2 focus-visible:ring-white">Close workspace</button></div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
