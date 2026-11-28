import { cn } from "../../lib/cn";

/** Hairline progress bar. `indeterminate` shows a sliding stroke when we can't know the progress. */
export function ProgressBar({
  value,
  indeterminate = false,
  label,
}: {
  /** 0..1 */
  value: number;
  indeterminate?: boolean;
  label: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : pct}
      className="relative h-1.5 w-full overflow-hidden bg-rule"
    >
      {indeterminate ? (
        <div className="absolute inset-y-0 left-0 w-[30%] animate-sweep bg-pen motion-reduce:animate-none" />
      ) : (
        <div
          className={cn("h-full bg-ink transition-[width] duration-200 ease-out")}
          style={{ width: `${pct}%` }}
        />
      )}
    </div>
  );
}
