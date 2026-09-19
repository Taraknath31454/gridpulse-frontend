"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button, Card } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card className="flex min-h-[62vh] flex-col items-center justify-center p-8 text-center">
      <div className="grid size-14 place-items-center rounded-md border border-[#FF5D6C]/25 bg-[#FF5D6C]/[0.08] text-[#FF7A86]">
        <AlertTriangle className="size-6" />
      </div>
      <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF7A86]">Telemetry stream unavailable</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">We couldn’t load this workspace</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#718493]">The latest cached readings remain unchanged. Retry the workspace or inspect service diagnostics.</p>
      <Button className="mt-6" variant="primary" icon={RotateCcw} onClick={reset}>Try again</Button>
    </Card>
  );
}
