"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  Bell,
  BellRing,
  ChevronsLeft,
  ChevronsRight,
  CircleHelp,
  Clock3,
  Command,
  FileBarChart,
  Gauge,
  LogOut,
  Menu,
  Network,
  RadioTower,
  ScanSearch,
  Search,
  ServerCog,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GridPulseLogo, IconButton } from "@/components/ui";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const primaryNav: NavItem[] = [
  { label: "Overview", href: "/", icon: Gauge },
  { label: "Grid Monitor", href: "/grid-monitor", icon: Network },
  { label: "Smart Meters", href: "/smart-meters", icon: RadioTower },
  { label: "Consumption", href: "/energy-usage", icon: Zap },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Anomalies", href: "/anomalies", icon: ScanSearch },
  { label: "Alerts", href: "/alerts", icon: BellRing },
  { label: "Reports", href: "/reports", icon: FileBarChart },
  { label: "System", href: "/system", icon: ServerCog },
];

const pageMeta: Record<string, { title: string; subtitle: string; code: string }> = {
  "/": { title: "Control Center", subtitle: "Distributed grid overview", code: "OVW-01" },
  "/grid-monitor": { title: "Grid Monitor", subtitle: "Live topology & zone operations", code: "GRD-02" },
  "/smart-meters": { title: "Smart Meter Network", subtitle: "Fleet telemetry & device health", code: "MTR-03" },
  "/energy-usage": { title: "Consumption", subtitle: "Energy flow & demand analysis", code: "NRG-04" },
  "/analytics": { title: "Analytics", subtitle: "Forecasting & operational intelligence", code: "ANL-05" },
  "/anomalies": { title: "Anomaly Intelligence", subtitle: "Abnormal behavior detection", code: "ANO-06" },
  "/alerts": { title: "Incident Center", subtitle: "Alert investigation & response", code: "ALT-07" },
  "/reports": { title: "Reports", subtitle: "Operational records & exports", code: "RPT-08" },
  "/system": { title: "System", subtitle: "SOA service health & readiness", code: "SYS-09" },
  "/settings": { title: "Settings", subtitle: "Workspace & integration preferences", code: "CFG-10" },
};

const commandItems = [
  ...primaryNav.map((item) => ({ ...item, detail: "Open workspace" })),
  { label: "Settings", href: "/settings", icon: Settings, detail: "Workspace configuration" },
  { label: "GP-LAB-014 · AI Research Lab", href: "/smart-meters", icon: RadioTower, detail: "Smart meter · Warning" },
  { label: "GP-UTL-021 · Chiller Plant", href: "/smart-meters", icon: RadioTower, detail: "Smart meter · Offline" },
  { label: "Sudden usage spike", href: "/anomalies", icon: ScanSearch, detail: "Critical anomaly · ALT-1048" },
  { label: "Campus Energy Summary", href: "/reports", icon: FileBarChart, detail: "Weekly report" },
];

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex h-10 items-center rounded-md text-xs outline-none transition focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70",
        collapsed ? "justify-center" : "gap-3 px-3",
        active ? "bg-cyan-300/[0.075] text-[var(--gp-cyan-bright)]" : "text-[var(--gp-text-muted)] hover:bg-cyan-300/[0.035] hover:text-[var(--gp-text)]",
      )}
    >
      {active && (
        <motion.span
          layoutId="active-sidebar-item"
          className="absolute -left-[1px] h-6 w-[2px] bg-[var(--gp-primary)] shadow-[0_0_12px_rgba(227,83,54,0.42)]"
          transition={{ type: "spring", bounce: 0.12, duration: 0.36 }}
        >
          <span className="absolute -right-1 top-1/2 size-1 -translate-y-1/2 rounded-full bg-[var(--gp-primary)] shadow-[0_0_7px_rgba(227,83,54,0.75)]" />
        </motion.span>
      )}
      <Icon className={cn("size-[16px] shrink-0 transition group-hover:translate-x-px", active ? "text-[var(--gp-cyan)]" : "group-hover:text-[var(--gp-text-secondary)]")} strokeWidth={1.8} />
      {!collapsed && <span className="truncate font-medium">{item.label}</span>}
      {item.label === "Alerts" && (
        <span className={cn("bg-[#FF5D6C]", collapsed ? "absolute right-2 top-2 size-1.5 rounded-full" : "ml-auto grid size-4 place-items-center rounded text-[8px] font-bold text-white")}>{collapsed ? "" : "4"}</span>
      )}
    </Link>
  );
}

function SidebarContent({
  collapsed,
  onNavigate,
  onHelp,
  onProfile,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onHelp: () => void;
  onProfile: () => void;
}) {
  return (
    <>
      <div className={cn("flex h-16 items-center border-b border-[var(--gp-border)] bg-cyan-300/[0.018]", collapsed ? "justify-center px-3" : "px-4")}>
        <GridPulseLogo compact={collapsed} />
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 py-4" aria-label="Control center navigation">
        {!collapsed && <p className="technical-label mb-2 px-3 text-[var(--gp-text-muted)]">Operations modules</p>}
        <div className="space-y-0.5">
          {primaryNav.map((item) => <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />)}
        </div>
      </nav>
      <div className="border-t border-[#1c3241] p-2.5">
        <div className="space-y-0.5">
          <NavLink item={{ label: "Settings", href: "/settings", icon: Settings }} collapsed={collapsed} onNavigate={onNavigate} />
          <button
            type="button"
            title={collapsed ? "Help & demo guide" : undefined}
            onClick={onHelp}
            className={cn("flex h-10 w-full items-center rounded-md text-xs text-[#708493] outline-none transition hover:bg-[#142633] hover:text-[#d7e1e8] focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70", collapsed ? "justify-center" : "gap-3 px-3")}
          >
            <CircleHelp className="size-4" />
            {!collapsed && <span>Help</span>}
          </button>
          <button
            type="button"
            title={collapsed ? "Operator profile" : undefined}
            onClick={onProfile}
            className={cn("flex h-10 w-full items-center rounded-md text-xs text-[#708493] outline-none transition hover:bg-[#142633] hover:text-[#d7e1e8] focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70", collapsed ? "justify-center" : "gap-3 px-3")}
          >
            <UserRound className="size-4" />
            {!collapsed && <span>Operator Profile</span>}
          </button>
        </div>
        {!collapsed && (
          <div className="mt-2 border border-[#213b4b] bg-[#091720] px-3 py-2.5">
            <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-[0.15em]">
              <span className="text-[#718493]">API boundary</span>
              <span className="flex items-center gap-1.5 text-[#F6B73C]"><span className="size-1.5 rounded-full bg-[#F6B73C]" />Planned</span>
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-[#607787]"><span>MODE</span><span className="text-[#abc0ce]">MOCK</span></div>
          </div>
        )}
      </div>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [clock, setClock] = useState("--:--:--");
  const commandRef = useRef<HTMLInputElement>(null);
  const commandTriggerRef = useRef<HTMLButtonElement>(null);
  const commandDialogRef = useRef<HTMLDivElement>(null);
  const meta = pageMeta[pathname] ?? pageMeta["/"];

  const filteredCommands = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();
    return commandItems.filter((item) => `${item.label} ${item.detail}`.toLowerCase().includes(query)).slice(0, 8);
  }, [commandQuery]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((value) => !value);
      }
      if (event.key === "Escape") {
        setMobileOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
        setHelpOpen(false);
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!commandOpen) return;
    const focusTimer = window.setTimeout(() => commandRef.current?.focus(), 30);
    return () => window.clearTimeout(focusTimer);
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const trigger = commandTriggerRef.current;
    const handleFocusTrap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const dialog = commandDialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>("button, input, a, [tabindex]:not([tabindex='-1'])")).filter((element) => !element.hasAttribute("disabled"));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleFocusTrap);
    return () => {
      window.removeEventListener("keydown", handleFocusTrap);
      trigger?.focus();
    };
  }, [commandOpen]);

  const navigateCommand = (href: string) => {
    setCommandOpen(false);
    setCommandQuery("");
    router.push(href);
  };

  const closeMobile = () => setMobileOpen(false);
  const openProfile = () => {
    setProfileOpen(true);
    setMobileOpen(false);
    setHelpOpen(false);
  };
  const openHelp = () => {
    setHelpOpen(true);
    setMobileOpen(false);
    setProfileOpen(false);
  };

  return (
    <div className="gp-shell min-h-screen text-[var(--gp-text)] selection:text-white">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="energy-grid absolute inset-0 opacity-70" />
        <div className="circuit-trace absolute inset-0 opacity-45" />
        <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(227,83,54,0.065),transparent_68%)]" />
        <div className="energy-node left-[22%] top-[17%]" />
        <div className="energy-node left-[76%] top-[54%] [animation-delay:1.7s]" />
      </div>

      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 218 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="gp-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[var(--gp-border)] backdrop-blur-lg lg:flex"
      >
        <SidebarContent collapsed={collapsed} onHelp={openHelp} onProfile={openProfile} />
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          className="absolute -right-3 top-[82px] grid size-6 place-items-center rounded-full border border-[var(--gp-border-strong)] bg-[var(--gp-surface-2)] text-[var(--gp-text-muted)] outline-none transition hover:border-cyan-300/40 hover:text-[var(--gp-cyan)] focus-visible:ring-2 focus-visible:ring-cyan-300/70"
        >
          {collapsed ? <ChevronsRight className="size-3" /> : <ChevronsLeft className="size-3" />}
        </button>
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button type="button" aria-label="Close navigation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeMobile} className="fixed inset-0 z-40 bg-[#02070b]/80 backdrop-blur-sm lg:hidden" />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="gp-sidebar fixed inset-y-0 left-0 z-50 flex w-[286px] flex-col border-r border-[var(--gp-border)] shadow-2xl lg:hidden"
            >
              <button type="button" aria-label="Close menu" onClick={closeMobile} className="absolute right-4 top-[14px] grid size-9 place-items-center rounded-md text-[#708493] hover:bg-[#142633] hover:text-white"><X className="size-4" /></button>
              <SidebarContent collapsed={false} onNavigate={closeMobile} onHelp={openHelp} onProfile={openProfile} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <motion.div
        initial={false}
        animate={{ paddingLeft: collapsed ? 72 : 218 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="gp-workspace relative z-10 min-h-screen max-lg:!pl-0"
      >
        <header className="gp-header sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[var(--gp-border)] px-4 backdrop-blur-xl sm:px-6 xl:px-7">
          <IconButton label="Open navigation" onClick={() => setMobileOpen(true)} className="lg:hidden"><Menu className="size-[17px]" /></IconButton>

          <div className="min-w-0 flex-1 lg:flex-none">
            <div className="flex items-center gap-2">
              <span className="hidden font-mono text-[8px] tracking-[0.18em] text-[var(--gp-cyan)] sm:inline">{meta.code}</span>
              <span className="hidden h-3 w-px bg-[#294151] sm:inline" />
              <h1 className="truncate text-sm font-semibold tracking-[-0.015em] text-[var(--gp-text)]">{meta.title}</h1>
            </div>
            <p className="mt-0.5 hidden text-[9px] text-[#667c8b] md:block">{meta.subtitle}</p>
          </div>

          <div className="ml-auto hidden flex-1 justify-center xl:flex">
            <button
              type="button"
              ref={commandTriggerRef}
              onClick={() => setCommandOpen(true)}
              className="group flex h-9 w-full max-w-[390px] items-center rounded-[3px] border border-[var(--gp-border)] bg-[var(--gp-surface-1)]/75 px-3.5 text-left outline-none transition hover:border-cyan-300/30 hover:bg-[var(--gp-surface-2)] focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              <Search className="size-3.5 text-[var(--gp-text-muted)] transition group-hover:text-[var(--gp-cyan)]" />
              <span className="ml-3 flex-1 text-xs text-[#617888]">Search meters, alerts, reports...</span>
              <span className="flex items-center gap-1 border border-[var(--gp-border)] bg-[var(--gp-bg-deep)] px-1.5 py-1 font-mono text-[8px] text-[var(--gp-text-muted)]"><Command className="size-2.5" />K</span>
            </button>
          </div>

          <div className="ml-auto flex items-center gap-2 xl:ml-0">
            <Link href="/grid-monitor" className="hidden h-8 items-center gap-2 border border-[#43D17D]/20 bg-[#43D17D]/[0.055] px-2.5 text-[8px] font-bold uppercase tracking-[0.14em] text-[#63dd91] outline-none transition hover:border-[#43D17D]/35 focus-visible:ring-2 focus-visible:ring-[#43D17D]/60 sm:flex">
              <span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#43D17D] opacity-30" /><span className="relative size-1.5 rounded-full bg-[#43D17D]" /></span>
              Grid stable
            </Link>
            <div className="hidden items-center gap-2 px-2 font-mono text-[9px] text-[#718493] 2xl:flex"><Clock3 className="size-3 text-[#4DA8FF]" /><time>{clock}</time><span>IST</span></div>

            <div className="relative">
              <IconButton label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setProfileOpen(false); setHelpOpen(false); }}>
                <Bell className="size-[16px]" />
                {!notificationsRead && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[#FF5D6C] ring-2 ring-[#0A1621]" />}
              </IconButton>
              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div initial={{ opacity: 0, y: -5, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -5, scale: 0.985 }} className="absolute right-0 top-12 w-[min(350px,calc(100vw-2rem))] overflow-hidden rounded-md border border-[#2b4657] bg-[#0A1621]/98 shadow-2xl backdrop-blur-xl">
                    <div className="flex items-center justify-between border-b border-[#1e3544] p-4">
                      <div><p className="text-xs font-semibold text-white">Operations feed</p><p className="mt-0.5 text-[9px] text-[#667c8b]">{notificationsRead ? "No unread events" : "3 events require review"}</p></div>
                      <button type="button" disabled={notificationsRead} onClick={() => setNotificationsRead(true)} className="text-[9px] font-semibold text-[#F6B73C] disabled:text-[#4c6271]">{notificationsRead ? "Cleared" : "Mark read"}</button>
                    </div>
                    <div className="divide-y divide-[#1b303e]">
                      {[
                        { title: "Usage spike detected", detail: "GP-LAB-014 · 2 min ago", href: "/anomalies", color: "bg-[#FF5D6C]" },
                        { title: "Meter communication lost", detail: "GP-UTL-021 · 18 min ago", href: "/alerts", color: "bg-[#F6B73C]" },
                        { title: "Weekly summary ready", detail: "Campus portfolio · 1 hr ago", href: "/reports", color: "bg-[#4DA8FF]" },
                      ].map((item) => (
                        <Link key={item.title} href={item.href} onClick={() => setNotificationsOpen(false)} className="flex gap-3 p-4 transition hover:bg-[#102330]/60">
                          <span className={cn("mt-1 size-1.5 shrink-0", notificationsRead ? "bg-[#435866]" : item.color)} />
                          <span><span className="block text-xs font-medium text-[#c9d5dd]">{item.title}</span><span className="mt-1 block text-[9px] text-[#667c8b]">{item.detail}</span></span>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button type="button" aria-label="Open operator profile" aria-expanded={profileOpen} onClick={() => { setProfileOpen((value) => !value); setNotificationsOpen(false); setHelpOpen(false); }} className="flex items-center gap-2 rounded-md p-1 outline-none transition hover:bg-[#102330] focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70">
              <div className="technical-cut grid size-8 place-items-center rounded-[3px] border border-cyan-300/25 bg-cyan-300/[0.07] text-[9px] font-bold text-[var(--gp-cyan)]">AK</div>
              <div className="hidden text-left md:block"><p className="text-[10px] font-semibold text-[#cdd8df]">Arjun Kumar</p><p className="mt-0.5 text-[8px] uppercase tracking-wider text-[#5d7484]">Grid operator</p></div>
            </button>
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-[1760px] px-4 py-5 sm:px-6 sm:py-6 xl:px-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div className="gp-route-stage" key={pathname} initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.998 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reducedMotion ? undefined : { opacity: 0, y: -3, scale: 0.998 }} transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </motion.div>

      <AnimatePresence>
        {commandOpen && (
          <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]">
            <motion.button type="button" aria-label="Close command palette" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCommandOpen(false)} className="absolute inset-0 bg-[#02070b]/82 backdrop-blur-sm" />
            <motion.div ref={commandDialogRef} role="dialog" aria-modal="true" aria-label="GridPulse command palette" initial={{ opacity: 0, y: -10, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.985 }} className="relative w-full max-w-xl overflow-hidden rounded-md border border-[#365568] bg-[#0A1621] shadow-[0_24px_90px_rgba(0,0,0,0.52)]">
              <div className="flex h-14 items-center gap-3 border-b border-[#233b4a] px-4">
                <Search className="size-4 text-[#4DA8FF]" />
                <input
                  ref={commandRef}
                  value={commandQuery}
                  onChange={(event) => setCommandQuery(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter" && filteredCommands[0]) navigateCommand(filteredCommands[0].href); }}
                  placeholder="Search a page, meter, alert or report"
                  aria-label="Command search"
                  className="h-full flex-1 bg-transparent text-sm text-[#E6EDF3] outline-none placeholder:text-[#536b7a]"
                />
                <kbd className="border border-[#294252] px-1.5 py-1 font-mono text-[8px] text-[#718493]">ESC</kbd>
              </div>
              <div className="max-h-[370px] overflow-y-auto p-2">
                {filteredCommands.length > 0 ? filteredCommands.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <button key={`${item.label}-${item.href}`} type="button" onClick={() => navigateCommand(item.href)} className="group flex w-full items-center gap-3 rounded-md px-3 py-3 text-left outline-none transition hover:bg-[#102738] focus-visible:bg-[#102738]">
                      <span className="grid size-8 place-items-center border border-[#294252] bg-[#0c1b27] text-[#718493] group-hover:border-[#F6B73C]/25 group-hover:text-[#F6B73C]"><Icon className="size-3.5" /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-[#cbd7df]">{item.label}</span><span className="mt-1 block truncate text-[9px] text-[#5f7686]">{item.detail}</span></span>
                      {index === 0 && <span className="font-mono text-[8px] text-[#5f7686]">ENTER</span>}
                    </button>
                  );
                }) : <div className="px-4 py-12 text-center"><ScanSearch className="mx-auto size-5 text-[#4e6574]" /><p className="mt-3 text-xs text-[#8193a2]">No command matches “{commandQuery}”</p></div>}
              </div>
              <div className="flex items-center gap-4 border-t border-[#203746] px-4 py-2.5 text-[8px] uppercase tracking-wider text-[#526978]"><span>Enter to open</span><span>Esc to close</span><span className="ml-auto text-[#F6B73C]">GridPulse Command</span></div>
            </motion.div>
          </div>
        )}

        {profileOpen && (
          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="fixed right-4 top-[70px] z-[80] w-56 rounded-md border border-[#2b4657] bg-[#0A1621]/98 p-2 shadow-2xl sm:right-6">
            <div className="border-b border-[#203746] px-3 py-3"><p className="text-xs font-semibold text-[#e0e8ed]">Arjun Kumar</p><p className="mt-1 text-[9px] text-[#667c8b]">Operator ID · OPR-042</p></div>
            <Link href="/settings" onClick={() => setProfileOpen(false)} className="mt-1 flex h-9 items-center gap-2 rounded-md px-3 text-xs text-[#8295a4] hover:bg-[#102330] hover:text-white"><SlidersHorizontal className="size-3.5" />Preferences</Link>
            <button type="button" disabled title="Available when Auth Service is connected" className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-xs text-[#556b7a] disabled:cursor-not-allowed"><LogOut className="size-3.5" />Sign out · unavailable</button>
          </motion.div>
        )}

        {helpOpen && (
          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="fixed bottom-4 left-4 z-[80] w-[min(340px,calc(100vw-2rem))] rounded-md border border-[#2b4657] bg-[#0A1621]/98 p-4 shadow-2xl lg:left-20">
            <div className="flex items-start gap-3"><div className="grid size-9 shrink-0 place-items-center border border-[#4DA8FF]/25 bg-[#4DA8FF]/[0.07] text-[#4DA8FF]"><ShieldCheck className="size-4" /></div><div><p className="text-xs font-semibold text-white">Demonstration guide</p><p className="mt-1 text-[10px] leading-5 text-[#718493]">Use Grid Monitor for topology, Anomalies for detection evidence, and System to explain the future SOA service boundaries.</p></div><button type="button" aria-label="Close help" onClick={() => setHelpOpen(false)} className="ml-auto text-[#667c8b] hover:text-white"><X className="size-4" /></button></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
