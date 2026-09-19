import Link from "next/link";
import { ArrowRight, CalendarDays, RadioTower } from "lucide-react";
import {
  AnomalyTimeline,
  EnergyDistribution,
  GridHealthIndex,
  LiveDemandPanel,
  LiveGridTopology,
  OperationalInsights,
  RecentAlertPanel,
  SystemEventStream,
  SystemStatusHero,
  TelemetryRail,
} from "@/components/control-room";

export default function OverviewPage() {
  return (
    <div className="dashboard-stage w-full max-w-full space-y-4 sm:space-y-5">
      <div className="relative flex flex-col gap-4 border-b border-[var(--gp-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <span className="absolute -bottom-px left-0 h-px w-28 bg-[var(--gp-cyan)] shadow-[0_0_12px_rgba(34,217,238,0.35)]" />
        <div>
          <p className="technical-label flex items-center gap-2 text-[var(--gp-cyan)]"><span className="h-px w-5 bg-[var(--gp-cyan)]" />Night operations / Live overview</p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[var(--gp-text)] sm:text-2xl">GridPulse Control Center</h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-5 text-[var(--gp-text-muted)]">Infrastructure health, energy flow, meter connectivity and abnormal behavior across the campus grid.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-8 items-center gap-2 border border-[var(--gp-border)] bg-[var(--gp-surface-1)]/70 px-3 font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--gp-text-muted)]"><CalendarDays className="size-3 text-[var(--gp-cyan)]" />26 AUG 2026 · IST</span>
          <Link href="/grid-monitor" className="technical-cut inline-flex h-8 items-center gap-2 rounded-[3px] border border-cyan-200/50 bg-[var(--gp-cyan)] px-3 text-[8px] font-bold uppercase tracking-[0.12em] text-[#021015] transition hover:bg-[var(--gp-cyan-bright)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"><RadioTower className="size-3" />Open grid monitor</Link>
        </div>
      </div>

      <SystemStatusHero />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7"><LiveGridTopology /></div>
        <div className="min-w-0 xl:col-span-5"><LiveDemandPanel /></div>
      </div>

      <TelemetryRail />

      <div className="flex items-center gap-3 pt-1"><span className="technical-label text-[var(--gp-text-muted)]">Analysis channel</span><span className="h-px flex-1 bg-[var(--gp-border)]" /><span className="font-mono text-[8px] text-[var(--gp-cyan)]">AUTO / 15S</span></div>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5"><AnomalyTimeline /></div>
        <div className="xl:col-span-3"><GridHealthIndex /></div>
        <div className="xl:col-span-4"><EnergyDistribution /></div>
      </div>

      <div className="flex items-center gap-3 pt-1"><span className="technical-label text-[var(--gp-text-muted)]">Incident awareness</span><span className="h-px flex-1 bg-[var(--gp-border)]" /><span className="font-mono text-[8px] text-[var(--gp-red)]">02 CRITICAL</span></div>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5"><RecentAlertPanel /></div>
        <div className="xl:col-span-4"><OperationalInsights /></div>
        <div className="xl:col-span-3"><SystemEventStream /></div>
      </div>

      <footer className="flex flex-col gap-3 border-t border-[var(--gp-border)] py-3 font-mono text-[8px] uppercase tracking-[0.12em] text-[var(--gp-text-muted)] sm:flex-row sm:items-center sm:justify-between">
        <span>Frontend demonstration · Mock telemetry · 15 second cadence</span>
        <Link href="/system" className="inline-flex items-center gap-1.5 text-[var(--gp-text-secondary)] transition hover:text-[var(--gp-cyan)]">View SOA service readiness <ArrowRight className="size-3" /></Link>
      </footer>
    </div>
  );
}
