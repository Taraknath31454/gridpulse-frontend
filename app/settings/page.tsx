"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  Clock3,
  Database,
  Gauge,
  KeyRound,
  LoaderCircle,
  Mail,
  Monitor,
  Network,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button, Card, SectionHeader } from "@/components/ui";
import { cn } from "@/lib/utils";

type SettingsTab = "general" | "notifications" | "thresholds" | "integrations" | "security";
type SaveState = "idle" | "saving" | "saved";
type Sensitivity = "conservative" | "balanced" | "responsive";

type SettingsState = {
  workspaceName: string;
  siteCode: string;
  timezone: string;
  currency: string;
  energyUnit: string;
  refreshRate: string;
  liveAnimations: boolean;
  compactMetrics: boolean;
  operatorEmail: string;
  criticalEmail: boolean;
  browserNotifications: boolean;
  soundCritical: boolean;
  offlineAlerts: boolean;
  voltageAlerts: boolean;
  dailyDigest: boolean;
  maxDemand: number;
  voltageMin: number;
  voltageMax: number;
  minimumPowerFactor: number;
  offlineGrace: number;
  sensitivity: Sensitivity;
  gatewayUrl: string;
  environment: string;
  requestTimeout: number;
  mfaRequired: boolean;
  auditLogging: boolean;
  sessionTimeout: string;
  approvalRequired: boolean;
};

const initialSettings: SettingsState = {
  workspaceName: "GridPulse Campus Microgrid",
  siteCode: "GP-UNI-01",
  timezone: "Asia/Kolkata",
  currency: "INR",
  energyUnit: "kWh",
  refreshRate: "15",
  liveAnimations: true,
  compactMetrics: true,
  operatorEmail: "grid.operations@university.edu",
  criticalEmail: true,
  browserNotifications: true,
  soundCritical: false,
  offlineAlerts: true,
  voltageAlerts: true,
  dailyDigest: true,
  maxDemand: 900,
  voltageMin: 215,
  voltageMax: 245,
  minimumPowerFactor: 0.92,
  offlineGrace: 5,
  sensitivity: "balanced",
  gatewayUrl: "http://localhost:8080/api",
  environment: "Demonstration",
  requestTimeout: 8000,
  mfaRequired: true,
  auditLogging: true,
  sessionTimeout: "30",
  approvalRequired: true,
};

const tabs: { id: SettingsTab; label: string; description: string; icon: LucideIcon }[] = [
  { id: "general", label: "General", description: "Workspace & regional", icon: SlidersHorizontal },
  { id: "notifications", label: "Notifications", description: "Channels & routing", icon: Bell },
  { id: "thresholds", label: "Thresholds", description: "Detection policies", icon: Gauge },
  { id: "integrations", label: "Integrations", description: "SOA connections", icon: Network },
  { id: "security", label: "Security", description: "Access & auditing", icon: ShieldCheck },
];

const inputClassName =
  "mt-2 h-10 w-full rounded-lg border border-white/[0.075] bg-black/20 px-3 text-xs text-zinc-200 outline-none transition placeholder:text-zinc-700 hover:border-white/[0.12] focus:border-[var(--gp-primary)]/35 focus:ring-2 focus:ring-[var(--gp-primary)]/10 disabled:cursor-not-allowed disabled:opacity-50";

function SettingsSection({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/[0.06] bg-black/10 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.035] text-[var(--gp-secondary)]">
          <Icon className="size-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="mt-1 text-[11px] leading-5 text-zinc-600">{description}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function FieldLabel({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[9px] leading-4 text-zinc-700">{hint}</span>}
    </label>
  );
}

function SettingToggle({
  label,
  description,
  checked,
  onChange,
  icon: Icon,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.055] py-4 first:pt-0 last:border-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-zinc-500">
            <Icon className="size-3.5" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-zinc-200">{label}</p>
          <p className="mt-1 text-[10px] leading-4 text-zinc-600">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--gp-primary)]/70",
          checked
            ? "border-[var(--gp-secondary)]/35 bg-[var(--gp-primary)]"
            : "border-white/[0.09] bg-white/[0.055]",
        )}
      >
        <motion.span
          initial={false}
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: "spring", stiffness: 480, damping: 30 }}
          className={cn(
            "absolute left-0 top-0.5 size-[18px] rounded-full shadow-sm",
            checked ? "bg-[#07110d]" : "bg-zinc-500",
          )}
        />
      </button>
    </div>
  );
}

const integrationServices: {
  name: string;
  route: string;
  responsibility: string;
  status: "contract-ready" | "planned";
  icon: LucideIcon;
}[] = [
  { name: "Meter Service", route: "/meters", responsibility: "Fleet registry & device health", status: "contract-ready", icon: Activity },
  { name: "Usage Service", route: "/usage", responsibility: "Interval telemetry & aggregation", status: "contract-ready", icon: Zap },
  { name: "Alert Service", route: "/alerts", responsibility: "Anomaly lifecycle & policies", status: "contract-ready", icon: AlertTriangle },
  { name: "Auth Service", route: "/auth", responsibility: "Identity, roles & sessions", status: "planned", icon: KeyRound },
];

export default function SettingsPage() {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [settings, setSettings] = useState<SettingsState>(initialSettings);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [dirty, setDirty] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  function updateSetting<K extends keyof SettingsState>(key: K, value: SettingsState[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setSaveState("idle");
    setValidationError(null);
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!Number.isFinite(settings.voltageMin) || !Number.isFinite(settings.voltageMax) || settings.voltageMin >= settings.voltageMax) {
      setValidationError("Minimum voltage must be lower than maximum voltage.");
      return;
    }
    if (!Number.isFinite(settings.minimumPowerFactor) || settings.minimumPowerFactor < 0 || settings.minimumPowerFactor > 1) {
      setValidationError("Minimum power factor must stay between 0.00 and 1.00.");
      return;
    }
    if (!settings.operatorEmail.includes("@")) {
      setValidationError("Operations recipient must be a valid email address.");
      return;
    }
    setSaveState("saving");
    window.setTimeout(() => {
      setSaveState("saved");
      setDirty(false);
      window.setTimeout(() => setSaveState("idle"), 2600);
    }, 800);
  }

  function testConnection() {
    setTestingConnection(true);
    setConnectionResult(null);
    window.setTimeout(() => {
      setTestingConnection(false);
      setConnectionResult("Simulation passed · gateway contract is ready for backend binding");
      window.setTimeout(() => setConnectionResult(null), 4200);
    }, 1100);
  }

  function resetDraft() {
    setSettings(initialSettings);
    setDirty(false);
    setSaveState("idle");
    setValidationError(null);
  }

  return (
    <form className="workspace-stage workspace-settings space-y-6" onSubmit={saveSettings}>
      <SectionHeader
        className="workspace-route-header"
        eyebrow="Control plane"
        title="System settings"
        description="Configure the GridPulse operator experience, anomaly policies, and future service connections from one controlled workspace."
        action={
          <div className="flex items-center gap-2">
            <AnimatePresence mode="wait">
              {saveState === "saved" ? (
                <motion.span
                  key="saved"
                  initial={{ opacity: 0, x: 5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className="hidden items-center gap-1.5 text-[10px] font-semibold text-emerald-400 sm:flex"
                >
                  <CheckCircle2 className="size-3.5" /> Applied for session
                </motion.span>
              ) : dirty ? (
                <motion.span key="dirty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hidden text-[10px] text-amber-400 sm:block">
                  Unsaved changes
                </motion.span>
              ) : null}
            </AnimatePresence>
            <Button
              type="submit"
              variant="primary"
              icon={saveState === "saving" ? LoaderCircle : saveState === "saved" ? CheckCircle2 : Save}
              disabled={!dirty || saveState === "saving"}
            >
              {saveState === "saving" ? "Applying..." : saveState === "saved" ? "Applied" : "Apply for session"}
            </Button>
            {dirty && <Button type="button" variant="secondary" onClick={resetDraft}>Reset draft</Button>}
          </div>
        }
      />
      {validationError && <div role="alert" className="rounded-xl border border-[#FF6B5F]/25 bg-[#FF6B5F]/[0.08] px-4 py-3 text-xs text-[#FFB0A8]">{validationError}</div>}

      <Card className="workspace-primary overflow-hidden">
        <div className="border-b border-white/[0.06] p-2 sm:p-3">
          <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Settings categories">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`settings-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative flex min-w-[148px] flex-1 items-center gap-3 rounded-xl px-3 py-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--gp-primary)]/70",
                    selected ? "text-white" : "text-zinc-600 hover:bg-white/[0.025] hover:text-zinc-300",
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="settings-tab"
                      className="absolute inset-0 rounded-xl border border-[var(--gp-primary)]/20 bg-[var(--gp-primary)]/[0.075]"
                      transition={{ duration: reducedMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                  <Icon className={cn("relative z-10 size-4 shrink-0", selected && "text-[var(--gp-secondary)]")} />
                  <span className="relative z-10 min-w-0">
                    <span className="block text-[11px] font-semibold">{tab.label}</span>
                    <span className={cn("mt-0.5 block truncate text-[9px]", selected ? "text-[var(--gp-text-secondary)]" : "text-zinc-700")}>{tab.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5 lg:p-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              id={`settings-${activeTab}`}
              role="tabpanel"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -5 }}
              transition={{ duration: reducedMotion ? 0 : 0.24 }}
            >
              {activeTab === "general" && (
                <div className="grid gap-4 xl:grid-cols-2">
                  <SettingsSection
                    title="Workspace identity"
                    description="The organization details shown throughout operator screens and exports."
                    icon={Building2}
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FieldLabel label="Workspace name">
                        <input className={inputClassName} value={settings.workspaceName} onChange={(event) => updateSetting("workspaceName", event.target.value)} />
                      </FieldLabel>
                      <FieldLabel label="Site code" hint="Stable identifier used in future service requests.">
                        <input className={inputClassName} value={settings.siteCode} onChange={(event) => updateSetting("siteCode", event.target.value)} />
                      </FieldLabel>
                    </div>
                  </SettingsSection>

                  <SettingsSection
                    title="Regional preferences"
                    description="Formatting preferences for timestamps, cost estimates, and energy values."
                    icon={Clock3}
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FieldLabel label="Timezone">
                        <select className={inputClassName} value={settings.timezone} onChange={(event) => updateSetting("timezone", event.target.value)}>
                          <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                          <option value="UTC">UTC</option>
                          <option value="Asia/Singapore">Asia/Singapore</option>
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Currency">
                        <select className={inputClassName} value={settings.currency} onChange={(event) => updateSetting("currency", event.target.value)}>
                          <option value="INR">INR · Indian Rupee</option>
                          <option value="USD">USD · US Dollar</option>
                          <option value="EUR">EUR · Euro</option>
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Energy unit">
                        <select className={inputClassName} value={settings.energyUnit} onChange={(event) => updateSetting("energyUnit", event.target.value)}>
                          <option value="kWh">kWh</option>
                          <option value="MWh">MWh</option>
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Telemetry refresh">
                        <select className={inputClassName} value={settings.refreshRate} onChange={(event) => updateSetting("refreshRate", event.target.value)}>
                          <option value="5">Every 5 seconds</option>
                          <option value="15">Every 15 seconds</option>
                          <option value="30">Every 30 seconds</option>
                          <option value="60">Every minute</option>
                        </select>
                      </FieldLabel>
                    </div>
                  </SettingsSection>

                  <SettingsSection
                    title="Display experience"
                    description="Control how live information behaves on control-center displays."
                    icon={Monitor}
                  >
                    <SettingToggle
                      label="Live telemetry animation"
                      description="Animate incoming readings and status pulses. Reduced-motion system settings remain respected."
                      checked={settings.liveAnimations}
                      onChange={(value) => updateSetting("liveAnimations", value)}
                      icon={Activity}
                    />
                    <SettingToggle
                      label="Compact metric formatting"
                      description="Use concise units such as 12.4 MWh on dense dashboards."
                      checked={settings.compactMetrics}
                      onChange={(value) => updateSetting("compactMetrics", value)}
                      icon={Gauge}
                    />
                  </SettingsSection>

                  <SettingsSection
                    title="Presentation data"
                    description="This frontend currently uses deterministic demonstration telemetry."
                    icon={Database}
                  >
                    <div className="flex items-start gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.045] p-4">
                      <Database className="mt-0.5 size-4 shrink-0 text-cyan-300" />
                      <div>
                        <p className="text-xs font-medium text-cyan-100">Mock data provider active</p>
                        <p className="mt-1 text-[10px] leading-5 text-cyan-100/45">Typed data contracts are isolated from components so service responses can replace them without redesigning the UI.</p>
                      </div>
                    </div>
                  </SettingsSection>
                </div>
              )}

              {activeTab === "notifications" && (
                <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
                  <SettingsSection
                    title="Delivery channels"
                    description="Choose how operators receive actionable grid events."
                    icon={Mail}
                  >
                    <FieldLabel label="Operations recipient" hint="Backend delivery remains disabled until the notification adapter is connected.">
                      <input type="email" className={inputClassName} value={settings.operatorEmail} onChange={(event) => updateSetting("operatorEmail", event.target.value)} />
                    </FieldLabel>
                    <div className="mt-5">
                      <SettingToggle label="Critical alert email" description="Email critical anomalies to the operations recipient." checked={settings.criticalEmail} onChange={(value) => updateSetting("criticalEmail", value)} icon={Mail} />
                      <SettingToggle label="Browser notifications" description="Show alerts while the GridPulse console is open." checked={settings.browserNotifications} onChange={(value) => updateSetting("browserNotifications", value)} icon={Bell} />
                      <SettingToggle label="Critical sound cue" description="Play a restrained audio cue for new critical incidents." checked={settings.soundCritical} onChange={(value) => updateSetting("soundCritical", value)} icon={AlertTriangle} />
                    </div>
                  </SettingsSection>

                  <SettingsSection
                    title="Event routing"
                    description="Select which operational conditions enter notification workflows."
                    icon={Bell}
                  >
                    <SettingToggle label="Meter offline" description="Notify after the configured heartbeat grace period expires." checked={settings.offlineAlerts} onChange={(value) => updateSetting("offlineAlerts", value)} icon={Activity} />
                    <SettingToggle label="Voltage anomaly" description="Notify when readings leave the configured safe voltage band." checked={settings.voltageAlerts} onChange={(value) => updateSetting("voltageAlerts", value)} icon={Zap} />
                    <SettingToggle label="Daily operations digest" description="Prepare a 07:00 summary of usage, alerts, and meter health." checked={settings.dailyDigest} onChange={(value) => updateSetting("dailyDigest", value)} icon={Clock3} />
                    <div className="mt-5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-medium text-zinc-300">Delivery adapter</p>
                          <p className="mt-1 text-[10px] text-zinc-600">Awaiting backend Notification Service</p>
                        </div>
                        <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-amber-300">UI only</span>
                      </div>
                    </div>
                  </SettingsSection>
                </div>
              )}

              {activeTab === "thresholds" && (
                <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
                  <SettingsSection
                    title="Electrical safety envelope"
                    description="Default campus policy values used to visualize future alert-service configuration."
                    icon={Gauge}
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FieldLabel label="Peak demand limit" hint="Kilowatts">
                        <input type="number" min={100} step={10} className={inputClassName} value={settings.maxDemand} onChange={(event) => updateSetting("maxDemand", event.currentTarget.valueAsNumber)} />
                      </FieldLabel>
                      <FieldLabel label="Minimum power factor" hint="Ratio from 0.00 to 1.00">
                        <input type="number" min={0} max={1} step={0.01} className={inputClassName} value={settings.minimumPowerFactor} onChange={(event) => updateSetting("minimumPowerFactor", event.currentTarget.valueAsNumber)} />
                      </FieldLabel>
                      <FieldLabel label="Minimum voltage" hint="Volts RMS">
                        <input type="number" min={180} step={1} className={inputClassName} value={settings.voltageMin} onChange={(event) => updateSetting("voltageMin", event.currentTarget.valueAsNumber)} />
                      </FieldLabel>
                      <FieldLabel label="Maximum voltage" hint="Volts RMS">
                        <input type="number" min={220} step={1} className={inputClassName} value={settings.voltageMax} onChange={(event) => updateSetting("voltageMax", event.currentTarget.valueAsNumber)} />
                      </FieldLabel>
                      <FieldLabel label="Offline grace period" hint="Minutes without a meter heartbeat">
                        <input type="number" min={1} max={60} className={inputClassName} value={settings.offlineGrace} onChange={(event) => updateSetting("offlineGrace", event.currentTarget.valueAsNumber)} />
                      </FieldLabel>
                    </div>
                  </SettingsSection>

                  <SettingsSection
                    title="Anomaly sensitivity"
                    description="Tune how quickly learned-baseline deviation becomes an operator alert."
                    icon={Activity}
                  >
                    <div className="space-y-2" role="radiogroup" aria-label="Anomaly sensitivity">
                      {([
                        ["conservative", "Conservative", "Fewer alerts · sustained deviations only"],
                        ["balanced", "Balanced", "Recommended for mixed campus loads"],
                        ["responsive", "Responsive", "Earlier detection · more review events"],
                      ] as const).map(([value, label, description]) => {
                        const selected = settings.sensitivity === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => updateSetting("sensitivity", value)}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl border p-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--gp-primary)]/70",
                              selected ? "border-[var(--gp-primary)]/25 bg-[var(--gp-primary)]/[0.065]" : "border-white/[0.06] bg-white/[0.018] hover:bg-white/[0.035]",
                            )}
                          >
                            <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", selected ? "border-[var(--gp-primary)]" : "border-zinc-700")}>
                              {selected && <span className="size-2 rounded-full bg-[var(--gp-primary)] shadow-[0_0_8px_rgba(227,83,54,0.55)]" />}
                            </span>
                            <span>
                              <span className={cn("block text-xs font-medium", selected ? "text-[var(--gp-secondary)]" : "text-zinc-300")}>{label}</span>
                              <span className="mt-0.5 block text-[9px] text-zinc-600">{description}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.045] p-3.5">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" />
                      <p className="text-[10px] leading-5 text-amber-100/55">Policy edits are presentation-only until the Alert Service configuration endpoint is implemented.</p>
                    </div>
                  </SettingsSection>
                </div>
              )}

              {activeTab === "integrations" && (
                <div className="space-y-4">
                  <SettingsSection
                    title="API Gateway"
                    description="Single frontend entry point for future GridPulse domain-service requests."
                    icon={Network}
                  >
                    <div className="grid gap-4 lg:grid-cols-[1.5fr_0.7fr_0.7fr_auto] lg:items-end">
                      <FieldLabel label="Gateway base URL">
                        <input type="url" className={inputClassName} value={settings.gatewayUrl} onChange={(event) => updateSetting("gatewayUrl", event.target.value)} />
                      </FieldLabel>
                      <FieldLabel label="Environment">
                        <select className={inputClassName} value={settings.environment} onChange={(event) => updateSetting("environment", event.target.value)}>
                          <option value="Demonstration">Demonstration</option>
                          <option value="Development">Development</option>
                          <option value="Staging">Staging</option>
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Timeout (ms)">
                        <input type="number" min={1000} step={500} className={inputClassName} value={settings.requestTimeout} onChange={(event) => updateSetting("requestTimeout", event.currentTarget.valueAsNumber)} />
                      </FieldLabel>
                      <Button type="button" className="w-full lg:mb-0 lg:w-auto" onClick={testConnection} disabled={testingConnection}>
                        {testingConnection ? <><LoaderCircle className="size-4 animate-spin" /> Testing…</> : <><RefreshCw className="size-4" /> Test contract</>}
                      </Button>
                    </div>
                    <AnimatePresence>
                      {connectionResult && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          role="status"
                          className="overflow-hidden"
                        >
                          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.05] px-3 py-2.5 text-[10px] font-medium text-emerald-300">
                            <CheckCircle2 className="size-3.5" /> {connectionResult}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </SettingsSection>

                  <SettingsSection
                    title="Domain service topology"
                    description="Presentation contracts keep each business capability independently replaceable and deployable."
                    icon={Server}
                  >
                    <div className="mb-5 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-4 text-[9px] font-semibold uppercase tracking-[0.11em] text-zinc-500">
                      <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-3 py-2">Next.js client</span>
                      <span className="text-[var(--gp-primary)]">→</span>
                      <span className="rounded-md border border-[var(--gp-primary)]/25 bg-[var(--gp-primary)]/[0.07] px-3 py-2 text-[var(--gp-secondary)]">Planned API Gateway</span>
                      <span className="text-[var(--gp-primary)]">→</span>
                      <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-3 py-2">Domain services</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {integrationServices.map((service) => {
                        const Icon = service.icon;
                        return (
                          <div key={service.name} className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-4 transition hover:border-emerald-400/15 hover:bg-white/[0.028]">
                            <div className="flex items-center justify-between gap-2">
                              <div className="grid size-8 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-emerald-300">
                                <Icon className="size-3.5" />
                              </div>
                              <span className={cn("rounded-full border px-2 py-1 text-[7px] font-bold uppercase tracking-[0.12em]", service.status === "contract-ready" ? "border-emerald-400/15 bg-emerald-400/[0.055] text-emerald-300" : "border-amber-400/15 bg-amber-400/[0.055] text-amber-300")}>
                                {service.status === "contract-ready" ? "UI contract ready" : "Planned"}
                              </span>
                            </div>
                            <p className="mt-4 text-xs font-semibold text-zinc-200">{service.name}</p>
                            <p className="mt-1 font-mono text-[9px] text-emerald-400/70">{service.route}</p>
                            <p className="mt-2 text-[9px] leading-4 text-zinc-600">{service.responsibility}</p>
                          </div>
                        );
                      })}
                    </div>
                  </SettingsSection>
                </div>
              )}

              {activeTab === "security" && (
                <div className="grid gap-4 xl:grid-cols-2">
                  <SettingsSection
                    title="Authentication policy"
                    description="Operator-facing controls prepared for the future Auth Service."
                    icon={KeyRound}
                  >
                    <SettingToggle label="Require multi-factor authentication" description="Enforce a second factor for operator and administrator roles." checked={settings.mfaRequired} onChange={(value) => updateSetting("mfaRequired", value)} icon={ShieldCheck} />
                    <SettingToggle label="Configuration approval" description="Require an administrator to approve threshold and integration changes." checked={settings.approvalRequired} onChange={(value) => updateSetting("approvalRequired", value)} icon={UserCog} />
                    <div className="mt-5">
                      <FieldLabel label="Session timeout">
                        <select className={inputClassName} value={settings.sessionTimeout} onChange={(event) => updateSetting("sessionTimeout", event.target.value)}>
                          <option value="15">15 minutes</option>
                          <option value="30">30 minutes</option>
                          <option value="60">1 hour</option>
                          <option value="240">4 hours</option>
                        </select>
                      </FieldLabel>
                    </div>
                  </SettingsSection>

                  <SettingsSection
                    title="Audit & observability"
                    description="Keep sensitive control-plane activity attributable and reviewable."
                    icon={Database}
                  >
                    <SettingToggle label="Audit logging" description="Capture sign-ins, incident actions, exports, and setting revisions." checked={settings.auditLogging} onChange={(value) => updateSetting("auditLogging", value)} icon={Database} />
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                        <p className="text-[9px] uppercase tracking-[0.13em] text-zinc-700">Active role</p>
                        <p className="mt-2 text-xs font-semibold text-zinc-200">Grid operator</p>
                        <p className="mt-1 text-[9px] text-zinc-600">Operational write access</p>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                        <p className="text-[9px] uppercase tracking-[0.13em] text-zinc-700">Audit retention</p>
                        <p className="mt-2 font-mono text-xs font-semibold text-zinc-200">90 days</p>
                        <p className="mt-1 text-[9px] text-zinc-600">Policy placeholder</p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-start gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3.5">
                      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-cyan-300" />
                      <p className="text-[10px] leading-5 text-cyan-100/50">Security controls are UI state only. Identity enforcement remains the responsibility of the future Auth Service and API Gateway.</p>
                    </div>
                  </SettingsSection>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </Card>

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-white/[0.018] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[10px] text-zinc-600">
          <CheckCircle2 className="size-3.5 text-emerald-400" />
          Configuration schema validated · No backend mutations are performed
        </div>
        <span className="font-mono text-[9px] text-zinc-700">schema/ui-settings.v1</span>
      </div>
    </form>
  );
}
