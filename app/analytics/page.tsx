import { redirect } from "next/navigation";

// Keep the previous analytics URL while using the real usage/report workspace.
export default function AnalyticsPage() { redirect("/reports"); }
