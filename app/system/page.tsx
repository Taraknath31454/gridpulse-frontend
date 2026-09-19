"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  Braces,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Clock3,
  CloudCog,
  Code2,
  Database,
  FileJson2,
  Gauge,
  GitBranch,
  KeyRound,
  LoaderCircle,
  Network,
  Play,
  Radio,
  RefreshCw,
  Route,
  Server,
  ShieldCheck,
  TriangleAlert,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ServiceId = "gateway" | "meter" | "usage" | "alert" | "auth";
type ServiceStatus = "Operational" | "Degraded";

type ServiceHealth = {
  id: ServiceId;
  name: string;
  displayName: string;
  role: string;
  status: ServiceStatus;
  latency: number;
  errorRate: number;
  throughput: number;
  instances: string;
  version: string;
  readiness: number;
  icon: LucideIcon;
  accent: "amber" | "blue" | "green" | "coral";
  endpoints: ReadonlyArray<{ method: "GET" | "POST" | "PATCH"; path: string; p95: number; state: "Ready" | "Watch" }>;
};

const initialServices: readonly ServiceHealth[] = [
  {
    id: "gateway",
    name: "api-gateway",
    displayName: "API Gateway",
    role: "Routing, policy enforcement & composition",
    status: "Operational",
    latency: 18,
    errorRate: 0.08,
    throughput: 1264,
    instances: "2 / 2",
    version: "v1.8.2",
    readiness: 100,
    icon: Network,
    accent: "amber",
    endpoints: [
      { method: "GET", path: "/api/v1/grid/summary", p95: 24, state: "Ready" },
      { method: "GET", path: "/api/v1/meters", p95: 31, state: "Ready" },
      { method: "POST", path: "/api/v1/alerts/:id/ack", p95: 38, state: "Ready" },
    ],
  },
  {
    id: "meter",
    name: "meter-service",
    displayName: "Meter Service",
    role: "Device registry & telemetry state",
    status: "Operational",
    latency: 22,
    errorRate: 0.11,
    throughput: 742,
    instances: "3 / 3",
    version: "v2.4.0",
    readiness: 100,
    icon: Gauge,
    accent: "blue",
    endpoints: [
      { method: "GET", path: "/meters", p95: 28, state: "Ready" },
      { method: "GET", path: "/meters/:id", p95: 21, state: "Ready" },
      { method: "PATCH", path: "/meters/:id/status", p95: 34, state: "Ready" },
    ],
  },
  {
    id: "usage",
    name: "usage-service",
    displayName: "Usage Service",
    role: "Aggregation, cost & demand profiles",
    status: "Operational",
    latency: 34,
    errorRate: 0.16,
    throughput: 486,
    instances: "2 / 2",
    version: "v2.1.7",
    readiness: 98,
    icon: Activity,
    accent: "green",
    endpoints: [
      { method: "GET", path: "/usage/live", p95: 36, state: "Ready" },
      { method: "GET", path: "/usage/summary", p95: 48, state: "Ready" },
      { method: "GET", path: "/usage/forecast", p95: 63, state: "Watch" },
    ],
  },
  {
    id: "alert",
    name: "alert-service",
    displayName: "Alert Service",
    role: "Detection, incident state & notification",
    status: "Degraded",
    latency: 86,
    errorRate: 1.42,
    throughput: 118,
    instances: "1 / 2",
    version: "v1.9.3",
    readiness: 76,
    icon: TriangleAlert,
    accent: "coral",
    endpoints: [
      { method: "GET", path: "/alerts", p95: 74, state: "Watch" },
      { method: "POST", path: "/alerts/evaluate", p95: 112, state: "Watch" },
      { method: "PATCH", path: "/alerts/:id", p95: 69, state: "Ready" },
    ],
  },
  {
    id: "auth",
    name: "auth-service",
    displayName: "Auth Service",
    role: "Identity, roles & token validation",
    status: "Operational",
    latency: 12,
    errorRate: 0.04,
    throughput: 215,
    instances: "2 / 2",
    version: "v1.6.5",
    readiness: 100,
    icon: KeyRound,
    accent: "blue",
    endpoints: [
      { method: "POST", path: "/auth/token", p95: 18, state: "Ready" },
      { method: "GET", path: "/auth/session", p95: 14, state: "Ready" },
      { method: "POST", path: "/auth/refresh", p95: 21, state: "Ready" },
    ],
  },
] as const;

const eventStream = [
  { time: "11:46:28.412", topic: "meter.reading.ingested", source: "meter-service", detail: "GP-IND-017 · 146.8 kW", tone: "blue" },
  { time: "11:46:27.908", topic: "anomaly.detected", source: "alert-service", detail: "ANM-2841 · score 0.96", tone: "coral" },
  { time: "11:46:26.174", topic: "usage.aggregate.updated", source: "usage-service", detail: "Industrial · 5m window", tone: "green" },
  { time: "11:46:23.801", topic: "meter.heartbeat", source: "meter-service", detail: "124 / 126 available", tone: "blue" },
  { time: "11:46:20.337", topic: "policy.evaluation.completed", source: "alert-service", detail: "6 policies · 14 ms", tone: "amber" },
] as const;

const contractRows = [
  { consumer: "Grid overview", provider: "API Gateway", contract: "GridSummaryResponse", version: "v1.3", readiness: "Ready" },
  { consumer: "Smart meters", provider: "Meter Service", contract: "MeterTelemetry", version: "v2.4", readiness: "Ready" },
  { consumer: "Energy usage", provider: "Usage Service", contract: "UsageAggregate", version: "v2.1", readiness: "Ready" },
  { consumer: "Anomaly center", provider: "Alert Service", contract: "AnomalyIncident", version: "v1.9", readiness: "Review" },
] as const;

const accentStyles: Record<ServiceHealth["accent"], { icon: string; edge: string; text: string }> = {
  amber: { icon: "border-[#F6B73C]/25 bg-[#F6B73C]/10 text-[#F6C767]", edge: "border-[#F6B73C]/40", text: "text-[#F6C767]" },
  blue: { icon: "border-[#E35336]/25 bg-[#E35336]/10 text-[#F4A460]", edge: "border-[#E35336]/35", text: "text-[#F4A460]" },
  green: { icon: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300", edge: "border-emerald-400/30", text: "text-emerald-300" },
  coral: { icon: "border-[#FF6B5F]/25 bg-[#FF6B5F]/10 text-[#FF928A]", edge: "border-[#FF6B5F]/40", text: "text-[#FF928A]" },
};

function Panel({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  return <motion.section initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.42, delay, ease: [0.22, 1, 0.36, 1] }} className={cn("rounded-2xl border border-[#3C241C]/70 bg-[linear-gradient(145deg,rgba(33,20,15,0.95),rgba(18,11,9,0.98))] shadow-[inset_0_1px_0_rgba(255,245,220,0.025)]", className)}>{children}</motion.section>;
}

function StatusPill({ status }: { status: ServiceStatus }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[8px] font-bold uppercase tracking-[0.12em]", status === "Operational" ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300" : "border-[#FF6B5F]/25 bg-[#FF6B5F]/[0.08] text-[#FF928A]")}><span className="size-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" />{status}</span>;
}

function ServiceNode({ service, active, onSelect }: { service: ServiceHealth; active: boolean; onSelect: () => void }) {
  const reducedMotion = useReducedMotion();
  const Icon = service.icon;
  const colors = accentStyles[service.accent];
  return (
    <motion.button type="button" onClick={onSelect} aria-pressed={active} whileHover={reducedMotion ? undefined : { y: -2 }} whileTap={reducedMotion ? undefined : { scale: 0.985 }} className={cn("group relative min-w-0 rounded-xl border bg-[#0D1B26] p-3.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70", active ? `${colors.edge} shadow-[0_12px_35px_rgba(0,0,0,0.24)]` : "border-[#2A4050]/75 hover:border-[#3D586B]")}>
      {active && <motion.span layoutId="service-active" className="absolute inset-x-3 top-0 h-px bg-current shadow-[0_0_12px_currentColor]" transition={{ duration: 0.25 }} />}
      <div className="flex items-start justify-between gap-2"><span className={cn("grid size-8 place-items-center rounded-lg border", colors.icon)}><Icon className="size-4" /></span><StatusPill status={service.status} /></div>
      <p className="mt-3 truncate text-xs font-semibold text-white">{service.displayName}</p>
      <p className="mt-1 truncate font-mono text-[8px] text-slate-600">{service.name}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#233848]/60 pt-3"><span><span className="block text-[7px] uppercase tracking-wider text-slate-700">Latency</span><strong className="mt-1 block font-mono text-[10px] text-slate-300">{service.latency} ms</strong></span><span><span className="block text-[7px] uppercase tracking-wider text-slate-700">Error rate</span><strong className={cn("mt-1 block font-mono text-[10px]", service.errorRate > 1 ? "text-[#FF928A]" : "text-emerald-300")}>{service.errorRate.toFixed(2)}%</strong></span></div>
    </motion.button>
  );
}

export default function SystemPage() {
  const reducedMotion = useReducedMotion();
  const [services, setServices] = useState<ServiceHealth[]>(() => initialServices.map((service) => ({ ...service })));
  const [selectedId, setSelectedId] = useState<ServiceId>("gateway");
  const [diagnostic, setDiagnostic] = useState<"idle" | "running" | "passed">("idle");
  const [retrying, setRetrying] = useState<ServiceId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = services.find((service) => service.id === selectedId) ?? services[0];
  const operational = services.filter((service) => service.status === "Operational").length;
  const aggregateThroughput = useMemo(() => services.reduce((sum, service) => sum + service.throughput, 0), [services]);
  const p95Latency = Math.max(...services.map((service) => service.latency));

  useEffect(() => {
    if (diagnostic !== "running") return;
    const timer = window.setTimeout(() => {
      setDiagnostic("passed");
      setFeedback("Diagnostics complete · mock contracts validated, one degraded replica detected");
      window.setTimeout(() => setFeedback(null), 3000);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [diagnostic]);

  useEffect(() => {
    if (!retrying) return;
    const target = retrying;
    const timer = window.setTimeout(() => {
      setServices((current) => current.map((service) => service.id === target ? { ...service, status: "Operational", instances: "2 / 2", latency: 39, errorRate: 0.18, readiness: 98 } : service));
      setRetrying(null);
      setFeedback(`${target}-service retry succeeded · mock replica is healthy`);
      window.setTimeout(() => setFeedback(null), 3000);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [retrying]);

  return (
    <div className="workspace-stage workspace-system space-y-5 text-slate-100 sm:space-y-6">
      <header className="workspace-route-header flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#4DA8FF]"><span className="size-1.5 rounded-full bg-[#4DA8FF] shadow-[0_0_12px_rgba(77,168,255,0.8)]" />SOA control plane</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">System architecture & health</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Service readiness, API contracts, and event flow across the GridPulse application boundary.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#F6B73C]/20 bg-[#F6B73C]/[0.07] px-3 py-2 text-[9px] font-bold uppercase tracking-[0.13em] text-[#F6C767]"><Code2 className="size-3.5" />Frontend demo · simulated telemetry</span>
          <button type="button" disabled={diagnostic === "running"} onClick={() => setDiagnostic("running")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#4DA8FF]/30 bg-[#4DA8FF]/10 px-3 text-[10px] font-semibold text-[#79BFFF] outline-none transition hover:bg-[#4DA8FF]/15 focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70 disabled:pointer-events-none disabled:opacity-55">{diagnostic === "running" ? <LoaderCircle className="size-3.5 animate-spin" /> : diagnostic === "passed" ? <CheckCircle2 className="size-3.5" /> : <Play className="size-3.5" />}{diagnostic === "running" ? "Running mock diagnostics" : diagnostic === "passed" ? "Mock diagnostics passed" : "Run mock diagnostics"}</button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "Services healthy", value: `${operational}/${services.length}`, helper: operational === services.length ? "all service replicas available" : `${services.length - operational} service needs attention`, icon: Server, tone: operational === services.length ? "green" : "coral" },
          { label: "Aggregate throughput", value: aggregateThroughput.toLocaleString("en-US"), helper: "requests per minute", icon: Activity, tone: "blue" },
          { label: "Highest latency", value: `${p95Latency} ms`, helper: "p95 · alert evaluation", icon: Clock3, tone: p95Latency > 70 ? "coral" : "green" },
          { label: "Contract coverage", value: "97%", helper: "validated consumer schemas", icon: Braces, tone: "amber" },
        ].map((metric, index) => {
          const Icon = metric.icon;
          const tone = metric.tone === "green" ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300" : metric.tone === "coral" ? "border-[#FF6B5F]/20 bg-[#FF6B5F]/[0.08] text-[#FF928A]" : metric.tone === "amber" ? "border-[#F6B73C]/20 bg-[#F6B73C]/[0.08] text-[#F6C767]" : "border-[#4DA8FF]/20 bg-[#4DA8FF]/[0.08] text-[#79BFFF]";
          return <Panel key={metric.label} delay={index * 0.035} className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">{metric.label}</p><p className="mt-3 font-mono text-2xl font-semibold tracking-[-0.04em] text-white">{metric.value}</p></div><span className={cn("grid size-9 place-items-center rounded-xl border", tone)}><Icon className="size-4" /></span></div><p className="mt-2 text-[10px] text-slate-600">{metric.helper}</p></Panel>;
        })}
      </div>

      <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel className="workspace-primary min-w-0 overflow-hidden" delay={0.06}>
          <div className="flex flex-col gap-3 border-b border-[#233848]/70 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"><div><div className="flex items-center gap-2"><GitBranch className="size-4 text-[#F6B73C]" /><h3 className="text-sm font-semibold text-white">Service topology preview</h3></div><p className="mt-1.5 text-[10px] text-slate-500">Request path and independently deployable service boundaries</p></div><span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F6B73C]/20 bg-[#F6B73C]/[0.07] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.13em] text-[#F6C767]"><Wifi className="size-3" />Gateway model ready</span></div>
          <div className="relative overflow-hidden bg-[#07111A]/70 p-4 sm:p-7">
            <div aria-hidden="true" className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(77,168,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(77,168,255,0.04)_1px,transparent_1px)] [background-size:36px_36px]" />
            <div className="relative mx-auto max-w-5xl">
              <div className="mx-auto max-w-[300px]"><ServiceNode service={services[0]} active={selectedId === "gateway"} onSelect={() => setSelectedId("gateway")} /></div>
              <div aria-hidden="true" className="mx-auto h-8 w-px bg-gradient-to-b from-[#F4A460]/80 to-[#E35336]/35 xl:hidden" />
              <div aria-hidden="true" className="relative mx-auto hidden h-16 w-[78%] xl:block"><span className="absolute left-1/2 top-0 h-8 w-px -translate-x-1/2 bg-gradient-to-b from-[#F4A460]/80 to-[#E35336]/35" /><span className="absolute left-[12%] right-[12%] top-8 h-px bg-[#E35336]/30" /><span className="absolute left-[12%] top-8 h-8 w-px bg-[#E35336]/30" /><span className="absolute left-[37.5%] top-8 h-8 w-px bg-[#E35336]/30" /><span className="absolute right-[37.5%] top-8 h-8 w-px bg-[#E35336]/30" /><span className="absolute right-[12%] top-8 h-8 w-px bg-[#E35336]/30" /><motion.span className="absolute left-[12%] right-[12%] top-[30px] h-[3px] bg-[linear-gradient(90deg,transparent,#E35336,transparent)]" animate={reducedMotion ? { opacity: 0.5 } : { opacity: [0.12, 0.8, 0.12], scaleX: [0.4, 1, 0.4] }} transition={{ duration: 3.2, repeat: reducedMotion ? 0 : Infinity }} /></div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{services.slice(1).map((service) => <ServiceNode key={service.id} service={service} active={selectedId === service.id} onSelect={() => setSelectedId(service.id)} />)}</div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-xl border border-[#233848]/60 bg-[#0D1B26]/70 px-4 py-3 text-[8px] text-slate-600"><span className="flex items-center gap-1.5"><Route className="size-3 text-[#F6B73C]" />Planned REST/HTTPS</span><span className="flex items-center gap-1.5"><Radio className="size-3 text-[#4DA8FF]" />Contract event preview</span><span className="flex items-center gap-1.5"><ShieldCheck className="size-3 text-emerald-400" />Planned JWT policy</span><span className="flex items-center gap-1.5"><Database className="size-3 text-slate-400" />Planned service-owned data</span></div>
            </div>
          </div>
          <div className="flex items-start gap-3 border-t border-[#233848]/70 bg-[#F6B73C]/[0.035] p-4 sm:px-5"><CircleDot className="mt-0.5 size-3.5 shrink-0 text-[#F6B73C]" /><p className="text-[9px] leading-5 text-slate-500"><strong className="text-[#F6C767]">Architecture note:</strong> this page is a frontend-only observability simulation. Its typed service models are deliberately shaped for later replacement by API Gateway health and contract responses.</p></div>
        </Panel>

        <Panel className="workspace-inspector overflow-hidden" delay={0.1}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.id} initial={reducedMotion ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={reducedMotion ? undefined : { opacity: 0, x: -8 }} transition={{ duration: reducedMotion ? 0 : 0.22 }}>
              <div className="border-b border-[#233848]/70 p-5"><div className="flex items-start justify-between gap-3"><div><p className={cn("text-[9px] font-bold uppercase tracking-[0.16em]", accentStyles[selected.accent].text)}>Service inspector</p><h3 className="mt-2 text-lg font-semibold text-white">{selected.displayName}</h3><p className="mt-1 font-mono text-[9px] text-slate-600">{selected.name} · {selected.version}</p></div><StatusPill status={selected.status} /></div><p className="mt-3 text-[10px] leading-5 text-slate-500">{selected.role}</p></div>
              <div className="grid grid-cols-2 gap-px bg-[#233848]/70">{[["P95 latency", `${selected.latency} ms`], ["Error rate", `${selected.errorRate.toFixed(2)}%`], ["Throughput", `${selected.throughput}/min`], ["Instances", selected.instances]].map(([label, value]) => <div key={label} className="bg-[#0D1B26] p-4"><p className="text-[8px] uppercase tracking-[0.13em] text-slate-600">{label}</p><p className={cn("mt-2 font-mono text-sm font-semibold", label === "Error rate" && selected.errorRate > 1 ? "text-[#FF928A]" : "text-slate-200")}>{value}</p></div>)}</div>
              <div className="p-5">
                <div><div className="mb-2 flex items-center justify-between"><div><p className="text-[10px] font-semibold text-slate-300">Readiness score</p><p className="mt-1 text-[8px] text-slate-600">Health, replicas & contract probes</p></div><span className={cn("font-mono text-sm font-semibold", selected.readiness < 90 ? "text-[#FF928A]" : "text-emerald-300")}>{selected.readiness}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#07111A]"><motion.div initial={{ width: 0 }} animate={{ width: `${selected.readiness}%` }} transition={{ duration: reducedMotion ? 0 : 0.7 }} className={cn("h-full rounded-full", selected.readiness < 90 ? "bg-[#FF6B5F]" : "bg-emerald-400")} /></div></div>
                <div className="mt-5"><div className="mb-3 flex items-center justify-between"><p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Endpoint probes</p><span className="text-[8px] text-slate-600">mock contract tests</span></div><div className="space-y-2">{selected.endpoints.map((endpoint) => <div key={`${endpoint.method}-${endpoint.path}`} className="rounded-lg border border-[#233848]/65 bg-[#07111A]/45 p-3"><div className="flex items-center justify-between gap-2"><div className="min-w-0"><span className={cn("mr-2 font-mono text-[8px] font-bold", endpoint.method === "GET" ? "text-[#79BFFF]" : endpoint.method === "POST" ? "text-emerald-300" : "text-[#F6C767]")}>{endpoint.method}</span><span className="font-mono text-[9px] text-slate-400">{endpoint.path}</span></div><span className={cn("shrink-0 text-[8px] font-semibold", endpoint.state === "Ready" ? "text-emerald-300" : "text-[#F6C767]")}>{endpoint.state}</span></div><div className="mt-2 flex items-center justify-between text-[8px] text-slate-700"><span>schema valid</span><span className="font-mono">p95 {endpoint.p95} ms</span></div></div>)}</div></div>
                <button type="button" disabled={retrying !== null || selected.status === "Operational"} onClick={() => setRetrying(selected.id)} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#F6B73C]/30 bg-[#F6B73C]/10 text-[10px] font-semibold text-[#F6C767] outline-none transition hover:bg-[#F6B73C]/15 focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70 disabled:pointer-events-none disabled:opacity-35">{retrying === selected.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}{retrying === selected.id ? "Retrying replica" : selected.status === "Operational" ? "No retry required" : "Retry degraded replica"}</button>
              </div>
            </motion.div>
          </AnimatePresence>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <Panel className="overflow-hidden" delay={0.14}>
          <div className="flex items-start justify-between gap-3 border-b border-[#233848]/70 p-4 sm:p-5"><div><div className="flex items-center gap-2"><Radio className="size-4 text-[#4DA8FF]" /><h3 className="text-sm font-semibold text-white">Simulated domain event stream</h3></div><p className="mt-1.5 text-[10px] text-slate-500">Recent service-to-service activity preview</p></div><span className="font-mono text-[8px] text-slate-600">topic://gridpulse.events</span></div>
          <div className="divide-y divide-[#233848]/55">{eventStream.map((event, index) => { const tone = event.tone === "coral" ? "bg-[#FF6B5F]" : event.tone === "amber" ? "bg-[#F6B73C]" : event.tone === "green" ? "bg-emerald-400" : "bg-[#4DA8FF]"; return <motion.div key={`${event.time}-${event.topic}`} initial={reducedMotion ? false : { opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reducedMotion ? 0 : 0.16 + index * 0.04 }} className="grid gap-2 px-4 py-3.5 sm:grid-cols-[84px_minmax(0,1fr)_auto] sm:items-center sm:px-5"><span className="flex items-center gap-2 font-mono text-[8px] text-slate-700"><i className={cn("size-1.5 rounded-full shadow-[0_0_7px_currentColor]", tone)} />{event.time}</span><div className="min-w-0"><p className="truncate font-mono text-[10px] text-slate-300">{event.topic}</p><p className="mt-1 truncate text-[8px] text-slate-600">{event.source}</p></div><span className="font-mono text-[8px] text-slate-500">{event.detail}</span></motion.div>; })}</div>
        </Panel>

        <Panel className="overflow-hidden" delay={0.18}>
          <div className="flex items-start justify-between gap-3 border-b border-[#233848]/70 p-4 sm:p-5"><div><div className="flex items-center gap-2"><FileJson2 className="size-4 text-[#F6B73C]" /><h3 className="text-sm font-semibold text-white">Frontend contract readiness</h3></div><p className="mt-1.5 text-[10px] text-slate-500">Typed view-model boundaries prepared for service integration</p></div><span className="rounded-full border border-[#F6B73C]/20 bg-[#F6B73C]/[0.07] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.13em] text-[#F6C767]">4 contracts</span></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left"><thead><tr className="border-b border-[#233848]/60 bg-[#07111A]/35 text-[8px] uppercase tracking-[0.14em] text-slate-700"><th className="px-5 py-3 font-semibold">Frontend consumer</th><th className="px-4 py-3 font-semibold">Provider</th><th className="px-4 py-3 font-semibold">Response contract</th><th className="px-4 py-3 font-semibold">Version</th><th className="px-5 py-3 text-right font-semibold">Readiness</th></tr></thead><tbody className="divide-y divide-[#233848]/55">{contractRows.map((row) => <tr key={row.consumer} className="transition hover:bg-[#4DA8FF]/[0.025]"><td className="px-5 py-3.5 text-[10px] font-medium text-slate-300">{row.consumer}</td><td className="px-4 py-3.5 text-[9px] text-slate-500">{row.provider}</td><td className="px-4 py-3.5 font-mono text-[9px] text-[#79BFFF]">{row.contract}</td><td className="px-4 py-3.5 font-mono text-[9px] text-slate-500">{row.version}</td><td className="px-5 py-3.5 text-right"><span className={cn("inline-flex items-center gap-1.5 text-[8px] font-semibold", row.readiness === "Ready" ? "text-emerald-300" : "text-[#F6C767]")}>{row.readiness === "Ready" ? <Check className="size-3" /> : <CloudCog className="size-3" />}{row.readiness}</span></td></tr>)}</tbody></table>
          </div>
          <div className="flex flex-col gap-3 border-t border-[#233848]/60 bg-[#07111A]/35 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2 text-[9px] text-slate-500"><ShieldCheck className="size-3.5 text-emerald-400" />Strict TypeScript boundary checks enabled</div><button type="button" onClick={() => { setFeedback("Contract validation simulated · 3 ready, 1 review item"); window.setTimeout(() => setFeedback(null), 3000); }} className="inline-flex items-center gap-1.5 text-[9px] font-semibold text-[#79BFFF] outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-[#4DA8FF]/70">Validate contracts <ChevronRight className="size-3" /></button></div>
        </Panel>
      </div>

      <AnimatePresence>{feedback && <motion.div role="status" initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border border-emerald-400/20 bg-[#0D1B26]/95 px-4 py-3 text-xs font-medium text-emerald-100 shadow-2xl backdrop-blur-xl"><CheckCircle2 className="size-4 shrink-0 text-emerald-400" />{feedback}</motion.div>}</AnimatePresence>
    </div>
  );
}
