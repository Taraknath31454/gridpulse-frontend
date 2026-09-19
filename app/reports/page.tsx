"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  Clock3,
  Database,
  Download,
  FileText,
  Gauge,
  Layers3,
  LoaderCircle,
  Play,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { reports as initialReports } from "@/lib/mock-data";
import { useReports } from "@/lib/hooks/use-gridpulse-data";
import type { GeneratedReport, ReportKind } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";
import { Button, Card, EmptyState, SectionHeader, StatCard } from "@/components/ui";

type HistoryFilter = "All" | ReportKind;

type ReportTemplate = {
  kind: ReportKind;
  title: string;
  description: string;
  cadence: string;
  dataset: string;
  icon: LucideIcon;
  tone: string;
};

const reportTemplates: ReportTemplate[] = [
  {
    kind: "Daily",
    title: "Daily energy brief",
    description: "Hourly consumption, peak windows, cost estimate, and operational exceptions.",
    cadence: "Today · 00:00–23:59",
    dataset: "Usage Service",
    icon: Calendar,
    tone: "text-emerald-300 bg-emerald-400/[0.08] ring-emerald-400/15",
  },
  {
    kind: "Weekly",
    title: "Weekly performance",
    description: "Seven-day trends, baseline variance, facility ranking, and efficiency score.",
    cadence: "Current week · Mon–Sun",
    dataset: "Analytics Service",
    icon: BarChart3,
    tone: "text-cyan-300 bg-cyan-400/[0.08] ring-cyan-400/15",
  },
  {
    kind: "Monthly",
    title: "Monthly executive summary",
    description: "Demand profile, month-over-month changes, sustainability, and cost overview.",
    cadence: "August 2026",
    dataset: "Analytics Service",
    icon: Layers3,
    tone: "text-blue-300 bg-blue-400/[0.08] ring-blue-400/15",
  },
  {
    kind: "Usage",
    title: "Usage analysis",
    description: "Granular telemetry export with facility, meter, interval, and tariff dimensions.",
    cadence: "Custom range · All facilities",
    dataset: "Usage Service",
    icon: Gauge,
    tone: "text-lime-300 bg-lime-400/[0.08] ring-lime-400/15",
  },
  {
    kind: "Meter",
    title: "Meter health inventory",
    description: "Connectivity, firmware, signal quality, uptime, and last communication status.",
    cadence: "Current fleet snapshot",
    dataset: "Meter Service",
    icon: Activity,
    tone: "text-violet-300 bg-violet-400/[0.08] ring-violet-400/15",
  },
  {
    kind: "Alert",
    title: "Alert & anomaly register",
    description: "Incident severity, response state, ownership, resolution, and SLA compliance.",
    cadence: "Last 30 days · All severities",
    dataset: "Alert Service",
    icon: Bell,
    tone: "text-rose-300 bg-rose-400/[0.08] ring-rose-400/15",
  },
];

const historyFilters: HistoryFilter[] = ["All", "Daily", "Weekly", "Monthly", "Usage", "Meter", "Alert"];

function escapeCsv(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function buildReportCsv(report: GeneratedReport): string {
  const metadata = [
    ["Report ID", report.id],
    ["Report name", report.name],
    ["Report type", report.type],
    ["Period", report.period],
    ["Generated at", report.generatedAt],
    ["Source", "GridPulse presentation data"],
  ];

  const samples = [
    ["Engineering Block", "248.6", "kWh", "Normal"],
    ["Research Labs", "196.4", "kWh", "Review"],
    ["Main Administration", "142.8", "kWh", "Normal"],
    ["Student Center", "118.2", "kWh", "Normal"],
    ["Central Utilities", "77.9", "kWh", "Offline meter"],
  ];

  return [
    "GridPulse report export",
    ...metadata.map((row) => row.map(escapeCsv).join(",")),
    "",
    ["Facility", "Consumption", "Unit", "Operational state"].map(escapeCsv).join(","),
    ...samples.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");
}

function downloadText(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function ReportTemplateCard({
  template,
  generating,
  recentlyGenerated,
  onGenerate,
}: {
  template: ReportTemplate;
  generating: ReportKind | null;
  recentlyGenerated: ReportKind | null;
  onGenerate: (template: ReportTemplate) => void;
}) {
  const Icon = template.icon;
  const isGenerating = generating === template.kind;
  const isComplete = recentlyGenerated === template.kind;

  return (
    <Card className="group flex min-h-[260px] flex-col overflow-hidden p-5" hover>
      <div className="flex items-start justify-between gap-4">
        <div className={cn("grid size-10 place-items-center rounded-xl ring-1", template.tone)}>
          <Icon className="size-[18px] transition-transform duration-300 group-hover:scale-110" />
        </div>
        <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] text-zinc-600">
          {template.kind}
        </span>
      </div>
      <h3 className="mt-5 text-sm font-semibold tracking-[-0.015em] text-white">{template.title}</h3>
      <p className="mt-2 flex-1 text-xs leading-5 text-zinc-500">{template.description}</p>
      <div className="mt-5 space-y-2 border-t border-white/[0.055] pt-4 text-[10px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-zinc-700">Period</span>
          <span className="truncate text-right font-mono text-zinc-400">{template.cadence}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-zinc-700">Data source</span>
          <span className="flex items-center gap-1.5 text-zinc-400">
            <Database className="size-3 text-[var(--gp-secondary)]" /> {template.dataset}
          </span>
        </div>
      </div>
      <Button
        variant={template.kind === "Daily" ? "primary" : "secondary"}
        className="mt-4 w-full"
        disabled={generating !== null}
        onClick={() => onGenerate(template)}
        icon={isGenerating ? LoaderCircle : isComplete ? CheckCircle2 : Play}
      >
        {isGenerating ? "Generating…" : isComplete ? "Report ready" : "Generate report"}
      </Button>
    </Card>
  );
}

export default function ReportsPage() {
  const reducedMotion = useReducedMotion();
  const { history, generating: serviceGenerating, generateReport: requestReport, error: reportError } = useReports();
  const [generating, setGenerating] = useState<ReportKind | null>(null);
  const [recentlyGenerated, setRecentlyGenerated] = useState<ReportKind | null>(null);
  const [query, setQuery] = useState("");
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("All");
  const [feedback, setFeedback] = useState<string | null>(null);

  const visibleHistory = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return history.filter((report) => {
      const matchesType = historyFilter === "All" || report.type === historyFilter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [report.id, report.name, report.type, report.period]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      return matchesType && matchesQuery;
    });
  }, [history, historyFilter, query]);

  async function generateReport(template: ReportTemplate) {
    if (serviceGenerating) return;
    setGenerating(template.kind);
    setRecentlyGenerated(null);
    const report = await requestReport({ kind: template.kind, title: template.title, period: template.cadence });
    setGenerating(null);
    if (report) {
      setRecentlyGenerated(template.kind);
      setFeedback(`${template.title} is ready to download`);
      window.setTimeout(() => {
        setRecentlyGenerated(null);
        setFeedback(null);
      }, 3000);
    }
  }

  function downloadReport(report: GeneratedReport) {
    const filename = `${report.id}-${report.type.toLowerCase()}-report.csv`;
    downloadText(filename, buildReportCsv(report));
    setFeedback(`${report.id} downloaded as CSV`);
    window.setTimeout(() => setFeedback(null), 2400);
  }

  function downloadRegistry() {
    const rows = history.map((report) =>
      [report.id, report.name, report.type, report.period, report.generatedAt, report.size]
        .map(escapeCsv)
        .join(","),
    );
    const csv = [
      ["Report ID", "Name", "Type", "Period", "Generated", "Size"].map(escapeCsv).join(","),
      ...rows,
    ].join("\r\n");
    downloadText("gridpulse-report-registry.csv", csv);
    setFeedback("Report registry exported successfully");
    window.setTimeout(() => setFeedback(null), 2400);
  }

  return (
    <div className="workspace-stage workspace-reports space-y-6">
      <SectionHeader
        className="workspace-route-header"
        eyebrow="Operational intelligence"
        title="Reports & data exports"
        description="Build presentation-ready energy summaries from typed mock telemetry today, with a clean handoff to domain services when the API gateway is connected."
        action={
          <Button variant="primary" icon={Download} onClick={downloadRegistry}>
            Export registry
          </Button>
        }
      />
      {reportError && <div role="alert" className="rounded-xl border border-[#FF6B5F]/25 bg-[#FF6B5F]/[0.08] px-4 py-3 text-xs text-[#FFB0A8]">{reportError}</div>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Reports generated"
          value={38 + Math.max(0, history.length - initialReports.length)}
          helper="This month"
          icon={FileText}
          tone="emerald"
          featured
          delay={0.02}
        />
        <StatCard label="Scheduled exports" value={4} helper="Next run at 00:05" icon={Clock3} tone="cyan" delay={0.06} />
        <StatCard label="Data coverage" value={100} suffix="%" helper="Mock domain adapters" icon={Database} tone="blue" delay={0.1} />
        <StatCard label="Verified records" value={124} helper="Smart meter sources" icon={ShieldCheck} tone="emerald" delay={0.14} />
      </div>

      <section aria-labelledby="report-builder-title">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--gp-primary)]">Report builder</p>
            <h2 id="report-builder-title" className="mt-1.5 text-base font-semibold text-white">Choose an operational view</h2>
          </div>
          <p className="text-[10px] text-zinc-600">CSV preview exports · Backend-ready request shapes</p>
        </div>
        <motion.div
          initial={reducedMotion ? false : "hidden"}
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: reducedMotion ? 0 : 0.05 } },
          }}
          className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3"
        >
          {reportTemplates.map((template) => (
            <motion.div
              key={template.kind}
              variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
            >
              <ReportTemplateCard
                template={template}
                generating={generating}
                recentlyGenerated={recentlyGenerated}
                onGenerate={generateReport}
              />
            </motion.div>
          ))}
        </motion.div>
      </section>

      <Card className="workspace-primary overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-white/[0.06] p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--gp-secondary)]">Generated artifacts</p>
            <h2 className="mt-1.5 text-sm font-semibold text-white">Report history</h2>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="group relative sm:w-60">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-zinc-600 group-focus-within:text-[var(--gp-primary)]" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search report history..."
                aria-label="Search report history"
                className="h-9 w-full rounded-lg border border-white/[0.07] bg-black/20 pl-9 pr-3 text-xs text-zinc-200 outline-none transition placeholder:text-zinc-700 focus:border-[var(--gp-primary)]/35 focus:ring-2 focus:ring-[var(--gp-primary)]/10"
              />
            </label>
            <select
              value={historyFilter}
              onChange={(event) => setHistoryFilter(event.target.value as HistoryFilter)}
              aria-label="Filter report history"
                className="h-9 rounded-lg border border-white/[0.07] bg-[#111412] px-3 text-xs text-zinc-400 outline-none focus:border-[var(--gp-primary)]/35 focus:ring-2 focus:ring-[var(--gp-primary)]/10"
            >
              {historyFilters.map((filter) => (
                <option key={filter} value={filter}>{filter === "All" ? "All report types" : filter}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="hidden grid-cols-[minmax(0,1.4fr)_110px_minmax(0,1fr)_150px_80px_40px] gap-4 border-b border-white/[0.055] px-5 py-3 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-700 md:grid">
          <span>Report</span>
          <span>Type</span>
          <span>Period</span>
          <span>Generated</span>
          <span>Size</span>
          <span className="sr-only">Download</span>
        </div>

        <AnimatePresence mode="popLayout">
          {visibleHistory.length > 0 ? (
            <div className="divide-y divide-white/[0.055]">
              {visibleHistory.map((report, index) => (
                <motion.div
                  layout
                  key={report.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: Math.min(index * 0.025, 0.12) }}
                  className="grid gap-3 px-4 py-4 transition hover:bg-white/[0.018] md:grid-cols-[minmax(0,1.4fr)_110px_minmax(0,1fr)_150px_80px_40px] md:items-center md:gap-4 md:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-500">
                      <FileText className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-zinc-200">{report.name}</p>
                      <p className="mt-1 font-mono text-[9px] text-zinc-700">{report.id}</p>
                    </div>
                  </div>
                  <div>
                    <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.055] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                      {report.type}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-500"><span className="mr-2 text-zinc-700 md:hidden">Period</span>{report.period}</p>
                  <p className="font-mono text-[10px] text-zinc-500"><span className="mr-2 font-sans text-zinc-700 md:hidden">Generated</span>{report.generatedAt}</p>
                  <p className="font-mono text-[10px] text-zinc-600"><span className="mr-2 font-sans md:hidden">Size</span>{report.size}</p>
                  <button
                    type="button"
                    onClick={() => downloadReport(report)}
                    aria-label={`Download ${report.name}`}
                      className="grid size-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-zinc-500 outline-none transition hover:border-[var(--gp-primary)]/25 hover:bg-[var(--gp-primary)]/[0.06] hover:text-[var(--gp-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--gp-primary)]/70"
                  >
                    <Download className="size-3.5" />
                  </button>
                </motion.div>
              ))}
            </div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="grid min-h-64 place-items-center">
                <div className="text-center">
                  <EmptyState
                    title="No generated reports found"
                    description="Adjust the search or type filter, or generate a new report above."
                    icon={FileText}
                  />
                  <button type="button" onClick={() => { setQuery(""); setHistoryFilter("All"); }} className="mb-6 rounded-lg border border-[var(--gp-primary)]/30 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--gp-secondary)] transition hover:bg-[var(--gp-primary)]/10">
                    Clear report filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      <Card className="overflow-hidden border-emerald-400/10 p-5" hover>
        <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300">
              <Database className="size-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-white">Service-oriented export pipeline</h3>
                <span className="rounded-full border border-cyan-400/15 bg-cyan-400/[0.06] px-2 py-1 text-[8px] font-bold uppercase tracking-[0.13em] text-cyan-300">Adapter contract ready</span>
              </div>
              <p className="mt-1.5 max-w-3xl text-xs leading-5 text-zinc-500">Report requests are represented independently from the UI, ready to flow through the API Gateway to Usage, Meter, Alert, and Analytics services without changing this presentation layer.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.11em] text-zinc-500">
            <span className="rounded-md border border-white/[0.07] bg-black/20 px-2.5 py-2">UI client</span>
            <span className="text-emerald-500">→</span>
            <span className="rounded-md border border-emerald-400/15 bg-emerald-400/[0.055] px-2.5 py-2 text-emerald-300">Planned API gateway</span>
            <span className="text-emerald-500">→</span>
            <span className="rounded-md border border-white/[0.07] bg-black/20 px-2.5 py-2">Domain services</span>
          </div>
        </div>
      </Card>

      <AnimatePresence>
        {feedback && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border border-emerald-400/20 bg-[#111713]/95 px-4 py-3 text-xs font-medium text-emerald-100 shadow-2xl backdrop-blur-xl"
          >
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
            {feedback}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
