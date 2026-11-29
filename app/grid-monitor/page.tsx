import { redirect } from "next/navigation";

// Keep the previous grid URL while using the real meter workspace.
export default function GridMonitorPage() { redirect("/smart-meters"); }
