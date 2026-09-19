export default function Loading() {
  return (
    <div className="space-y-5" aria-label="Synchronizing GridPulse telemetry" aria-busy="true">
      <div className="flex items-center gap-4 border border-[#203746] bg-[#0A1621] px-5 py-4">
        <div className="grid-pulse-loader" aria-hidden="true"><span /><span /><span /></div>
        <div><p className="text-xs font-semibold text-[#dbe4ea]">Synchronizing telemetry...</p><p className="mt-1 text-[9px] text-[#667d8d]">Establishing meter network and grid-service state</p></div>
      </div>
      <div className="h-56 animate-pulse border border-[#203746] bg-[#0D1B26]/70" />
      <div className="grid gap-4 2xl:grid-cols-12">
        <div className="h-[420px] animate-pulse border border-[#203746] bg-[#0D1B26]/70 2xl:col-span-7" />
        <div className="h-[420px] animate-pulse border border-[#203746] bg-[#0D1B26]/70 2xl:col-span-5" />
      </div>
    </div>
  );
}
