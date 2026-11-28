import { cn } from "../../lib/cn";

/** An empty line on ruled paper: where text will go. */
function Line({ className }: { className?: string }) {
  return <div className={cn("h-5 border-b border-rule", className)} />;
}

/**
 * Placeholder shaped like the report while it loads: ruled lines instead of grey blocks, and the
 * percentage stood in for by a big dash. Decorative, so hidden from assistive tech; the
 * status text below carries the meaning.
 */
export function ReportSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading report…</span>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">
        <Line className="w-20" />
        <Line className="mt-8 h-9 w-2/3 max-w-lg" />
        <Line className="mt-4 w-56" />

        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-end">
          <p className="font-serif text-[8rem] font-light leading-[0.8] tracking-tighter text-rule sm:text-[11rem] lg:col-span-6 lg:text-[13rem]">
            –<span className="ml-1 align-top text-[0.34em] tracking-normal">%</span>
          </p>
          <div className="space-y-4 lg:col-span-6">
            <Line className="w-3/4" />
            <Line />
            <Line className="w-5/6" />
          </div>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          {[0, 1].map((col) => (
            <div key={col}>
              <Line className="w-32" />
              {[0, 1, 2, 3].map((row) => (
                <Line key={row} className="mt-5" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
