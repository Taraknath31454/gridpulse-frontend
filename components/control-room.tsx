"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Building2,
  CircleDot,
  Factory,
  Gauge,
  House,
  Network,
  RadioTower,
  ShieldCheck,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Card, ChartTooltip, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { liveEnergyData } from "@/lib/mock-data";

type NodeStatus = "healthy" | "warning" | "critical" | "offline";

type TopologyNode = {
  id: string;
  label: string;
  detail: string;
  load: string;
  voltage: string;
  meters: number;
  health: number;
  alerts: number;
  status: NodeStatus;
  x: number;
  y: number;
  icon: LucideIcon;
};

const topologyNodes: TopologyNode[] = [
  { id: "generation", label: "Grid Input", detail: "132 kV interconnect", load: "2.41 MW", voltage: "131.8 kV", meters: 2, health: 100, alerts: 0, status: "healthy", x: 12, y: 49, icon: Zap },
  { id: "sub-a", label: "Substation A", detail: "33/11 kV · North feeder", load: "1.28 MW", voltage: "11.02 kV", meters: 428, health: 98, alerts: 0, status: "healthy", x: 35, y: 26, icon: Network },
  { id: "sub-b", label: "Substation B", detail: "33/11 kV · South feeder", load: "1.13 MW", voltage: "10.94 kV", meters: 384, health: 94, alerts: 1, status: "warning", x: 35, y: 72, icon: Network },
  { id: "industrial", label: "Industrial Zone", detail: "Transformer T-04", load: "820 kW", voltage: "231.6 V", meters: 214, health: 91, alerts: 2, status: "warning", x: 65, y: 15, icon: Factory },
  { id: "central", label: "Campus Core", detail: "Commercial distribution", load: "642 kW", voltage: "230.8 V", meters: 276, health: 99, alerts: 0, status: "healthy", x: 65, y: 41, icon: Building2 },
  { id: "residential", label: "Residential Zone", detail: "Residential feeder R-2", load: "516 kW", voltage: "229.9 V", meters: 318, health: 97, alerts: 0, status: "healthy", x: 65, y: 68, icon: House },
  { id: "utilities", label: "Central Utilities", detail: "Chiller plant feeder", load: "432 kW", voltage: "0.0 V", meters: 92, health: 82, alerts: 2, status: "critical", x: 65, y: 91, icon: BatteryCharging },
];

const connections = [
  ["generation", "sub-a"],
  ["generation", "sub-b"],
  ["sub-a", "industrial"],
  ["sub-a", "central"],
  ["sub-b", "residential"],
  ["sub-b", "utilities"],
] as const;

const statusColors: Record<NodeStatus, string> = {
  healthy: "#43D17D",
  warning: "#F6B73C",
  critical: "#FF5D6C",
  offline: "#6D7F8B",
};

export function PanelHeading({
  code,
  title,
  description,
  action,
}: {
  code: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-4 border-b border-[#203746] px-4 py-3.5 sm:px-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[8px] font-semibold tracking-[0.18em] text-[var(--gp-cyan)]">{code}</span>
          <span className="h-3 w-px bg-[#2b4555]" />
          <h2 className="truncate text-xs font-semibold uppercase tracking-[0.08em] text-[#dce5eb]">{title}</h2>
        </div>
        {description && <p className="mt-1.5 text-[9px] text-[#687f8f]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function LiveGridTopology() {
  const [selectedId, setSelectedId] = useState("generation");
  const reducedMotion = useReducedMotion();
  const selected = topologyNodes.find((node) => node.id === selectedId) ?? topologyNodes[0];

  const nodeById = (id: string) => topologyNodes.find((node) => node.id === id) ?? topologyNodes[0];

  return (
    <Card className="overflow-hidden">
      <PanelHeading
        code="NET-TOPOLOGY"
        title="Live Grid Topology"
        description="Simulated feeder connectivity · Select a node to inspect"
        action={<span className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.14em] text-[#43D17D]"><span className="size-1.5 rounded-full bg-[#43D17D]" />Flow active</span>}
      />
      <div className="relative h-[360px] overflow-hidden bg-[#081620] sm:h-[390px]" role="group" aria-label="Interactive live grid topology">
        <div className="energy-grid absolute inset-0 opacity-70" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {connections.map(([fromId, toId]) => {
            const from = nodeById(fromId);
            const to = nodeById(toId);
            const path = `M ${from.x} ${from.y} C ${(from.x + to.x) / 2} ${from.y}, ${(from.x + to.x) / 2} ${to.y}, ${to.x} ${to.y}`;
            return (
              <g key={`${fromId}-${toId}`}>
                <path d={path} fill="none" stroke="#284555" strokeWidth="0.36" vectorEffect="non-scaling-stroke" />
                <motion.path
                  d={path}
                  fill="none"
                  stroke={to.status === "critical" ? "#FF5D6C" : "#E35336"}
                  strokeWidth="0.5"
                  strokeDasharray="1.4 4.2"
                  vectorEffect="non-scaling-stroke"
                  initial={reducedMotion ? false : { strokeDashoffset: 0 }}
                  animate={reducedMotion ? undefined : { strokeDashoffset: -24 }}
                  transition={{ duration: 7, ease: "linear", repeat: Infinity }}
                  opacity={to.status === "critical" ? 0.72 : 0.52}
                />
              </g>
            );
          })}
        </svg>

        {topologyNodes.map((node) => {
          const Icon = node.icon;
          const active = selectedId === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedId(node.id)}
              onMouseEnter={() => setSelectedId(node.id)}
              aria-pressed={active}
              className="group absolute -translate-x-1/2 -translate-y-1/2 outline-none"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
            >
              <span className={cn("relative grid size-9 place-items-center border bg-[var(--gp-surface-2)] transition group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-cyan-300/70 sm:size-10", active ? "border-cyan-300/70 shadow-[0_0_20px_rgba(34,217,238,0.14)]" : "border-[var(--gp-border-strong)]")}>
                {active && <motion.span layoutId="topology-node" className="absolute -inset-1 border border-cyan-300/20" />}
                <Icon className="size-4" style={{ color: statusColors[node.status] }} />
                <span className="absolute -right-1 -top-1 size-2 border-2 border-[#081620]" style={{ backgroundColor: statusColors[node.status] }} />
              </span>
              <span className={cn("mt-1.5 block whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.08em] transition", active ? "text-[var(--gp-cyan-bright)]" : "text-[var(--gp-text-secondary)]")}>{node.label}</span>
              <span className="mt-0.5 block font-mono text-[8px] text-[#536a7a]">{node.load}</span>
            </button>
          );
        })}

        <div className="absolute bottom-3 left-3 right-3 border border-[#294554] bg-[#07131c]/90 p-3 backdrop-blur-sm sm:left-auto sm:w-[295px]">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-[10px] font-semibold text-[#dbe4ea]">{selected.label}</p><p className="mt-1 text-[8px] text-[#667d8d]">{selected.detail}</p></div>
            <span className="inline-flex items-center gap-1.5 text-[8px] font-bold uppercase" style={{ color: statusColors[selected.status] }}><span className="size-1.5" style={{ backgroundColor: statusColors[selected.status] }} />{selected.status}</span>
          </div>
          <div className="mt-3 grid grid-cols-4 divide-x divide-[#29414f]">
            {[['LOAD', selected.load], ['VOLT', selected.voltage], ['METERS', String(selected.meters)], ['HEALTH', `${selected.health}%`]].map(([label, value]) => <div key={label} className="px-2 first:pl-0 last:pr-0"><p className="text-[7px] tracking-wider text-[#536a7a]">{label}</p><p className="mt-1 font-mono text-[9px] font-semibold text-[#c3d0d8]">{value}</p></div>)}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function GridPulseWave() {
  const pulseData = [
    { time: "10:42:00", frequency: 49.97, voltage: 230.8, load: 2.18 },
    { time: "10:42:15", frequency: 49.99, voltage: 231.2, load: 2.24 },
    { time: "10:42:30", frequency: 50.02, voltage: 230.7, load: 2.31 },
    { time: "10:42:45", frequency: 49.98, voltage: 231.5, load: 2.28 },
    { time: "10:43:00", frequency: 50.01, voltage: 231.1, load: 2.36 },
    { time: "10:43:15", frequency: 49.98, voltage: 230.9, load: 2.41 },
  ];

  return (
    <div className="signal-scan w-full min-w-0 max-w-full overflow-hidden border border-cyan-300/20 bg-[var(--gp-bg-deep)]/70 p-3">
      <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.15em] text-[var(--gp-text-secondary)]"><Activity className="size-3 text-[var(--gp-cyan)]" />Grid pulse</span><span className="font-mono text-[8px] text-[var(--gp-green)]">SIGNAL NOMINAL</span></div>
      <div className="mt-2 h-[72px]" role="img" aria-label="Live grid frequency pulse waveform">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={pulseData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
            <defs><linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E35336" stopOpacity={0.22} /><stop offset="100%" stopColor="#E35336" stopOpacity={0} /></linearGradient></defs>
            <YAxis hide domain={[49.9, 50.1]} />
            <Area type="monotone" dataKey="frequency" stroke="#E35336" fill="url(#pulseFill)" strokeWidth={1.5} dot={false} isAnimationActive />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-3 divide-x divide-[#263e4d] border-t border-[#263e4d] pt-2">
        <div><p className="text-[7px] text-[#587080]">FREQUENCY</p><p className="mt-1 font-mono text-[10px] text-[#e0e7ec]">49.98 <span className="text-[#6d8291]">Hz</span></p></div>
        <div className="pl-3"><p className="text-[7px] text-[#587080]">VOLTAGE</p><p className="mt-1 font-mono text-[10px] text-[#e0e7ec]">231.1 <span className="text-[#6d8291]">V</span></p></div>
        <div className="pl-3"><p className="text-[7px] text-[#587080]">JITTER</p><p className="mt-1 font-mono text-[10px] text-[#43D17D]">±0.04%</p></div>
      </div>
    </div>
  );
}

type TelemetryMetricProps = {
  label: string;
  value: string;
  unit: string;
  detail: string;
  tone: "amber" | "blue" | "green" | "coral";
  values: number[];
  icon: LucideIcon;
};

const metricTones = {
  amber: { text: "text-[#F6B73C]", stroke: "#F6B73C" },
  blue: { text: "text-[var(--gp-secondary)]", stroke: "#F4A460" },
  green: { text: "text-[#43D17D]", stroke: "#43D17D" },
  coral: { text: "text-[#FF5D6C]", stroke: "#FF5D6C" },
};

function TelemetryMetric({ label, value, unit, detail, tone, values, icon: Icon }: TelemetryMetricProps) {
  const points = values.map((entry, index) => `${(index / (values.length - 1)) * 100},${28 - ((entry - Math.min(...values)) / Math.max(Math.max(...values) - Math.min(...values), 1)) * 23}`).join(" ");
  return (
    <div className="relative min-w-[210px] flex-1 border-r border-[#203746] px-4 py-4 last:border-r-0 sm:min-w-0">
      <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.15em] text-[#6e8392]"><Icon className={cn("size-3", metricTones[tone].text)} />{label}</span><span className="size-1.5" style={{ backgroundColor: metricTones[tone].stroke }} /></div>
      <div className="mt-3 flex items-baseline gap-1.5"><span className="metric-value font-mono text-xl font-semibold text-[#e4ebef]">{value}</span><span className="font-mono text-[9px] text-[#728694]">{unit}</span></div>
      <p className={cn("mt-1 text-[9px]", tone === "coral" ? "text-[#FF7A86]" : "text-[#667c8b]")}>{detail}</p>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="mt-3 h-7 w-full" aria-hidden="true"><polyline points={points} fill="none" stroke={metricTones[tone].stroke} strokeWidth="1.2" vectorEffect="non-scaling-stroke" /><line x1="0" x2="100" y1="29" y2="29" stroke="#263e4d" vectorEffect="non-scaling-stroke" /></svg>
    </div>
  );
}

export function TelemetryRail() {
  const metrics: TelemetryMetricProps[] = [
    { label: "Live Demand", value: "2.41", unit: "MW", detail: "+3.8% from previous hour", tone: "amber", values: [18, 22, 21, 26, 24, 31, 29, 34], icon: Zap },
    { label: "Average Voltage", value: "231.4", unit: "V", detail: "Within 225–240 V band", tone: "blue", values: [22, 21, 23, 22, 24, 23, 22, 23], icon: Activity },
    { label: "Grid Frequency", value: "49.98", unit: "Hz", detail: "±0.04% stability window", tone: "green", values: [21, 22, 20, 24, 22, 23, 22, 21], icon: Gauge },
    { label: "Active Meters", value: "1,284", unit: "/ 1,312", detail: "97.9% availability", tone: "green", values: [28, 29, 29, 30, 30, 30, 31, 31], icon: RadioTower },
    { label: "Critical Alerts", value: "2", unit: "OPEN", detail: "Operator action required", tone: "coral", values: [11, 8, 9, 14, 11, 18, 15, 17], icon: AlertTriangle },
  ];
  return <Card className="overflow-x-auto"><div className="flex min-w-[920px]">{metrics.map((metric) => <TelemetryMetric key={metric.label} {...metric} />)}</div></Card>;
}

const healthFactors = [
  { label: "Meter availability", value: 98, weight: "30%", tone: "#43D17D" },
  { label: "Voltage stability", value: 96, weight: "25%", tone: "#F4A460" },
  { label: "Communication", value: 94, weight: "20%", tone: "#F4A460" },
  { label: "Demand stability", value: 92, weight: "15%", tone: "#F6B73C" },
  { label: "Anomaly level", value: 88, weight: "10%", tone: "#F6B73C" },
];

export function GridHealthIndex() {
  return (
    <Card className="overflow-hidden">
      <PanelHeading code="HLT-INDEX" title="Grid Health Index" description="Weighted operational score" />
      <div className="p-5">
        <div className="flex items-end justify-between border-b border-[#263e4d] pb-4"><div><p className="font-mono text-4xl font-semibold tracking-[-0.05em] text-[#e7edf1]">94<span className="text-lg text-[#6f8492]"> / 100</span></p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#43D17D]">Healthy operating range</p></div><ShieldCheck className="size-7 text-[#43D17D]" /></div>
        <div className="mt-4 space-y-4">
          {healthFactors.map((factor) => {
            const filled = Math.round(factor.value / 10);
            return (
              <div key={factor.label}>
                <div className="mb-2 flex items-center justify-between text-[9px]"><span className="text-[#8295a4]">{factor.label}</span><span className="font-mono text-[#bccbd4]">{factor.value}% <span className="text-[#506777]">· {factor.weight}</span></span></div>
                <div className="grid grid-cols-10 gap-1" role="progressbar" aria-label={factor.label} aria-valuenow={factor.value} aria-valuemin={0} aria-valuemax={100}>
                  {Array.from({ length: 10 }).map((_, index) => <span key={index} className="h-1.5" style={{ backgroundColor: index < filled ? factor.tone : "#203746", opacity: index < filled ? 0.9 : 1 }} />)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

export function LiveDemandPanel() {
  const ranges = ["LIVE", "1H", "6H", "24H"] as const;
  const [range, setRange] = useState<(typeof ranges)[number]>("LIVE");
  const demandData = liveEnergyData.map((point, index) => ({
    ...point,
    usage: Math.round(point.usage * ({ LIVE: 1, "1H": 0.985, "6H": 1.03, "24H": 0.96 }[range]) + (range === "LIVE" ? 0 : Math.sin(index * 1.4) * 18)),
  }));
  return (
    <Card className="overflow-hidden">
      <PanelHeading
        code="NRG-LIVE"
        title="Live Energy Consumption"
        description="Campus demand vs engineered baseline"
        action={
          <div className="flex border border-[#294252] bg-[#07131c] p-0.5" role="group" aria-label="Demand chart range">
            {ranges.map((option) => <button key={option} type="button" aria-pressed={range === option} onClick={() => setRange(option)} className={cn("px-2 py-1 font-mono text-[7px] transition", range === option ? "bg-[var(--gp-cyan)] text-[#021015]" : "text-[var(--gp-text-muted)] hover:text-white")}>{option}</button>)}
          </div>
        }
      />
      <div className="grid grid-cols-3 divide-x divide-[#203746] border-b border-[#203746] px-2 py-3 sm:px-5">
        <div><p className="text-[7px] uppercase tracking-[0.14em] text-[#607686]">Current</p><p className="telemetry-number mt-1 text-sm font-semibold text-[var(--gp-cyan)]">2.41 <span className="text-[8px] text-[#718493]">MW</span></p></div>
        <div className="pl-3"><p className="text-[7px] uppercase tracking-[0.14em] text-[#607686]">Peak</p><p className="mt-1 font-mono text-sm font-semibold text-[#e3ebf0]">2.86 <span className="text-[8px] text-[#718493]">MW</span></p></div>
        <div className="pl-3"><p className="text-[7px] uppercase tracking-[0.14em] text-[#607686]">Capacity</p><p className="mt-1 font-mono text-sm font-semibold text-[#43D17D]">68.9<span className="text-[8px] text-[#718493]">%</span></p></div>
      </div>
      <div className="h-[245px] px-1 pb-2 pt-5 sm:px-3" role="img" aria-label="Live demand line chart with expected baseline">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={demandData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <defs><linearGradient id="controlDemand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E35336" stopOpacity={0.24} /><stop offset="100%" stopColor="#E35336" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid vertical={false} className="chart-grid" />
            <XAxis dataKey="time" axisLine={false} tickLine={false} dy={8} interval="preserveStartEnd" />
            <YAxis axisLine={false} tickLine={false} tickFormatter={(value: number) => `${(value / 350).toFixed(1)}`} />
            <Tooltip content={<ChartTooltip suffix=" kW" />} />
            <Area type="monotone" dataKey="usage" name="Demand" stroke="#E35336" fill="url(#controlDemand)" strokeWidth={2} activeDot={{ r: 3, fill: "#E35336", stroke: "#110A08", strokeWidth: 2 }} />
            <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#F4A460" strokeWidth={1} strokeDasharray="4 5" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-5 border-t border-[#203746] px-5 py-2.5 text-[8px] uppercase tracking-wider text-[#687f8e]"><span className="flex items-center gap-1.5"><span className="h-px w-3 bg-[var(--gp-cyan)]" />Actual</span><span className="flex items-center gap-1.5"><span className="h-px w-3 border-t border-dashed border-[#4DA8FF]" />Expected</span></div>
    </Card>
  );
}

export function AnomalyTimeline() {
  const events = [
    { time: "10:42", meter: "GP-LAB-014", title: "Consumption spike detected", detail: "+38% above expected pattern", severity: "critical" as const },
    { time: "10:31", meter: "GP-UTL-021", title: "Communication heartbeat lost", detail: "18 packets missed", severity: "high" as const },
    { time: "09:58", meter: "GP-AUD-012", title: "Voltage stability warning", detail: "246.8 V observed", severity: "medium" as const },
    { time: "09:16", meter: "GP-ENG-009", title: "Sustained high load", detail: "Above 50 kW for 25 min", severity: "medium" as const },
  ];
  return (
    <Card className="overflow-hidden">
      <PanelHeading code="ANO-TIMELINE" title="Anomaly Timeline" description="Detected abnormal telemetry · Last 24 hours" />
      <div className="relative p-5">
        <div className="absolute bottom-7 left-[60px] top-7 w-px bg-[#294252]" />
        <div className="space-y-5">
          {events.map((event, index) => (
            <motion.div key={`${event.time}-${event.meter}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="relative grid grid-cols-[40px_12px_1fr] gap-3">
              <span className="pt-0.5 font-mono text-[9px] text-[#718493]">{event.time}</span>
              <span className={cn("relative z-10 mt-1 size-2 border-2 border-[#0D1B26]", event.severity === "critical" ? "bg-[#FF5D6C]" : event.severity === "high" ? "bg-[#F6B73C]" : "bg-[#4DA8FF]")} />
              <div className="min-w-0"><div className="flex items-center gap-2"><span className="font-mono text-[8px] text-[#4DA8FF]">{event.meter}</span><StatusBadge status={event.severity} /></div><p className="mt-1.5 text-[10px] font-medium text-[#cdd8df]">{event.title}</p><p className="mt-1 text-[9px] text-[#617888]">{event.detail}</p></div>
            </motion.div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function EnergyDistribution() {
  const facilities = [
    { name: "Industrial Zone", value: 34, load: "820 kW", color: "#F6B73C" },
    { name: "Campus Core", value: 27, load: "642 kW", color: "#F4A460" },
    { name: "Residential", value: 21, load: "516 kW", color: "#43D17D" },
    { name: "Utilities", value: 18, load: "432 kW", color: "#9BAAB8" },
  ];
  return (
    <Card className="overflow-hidden">
      <PanelHeading code="NRG-DIST" title="Energy Distribution" description="Where live demand is allocated" />
      <div className="p-5">
        <div className="flex h-12 overflow-hidden border border-[#294252]" aria-label="Facility energy distribution bar">
          {facilities.map((facility) => <motion.div key={facility.name} initial={{ width: 0 }} animate={{ width: `${facility.value}%` }} transition={{ duration: 0.8 }} className="relative h-full border-r border-[#07111A] last:border-0" style={{ backgroundColor: facility.color }}><span className="absolute inset-0 bg-[#07111A]/25" /></motion.div>)}
        </div>
        <div className="mt-4 space-y-3">
          {facilities.map((facility) => <div key={facility.name} className="grid grid-cols-[8px_1fr_auto_auto] items-center gap-3"><span className="size-2" style={{ backgroundColor: facility.color }} /><span className="text-[10px] text-[#8295a4]">{facility.name}</span><span className="font-mono text-[9px] text-[#c2cfd7]">{facility.load}</span><span className="w-7 text-right font-mono text-[9px] text-[#607686]">{facility.value}%</span></div>)}
        </div>
      </div>
    </Card>
  );
}

export function OperationalInsights() {
  const insights = [
    { icon: Gauge, text: "Peak demand is predicted around 18:30.", tone: "text-[#F6B73C]" },
    { icon: Factory, text: "Industrial Zone contributes 34% of live demand.", tone: "text-[#4DA8FF]" },
    { icon: ShieldCheck, text: "Voltage stability improved 2.3% since yesterday.", tone: "text-[#43D17D]" },
    { icon: RadioTower, text: "Three meters have communication quality below 80%.", tone: "text-[#FF7A86]" },
  ];
  return (
    <Card className="overflow-hidden">
      <PanelHeading code="OPS-INSIGHT" title="Operational Insights" description="Interpreted system signals" />
      <div className="divide-y divide-[#203746]">
        {insights.map((insight, index) => { const Icon = insight.icon; return <div key={insight.text} className="flex gap-3 px-5 py-3.5"><span className="font-mono text-[8px] text-[#526979]">0{index + 1}</span><Icon className={cn("mt-0.5 size-3.5 shrink-0", insight.tone)} /><p className="text-[10px] leading-5 text-[#8da0ae]">{insight.text}</p></div>; })}
      </div>
    </Card>
  );
}

export function SystemEventStream() {
  const events = [
    ["14:02:11", "GP-ENG-001 telemetry received", "RX"],
    ["14:02:08", "Industrial demand increased +3.2%", "NRG"],
    ["14:01:54", "GP-STU-008 communication restored", "NET"],
    ["14:01:37", "Anomaly model score updated", "AI"],
    ["14:01:22", "Usage Service batch synchronized", "SVC"],
  ];
  return (
    <Card className="overflow-hidden">
      <PanelHeading code="EVT-LIVE" title="System Event Stream" description="Recent service & telemetry events" />
      <div className="divide-y divide-[#1d3341] font-mono">
        {events.map(([time, event, type], index) => <motion.div key={`${time}-${event}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.06 }} className="grid grid-cols-[50px_30px_1fr] gap-2 px-4 py-3 text-[8px]"><span className="text-[#526979]">{time}</span><span className={cn("font-bold", type === "NRG" ? "text-[#F6B73C]" : type === "AI" ? "text-[#FF7A86]" : "text-[#4DA8FF]")}>{type}</span><span className="truncate text-[#8497a5]">{event}</span></motion.div>)}
      </div>
    </Card>
  );
}

export function RecentAlertPanel() {
  const alerts = [
    { severity: "critical" as const, title: "Research lab demand spike", meter: "GP-LAB-014", value: "82.4 kW", threshold: "60.0 kW" },
    { severity: "high" as const, title: "Chiller meter offline", meter: "GP-UTL-021", value: "18 min", threshold: "5 min" },
    { severity: "medium" as const, title: "Auditorium voltage high", meter: "GP-AUD-012", value: "246.8 V", threshold: "240 V" },
  ];
  return (
    <Card className="overflow-hidden">
      <PanelHeading code="ALT-ACTIVE" title="Recent Alerts" description="Incidents requiring operator review" action={<span className="font-mono text-[8px] text-[#FF7A86]">4 ACTIVE</span>} />
      <div className="divide-y divide-[#203746]">
        {alerts.map((alert) => <div key={alert.meter} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto_auto]"><div className="min-w-0"><div className="flex items-center gap-2"><StatusBadge status={alert.severity} /><span className="font-mono text-[8px] text-[#4DA8FF]">{alert.meter}</span></div><p className="mt-2 truncate text-[10px] font-medium text-[#cdd8df]">{alert.title}</p></div><div><p className="text-[7px] uppercase tracking-wider text-[#536a79]">Observed</p><p className="mt-1 font-mono text-[9px] text-[#FF7A86]">{alert.value}</p></div><div><p className="text-[7px] uppercase tracking-wider text-[#536a79]">Threshold</p><p className="mt-1 font-mono text-[9px] text-[#8295a4]">{alert.threshold}</p></div></div>)}
      </div>
    </Card>
  );
}

export function SystemStatusHero() {
  return (
    <section className="technical-cut signal-scan relative w-full min-w-0 max-w-full overflow-hidden border border-[var(--gp-primary)]/20 bg-[linear-gradient(105deg,rgba(26,16,13,0.98),rgba(11,7,6,0.97))] shadow-[0_20px_70px_rgba(0,0,0,0.16)]">
      <div className="energy-grid absolute inset-0 opacity-60" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gp-cyan)] to-transparent opacity-70" />
      <div className="relative grid w-full min-w-0 max-w-full lg:grid-cols-[1.25fr_1fr]">
        <div className="w-full min-w-0 max-w-full overflow-hidden border-b border-[#263f4e] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.2em] text-[#6c8291]"><CircleDot className="size-3 text-[#43D17D]" />GridPulse control center</div>
          <div className="mt-5 flex min-w-0 flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8193a2]">Grid status</p><div className="mt-1 flex items-center gap-3"><h2 className="text-3xl font-semibold tracking-[-0.045em] text-[#E6EDF3] sm:text-4xl">STABLE</h2><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#43D17D] opacity-25" /><span className="relative size-2.5 rounded-full bg-[#43D17D]" /></span></div><p className="mt-2 max-w-md text-[10px] leading-5 text-[#718493]">All primary feeders are energized. Telemetry quality is nominal across the distributed meter network.</p></div>
            <div className="min-w-[170px] border-l-2 border-[#43D17D] bg-[#43D17D]/[0.04] px-4 py-3"><p className="text-[8px] uppercase tracking-[0.16em] text-[#668070]">System health</p><p className="mt-1 font-mono text-2xl font-semibold text-[#E6EDF3]">98.7<span className="text-sm text-[#43D17D]">%</span></p><p className="mt-1 text-[8px] text-[#688173]">+0.6 since yesterday</p></div>
          </div>
          <div className="measurement-rule mt-6 h-2 opacity-50" />
          <div className="mt-4 grid grid-cols-2 gap-px border border-[#284453] bg-[#284453] sm:grid-cols-4">
            {[
              ["LIVE DEMAND", "2.41", "MW", "#E35336"],
              ["PEAK CAPACITY", "3.50", "MW", "#E6EDF3"],
              ["ACTIVE METERS", "1,284", "/ 1,312", "#43D17D"],
              ["OPEN ALERTS", "4", "2 critical", "#FF5D6C"],
            ].map(([label, value, unit, color]) => <div key={label} className="bg-[#0A1924]/95 px-3 py-3"><p className="text-[7px] tracking-[0.14em] text-[#5d7484]">{label}</p><p className="mt-1.5 font-mono text-sm font-semibold" style={{ color }}>{value} <span className="text-[8px] font-normal text-[#687f8e]">{unit}</span></p></div>)}
          </div>
        </div>
        <div className="min-w-0 p-5 sm:p-6"><GridPulseWave /></div>
      </div>
    </section>
  );
}
