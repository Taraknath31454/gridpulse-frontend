"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  Cable,
  CheckCircle2,
  CircleGauge,
  Factory,
  House,
  Layers3,
  MapPinned,
  Radio,
  RotateCcw,
  Server,
  ShieldCheck,
  Store,
  Waves,
  Zap,
  type LucideIcon,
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
import { ChartTooltip } from "@/components/ui";
import { cn } from "@/lib/utils";

type ZoneId = "north" | "central" | "industrial" | "residential" | "commercial";

type GridZone = {
  id: ZoneId;
  label: string;
  code: string;
  x: number;
  y: number;
  load: number;
  capacity: number;
  meters: number;
  online: number;
  health: number;
  alerts: number;
  voltage: number;
  powerFactor: number;
  icon: LucideIcon;
  feeders: ReadonlyArray<{ name: string; load: number; state: "Normal" | "Watch" }>;
};

const zones: readonly GridZone[] = [
  {
    id: "north",
    label: "North Zone",
    code: "NTH-01",
    x: 48,
    y: 13,
    load: 183.4,
    capacity: 250,
    meters: 28,
    online: 28,
    health: 99.4,
    alerts: 0,
    voltage: 11.04,
    powerFactor: 0.97,
    icon: ArrowDownToLine,
    feeders: [
      { name: "N-FDR-01", load: 72.8, state: "Normal" },
      { name: "N-FDR-02", load: 64.2, state: "Normal" },
      { name: "N-FDR-03", load: 46.4, state: "Normal" },
    ],
  },
  {
    id: "central",
    label: "Central Hub",
    code: "CTR-HUB",
    x: 49,
    y: 44,
    load: 248.7,
    capacity: 320,
    meters: 22,
    online: 22,
    health: 98.8,
    alerts: 1,
    voltage: 11.01,
    powerFactor: 0.96,
    icon: Layers3,
    feeders: [
      { name: "C-BUS-01", load: 101.5, state: "Normal" },
      { name: "C-BUS-02", load: 83.6, state: "Normal" },
      { name: "C-BUS-03", load: 63.6, state: "Watch" },
    ],
  },
  {
    id: "industrial",
    label: "Industrial",
    code: "IND-04",
    x: 82,
    y: 58,
    load: 312.6,
    capacity: 380,
    meters: 31,
    online: 30,
    health: 94.7,
    alerts: 2,
    voltage: 10.92,
    powerFactor: 0.91,
    icon: Factory,
    feeders: [
      { name: "I-FDR-07", load: 126.4, state: "Watch" },
      { name: "I-FDR-08", load: 103.7, state: "Normal" },
      { name: "I-FDR-09", load: 82.5, state: "Normal" },
    ],
  },
  {
    id: "residential",
    label: "Residential",
    code: "RES-02",
    x: 26,
    y: 78,
    load: 96.8,
    capacity: 160,
    meters: 34,
    online: 33,
    health: 97.9,
    alerts: 1,
    voltage: 11.06,
    powerFactor: 0.98,
    icon: House,
    feeders: [
      { name: "R-FDR-03", load: 38.1, state: "Normal" },
      { name: "R-FDR-04", load: 32.4, state: "Normal" },
      { name: "R-FDR-05", load: 26.3, state: "Watch" },
    ],
  },
  {
    id: "commercial",
    label: "Commercial",
    code: "COM-03",
    x: 68,
    y: 82,
    load: 146.9,
    capacity: 220,
    meters: 19,
    online: 19,
    health: 99.1,
    alerts: 0,
    voltage: 11.02,
    powerFactor: 0.95,
    icon: Store,
    feeders: [
      { name: "M-FDR-04", load: 58.6, state: "Normal" },
      { name: "M-FDR-05", load: 49.1, state: "Normal" },
      { name: "M-FDR-06", load: 39.2, state: "Normal" },
    ],
  },
] as const;

const flowPaths = [
  "M 485 72 C 486 125, 489 176, 490 225",
  "M 475 235 C 395 275, 322 343, 270 424",
  "M 510 236 C 620 264, 740 286, 815 322",
  "M 500 247 C 535 325, 610 397, 678 455",
  "M 278 438 C 405 475, 556 482, 668 462",
] as const;

const pulseData = Array.from({ length: 48 }, (_, index) => {
  const base = 49.96 + Math.sin(index / 2.8) * 0.024;
  const harmonic = Math.sin(index * 1.45) * 0.008;
  return {
    time: `${String(10 + Math.floor(index / 12)).padStart(2, "0")}:${String((index % 12) * 5).padStart(2, "0")}`,
    frequency: Number((base + harmonic).toFixed(3)),
  };
});

function Panel({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "rounded-2xl border border-[#3C241C]/70 bg-[linear-gradient(145deg,rgba(33,20,15,0.95),rgba(18,11,9,0.97))] shadow-[inset_0_1px_0_rgba(255,245,220,0.025),0_18px_55px_rgba(0,0,0,0.16)]",
        className,
      )}
    >
      {children}
    </motion.section>
  );
}

function TinyMetric({ label, value, icon: Icon, tone = "blue" }: { label: string; value: string; icon: LucideIcon; tone?: "blue" | "amber" | "green" | "coral" }) {
  const tones = {
    blue: "border-[#4DA8FF]/20 bg-[#4DA8FF]/[0.07] text-[#6DB8FF]",
    amber: "border-[#F6B73C]/20 bg-[#F6B73C]/[0.07] text-[#F6B73C]",
    green: "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300",
    coral: "border-[#FF6B5F]/20 bg-[#FF6B5F]/[0.07] text-[#FF8A81]",
  };
  return (
    <div className="rounded-xl border border-[#233848]/70 bg-[#07111A]/55 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">{label}</p>
        <span className={cn("grid size-7 place-items-center rounded-lg border", tones[tone])}><Icon className="size-3.5" /></span>
      </div>
      <p className="mt-3 font-mono text-lg font-semibold tracking-[-0.03em] text-slate-100">{value}</p>
    </div>
  );
}

export default function GridMonitorPage() {
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<ZoneId>("central");
  const [showMeters, setShowMeters] = useState(false);
  const selected = zones.find((zone) => zone.id === selectedId) ?? zones[1];
  const totalLoad = useMemo(() => zones.reduce((sum, zone) => sum + zone.load, 0), []);
  const meterAvailability = useMemo(
    () => (zones.reduce((sum, zone) => sum + zone.online, 0) / zones.reduce((sum, zone) => sum + zone.meters, 0)) * 100,
    [],
  );
  const utilization = (selected.load / selected.capacity) * 100;

  return (
    <div className="workspace-stage workspace-grid-monitor space-y-5 text-slate-100 sm:space-y-6">
      <header className="workspace-route-header flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--gp-cyan)]">
            <span className="size-1.5 rounded-full bg-[var(--gp-cyan)] shadow-[0_0_12px_rgba(34,217,238,0.8)]" />
            Live network operations
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">Grid Monitor</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Follow energy flow from the central bus to every operating zone, with live loading, health, and feeder exceptions in one control view.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] px-3 text-[10px] font-bold uppercase tracking-[0.13em] text-emerald-300">
            <span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-50" /><span className="relative size-1.5 rounded-full bg-emerald-400" /></span>
            Network synchronized
          </span>
          <button type="button" onClick={() => setSelectedId("central")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#2A4050] bg-[#102330] px-3 text-xs font-semibold text-slate-300 outline-none transition hover:border-[#4DA8FF]/40 hover:text-white focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/60">
            <RotateCcw className="size-3.5" /> Center topology
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <TinyMetric label="Network demand" value={`${totalLoad.toFixed(1)} kW`} icon={Zap} tone="amber" />
        <TinyMetric label="Grid frequency" value="49.982 Hz" icon={Waves} tone="blue" />
        <TinyMetric label="Meter availability" value={`${meterAvailability.toFixed(1)}%`} icon={Radio} tone="green" />
        <TinyMetric label="Transmission loss" value="2.18%" icon={Cable} tone="green" />
      </div>

      <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel className="workspace-primary min-w-0 overflow-hidden" delay={0.04}>
          <div className="flex flex-col gap-4 border-b border-[#233848]/70 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2"><MapPinned className="size-4 text-[#4DA8FF]" /><h3 className="text-sm font-semibold text-white">Live distribution topology</h3></div>
              <p className="mt-1.5 text-[10px] text-slate-500">Select a zone node to inspect downstream telemetry</p>
            </div>
            <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#233848]/80 bg-[#07111A]/60 p-1" role="group" aria-label="Grid zones">
              {zones.map((zone) => (
                <button key={zone.id} type="button" aria-pressed={selectedId === zone.id} onClick={() => setSelectedId(zone.id)} className={cn("min-w-max rounded-lg px-3 py-2 text-[10px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--gp-cyan)]/70", selectedId === zone.id ? "bg-[var(--gp-cyan)] text-[#07111A]" : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-200")}>{zone.label.replace(" Zone", "")}</button>
              ))}
            </div>
          </div>

          <div className="relative min-h-[510px] overflow-hidden bg-[#07111A] sm:min-h-[570px]">
            <div aria-hidden="true" className="absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(77,168,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(77,168,255,0.04)_1px,transparent_1px)] [background-size:40px_40px]" />
            <div aria-hidden="true" className="absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4DA8FF]/[0.035] blur-[90px]" />
            <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 1000 560" preserveAspectRatio="none">
              {flowPaths.map((path, index) => (
                <g key={path}>
                  <path d={path} fill="none" stroke="rgba(55,91,116,0.45)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                  <motion.path d={path} fill="none" stroke={index === 2 ? "#F4A460" : "#E35336"} strokeLinecap="round" strokeWidth="2" strokeDasharray="2 13" vectorEffect="non-scaling-stroke" initial={{ strokeDashoffset: 28 }} animate={reducedMotion ? { strokeDashoffset: 0 } : { strokeDashoffset: -90 }} transition={{ duration: 4.4 + index * 0.35, ease: "linear", repeat: reducedMotion ? 0 : Infinity }} opacity={0.75} />
                </g>
              ))}
            </svg>

            <div className="absolute left-4 top-4 rounded-lg border border-[#2B4355] bg-[#0D1B26]/90 px-3 py-2 backdrop-blur sm:left-5 sm:top-5">
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-slate-600">Upstream source</p>
              <p className="mt-1 font-mono text-[10px] text-slate-300">132/11 kV · BUS A</p>
            </div>

            {zones.map((zone) => {
              const Icon = zone.icon;
              const active = selectedId === zone.id;
              const warning = zone.alerts > 0;
              return (
                <motion.button
                  key={zone.id}
                  type="button"
                  aria-label={`Select ${zone.label}: ${zone.load} kilowatts, ${zone.health}% healthy`}
                  aria-pressed={active}
                  onClick={() => setSelectedId(zone.id)}
                  style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                  className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8FF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#07111A]"
                  whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {active && <motion.span layoutId="topology-active" className="absolute -inset-3 rounded-[22px] border border-[var(--gp-cyan)]/35 bg-[var(--gp-cyan)]/[0.04] shadow-[0_0_42px_rgba(34,217,238,0.15)]" transition={{ duration: reducedMotion ? 0 : 0.28 }} />}
                  <span className={cn("relative block min-w-[112px] rounded-xl border p-3 text-left shadow-2xl transition sm:min-w-[138px]", active ? "border-[var(--gp-cyan)]/60 bg-[#172A35]" : warning ? "border-[#FF6B5F]/30 bg-[#0D1B26]/95 hover:border-[#FF6B5F]/50" : "border-[#294151] bg-[#0D1B26]/95 hover:border-[#4DA8FF]/45")}>
                    <span className="flex items-start justify-between gap-3">
                      <span className={cn("grid size-8 place-items-center rounded-lg border", active ? "border-[var(--gp-cyan)]/30 bg-[var(--gp-cyan)]/10 text-[var(--gp-cyan)]" : "border-[#4DA8FF]/20 bg-[#4DA8FF]/[0.08] text-[#6DB8FF]")}><Icon className="size-4" /></span>
                      <span className={cn("mt-1 size-2 rounded-full", warning ? "bg-[#FF6B5F] shadow-[0_0_10px_#FF6B5F]" : "bg-emerald-400 shadow-[0_0_10px_#34d399]")} />
                    </span>
                    <span className="mt-2.5 block text-[11px] font-semibold text-slate-100">{zone.label}</span>
                    <span className="mt-1 flex items-center justify-between gap-2 font-mono text-[9px] text-slate-500"><span>{zone.code}</span><strong className={active ? "text-[var(--gp-cyan)]" : "text-[#6DB8FF]"}>{zone.load} kW</strong></span>
                  </span>
                </motion.button>
              );
            })}

            <div className="absolute bottom-4 left-4 flex flex-wrap gap-3 rounded-lg border border-[#233848] bg-[#0D1B26]/90 px-3 py-2 text-[9px] text-slate-500 backdrop-blur sm:bottom-5 sm:left-5">
              <span className="flex items-center gap-1.5"><i className="size-1.5 rounded-full bg-emerald-400" /> Healthy</span>
              <span className="flex items-center gap-1.5"><i className="size-1.5 rounded-full bg-[#FF6B5F]" /> Exception</span>
              <span className="flex items-center gap-1.5"><i className="h-px w-4 bg-[#4DA8FF]" /> Live flow</span>
            </div>
          </div>
        </Panel>

        <Panel className="workspace-inspector overflow-hidden" delay={0.08}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.id} initial={reducedMotion ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={reducedMotion ? undefined : { opacity: 0, x: -8 }} transition={{ duration: reducedMotion ? 0 : 0.22 }}>
              <div className="border-b border-[#233848]/70 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#F6B73C]">Selected zone</p><h3 className="mt-2 text-lg font-semibold text-white">{selected.label}</h3><p className="mt-1 font-mono text-[10px] text-slate-500">{selected.code} · SCADA synchronized</p></div>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em]", selected.alerts > 0 ? "border-[#FF6B5F]/25 bg-[#FF6B5F]/[0.08] text-[#FF8A81]" : "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300")}><span className="size-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" />{selected.alerts > 0 ? "Attention" : "Healthy"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-px bg-[#233848]/70">
                {[
                  ["Live load", `${selected.load} kW`, "text-[#F6B73C]"],
                  ["Available", `${selected.online}/${selected.meters}`, "text-emerald-300"],
                  ["Health score", `${selected.health}%`, "text-[#6DB8FF]"],
                  ["Open alerts", String(selected.alerts), selected.alerts > 0 ? "text-[#FF8A81]" : "text-emerald-300"],
                ].map(([label, value, tone]) => <div key={label} className="bg-[#0D1B26] p-4"><p className="text-[9px] uppercase tracking-[0.14em] text-slate-600">{label}</p><p className={cn("mt-2 font-mono text-base font-semibold", tone)}>{value}</p></div>)}
              </div>

              <div className="space-y-5 p-5">
                <div>
                  <div className="mb-2 flex items-end justify-between"><div><p className="text-[10px] font-semibold text-slate-300">Capacity utilization</p><p className="mt-1 text-[9px] text-slate-600">{selected.capacity} kW engineered limit</p></div><span className={cn("font-mono text-sm font-semibold", utilization > 80 ? "text-[#FF8A81]" : "text-[#F6B73C]")}>{utilization.toFixed(1)}%</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#07111A]"><motion.div initial={{ width: 0 }} animate={{ width: `${utilization}%` }} transition={{ duration: reducedMotion ? 0 : 0.7 }} className={cn("h-full rounded-full", utilization > 80 ? "bg-[#FF6B5F]" : "bg-[#F6B73C]")} /></div>
                </div>

                <dl className="divide-y divide-[#233848]/60 border-y border-[#233848]/60">
                  {[["Bus voltage", `${selected.voltage.toFixed(2)} kV`], ["Power factor", selected.powerFactor.toFixed(2)], ["Last packet", "Just now"], ["Control mode", "Automatic"]].map(([label, value]) => <div key={label} className="flex items-center justify-between py-3 text-xs"><dt className="text-slate-500">{label}</dt><dd className="font-mono font-medium text-slate-200">{value}</dd></div>)}
                </dl>

                <div>
                  <div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">Feeder loading</p><span className="text-[9px] text-slate-600">3 circuits</span></div>
                  <div className="space-y-2">
                    {selected.feeders.map((feeder) => <div key={feeder.name} className="flex items-center justify-between rounded-lg border border-[#233848]/60 bg-[#07111A]/45 px-3 py-2.5"><div><p className="font-mono text-[10px] text-slate-300">{feeder.name}</p><p className={cn("mt-1 text-[8px] font-bold uppercase tracking-wider", feeder.state === "Normal" ? "text-emerald-400" : "text-[#F6B73C]")}>{feeder.state}</p></div><span className="font-mono text-[11px] font-semibold text-slate-200">{feeder.load} kW</span></div>)}
                  </div>
                </div>

                <button type="button" aria-expanded={showMeters} onClick={() => setShowMeters((value) => !value)} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#F6B73C]/30 bg-[#F6B73C]/10 text-xs font-semibold text-[#F6C767] outline-none transition hover:bg-[#F6B73C]/15 focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70"><Server className="size-3.5" /> {showMeters ? "Hide meter sample" : "Inspect connected meters"}</button>

                <AnimatePresence initial={false}>
                  {showMeters && <motion.div initial={reducedMotion ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reducedMotion ? undefined : { height: 0, opacity: 0 }} className="overflow-hidden"><div className="space-y-1.5 border-t border-[#233848]/60 pt-4">{Array.from({ length: 3 }, (_, index) => <div key={index} className="flex items-center justify-between py-1.5 text-[10px]"><span className="font-mono text-slate-500">GP-{selected.code.slice(0, 3)}-{String(index + 7).padStart(3, "0")}</span><span className="flex items-center gap-1.5 text-emerald-300"><CheckCircle2 className="size-3" /> Online</span></div>)}</div></motion.div>}
                </AnimatePresence>
              </div>
            </motion.div>
          </AnimatePresence>
        </Panel>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.55fr)]">
        <Panel className="min-w-0 overflow-hidden p-4 sm:p-5" delay={0.12}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div><div className="flex items-center gap-2"><Activity className="size-4 text-[#4DA8FF]" /><h3 className="text-sm font-semibold text-white">Grid pulse waveform</h3></div><p className="mt-1.5 text-[10px] text-slate-500">Five-minute system frequency · nominal reference 50.000 Hz</p></div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#4DA8FF]/20 bg-[#4DA8FF]/[0.07] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] text-[#6DB8FF]"><Radio className="size-3" /> 5 sec refresh</span>
          </div>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pulseData} margin={{ top: 12, right: 8, bottom: 0, left: 2 }} accessibilityLayer>
                <defs><linearGradient id="pulse-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E35336" stopOpacity={0.22} /><stop offset="100%" stopColor="#E35336" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="rgba(77,168,255,0.07)" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} minTickGap={45} dy={10} />
                <YAxis axisLine={false} tickLine={false} domain={[49.9, 50.06]} width={50} tickFormatter={(value: number) => value.toFixed(2)} />
                <Tooltip content={<ChartTooltip suffix=" Hz" />} />
                <ReferenceLine y={50} stroke="#F6B73C" strokeDasharray="4 6" strokeOpacity={0.55} />
                <Area type="monotone" dataKey="frequency" name="Frequency" stroke="#E35336" strokeWidth={2} fill="url(#pulse-blue)" dot={false} activeDot={{ r: 4, fill: "#F4A460", stroke: "#110A08", strokeWidth: 3 }} animationDuration={reducedMotion ? 0 : 800} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5" delay={0.16}>
          <div className="flex items-center gap-2"><CircleGauge className="size-4 text-[#F6B73C]" /><h3 className="text-sm font-semibold text-white">Transmission quality</h3></div>
          <p className="mt-1.5 text-[10px] text-slate-500">Live substation and feeder performance</p>
          <div className="mt-5 space-y-4">
            {[
              { label: "Voltage regulation", value: "99.2%", progress: 99.2, color: "bg-emerald-400" },
              { label: "Phase balance", value: "98.6%", progress: 98.6, color: "bg-[#4DA8FF]" },
              { label: "Power quality", value: "96.8%", progress: 96.8, color: "bg-[#F6B73C]" },
              { label: "Protection readiness", value: "100%", progress: 100, color: "bg-emerald-400" },
            ].map((metric) => <div key={metric.label}><div className="mb-2 flex items-center justify-between text-[10px]"><span className="text-slate-500">{metric.label}</span><span className="font-mono font-semibold text-slate-200">{metric.value}</span></div><div className="h-1 overflow-hidden rounded-full bg-[#07111A]"><motion.div initial={{ width: 0 }} animate={{ width: `${metric.progress}%` }} transition={{ duration: reducedMotion ? 0 : 0.75 }} className={cn("h-full rounded-full", metric.color)} /></div></div>)}
          </div>
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.055] p-3.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-300" /><div><p className="text-xs font-semibold text-emerald-100">Protection envelope stable</p><p className="mt-1 text-[10px] leading-5 text-slate-500">All relay and breaker telemetry is within the configured operating band.</p></div></div>
          {selected.alerts > 0 && <div className="mt-2 flex items-start gap-3 rounded-xl border border-[#FF6B5F]/15 bg-[#FF6B5F]/[0.055] p-3.5"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#FF8A81]" /><div><p className="text-xs font-semibold text-[#FFD0CC]">{selected.alerts} zone exception{selected.alerts > 1 ? "s" : ""}</p><p className="mt-1 text-[10px] leading-5 text-slate-500">Operator review is recommended for {selected.label.toLowerCase()}.</p></div></div>}
        </Panel>
      </div>
    </div>
  );
}
