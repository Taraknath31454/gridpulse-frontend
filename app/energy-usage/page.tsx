"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Cable,
  CircleDollarSign,
  Clock3,
  Factory,
  Gauge,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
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
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import type { ConsumptionRange } from "@/lib/api/contracts";
import { useConsumption } from "@/lib/hooks/use-gridpulse-data";

const ENERGY = "#E35336";
const TELEMETRY = "#F4A460";
const HEALTHY = "#43D17D";
const CRITICAL = "#FF5D6C";

const timeRanges = ["Live", "24H", "7D", "30D", "6M", "1Y"] as const;
type TimeRange = ConsumptionRange;

type EnergyPoint = {
  label: string;
  demand: number;
  baseline: number;
  anomaly?: number;
};

type RangeProfile = {
  points: EnergyPoint[];
  intervalHours: number;
  resolution: string;
  comparison: string;
};

const rangeProfiles: Record<TimeRange, RangeProfile> = {
  Live: {
    intervalHours: 0.25,
    resolution: "15 min samples",
    comparison: "adaptive operating baseline",
    points: [
      { label: "14:00", demand: 706, baseline: 688 },
      { label: "14:15", demand: 718, baseline: 697 },
      { label: "14:30", demand: 731, baseline: 704 },
      { label: "14:45", demand: 742, baseline: 712 },
      { label: "15:00", demand: 756, baseline: 721 },
      { label: "15:15", demand: 772, baseline: 730 },
      { label: "15:30", demand: 805, baseline: 742 },
      { label: "15:45", demand: 824, baseline: 751 },
      { label: "16:00", demand: 846, baseline: 762, anomaly: 846 },
      { label: "16:15", demand: 813, baseline: 770 },
      { label: "16:30", demand: 779, baseline: 765 },
      { label: "Now", demand: 742, baseline: 758 },
    ],
  },
  "24H": {
    intervalHours: 2,
    resolution: "2 hour mean",
    comparison: "learned weekday profile",
    points: [
      { label: "00:00", demand: 382, baseline: 410 },
      { label: "02:00", demand: 348, baseline: 390 },
      { label: "04:00", demand: 325, baseline: 370 },
      { label: "06:00", demand: 421, baseline: 430 },
      { label: "08:00", demand: 612, baseline: 570 },
      { label: "10:00", demand: 728, baseline: 650 },
      { label: "12:00", demand: 684, baseline: 680 },
      { label: "14:00", demand: 758, baseline: 700 },
      { label: "16:00", demand: 846, baseline: 735, anomaly: 846 },
      { label: "18:00", demand: 792, baseline: 750 },
      { label: "20:00", demand: 648, baseline: 640 },
      { label: "22:00", demand: 518, baseline: 520 },
    ],
  },
  "7D": {
    intervalHours: 24,
    resolution: "daily mean demand",
    comparison: "previous operating week",
    points: [
      { label: "Mon", demand: 558, baseline: 574 },
      { label: "Tue", demand: 596, baseline: 562 },
      { label: "Wed", demand: 532, baseline: 551 },
      { label: "Thu", demand: 641, baseline: 578, anomaly: 641 },
      { label: "Fri", demand: 618, baseline: 605 },
      { label: "Sat", demand: 448, baseline: 472 },
      { label: "Sun", demand: 411, baseline: 428 },
    ],
  },
  "30D": {
    intervalHours: 72,
    resolution: "3 day rolling mean",
    comparison: "weather-normalized target",
    points: [
      { label: "01 Aug", demand: 526, baseline: 544 },
      { label: "04 Aug", demand: 551, baseline: 548 },
      { label: "07 Aug", demand: 579, baseline: 555 },
      { label: "10 Aug", demand: 612, baseline: 563 },
      { label: "13 Aug", demand: 647, baseline: 571, anomaly: 647 },
      { label: "16 Aug", demand: 603, baseline: 576 },
      { label: "19 Aug", demand: 584, baseline: 568 },
      { label: "22 Aug", demand: 559, baseline: 561 },
      { label: "25 Aug", demand: 572, baseline: 566 },
      { label: "28 Aug", demand: 548, baseline: 559 },
    ],
  },
  "6M": {
    intervalHours: 730,
    resolution: "monthly mean demand",
    comparison: "season-adjusted budget",
    points: [
      { label: "Mar", demand: 493, baseline: 508 },
      { label: "Apr", demand: 527, baseline: 521 },
      { label: "May", demand: 584, baseline: 548 },
      { label: "Jun", demand: 622, baseline: 571, anomaly: 622 },
      { label: "Jul", demand: 601, baseline: 586 },
      { label: "Aug", demand: 566, baseline: 574 },
    ],
  },
  "1Y": {
    intervalHours: 730,
    resolution: "monthly mean demand",
    comparison: "previous-year normalized curve",
    points: [
      { label: "Sep", demand: 512, baseline: 526 },
      { label: "Oct", demand: 489, baseline: 503 },
      { label: "Nov", demand: 471, baseline: 482 },
      { label: "Dec", demand: 438, baseline: 451 },
      { label: "Jan", demand: 447, baseline: 459 },
      { label: "Feb", demand: 465, baseline: 472 },
      { label: "Mar", demand: 493, baseline: 486 },
      { label: "Apr", demand: 527, baseline: 508 },
      { label: "May", demand: 584, baseline: 535 },
      { label: "Jun", demand: 622, baseline: 558, anomaly: 622 },
      { label: "Jul", demand: 601, baseline: 578 },
      { label: "Aug", demand: 566, baseline: 574 },
    ],
  },
};

const flowNodes = [
  { name: "Engineering", feeder: "SB-A / FDR-01", demand: 782, share: 32.4, state: "Stable", color: ENERGY },
  { name: "Research Labs", feeder: "SB-A / FDR-04", demand: 604, share: 25.1, state: "Elevated", color: CRITICAL },
  { name: "Administration", feeder: "SB-B / FDR-02", demand: 438, share: 18.2, state: "Stable", color: TELEMETRY },
  { name: "Campus Services", feeder: "SB-C / FDR-07", demand: 586, share: 24.3, state: "Healthy", color: HEALTHY },
] as const;

const peakCorridor = [
  { time: "08:00", demand: 612, reserve: 288 },
  { time: "10:00", demand: 728, reserve: 172 },
  { time: "12:00", demand: 684, reserve: 216 },
  { time: "14:00", demand: 758, reserve: 142 },
  { time: "16:00", demand: 846, reserve: 54 },
  { time: "18:00", demand: 792, reserve: 108 },
  { time: "20:00", demand: 648, reserve: 252 },
];

const facilityLoads = [
  { name: "Engineering", demand: 782, previous: 748, color: ENERGY },
  { name: "Research Labs", demand: 604, previous: 557, color: TELEMETRY },
  { name: "Campus Services", demand: 586, previous: 601, color: "#7B8FA1" },
  { name: "Administration", demand: 438, previous: 451, color: "#365B75" },
];

type TooltipItem = {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
};

function EngineeringTooltip({
  active,
  payload,
  label,
  suffix = " kW",
}: {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-40 border border-[#284155] bg-[#07111A]/95 p-3 shadow-2xl backdrop-blur-md">
      <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[#6F8799]">{label}</p>
      <div className="space-y-1.5">
        {payload
          .filter((item) => item.value !== undefined)
          .map((item) => (
            <div key={String(item.dataKey ?? item.name)} className="flex items-center justify-between gap-5 text-[11px]">
              <span className="flex items-center gap-2 text-[#8FA2B1]">
                <span className="size-1.5" style={{ backgroundColor: item.color }} />
                {item.name}
              </span>
              <span className="font-mono font-semibold text-[#E6EDF3]">
                {typeof item.value === "number" ? item.value.toFixed(1) : item.value}
                {suffix}
              </span>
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
      className={cn(
        "relative overflow-hidden border border-[#1C3446] bg-[#0D1B26] shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{ backgroundImage: "repeating-linear-gradient(90deg,rgba(246,183,60,.7) 0 1px,transparent 1px 10px)" }}
      />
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
          <span
            className={cn(item.dot ? "size-1.5" : "h-px w-4", item.dashed && "border-t border-dashed bg-transparent")}
            style={item.dashed ? { borderColor: item.color } : { backgroundColor: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function MetricCell({
  label,
  value,
  unit,
  note,
  icon: Icon,
  tone = "text-[#F6B73C]",
}: {
  label: string;
  value: string;
  unit?: string;
  note: string;
  icon: LucideIcon;
  tone?: string;
}) {
  return (
    <div className="group relative min-h-32 border-b border-[#1C3446] p-4 last:border-b-0 sm:p-5 xl:border-b-0 xl:border-l first:xl:border-l-0">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#718697]">{label}</p>
        <Icon className={cn("size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5", tone)} aria-hidden="true" />
      </div>
      <p className="mt-4 font-mono text-xl font-semibold tabular-nums tracking-[-0.04em] text-[#E6EDF3]">
        {value}
        {unit && <span className="ml-1.5 text-[10px] font-medium tracking-normal text-[#7F93A3]">{unit}</span>}
      </p>
      <p className="mt-2 text-[10px] leading-4 text-[#607687]">{note}</p>
    </div>
  );
}

function formatEnergy(totalMWh: number) {
  if (totalMWh >= 1000) return { value: (totalMWh / 1000).toFixed(2), unit: "GWh" };
  if (totalMWh < 10) return { value: totalMWh.toFixed(2), unit: "MWh" };
  return { value: totalMWh.toFixed(1), unit: "MWh" };
}

function formatCost(cost: number) {
  if (cost >= 10_000_000) return { value: (cost / 10_000_000).toFixed(2), unit: "Cr" };
  if (cost >= 100_000) return { value: (cost / 100_000).toFixed(2), unit: "L" };
  return { value: (cost / 1000).toFixed(1), unit: "K" };
}

export default function EnergyUsagePage() {
  const [range, setRange] = useState<TimeRange>("Live");
  const [scrubPosition, setScrubPosition] = useState(100);
  const reducedMotion = useReducedMotion();
  const { profile: serviceProfile, loading: rangeLoading, error: consumptionError } = useConsumption(range);
  const profile = serviceProfile ?? rangeProfiles[range];

  const summary = useMemo(() => {
    const values = profile.points.map((point) => point.demand);
    const peak = Math.max(...values);
    const minimum = Math.min(...values);
    const average = values.reduce((total, value) => total + value, 0) / values.length;
    const totalMWh = values.reduce((total, value) => total + value * profile.intervalHours, 0) / 1000;
    const baselineTotal = profile.points.reduce((total, point) => total + point.baseline * profile.intervalHours, 0);
    const actualTotal = profile.points.reduce((total, point) => total + point.demand * profile.intervalHours, 0);
    const variance = baselineTotal === 0 ? 0 : ((actualTotal - baselineTotal) / baselineTotal) * 100;
    const peakPoint = profile.points.find((point) => point.demand === peak) ?? profile.points[0];
    return { peak, minimum, average, totalMWh, cost: totalMWh * 8350, variance, peakPoint };
  }, [profile]);

  const selectedIndex = Math.min(profile.points.length - 1, Math.round((scrubPosition / 100) * (profile.points.length - 1)));
  const selectedPoint = profile.points[selectedIndex];
  const totalEnergy = formatEnergy(summary.totalMWh);
  const totalCost = formatCost(summary.cost);

  const selectRange = (nextRange: TimeRange) => {
    setRange(nextRange);
    setScrubPosition(100);
  };

  return (
    <div className="workspace-stage workspace-energy-usage relative space-y-4 text-[#E6EDF3] sm:space-y-5">
      <div className="pointer-events-none absolute -inset-x-4 -top-5 h-72 overflow-hidden sm:-inset-x-6 sm:-top-7 xl:-inset-x-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_0%,rgba(246,183,60,0.08),transparent_38%),radial-gradient(circle_at_82%_20%,rgba(77,168,255,0.07),transparent_34%)]" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "linear-gradient(rgba(77,168,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(77,168,255,.04) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
            maskImage: "linear-gradient(to bottom,black,transparent 88%)",
          }}
        />
      </div>

      <header className="workspace-route-header relative flex flex-col gap-5 border-b border-[#1C3446] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-[var(--gp-cyan)]">Consumption / Operations</p>
            <span className="h-3 w-px bg-[#284155]" />
            <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#43D17D]">
              <span className="relative flex size-1.5">
                {!reducedMotion && <span className="absolute inline-flex size-full animate-ping bg-[#43D17D] opacity-40" />}
                <span className="relative size-1.5 bg-[#43D17D]" />
              </span>
              Stream nominal
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-[#F1F5F8] sm:text-3xl">Load &amp; energy workspace</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#7F93A3]">Trace demand from grid intake to facility feeders, inspect operating thresholds, and navigate every telemetry horizon.</p>
        </div>

        <div className="max-w-full overflow-x-auto pb-1" role="group" aria-label="Consumption time range">
          <div className="flex min-w-max items-center border border-[#243D50] bg-[#07111A]/80 p-1">
            {timeRanges.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => selectRange(option)}
                aria-pressed={range === option}
                className={cn(
                  "relative min-h-9 min-w-12 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--gp-cyan)]",
                  range === option ? "text-[#07111A]" : "text-[#718697] hover:bg-[#102330] hover:text-[#D6E0E7]",
                )}
              >
                {range === option && <motion.span layoutId="energy-range" className="absolute inset-0 bg-[var(--gp-cyan)]" transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} />}
                <span className="relative z-10">{option}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="sr-only" aria-live="polite">{rangeLoading ? `Loading ${range} mock telemetry` : `${range} mock telemetry loaded`}</div>
      {consumptionError && <p role="alert" className="border border-[#FF5D6C]/30 bg-[#FF5D6C]/[0.08] px-4 py-3 text-xs text-[#FF8A81]">{consumptionError}</p>}

      <div className="grid min-w-0 gap-4 xl:grid-cols-12">
        <Panel className="workspace-primary min-w-0 p-4 sm:p-5 xl:col-span-8" delay={0.03}>
          <PanelHeader
            code="ENG-01 / Primary demand"
            title="Consumption trace"
            description={`${profile.resolution} compared with the ${profile.comparison}. Contract ceiling: 900 kW.`}
            action={
              <div className="flex items-center gap-2 border border-[#284155] bg-[#07111A]/70 px-3 py-2">
                <Radio className="size-3.5 text-[#4DA8FF]" aria-hidden="true" />
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#8FA2B1]">99.98% packets</span>
              </div>
            }
          />

          <div className="mt-5 flex flex-col gap-3 border-y border-[#1C3446] py-3 sm:flex-row sm:items-center sm:justify-between">
            <Legend items={[{ label: "Observed demand", color: ENERGY }, { label: "Expected profile", color: TELEMETRY, dashed: true }, { label: "Model exception", color: CRITICAL, dot: true }]} />
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#607687]">Selected</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-[var(--gp-cyan)]">{selectedPoint.demand}</span>
              <span className="font-mono text-[10px] text-[#7F93A3]">kW · {selectedPoint.label}</span>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={range}
              initial={reducedMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reducedMotion ? 0 : 0.24 }}
              className="mt-4 h-[300px] w-full sm:h-[350px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={profile.points} margin={{ top: 20, right: 10, bottom: 0, left: -12 }} accessibilityLayer>
                  <defs>
                    <linearGradient id="consumption-amber-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={ENERGY} stopOpacity={0.25} />
                      <stop offset="72%" stopColor={ENERGY} stopOpacity={0.035} />
                      <stop offset="100%" stopColor={ENERGY} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.09)" strokeDasharray="2 6" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={22} dy={10} />
                  <YAxis axisLine={false} tickLine={false} width={54} domain={[250, 950]} tickFormatter={(value: number) => `${value}`} />
                  <Tooltip content={<EngineeringTooltip />} />
                  <ReferenceLine y={900} stroke={CRITICAL} strokeOpacity={0.55} strokeDasharray="3 6" />
                  <ReferenceLine x={selectedPoint.label} stroke={ENERGY} strokeOpacity={0.28} />
                  <Area type="monotone" dataKey="demand" name="Observed" stroke={ENERGY} strokeWidth={2.4} fill="url(#consumption-amber-fill)" dot={false} activeDot={{ r: 4, fill: ENERGY, stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 700} />
                  <Line type="monotone" dataKey="baseline" name="Expected" stroke={TELEMETRY} strokeWidth={1.4} strokeDasharray="5 6" dot={false} activeDot={{ r: 3, fill: TELEMETRY, strokeWidth: 0 }} animationDuration={reducedMotion ? 0 : 600} />
                  <Line type="linear" dataKey="anomaly" name="Exception" stroke="transparent" connectNulls={false} dot={{ r: 5, fill: CRITICAL, stroke: "rgba(255,93,108,.25)", strokeWidth: 8 }} activeDot={{ r: 6, fill: CRITICAL, stroke: "#07111A", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 450} />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          </AnimatePresence>

          <div className="mt-2 border-t border-[#1C3446] pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#607687]">{profile.points[0].label}</span>
              <div className="flex items-center gap-2 text-[#7F93A3]">
                <SlidersHorizontal className="size-3.5 text-[#4DA8FF]" aria-hidden="true" />
                <span className="font-mono text-[9px] uppercase tracking-[0.13em]">Time scrubber</span>
              </div>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#607687]">{profile.points.at(-1)?.label}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={profile.points.length > 1 ? 100 / (profile.points.length - 1) : 100}
              value={scrubPosition}
              onChange={(event) => setScrubPosition(Number(event.target.value))}
              aria-label={`Inspect ${range} consumption timeline`}
              className="mt-3 h-1.5 w-full cursor-ew-resize accent-[#F6B73C] outline-none focus-visible:ring-2 focus-visible:ring-[#F6B73C]"
            />
          </div>
        </Panel>

        <Panel className="xl:col-span-4" delay={0.07}>
          <div className="border-b border-[#1C3446] p-4 sm:p-5">
            <PanelHeader code="ENG-02 / Window summary" title={`${range} operating envelope`} description="Computed from the active telemetry window." action={<Gauge className="size-4 text-[#F6B73C]" aria-hidden="true" />} />
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-2">
            <MetricCell label="Peak demand" value={summary.peak.toFixed(0)} unit="kW" note={`at ${summary.peakPoint.label}`} icon={TrendingUp} />
            <MetricCell label="Average" value={summary.average.toFixed(0)} unit="kW" note="time-weighted mean" icon={Activity} tone="text-[#4DA8FF]" />
            <MetricCell label="Minimum" value={summary.minimum.toFixed(0)} unit="kW" note="base-load floor" icon={ArrowDownRight} tone="text-[#4DA8FF]" />
            <MetricCell label="Total energy" value={totalEnergy.value} unit={totalEnergy.unit} note="integrated demand" icon={Zap} />
            <MetricCell label="Estimated cost" value={`₹${totalCost.value}`} unit={totalCost.unit} note="₹8.35 / kWh blended" icon={CircleDollarSign} tone="text-[#F6B73C]" />
            <MetricCell label="Usage variance" value={`${summary.variance >= 0 ? "+" : ""}${summary.variance.toFixed(1)}`} unit="%" note="against expected profile" icon={summary.variance >= 0 ? ArrowUpRight : ArrowDownRight} tone={summary.variance > 5 ? "text-[#FF5D6C]" : "text-[#4DA8FF]"} />
          </div>
          <div className="border-t border-[#1C3446] bg-[#07111A]/45 p-4 sm:p-5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-mono uppercase tracking-[0.13em] text-[#718697]">Contract headroom</span>
              <span className="font-mono font-semibold text-[#F6B73C]">{Math.max(900 - summary.peak, 0).toFixed(0)} kW</span>
            </div>
            <div className="relative mt-3 h-1.5 overflow-hidden bg-[#102330]" role="progressbar" aria-label="Peak contract demand utilization" aria-valuemin={0} aria-valuemax={900} aria-valuenow={summary.peak}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min((summary.peak / 900) * 100, 100)}%` }} transition={{ duration: reducedMotion ? 0 : 0.7 }} className="h-full bg-[#F6B73C]" />
              <span className="absolute right-[10%] top-0 h-full w-px bg-[#FF5D6C]" />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[8px] text-[#536A7B]">
              <span>0 kW</span><span className="text-[#FF7B87]">810 warning</span><span>900 limit</span>
            </div>
          </div>
        </Panel>
      </div>

      <Panel className="p-4 sm:p-5" delay={0.1}>
        <PanelHeader
          code="FLOW-07 / Distribution topology"
          title="Energy flow"
          description="Live allocation from the 11 kV campus intake through substations and major facility feeders."
          action={<span className="inline-flex items-center gap-2 border border-[#1F4B63] bg-[#07111A]/65 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#4DA8FF]"><Waves className="size-3.5" aria-hidden="true" />49.98 Hz</span>}
        />

        <div className="mt-6 overflow-hidden border border-[#1C3446] bg-[#07111A]/55 p-4 sm:p-6">
          <div className="mx-auto w-full max-w-5xl">
            <div className="mx-auto flex w-fit items-center gap-4 border border-[#5D4821] bg-[#102330] px-5 py-4 shadow-[0_0_30px_rgba(246,183,60,0.06)]">
              <div className="grid size-9 place-items-center border border-[#735A28] bg-[#F6B73C]/10 text-[#F6B73C]"><Cable className="size-4" aria-hidden="true" /></div>
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#718697]">Grid input / BUS-11KV</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#F6B73C]">2.41 <span className="text-[10px] text-[#8FA2B1]">MW</span></p>
              </div>
              <div className="hidden border-l border-[#284155] pl-4 text-right sm:block">
                <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#607687]">PF</p>
                <p className="mt-1 font-mono text-xs text-[#E6EDF3]">0.97</p>
              </div>
            </div>

            <div className="relative mx-auto hidden h-14 sm:block">
              <div className="absolute left-1/2 top-0 h-7 w-px bg-[#735A28]" />
              <div className="absolute left-[12.5%] right-[12.5%] top-7 h-px bg-[#284155]" />
              {!reducedMotion && <motion.span className="absolute top-[26px] size-1 bg-[#F6B73C] shadow-[0_0_8px_#F6B73C]" animate={{ left: ["12.5%", "87.5%"] }} transition={{ duration: 7, repeat: Infinity, ease: "linear" }} />}
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              {flowNodes.map((node, index) => (
                <motion.article
                  key={node.name}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reducedMotion ? 0 : 0.16 + index * 0.05 }}
                  whileHover={reducedMotion ? undefined : { y: -2 }}
                  className="relative border border-[#1C3446] bg-[#0D1B26] p-4 transition-colors hover:border-[#36566D]"
                >
                  <div className="absolute -top-7 left-1/2 hidden h-7 w-px bg-[#284155] sm:block">
                    {!reducedMotion && <motion.span className="absolute left-[-1px] top-0 h-1.5 w-[3px]" style={{ backgroundColor: node.color, boxShadow: `0 0 7px ${node.color}` }} animate={{ top: [0, 22] }} transition={{ duration: 2.4 + index * 0.3, repeat: Infinity, ease: "linear" }} />}
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid size-8 place-items-center border border-[#284155] bg-[#07111A] text-[#8FA2B1]">{index < 2 ? <Factory className="size-3.5" /> : <Building2 className="size-3.5" />}</div>
                    <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em]" style={{ color: node.color }}><span className="size-1.5" style={{ backgroundColor: node.color }} />{node.state}</span>
                  </div>
                  <p className="mt-4 truncate text-xs font-semibold text-[#DCE5EB]">{node.name}</p>
                  <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-[#536A7B]">{node.feeder}</p>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <p className="font-mono text-lg font-semibold text-[#E6EDF3]">{node.demand} <span className="text-[9px] text-[#718697]">kW</span></p>
                    <span className="font-mono text-[9px] text-[#718697]">{node.share}%</span>
                  </div>
                  <div className="mt-3 h-1 overflow-hidden bg-[#07111A]">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${node.share * 2.5}%` }} transition={{ duration: reducedMotion ? 0 : 0.8, delay: reducedMotion ? 0 : index * 0.05 }} className="h-full" style={{ backgroundColor: node.color }} />
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="mt-5 grid gap-px bg-[#1C3446] sm:grid-cols-3">
              <div className="bg-[#0A1621] p-3 text-center"><p className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#607687]">Distribution loss</p><p className="mt-1.5 font-mono text-sm text-[#E6EDF3]">3.1% <span className="text-[9px] text-[#718697]">/ 77 kW</span></p></div>
              <div className="bg-[#0A1621] p-3 text-center"><p className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#607687]">Voltage band</p><p className="mt-1.5 font-mono text-sm text-[#43D17D]">11.02–11.18 <span className="text-[9px] text-[#718697]">kV</span></p></div>
              <div className="bg-[#0A1621] p-3 text-center"><p className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#607687]">Active feeders</p><p className="mt-1.5 font-mono text-sm text-[#E6EDF3]">18 <span className="text-[9px] text-[#718697]">/ 18 online</span></p></div>
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid min-w-0 gap-4 xl:grid-cols-12">
        <Panel className="min-w-0 p-4 sm:p-5 xl:col-span-7" delay={0.13}>
          <PanelHeader code="LOAD-16 / Capacity corridor" title="Peak-demand control" description="Demand and remaining reserve against the 900 kW contracted limit." action={<span className="border border-[#6A2F38] bg-[#FF5D6C]/[0.07] px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#FF7B87]">90% warning at 810 kW</span>} />
          <div className="mt-5 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakCorridor} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} accessibilityLayer>
                <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.08)" strokeDasharray="2 6" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} dy={9} />
                <YAxis axisLine={false} tickLine={false} width={52} domain={[0, 950]} />
                <Tooltip content={<EngineeringTooltip />} cursor={{ fill: "rgba(77,168,255,.035)" }} />
                <ReferenceLine y={810} stroke={CRITICAL} strokeDasharray="3 5" strokeOpacity={0.58} />
                <Bar dataKey="demand" name="Demand" stackId="capacity" fill={ENERGY} maxBarSize={26} animationDuration={reducedMotion ? 0 : 700} />
                <Bar dataKey="reserve" name="Reserve" stackId="capacity" fill="#173248" radius={[2, 2, 0, 0]} maxBarSize={26} animationDuration={reducedMotion ? 0 : 560} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C3446] pt-4">
            <Legend items={[{ label: "Measured demand", color: ENERGY }, { label: "Available reserve", color: "#365B75" }]} />
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#718697]">Peak utilization <strong className="ml-1 text-[#F6B73C]">94.0%</strong></span>
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5 xl:col-span-5" delay={0.16}>
          <PanelHeader code="ZONE-04 / Facility allocation" title="Where the load is moving" description="Current feeder demand against the comparable prior interval." action={<Building2 className="size-4 text-[#4DA8FF]" aria-hidden="true" />} />
          <div className="mt-6 space-y-5">
            {facilityLoads.map((facility, index) => {
              const change = ((facility.demand - facility.previous) / facility.previous) * 100;
              return (
                <div key={facility.name}>
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-xs font-medium text-[#C8D3DB]">{facility.name}</p><p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-[#536A7B]">Feeder {String(index + 1).padStart(2, "0")}</p></div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs font-semibold text-[#E6EDF3]">{facility.demand} kW</p>
                      <p className={cn("mt-1 flex items-center justify-end gap-1 font-mono text-[9px]", change > 5 ? "text-[#FF7B87]" : change > 0 ? "text-[#F6B73C]" : "text-[#4DA8FF]")}>{change >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(change).toFixed(1)}%</p>
                    </div>
                  </div>
                  <div className="relative h-2 overflow-hidden bg-[#07111A]">
                    <div className="absolute left-[90%] top-0 h-full w-px bg-[#FF5D6C]/70" />
                    <motion.div initial={{ width: 0 }} animate={{ width: `${(facility.demand / 900) * 100}%` }} transition={{ duration: reducedMotion ? 0 : 0.75, delay: reducedMotion ? 0 : index * 0.05 }} className="h-full" style={{ backgroundColor: facility.color }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-[#1C3446] pt-4">
            <div className="flex items-start gap-3 border-l-2 border-[#F6B73C] bg-[#F6B73C]/[0.045] p-3.5">
              <Clock3 className="mt-0.5 size-4 shrink-0 text-[#F6B73C]" aria-hidden="true" />
              <div><p className="text-xs font-medium text-[#DCE5EB]">Load-shift window available</p><p className="mt-1 text-[10px] leading-5 text-[#718697]">Move 86 kW of laboratory cooling to 22:00–05:00 to avoid the next tariff crest and recover approximately ₹6.4K.</p></div>
            </div>
            <div className="mt-3 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#43D17D]"><ShieldCheck className="size-3.5" aria-hidden="true" />Protection coordination healthy</div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
