"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleGauge,
  FileText,
  Radio,
  Server,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";
import type { AlertSeverity, AlertStatus, MeterStatus } from "@/lib/types";

export function GridPulseLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3" aria-label="GridPulse home">
      <div className="logo-mark" aria-hidden="true">
        <span className="logo-mark__node logo-mark__node--a" />
        <span className="logo-mark__node logo-mark__node--b" />
        <Activity className="relative z-10 size-[19px] text-[var(--gp-cyan)] drop-shadow-[0_0_7px_rgba(227,83,54,0.4)]" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[16px] font-semibold tracking-[-0.035em] text-[var(--gp-text)]">GRIDPULSE</span>
            <span className="border border-cyan-300/20 bg-cyan-300/[0.06] px-1.5 py-0.5 font-mono text-[7px] font-bold tracking-[0.18em] text-[var(--gp-cyan)]">
              NOC
            </span>
          </div>
          <p className="mt-0.5 truncate text-[8px] font-medium uppercase tracking-[0.2em] text-[#6f8292]">
            Energy operations
          </p>
        </div>
      )}
    </div>
  );
}

type CardProps = {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  delay?: number;
};

export function Card({ children, className, hover = false, delay = 0 }: CardProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.28, delay: reducedMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover && !reducedMotion ? { y: -1, borderColor: "rgba(227, 83, 54, 0.32)" } : undefined}
      className={cn("panel", hover && "panel-hover", className)}
    >
      {children}
    </motion.section>
  );
}

type SectionHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function SectionHeader({ title, eyebrow, description, action, className }: SectionHeaderProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-[var(--gp-cyan)]">
            <span className="h-px w-5 bg-[var(--gp-cyan)]/70" />
            {eyebrow}
          </p>
        )}
        <h2 className="text-lg font-semibold tracking-[-0.025em] text-[var(--gp-text)] sm:text-xl">{title}</h2>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[var(--gp-text-secondary)]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [display, setDisplay] = useState(0);
  const reducedMotion = useReducedMotion();
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const startedAt = performance.now();
    const duration = 850;
    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };

    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [reducedMotion, value]);

  return <>{formatNumber(reducedMotion ? value : display, decimals)}</>;
}

type StatCardProps = {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  trend?: number;
  trendTone?: "positive" | "negative" | "neutral";
  helper?: string;
  icon: LucideIcon;
  tone?: "emerald" | "cyan" | "amber" | "red" | "blue";
  delay?: number;
  featured?: boolean;
};

const toneStyles = {
  emerald: "border-emerald-400/20 text-emerald-300",
  cyan: "border-[#4DA8FF]/20 text-[#69b5ff]",
  amber: "border-[#F6B73C]/25 text-[#F6B73C]",
  red: "border-[#FF5D6C]/25 text-[#FF7A86]",
  blue: "border-[#4DA8FF]/20 text-[#69b5ff]",
};

export function StatCard({
  label,
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  trend,
  trendTone,
  helper,
  icon: Icon,
  tone = "amber",
  delay = 0,
  featured = false,
}: StatCardProps) {
  const positive = (trend ?? 0) >= 0;
  const trendColor =
    trendTone === "positive"
      ? "text-emerald-400"
      : trendTone === "negative"
        ? "text-rose-400"
        : trendTone === "neutral"
          ? "text-zinc-400"
          : positive
            ? "text-emerald-400"
            : "text-rose-400";

  return (
    <Card
      hover
      delay={delay}
      className={cn(
        "group relative min-h-[140px] overflow-hidden border-t-[var(--gp-border-strong)] p-4",
        featured && "border-[var(--gp-primary)]/25 bg-[linear-gradient(135deg,rgba(227,83,54,0.075),rgba(18,11,9,0.97)_60%)]",
      )}
    >
      {featured && <div className="absolute right-0 top-0 h-px w-2/3 bg-gradient-to-l from-[var(--gp-cyan)]/70 to-transparent" />}
      <div className="relative flex items-start justify-between gap-4">
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#718493]">{label}</p>
        <div className={cn("grid size-6 shrink-0 place-items-center border bg-[#07111A]/45", toneStyles[tone])}>
          <Icon className="size-3.5 transition-transform duration-300 group-hover:scale-110" aria-hidden="true" />
        </div>
      </div>
      <div className="relative mt-4 flex items-end gap-2">
        <p className="telemetry-number text-[25px] font-semibold leading-none text-[var(--gp-text)]">
          {prefix}
          <AnimatedNumber value={value} decimals={decimals} />
          <span className="ml-1 text-xs font-medium tracking-normal text-[#7e909f]">{suffix}</span>
        </p>
      </div>
      <div className="relative mt-3 flex items-center gap-2 text-[11px]">
        {trend !== undefined && (
          <span className={cn("inline-flex items-center gap-0.5 font-semibold", trendColor)}>
            {positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(trend)}%
          </span>
        )}
        <span className="truncate text-[#607585]">{helper}</span>
      </div>
      <div className="absolute inset-x-4 bottom-0 flex h-4 items-end gap-1 opacity-35" aria-hidden="true">
        {[38, 54, 43, 72, 58, 82, 64, 76].map((height, index) => (
          <span key={index} className={cn("flex-1 bg-current", toneStyles[tone].split(" ").find((token) => token.startsWith("text-")))} style={{ height: `${height}%` }} />
        ))}
      </div>
    </Card>
  );
}

type ButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  children?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  icon?: LucideIcon;
};

export function Button({
  children,
  className,
  variant = "secondary",
  size = "md",
  icon: Icon,
  type = "button",
  ...props
}: ButtonProps) {
  const variants = {
    primary: "border-[var(--gp-secondary)]/55 bg-[var(--gp-primary)] text-[#160907] shadow-[0_8px_24px_rgba(227,83,54,0.12)] hover:bg-[var(--gp-primary-bright)]",
    secondary: "border-[var(--gp-border-strong)] bg-[var(--gp-surface-3)] text-[var(--gp-text-secondary)] hover:border-cyan-300/35 hover:bg-[var(--gp-surface-raised)]",
    ghost: "border-transparent bg-transparent text-[#8295a4] hover:bg-[#152936]/70 hover:text-[#E6EDF3]",
    danger: "border-[#FF5D6C]/25 bg-[#FF5D6C]/[0.09] text-[#ff8290] hover:bg-[#FF5D6C]/[0.14]",
  };

  return (
    <motion.button
      type={type}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "technical-cut inline-flex items-center justify-center gap-2 rounded-[3px] border font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-300/70 disabled:pointer-events-none disabled:opacity-45",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        variants[variant],
        className,
      )}
      {...props}
    >
      {Icon && <Icon className="size-4" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}

export function IconButton({
  label,
  children,
  className,
  ...props
}: Omit<HTMLMotionProps<"button">, "children"> & { label: string; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      whileTap={{ scale: 0.93 }}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-[3px] border border-[var(--gp-border)] bg-[var(--gp-surface-3)]/65 text-[var(--gp-text-muted)] outline-none transition hover:-translate-y-px hover:border-cyan-300/35 hover:bg-[var(--gp-surface-raised)] hover:text-[var(--gp-cyan-bright)] focus-visible:ring-2 focus-visible:ring-cyan-300/70",
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="flex items-center rounded-[3px] border border-[var(--gp-border)] bg-[var(--gp-bg-deep)]/55 p-1" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={value === option}
          className={cn(
            "relative min-w-10 rounded-sm px-2.5 py-1.5 text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70",
            value === option ? "text-[#021015]" : "text-[var(--gp-text-muted)] hover:text-[var(--gp-text)]",
          )}
        >
          {value === option && (
            <motion.span
              layoutId={`segment-${label}`}
              className="absolute inset-0 rounded-[2px] bg-[var(--gp-cyan)]"
              transition={{ type: "spring", bounce: 0.08, duration: 0.26 }}
            />
          )}
          <span className="relative z-10">{option}</span>
        </button>
      ))}
    </div>
  );
}

const meterStyles: Record<MeterStatus, string> = {
  online: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
  warning: "border-amber-400/20 bg-amber-400/[0.08] text-amber-300",
  offline: "border-zinc-500/20 bg-zinc-500/[0.08] text-zinc-400",
};

const severityStyles: Record<AlertSeverity, string> = {
  critical: "border-rose-400/25 bg-rose-400/[0.09] text-rose-300",
  high: "border-orange-400/25 bg-orange-400/[0.09] text-orange-300",
  medium: "border-amber-400/25 bg-amber-400/[0.09] text-amber-300",
  low: "border-cyan-400/25 bg-cyan-400/[0.09] text-cyan-300",
};

const alertStatusStyles: Record<AlertStatus, string> = {
  active: "border-rose-400/20 bg-rose-400/[0.07] text-rose-300",
  acknowledged: "border-amber-400/20 bg-amber-400/[0.07] text-amber-300",
  resolved: "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300",
};

export function StatusBadge({
  status,
  pulse = false,
}: {
  status: MeterStatus | AlertSeverity | AlertStatus;
  pulse?: boolean;
}) {
  const styles =
    status in meterStyles
      ? meterStyles[status as MeterStatus]
      : status in severityStyles
        ? severityStyles[status as AlertSeverity]
        : alertStatusStyles[status as AlertStatus];

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em]", styles)}>
      {pulse && <span className="status-dot" />}
      {status}
    </span>
  );
}

export function ProgressBar({ value, tone = "emerald", label }: { value: number; tone?: "emerald" | "cyan" | "amber" | "red"; label?: string }) {
  const bar = {
    emerald: "bg-emerald-400",
    cyan: "bg-[#4DA8FF]",
    amber: "bg-[#F6B73C]",
    red: "bg-[#FF5D6C]",
  }[tone];

  return (
    <div className="w-full" aria-label={label} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div className="h-1 overflow-hidden bg-[#263b49]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(value, 100)}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className={cn("h-full", bar)}
        />
      </div>
    </div>
  );
}

type TooltipPayload = {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
};

export function ChartTooltip({ active, payload, label, suffix = " kW" }: { active?: boolean; payload?: TooltipPayload[]; label?: string; suffix?: string }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="technical-cut min-w-36 rounded-[3px] border border-cyan-300/25 bg-[var(--gp-bg-deep)]/97 p-3 shadow-[0_18px_55px_rgba(0,0,0,0.45)] backdrop-blur-xl">
      <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#718493]">{label}</p>
      <div className="space-y-1.5">
        {payload.map((item) => (
          <div key={String(item.dataKey ?? item.name)} className="flex items-center justify-between gap-5 text-xs">
            <span className="flex items-center gap-2 text-[#91a2af]">
              <span className="size-1.5" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="font-mono font-semibold text-[#E6EDF3]">
              {typeof item.value === "number" ? formatNumber(item.value, 1) : item.value}
              {suffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title = "No data found",
  description = "Try adjusting your search or filter criteria.",
  icon: Icon = CircleGauge,
  action,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
      <div className="technical-cut grid size-12 place-items-center rounded-[3px] border border-[var(--gp-border-strong)] bg-[var(--gp-surface-3)] text-[var(--gp-text-muted)]">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Synchronizing telemetry" }: { label?: string }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-3 text-[#718493]">
      <div className="grid-pulse-loader" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span className="text-xs">{label}</span>
    </div>
  );
}

export function InlineMetric({
  label,
  value,
  icon: Icon,
  tone = "text-[#4DA8FF]",
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: string;
}) {
  return (
    <div className="rounded-md border border-[#263d4c] bg-[#07111A]/35 p-3.5">
      <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-600">
        {Icon && <Icon className={cn("size-3", tone)} />}
        {label}
      </div>
      <p className="mt-2 font-mono text-sm font-semibold text-[#E6EDF3]">{value}</p>
    </div>
  );
}

const activityIcons = {
  meter: Server,
  alert: AlertTriangle,
  report: FileText,
  system: Sparkles,
};

export function ActivityIcon({ kind }: { kind: keyof typeof activityIcons }) {
  const Icon = activityIcons[kind];
  return (
    <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-zinc-400">
      <Icon className="size-3.5" />
    </div>
  );
}

export function LiveIndicator({ label = "Live telemetry" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300">
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-60" />
        <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
      </span>
      {label}
    </span>
  );
}

export function HealthRing({ value, label, size = 104 }: { value: number; label: string; size?: number }) {
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.055)" strokeWidth="7" />
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="#34d399"
          strokeLinecap="round"
          strokeWidth="7"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="drop-shadow-[0_0_5px_rgba(52,211,153,0.55)]"
        />
      </svg>
      <div className="text-center">
        <p className="font-mono text-xl font-semibold text-white">{value}%</p>
        <p className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.15em] text-zinc-600">{label}</p>
      </div>
    </div>
  );
}

export function DetailRow({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.055] py-3 last:border-0">
      <span className="text-xs text-zinc-500">{label}</span>
      <span className="flex items-center gap-1.5 text-right font-mono text-xs font-medium text-zinc-200">
        {ok && <Check className="size-3 text-emerald-400" />}
        {value}
      </span>
    </div>
  );
}

export function ViewAllLink({ children = "View details", onClick }: { children?: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8295a4] outline-none transition hover:text-[#F6B73C] focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70"
    >
      {children}
      <ChevronRight className="size-3" />
    </button>
  );
}

export function TelemetryTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#4DA8FF]/20 bg-[#4DA8FF]/[0.07] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#72bdff]">
      <Radio className="size-2.5" />
      {children}
    </span>
  );
}

export function GaugeIcon() {
  return <Activity className="size-4" />;
}
