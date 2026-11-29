"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChartNoAxesCombined, ChevronRight, Gauge, LogOut, Menu, Moon, RadioTower, ScanSearch, Settings, Sun, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GridPulseLogo } from "@/components/ui";
import { useAuth } from "@/components/login-gate";
import { useTheme } from "@/components/theme-provider";

const navigation = [
  { label: "Dashboard", href: "/", icon: Gauge },
  { label: "Meters", href: "/smart-meters", icon: RadioTower },
  { label: "Usage reports", href: "/reports", icon: ChartNoAxesCombined },
  { label: "Alerts", href: "/alerts", icon: Bell },
  { label: "Anomalies", href: "/anomalies", icon: ScanSearch },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session, logout } = useAuth();
  const { resolved, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const page = navigation.find((item) => item.href === pathname) ?? (pathname === "/energy-usage" ? navigation[2] : { label: "Workspace" });
  function closeMenu() { setMenuOpen(false); menuButton.current?.focus(); }
  useEffect(() => {
    if (!menuOpen) return;
    sidebar.current?.querySelector<HTMLElement>("a")?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); }
      if (event.key !== "Tab") return;
      const items = sidebar.current?.querySelectorAll<HTMLElement>("a, button");
      if (!items?.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", keydown);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", keydown); };
  }, [menuOpen]);
  return (
    <div className="workspace">
      <a href="#main-content" className="skip-link">Skip to content</a>
      {menuOpen && <button aria-label="Close navigation overlay" className="sidebar-scrim" onClick={closeMenu} tabIndex={-1} />}
      <aside ref={sidebar} id="workspace-navigation" className={`workspace-sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="sidebar-brand"><Link href="/" onClick={() => setMenuOpen(false)}><GridPulseLogo /></Link><button className="mobile-close icon-button" aria-label="Close navigation" onClick={closeMenu}><X size={20} /></button></div>
        <nav aria-label="Main navigation">{navigation.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href === "/reports" && pathname === "/energy-usage");
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`sidebar-link ${active ? "active" : ""}`} onClick={() => setMenuOpen(false)}><Icon size={19} strokeWidth={1.8} />{label}{active && <ChevronRight size={15} className="nav-chevron" />}</Link>;
        })}</nav>
        <div className="sidebar-bottom"><div className="account"><span className="avatar"><UserRound size={19} /></span><div><strong title={session.username}>{session.username}</strong><span>{session.role === "ADMIN" ? "Administrator" : "Read-only user"}</span></div><span className="role-tag">{session.role}</span></div><button className="sign-out" onClick={logout}><LogOut size={17} /> Sign out</button></div>
      </aside>
      <div className="workspace-body">
        <header className="workspace-header"><div className="header-title"><button ref={menuButton} className="mobile-toggle icon-button" aria-label="Open navigation" aria-controls="workspace-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={21} /></button><div><h1>{page.label}</h1><p>Smart energy monitoring</p></div></div><div className="header-tools"><button className="icon-button" aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} theme`} onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}>{resolved === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button><span className="header-account" title={session.username}><UserRound size={18} /><span>{session.username}</span></span></div></header>
        <main id="main-content" className="workspace-content" tabIndex={-1}>{children}</main>
        <footer className="workspace-footer"><span>GridPulse</span><span>Energy insights from recorded data</span></footer>
      </div>
    </div>
  );
}
