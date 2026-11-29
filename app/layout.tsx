import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { LoginGate } from "@/components/login-gate";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "GridPulse · Smart Energy Monitoring",
    template: "%s · GridPulse",
  },
  description: "Meter management, recorded energy usage, reports and alerts in one secure workspace.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full bg-[var(--gp-bg)] text-[var(--gp-text)]">
        <ThemeProvider><LoginGate><AppShell>{children}</AppShell></LoginGate></ThemeProvider>
      </body>
    </html>
  );
}
