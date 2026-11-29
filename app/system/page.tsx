import { redirect } from "next/navigation";

// No health endpoint is exposed by Gateway. Show real account settings instead of simulated health.
export default function SystemPage() { redirect("/settings"); }
