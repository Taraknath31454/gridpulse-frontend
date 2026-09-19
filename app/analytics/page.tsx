"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  Building2,
  CheckCircle2,
  CircleGauge,
  Clock3,
  Cpu,
  Gauge,
  Lightbulb,
  Network,
  RadioTower,
  ShieldCheck,
  Target,
  TrendingUp,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const ENERGY = "#E35336";
const TELEMETRY = "#F4A460";
const CRITICAL = "#FF5D6C";

const analyticsRanges = ["24H", "7D", "30D", "90D"] as const;
type AnalyticsRange = (typeof analyticsRanges)[number];

type TrendPoint = {
  label: string;
  actual: number;
  expected: number;
  anomaly?: number;
};

type AnalyticsProfile = {
  points: TrendPoint[];
  resolution: string;
  efficiency: number;
  confidence: number;
};

const analyticsProfiles: Record<AnalyticsRange, AnalyticsProfile> = {
  "24H": {
    resolution: "2 hour demand mean",
    efficiency: 88.6,
    confidence: 94.2,
    points: [
      { label: "00:00", actual: 382, expected: 410 },
      { label: "02:00", actual: 348, expected: 390 },
      { label: "04:00", actual: 325, expected: 370 },
      { label: "06:00", actual: 421, expected: 430 },
      { label: "08:00", actual: 612, expected: 570 },
      { label: "10:00", actual: 728, expected: 650 },
      { label: "12:00", actual: 684, expected: 680 },
      { label: "14:00", actual: 758, expected: 700 },
      { label: "16:00", actual: 846, expected: 735, anomaly: 846 },
      { label: "18:00", actual: 792, expected: 750 },
      { label: "20:00", actual: 648, expected: 640 },
      { label: "22:00", actual: 518, expected: 520 },
    ],
  },
  "7D": {
    resolution: "daily mean demand",
    efficiency: 87.9,
    confidence: 93.8,
    points: [
      { label: "Mon", actual: 558, expected: 574 },
      { label: "Tue", actual: 596, expected: 562 },
      { label: "Wed", actual: 532, expected: 551 },
      { label: "Thu", actual: 641, expected: 578, anomaly: 641 },
      { label: "Fri", actual: 618, expected: 605 },
      { label: "Sat", actual: 448, expected: 472 },
      { label: "Sun", actual: 411, expected: 428 },
    ],
  },
  "30D": {
    resolution: "3 day rolling mean",
    efficiency: 86.8,
    confidence: 92.6,
    points: [
      { label: "01 Aug", actual: 526, expected: 544 },
      { label: "04 Aug", actual: 551, expected: 548 },
      { label: "07 Aug", actual: 579, expected: 555 },
      { label: "10 Aug", actual: 612, expected: 563 },
      { label: "13 Aug", actual: 647, expected: 571, anomaly: 647 },
      { label: "16 Aug", actual: 603, expected: 576 },
      { label: "19 Aug", actual: 584, expected: 568 },
      { label: "22 Aug", actual: 559, expected: 561 },
      { label: "25 Aug", actual: 572, expected: 566 },
      { label: "28 Aug", actual: 548, expected: 559 },
    ],
  },
  "90D": {
    resolution: "biweekly mean demand",
    efficiency: 85.9,
    confidence: 91.4,
    points: [
      { label: "Jun 01", actual: 548, expected: 556 },
      { label: "Jun 15", actual: 602, expected: 571 },
      { label: "Jul 01", actual: 628, expected: 584 },
      { label: "Jul 15", actual: 671, expected: 592, anomaly: 671 },
      { label: "Aug 01", actual: 589, expected: 581 },
      { label: "Aug 15", actual: 566, expected: 574 },
    ],
  },
};

const dailyLoadCurve = [
  { time: "00", actual: 382, typical: 401 },
  { time: "02", actual: 348, typical: 385 },
  { time: "04", actual: 325, typical: 361 },
  { time: "06", actual: 421, typical: 432 },
  { time: "08", actual: 612, typical: 574 },
  { time: "10", actual: 728, typical: 656 },
  { time: "12", actual: 684, typical: 681 },
  { time: "14", actual: 758, typical: 704 },
  { time: "16", actual: 846, typical: 738, anomaly: 846 },
  { time: "18", actual: 792, typical: 752 },
  { time: "20", actual: 648, typical: 641 },
  { time: "22", actual: 518, typical: 524 },
];

const forecastData = [
  { time: "08:00", actual: 548, predicted: 562, lower: 524, upper: 601 },
  { time: "10:00", actual: 675, predicted: 648, lower: 610, upper: 695 },
  { time: "12:00", actual: 702, predicted: 688, lower: 642, upper: 731 },
  { time: "14:00", actual: 758, predicted: 720, lower: 681, upper: 764 },
  { time: "16:00", actual: 846, predicted: 774, lower: 730, upper: 822 },
  { time: "18:00", actual: null, predicted: 742, lower: 694, upper: 791 },
  { time: "20:00", actual: null, predicted: 636, lower: 592, upper: 680 },
  { time: "22:00", actual: null, predicted: 518, lower: 480, upper: 557 },
  { time: "00:00", actual: null, predicted: 421, lower: 386, upper: 456 },
];

const peakEvents = [
  { time: "16:00", demand: 846, delta: 15.1, state: "Exception" },
  { time: "15:30", demand: 824, delta: 10.9, state: "Warning" },
  { time: "18:00", demand: 792, delta: 5.6, state: "Observed" },
];

const zoneComparison = [
  { zone: "Engineering", current: 782, baseline: 748, status: "normal" },
  { zone: "Research", current: 604, baseline: 557, status: "anomaly" },
  { zone: "Services", current: 586, baseline: 601, status: "normal" },
  { zone: "Admin", current: 438, baseline: 451, status: "normal" },
  { zone: "Residential", current: 361, baseline: 374, status: "normal" },
];

const meterClusters = [
  { name: "Engineering / MC-01", availability: 99.2, packet: 98.8, powerFactor: 0.97, status: "Healthy" },
  { name: "Research / MC-04", availability: 96.4, packet: 92.1, powerFactor: 0.89, status: "Review" },
  { name: "Services / MC-07", availability: 98.8, packet: 97.6, powerFactor: 0.95, status: "Healthy" },
  { name: "Admin / MC-02", availability: 99.6, packet: 99.1, powerFactor: 0.98, status: "Healthy" },
  { name: "Residential / MC-09", availability: 97.9, packet: 96.8, powerFactor: 0.94, status: "Observe" },
];

const demandDistribution = [
  { name: "HVAC", value: 34, color: ENERGY },
  { name: "Laboratory", value: 26, color: TELEMETRY },
  { name: "Equipment", value: 19, color: "#6F8799" },
  { name: "Lighting", value: 13, color: "#365B75" },
  { name: "Other", value: 8, color: "#223B4D" },
];

const operationalInsights = [
  {
    title: "Protect the 17:45 crest",
    detail: "Pre-cool Engineering Block before 17:20; predicted demand remains 126 kW below the contract ceiling.",
    meta: "High confidence · 94%",
    icon: TrendingUp,
    tone: "amber" as const,
  },
  {
    title: "Research baseline drift",
    detail: "Fume extraction load is 8.4% above its occupied-hours model. Inspect VFD scheduling on feeder FDR-04.",
    meta: "Action recommended",
    icon: AlertTriangle,
    tone: "critical" as const,
  },
  {
    title: "Night-load recovery",
    detail: "Base demand has fallen 6.1% since the timer correction applied to Campus Services.",
    meta: "Verified across 3 nights",
    icon: CheckCircle2,
    tone: "blue" as const,
  },
];

type TooltipItem = { name?: string; value?: number | string; color?: string; dataKey?: string | number };

function EngineeringTooltip({ active, payload, label, suffix = " kW" }: { active?: boolean; payload?: TooltipItem[]; label?: string; suffix?: string }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-40 border border-[#284155] bg-[#07111A]/95 p-3 shadow-2xl backdrop-blur-md">
      <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[#6F8799]">{label}</p>
      <div className="space-y-1.5">
        {payload.filter((item) => item.value !== undefined).map((item) => (
          <div key={String(item.dataKey ?? item.name)} className="flex items-center justify-between gap-5 text-[11px]">
            <span className="flex items-center gap-2 text-[#8FA2B1]"><span className="size-1.5" style={{ backgroundColor: item.color }} />{item.name}</span>
            <span className="font-mono font-semibold text-[#E6EDF3]">{typeof item.value === "number" ? item.value.toFixed(1) : item.value}{suffix}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Panel({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative overflow-hidden border border-[#1C3446] bg-[#0D1B26] shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]", className)}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70" style={{ backgroundImage: "repeating-linear-gradient(90deg,rgba(246,183,60,.7) 0 1px,transparent 1px 10px)" }} />
      {children}
    </motion.section>
  );
}

function PanelHeader({ code, title, description, action }: { code: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#F6B73C]">{code}</p>
        <h2 className="mt-2 text-base font-semibold tracking-[-0.02em] text-[#E6EDF3] sm:text-lg">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-xs leading-5 text-[#7F93A3]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function Legend({ items }: { items: ReadonlyArray<{ label: string; color: string; dashed?: boolean; dot?: boolean }> }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Chart legend">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-2 text-[10px] text-[#718697]">
          <span className={cn(item.dot ? "size-1.5" : "h-px w-4", item.dashed && "border-t border-dashed bg-transparent")} style={item.dashed ? { borderColor: item.color } : { backgroundColor: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function Readout({ label, value, unit, note, icon: Icon, tone = "text-[#F6B73C]" }: { label: string; value: string; unit?: string; note: string; icon: LucideIcon; tone?: string }) {
  return (
    <div className="group min-h-28 border-b border-[#1C3446] p-4 last:border-b-0 sm:min-h-32 sm:p-5 xl:border-b-0 xl:border-l first:xl:border-l-0">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#718697]">{label}</p>
        <Icon className={cn("size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5", tone)} aria-hidden="true" />
      </div>
      <p className="mt-3 font-mono text-xl font-semibold tabular-nums tracking-[-0.04em] text-[#E6EDF3]">{value}{unit && <span className="ml-1.5 text-[10px] font-medium tracking-normal text-[#7F93A3]">{unit}</span>}</p>
      <p className="mt-2 text-[10px] leading-4 text-[#607687]">{note}</p>
    </div>
  );
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>("24H");
  const reducedMotion = useReducedMotion();
  const profile = analyticsProfiles[range];

  const summary = useMemo(() => {
    const peak = Math.max(...profile.points.map((point) => point.actual));
    const average = profile.points.reduce((total, point) => total + point.actual, 0) / profile.points.length;
    const actualTotal = profile.points.reduce((total, point) => total + point.actual, 0);
    const expectedTotal = profile.points.reduce((total, point) => total + point.expected, 0);
    const variance = expectedTotal === 0 ? 0 : ((actualTotal - expectedTotal) / expectedTotal) * 100;
    const anomalies = profile.points.filter((point) => point.anomaly !== undefined).length;
    return { peak, average, variance, anomalies };
  }, [profile]);

  return (
    <div className="workspace-stage workspace-analytics relative space-y-4 text-[#E6EDF3] sm:space-y-5">
      <div className="pointer-events-none absolute -inset-x-4 -top-5 h-72 overflow-hidden sm:-inset-x-6 sm:-top-7 xl:-inset-x-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(77,168,255,0.08),transparent_40%),radial-gradient(circle_at_78%_12%,rgba(246,183,60,0.07),transparent_36%)]" />
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(77,168,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(77,168,255,.04) 1px,transparent 1px)", backgroundSize: "32px 32px", maskImage: "linear-gradient(to bottom,black,transparent 88%)" }} />
      </div>

      <header className="workspace-route-header relative flex flex-col gap-5 border-b border-[#1C3446] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-[#4DA8FF]">Analytics / Decision support</p>
            <span className="h-3 w-px bg-[#284155]" />
            <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#43D17D]"><span className="size-1.5 bg-[#43D17D]" />Models synchronized</span>
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-[#F1F5F8] sm:text-3xl">Grid analytics workbench</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#7F93A3]">Compare observed behavior with operating models, isolate exceptions, and convert telemetry into defensible control actions.</p>
        </div>

        <div className="max-w-full overflow-x-auto pb-1" role="group" aria-label="Analytics time range">
          <div className="flex min-w-max items-center border border-[#243D50] bg-[#07111A]/80 p-1">
            {analyticsRanges.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                aria-pressed={range === option}
                className={cn("relative min-h-9 min-w-14 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] outline-none transition focus-visible:ring-2 focus-visible:ring-[#4DA8FF]", range === option ? "text-[#07111A]" : "text-[#718697] hover:bg-[#102330] hover:text-[#D6E0E7]")}
              >
                {range === option && <motion.span layoutId="analytics-range" className="absolute inset-0 bg-[#4DA8FF]" transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} />}
                <span className="relative z-10">{option}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <Panel className="workspace-readout grid sm:grid-cols-2 xl:grid-cols-5" delay={0.02}>
        <Readout label="Peak load" value={summary.peak.toFixed(0)} unit="kW" note={`${range} observed maximum`} icon={Gauge} />
        <Readout label="Average demand" value={summary.average.toFixed(0)} unit="kW" note={profile.resolution} icon={Activity} tone="text-[#4DA8FF]" />
        <Readout label="Energy efficiency" value={profile.efficiency.toFixed(1)} unit="%" note="weighted facility index" icon={Zap} tone="text-[#F6B73C]" />
        <Readout label="Forecast confidence" value={profile.confidence.toFixed(1)} unit="%" note="ensemble validation" icon={BrainCircuit} tone="text-[#4DA8FF]" />
        <Readout label="Exception intervals" value={String(summary.anomalies)} unit={`/ ${profile.points.length}`} note={`${summary.variance >= 0 ? "+" : ""}${summary.variance.toFixed(1)}% total variance`} icon={AlertTriangle} tone="text-[#FF5D6C]" />
      </Panel>

      <div className="grid min-w-0 gap-4 xl:grid-cols-12">
        <Panel className="workspace-primary min-w-0 p-4 sm:p-5 xl:col-span-8" delay={0.05}>
          <PanelHeader
            code="ANL-01 / Behavior model"
            title="Consumption trend"
            description={`Observed ${profile.resolution} against the learned operating envelope. Coral marks are model-classified anomalies.`}
            action={<span className="inline-flex items-center gap-2 border border-[#6A2F38] bg-[#FF5D6C]/[0.07] px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#FF7B87]"><AlertTriangle className="size-3.5" />{summary.anomalies} exception</span>}
          />
          <div className="mt-5 flex flex-col gap-3 border-y border-[#1C3446] py-3 sm:flex-row sm:items-center sm:justify-between">
            <Legend items={[{ label: "Observed", color: ENERGY }, { label: "Expected", color: TELEMETRY, dashed: true }, { label: "Anomaly", color: CRITICAL, dot: true }]} />
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#718697]">Aggregate variance <strong className={cn("ml-1", summary.variance > 5 ? "text-[#FF7B87]" : "text-[#F6B73C]")}>{summary.variance >= 0 ? "+" : ""}{summary.variance.toFixed(1)}%</strong></span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={range} initial={reducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, y: -4 }} transition={{ duration: reducedMotion ? 0 : 0.24 }} className="mt-4 h-[315px] w-full sm:h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={profile.points} margin={{ top: 20, right: 10, bottom: 0, left: -12 }} accessibilityLayer>
                  <defs>
                    <linearGradient id="analytics-observed-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={ENERGY} stopOpacity={0.22} /><stop offset="82%" stopColor={ENERGY} stopOpacity={0.02} /><stop offset="100%" stopColor={ENERGY} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.09)" strokeDasharray="2 6" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={22} dy={10} />
                  <YAxis axisLine={false} tickLine={false} width={54} domain={[250, 950]} />
                  <Tooltip content={<EngineeringTooltip />} />
                  <ReferenceLine y={810} stroke={CRITICAL} strokeOpacity={0.4} strokeDasharray="3 6" />
                  <Area type="monotone" dataKey="actual" name="Observed" stroke={ENERGY} strokeWidth={2.4} fill="url(#analytics-observed-fill)" dot={false} activeDot={{ r: 4, fill: ENERGY, stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 700} />
                  <Line type="monotone" dataKey="expected" name="Expected" stroke={TELEMETRY} strokeWidth={1.4} strokeDasharray="5 6" dot={false} activeDot={{ r: 3, fill: TELEMETRY, strokeWidth: 0 }} animationDuration={reducedMotion ? 0 : 600} />
                  <Line type="linear" dataKey="anomaly" name="Anomaly" stroke="transparent" connectNulls={false} dot={{ r: 5, fill: CRITICAL, stroke: "rgba(255,93,108,.25)", strokeWidth: 8 }} activeDot={{ r: 6, fill: CRITICAL, stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 450} />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          </AnimatePresence>
          <div className="mt-2 grid gap-px border border-[#1C3446] bg-[#1C3446] sm:grid-cols-3">
            <div className="bg-[#0A1621] p-3"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Normal intervals</p><p className="mt-1.5 font-mono text-sm text-[#43D17D]">{(((profile.points.length - summary.anomalies) / profile.points.length) * 100).toFixed(1)}%</p></div>
            <div className="bg-[#0A1621] p-3"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Model confidence</p><p className="mt-1.5 font-mono text-sm text-[#4DA8FF]">{profile.confidence.toFixed(1)}%</p></div>
            <div className="bg-[#0A1621] p-3"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Demand ceiling</p><p className="mt-1.5 font-mono text-sm text-[#F6B73C]">900 kW</p></div>
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5 xl:col-span-4" delay={0.08}>
          <PanelHeader code="ANL-02 / Capacity risk" title="Peak demand analysis" description="Highest load events ranked against the contracted demand envelope." action={<Gauge className="size-4 text-[#F6B73C]" aria-hidden="true" />} />
          <div className="mt-5 border border-[#5D4821] bg-[#07111A]/55 p-4">
            <div className="flex items-end justify-between gap-4">
              <div><p className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#607687]">Observed crest</p><p className="mt-2 font-mono text-3xl font-semibold tracking-[-0.05em] text-[#F6B73C]">846 <span className="text-[10px] text-[#7F93A3]">kW</span></p></div>
              <div className="text-right"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Headroom</p><p className="mt-2 font-mono text-sm text-[#E6EDF3]">54 kW</p></div>
            </div>
            <div className="relative mt-5 h-2 bg-[#102330]" role="progressbar" aria-label="Contract demand utilization" aria-valuemin={0} aria-valuemax={900} aria-valuenow={846}>
              <motion.div initial={{ width: 0 }} animate={{ width: "94%" }} transition={{ duration: reducedMotion ? 0 : 0.8 }} className="h-full bg-[#F6B73C]" />
              <span className="absolute left-[90%] top-[-3px] h-3.5 w-px bg-[#FF5D6C]" />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[8px] text-[#536A7B]"><span>0</span><span className="text-[#FF7B87]">810 warn</span><span>900 kW</span></div>
          </div>

          <div className="mt-5">
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#718697]">Ranked peak events</p>
            <div className="mt-3 divide-y divide-[#1C3446] border-y border-[#1C3446]">
              {peakEvents.map((event, index) => (
                <div key={event.time} className="grid grid-cols-[34px_1fr_auto] items-center gap-3 py-3">
                  <span className={cn("grid size-7 place-items-center border font-mono text-[9px]", index === 0 ? "border-[#6A2F38] bg-[#FF5D6C]/[0.08] text-[#FF7B87]" : "border-[#284155] bg-[#07111A] text-[#718697]")}>{index + 1}</span>
                  <div><p className="font-mono text-xs font-semibold text-[#DCE5EB]">{event.demand} kW <span className="ml-1 text-[9px] font-normal text-[#607687]">at {event.time}</span></p><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.11em] text-[#718697]">+{event.delta}% above model</p></div>
                  <span className={cn("font-mono text-[8px] uppercase tracking-[0.1em]", event.state === "Exception" ? "text-[#FF7B87]" : event.state === "Warning" ? "text-[#F6B73C]" : "text-[#4DA8FF]")}>{event.state}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 border-l-2 border-[#FF5D6C] bg-[#FF5D6C]/[0.045] p-3.5">
            <p className="text-xs font-medium text-[#F0D8DB]">Research feeder drove the crest</p>
            <p className="mt-1 text-[10px] leading-5 text-[#8B747B]">FDR-04 added 93 kW within 18 minutes. The change is outside the scheduled laboratory profile.</p>
          </div>
        </Panel>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-12">
        <Panel className="min-w-0 p-4 sm:p-5 xl:col-span-7" delay={0.11}>
          <PanelHeader code="ANL-03 / Intraday signature" title="Daily load curve" description="Today’s demand shape compared with the normalized weekday profile; the exception is retained in context." action={<Waves className="size-4 text-[#4DA8FF]" aria-hidden="true" />} />
          <div className="mt-5 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyLoadCurve} margin={{ top: 14, right: 8, bottom: 0, left: -12 }} accessibilityLayer>
                <defs><linearGradient id="daily-load-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={TELEMETRY} stopOpacity={0.18} /><stop offset="100%" stopColor={TELEMETRY} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.08)" strokeDasharray="2 6" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} dy={9} tickFormatter={(value: string) => `${value}:00`} />
                <YAxis axisLine={false} tickLine={false} width={52} domain={[250, 950]} />
                <Tooltip content={<EngineeringTooltip />} />
                <ReferenceLine y={810} stroke={CRITICAL} strokeOpacity={0.42} strokeDasharray="3 6" />
                <Area type="monotone" dataKey="typical" name="Typical" stroke={TELEMETRY} strokeWidth={1.4} fill="url(#daily-load-fill)" dot={false} animationDuration={reducedMotion ? 0 : 620} />
                <Line type="monotone" dataKey="actual" name="Today" stroke={ENERGY} strokeWidth={2.2} dot={false} activeDot={{ r: 4, fill: ENERGY, stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 760} />
                <Line type="linear" dataKey="anomaly" name="Anomaly" stroke="transparent" dot={{ r: 5, fill: CRITICAL, stroke: "rgba(255,93,108,.24)", strokeWidth: 8 }} connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C3446] pt-4"><Legend items={[{ label: "Today", color: ENERGY }, { label: "Typical weekday", color: TELEMETRY }]} /><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#718697]">Ramp rate <strong className="ml-1 text-[#F6B73C]">+3.8 kW/min</strong></span></div>
        </Panel>

        <Panel className="xl:col-span-5" delay={0.14}>
          <div className="p-4 sm:p-5">
            <PanelHeader code="ANL-04 / Load composition" title="Demand distribution" description="Current demand share by major electrical use class." action={<CircleGauge className="size-4 text-[#4DA8FF]" aria-hidden="true" />} />
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-[180px_1fr] xl:grid-cols-1 2xl:grid-cols-[180px_1fr]">
              <div className="relative mx-auto h-[175px] w-[175px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart accessibilityLayer>
                    <Pie data={demandDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={75} paddingAngle={2} stroke="transparent" animationDuration={reducedMotion ? 0 : 700}>
                      {demandDistribution.map((segment) => <Cell key={segment.name} fill={segment.color} />)}
                    </Pie>
                    <Tooltip content={<EngineeringTooltip suffix="%" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><p className="font-mono text-xl font-semibold text-[#E6EDF3]">2.41</p><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">MW live</p></div></div>
              </div>
              <div className="space-y-3">
                {demandDistribution.map((segment) => (
                  <div key={segment.name} className="flex items-center justify-between gap-3 text-[10px]"><span className="flex items-center gap-2 text-[#7F93A3]"><span className="size-1.5" style={{ backgroundColor: segment.color }} />{segment.name}</span><span className="font-mono text-[#DCE5EB]">{segment.value}%</span></div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-[#1C3446] bg-[#07111A]/35 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[#F6B73C]">Energy efficiency</p><h3 className="mt-2 text-sm font-semibold text-[#DCE5EB]">Portfolio conversion index</h3><p className="mt-1 text-[10px] text-[#718697]">Weighted utilization, power factor, and avoidable base load.</p></div><span className="font-mono text-xl font-semibold text-[#F6B73C]">88.6<span className="text-[9px] text-[#718697]">%</span></span></div>
            <div className="mt-4 grid grid-cols-10 gap-1" role="progressbar" aria-label="Portfolio energy efficiency" aria-valuemin={0} aria-valuemax={100} aria-valuenow={88.6}>
              {Array.from({ length: 10 }, (_, index) => <motion.span key={index} initial={{ opacity: 0.18 }} animate={{ opacity: index < 9 ? 1 : 0.22 }} transition={{ delay: reducedMotion ? 0 : index * 0.04 }} className={cn("h-2", index < 7 ? "bg-[#4DA8FF]" : index < 9 ? "bg-[#F6B73C]" : "bg-[#284155]")} />)}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-[9px]"><p className="text-[#607687]">Power factor <span className="ml-1 text-[#DCE5EB]">0.96</span></p><p className="text-right text-[#607687]">Target <span className="ml-1 text-[#DCE5EB]">92.0%</span></p></div>
          </div>
        </Panel>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-12">
        <Panel className="min-w-0 p-4 sm:p-5 xl:col-span-7" delay={0.17}>
          <PanelHeader code="ANL-05 / Portfolio benchmark" title="Zone comparison" description="Current zone demand against its weather- and occupancy-adjusted baseline." action={<Building2 className="size-4 text-[#4DA8FF]" aria-hidden="true" />} />
          <div className="mt-5 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneComparison} layout="vertical" margin={{ top: 0, right: 10, bottom: 0, left: 6 }} accessibilityLayer>
                <CartesianGrid horizontal={false} stroke="rgba(77,168,255,0.08)" strokeDasharray="2 6" />
                <XAxis type="number" axisLine={false} tickLine={false} domain={[0, 900]} />
                <YAxis type="category" dataKey="zone" axisLine={false} tickLine={false} width={86} tick={{ fontSize: 9 }} />
                <Tooltip content={<EngineeringTooltip />} cursor={{ fill: "rgba(77,168,255,.035)" }} />
                <ReferenceLine x={810} stroke={CRITICAL} strokeDasharray="3 5" strokeOpacity={0.45} />
                <Bar dataKey="baseline" name="Baseline" fill="#29465B" radius={[0, 2, 2, 0]} maxBarSize={13} animationDuration={reducedMotion ? 0 : 560} />
                <Bar dataKey="current" name="Current" radius={[0, 2, 2, 0]} maxBarSize={13} animationDuration={reducedMotion ? 0 : 760}>
                  {zoneComparison.map((zone) => <Cell key={zone.zone} fill={zone.status === "anomaly" ? CRITICAL : ENERGY} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C3446] pt-4"><Legend items={[{ label: "Current", color: ENERGY }, { label: "Adjusted baseline", color: "#29465B" }, { label: "Abnormal variance", color: CRITICAL }]} /><span className="font-mono text-[9px] text-[#FF7B87]">Research +8.4%</span></div>
        </Panel>

        <Panel className="p-4 sm:p-5 xl:col-span-5" delay={0.2}>
          <PanelHeader code="ANL-06 / Endpoint quality" title="Meter performance" description="Cluster-level availability, packet delivery, and electrical quality." action={<Network className="size-4 text-[#4DA8FF]" aria-hidden="true" />} />
          <div className="mt-5 divide-y divide-[#1C3446] border-y border-[#1C3446]">
            {meterClusters.map((cluster, index) => {
              const needsReview = cluster.status === "Review";
              return (
                <motion.div key={cluster.name} initial={reducedMotion ? false : { opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reducedMotion ? 0 : 0.2 + index * 0.04 }} className="py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-xs font-medium text-[#D2DCE3]">{cluster.name}</p><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.11em] text-[#607687]">PF {cluster.powerFactor.toFixed(2)} · packets {cluster.packet.toFixed(1)}%</p></div>
                    <span className={cn("flex shrink-0 items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em]", needsReview ? "text-[#FF7B87]" : cluster.status === "Healthy" ? "text-[#43D17D]" : "text-[#F6B73C]")}><span className="size-1.5 bg-current" />{cluster.status}</span>
                  </div>
                  <div className="relative mt-3 h-1.5 overflow-hidden bg-[#07111A]">
                    <span className="absolute left-[95%] top-0 z-10 h-full w-px bg-[#F6B73C]" />
                    <motion.div initial={{ width: 0 }} animate={{ width: `${cluster.availability}%` }} transition={{ duration: reducedMotion ? 0 : 0.7, delay: reducedMotion ? 0 : index * 0.04 }} className={cn("h-full", needsReview ? "bg-[#FF5D6C]" : "bg-[#4DA8FF]")} />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[8px] text-[#536A7B]"><span>Availability</span><span>{cluster.availability.toFixed(1)}%</span></div>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#718697]"><RadioTower className="size-3.5 text-[#4DA8FF]" aria-hidden="true" />1,284 / 1,312 endpoints reporting</div>
        </Panel>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-12">
        <Panel className="min-w-0 p-4 sm:p-5 xl:col-span-8" delay={0.23}>
          <PanelHeader code="ANL-07 / Predictive demand" title="Energy forecast" description="Six-hour ensemble forecast with operating bounds and the received actual series." action={<span className="inline-flex items-center gap-2 border border-[#1F4B63] bg-[#07111A]/65 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#4DA8FF]"><BrainCircuit className="size-3.5" />94.2% confidence</span>} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-[#1C3446] py-3"><Legend items={[{ label: "Actual", color: ENERGY }, { label: "Predicted", color: TELEMETRY, dashed: true }, { label: "Operating band", color: "#274D68" }]} /><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#718697]">Horizon <strong className="ml-1 text-[#DCE5EB]">6 hours</strong></span></div>
          <div className="mt-4 h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastData} margin={{ top: 18, right: 10, bottom: 0, left: -12 }} accessibilityLayer>
                <defs><linearGradient id="forecast-bound-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={TELEMETRY} stopOpacity={0.16} /><stop offset="100%" stopColor={TELEMETRY} stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.08)" strokeDasharray="2 6" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} dy={9} />
                <YAxis axisLine={false} tickLine={false} width={52} domain={[300, 900]} />
                <Tooltip content={<EngineeringTooltip />} />
                <ReferenceLine x="16:00" stroke="#6F8799" strokeDasharray="2 5" />
                <ReferenceLine y={810} stroke={CRITICAL} strokeOpacity={0.38} strokeDasharray="3 6" />
                <Area type="monotone" dataKey="upper" name="Upper bound" stroke="transparent" fill="url(#forecast-bound-fill)" dot={false} animationDuration={reducedMotion ? 0 : 560} />
                <Area type="monotone" dataKey="lower" name="Lower bound" stroke="transparent" fill="#0D1B26" fillOpacity={0.94} dot={false} animationDuration={reducedMotion ? 0 : 560} />
                <Line type="monotone" dataKey="predicted" name="Predicted" stroke={TELEMETRY} strokeWidth={1.8} strokeDasharray="5 5" dot={false} activeDot={{ r: 4, fill: TELEMETRY, stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 720} />
                <Line type="monotone" dataKey="actual" name="Actual" stroke={ENERGY} strokeWidth={2.3} dot={{ r: 2.5, fill: ENERGY, stroke: "#07111A", strokeWidth: 2 }} activeDot={{ r: 4, fill: ENERGY, stroke: "#07111A", strokeWidth: 3 }} connectNulls={false} animationDuration={reducedMotion ? 0 : 760} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid gap-px border border-[#1C3446] bg-[#1C3446] sm:grid-cols-3">
            <div className="bg-[#0A1621] p-3"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Predicted peak</p><p className="mt-1.5 font-mono text-sm text-[#F6B73C]">774 kW · 16:00</p></div>
            <div className="bg-[#0A1621] p-3"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Forecast error</p><p className="mt-1.5 font-mono text-sm text-[#4DA8FF]">±5.8% MAPE</p></div>
            <div className="bg-[#0A1621] p-3"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">Peak headroom</p><p className="mt-1.5 font-mono text-sm text-[#E6EDF3]">126 kW</p></div>
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5 xl:col-span-4" delay={0.26}>
          <PanelHeader code="ANL-08 / Decision channel" title="Operational insights" description="Model conclusions translated into explainable operator actions." action={<Lightbulb className="size-4 text-[#F6B73C]" aria-hidden="true" />} />
          <div className="mt-5 space-y-3">
            {operationalInsights.map((insight, index) => {
              const Icon = insight.icon;
              const tone = insight.tone === "critical" ? { border: "border-[#FF5D6C]", icon: "text-[#FF7B87]", bg: "bg-[#FF5D6C]/[0.04]" } : insight.tone === "amber" ? { border: "border-[#F6B73C]", icon: "text-[#F6B73C]", bg: "bg-[#F6B73C]/[0.04]" } : { border: "border-[#4DA8FF]", icon: "text-[#4DA8FF]", bg: "bg-[#4DA8FF]/[0.04]" };
              return (
                <motion.article key={insight.title} initial={reducedMotion ? false : { opacity: 0, x: 7 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reducedMotion ? 0 : 0.28 + index * 0.05 }} className={cn("border-l-2 p-4", tone.border, tone.bg)}>
                  <div className="flex items-start gap-3"><Icon className={cn("mt-0.5 size-4 shrink-0", tone.icon)} aria-hidden="true" /><div><h3 className="text-xs font-semibold text-[#DCE5EB]">{insight.title}</h3><p className="mt-1.5 text-[10px] leading-5 text-[#718697]">{insight.detail}</p><p className={cn("mt-2 font-mono text-[8px] uppercase tracking-[0.12em]", tone.icon)}>{insight.meta}</p></div></div>
                </motion.article>
              );
            })}
          </div>

          <div className="mt-5 border-t border-[#1C3446] pt-4">
            <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#43D17D]"><ShieldCheck className="size-3.5" />Models healthy</span><span className="font-mono text-[8px] text-[#607687]">Retrained 6h ago</span></div>
            <div className="mt-3 grid grid-cols-2 gap-px bg-[#1C3446]">
              <div className="bg-[#07111A] p-3"><Cpu className="size-3.5 text-[#4DA8FF]" /><p className="mt-2 font-mono text-xs text-[#DCE5EB]">4,920</p><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.11em] text-[#536A7B]">Features checked</p></div>
              <div className="bg-[#07111A] p-3"><Target className="size-3.5 text-[#F6B73C]" /><p className="mt-2 font-mono text-xs text-[#DCE5EB]">5.8%</p><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.11em] text-[#536A7B]">Forecast MAPE</p></div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-3 border border-[#1C3446] bg-[#07111A]/55 p-4 text-[10px] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3"><Clock3 className="size-3.5 text-[#4DA8FF]" aria-hidden="true" /><p className="text-[#718697]">Analysis generated from cached mock telemetry at <span className="font-mono text-[#D2DCE3]">14:32:08 IST</span>.</p></div>
        <div className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#43D17D]"><span className="size-1.5 bg-[#43D17D]" />Pipeline status: nominal</div>
      </div>
    </div>
  );
}
