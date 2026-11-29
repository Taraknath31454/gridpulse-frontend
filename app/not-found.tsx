import Link from "next/link";
import { ArrowLeft, RadioTower } from "lucide-react";
import { Card } from "@/components/ui";

export default function NotFound() {
  return (
    <Card className="flex min-h-[62vh] flex-col items-center justify-center p-8 text-center">
      <div className="grid size-14 place-items-center rounded-md border border-[#4DA8FF]/25 bg-[#4DA8FF]/[0.08] text-[#4DA8FF]">
        <RadioTower className="size-6" />
      </div>
      <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#4DA8FF]">Signal 404</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--gp-text)]">Workspace not found</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#718493]">This GridPulse operations module does not exist or may have moved.</p>
      <Link href="/" className="mt-6 inline-flex h-10 items-center gap-2 rounded-md border border-[#F6B73C]/50 bg-[#F6B73C] px-4 text-sm font-semibold text-[#101820] transition hover:bg-[#ffc95f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B73C]/70">
        <ArrowLeft className="size-4" /> Return to dashboard
      </Link>
    </Card>
  );
}
