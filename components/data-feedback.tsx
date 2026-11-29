"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export function DataError({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="error-banner" role="alert"><AlertCircle size={17} /><span>{message}</span>{retry && <button onClick={retry}>Retry</button>}</div>;
}

export function RefreshButton({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return <button className="action-button" onClick={onClick} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} />{loading ? "Refreshing…" : "Refresh"}</button>;
}

export function Badge({ value }: { value: string }) {
  return <span className={`data-badge badge-${value.toLowerCase()}`}><i />{value.toLowerCase().replaceAll("_", " ")}</span>;
}

export function dateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
