"use client";

import { LogOut, Monitor, Moon, ShieldCheck, Sun } from "lucide-react";
import { Card } from "@/components/ui";
import { useAuth } from "@/components/login-gate";
import { useTheme } from "@/components/theme-provider";
import { Badge, dateTime } from "@/components/data-feedback";

const themes = [
  { value: "light", label: "Light", description: "A bright, clear workspace.", icon: Sun },
  { value: "dark", label: "Dark", description: "A softer view for evening work.", icon: Moon },
  { value: "system", label: "System", description: "Follow your device appearance.", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { session, logout } = useAuth();
  const { theme, resolved, setTheme } = useTheme();
  return <div className="page-stack">
    <div className="page-heading"><div><h2>Workspace settings</h2><p>Appearance, account information and session controls.</p></div></div>
    <Card className="settings-panel">
      <fieldset><legend>Appearance</legend><p className="settings-description">Choose a theme. This preference is saved in your browser.</p>
        <div className="theme-options">{themes.map(({ value, label, description, icon: Icon }) => <label className={`theme-option ${theme === value ? "selected" : ""}`} key={value}>
          <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => setTheme(value)} />
          <Icon size={23} strokeWidth={1.7} /><strong>{label}</strong><span>{description}</span>
        </label>)}</div>
        <p className="settings-description" role="status">Using {resolved} theme.</p>
      </fieldset>
    </Card>
    <Card className="settings-panel"><h3>Account</h3><p className="settings-description">Your current signed-in account. Permissions are enforced by the backend.</p>
      <dl className="meter-details account-details">
        <div><dt>Username</dt><dd>{session.username}</dd></div>
        <div><dt>Role</dt><dd><Badge value={session.role} /></dd></div>
        <div><dt>Access</dt><dd>{session.role === "ADMIN" ? "Read data and manage meters, alerts and anomalies" : "Read meters, usage, alerts and anomalies"}</dd></div>
        <div><dt>Session expires</dt><dd>{dateTime(new Date(session.expiresAt).toISOString())}</dd></div>
      </dl>
      <div className="session-controls"><p><ShieldCheck size={17} /> Signing out removes your JWT from this tab.</p><button className="action-button danger-button" onClick={logout}><LogOut size={16} />Sign out of account</button></div>
    </Card>
  </div>;
}
