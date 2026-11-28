import { Check } from "lucide-react";
import { cn } from "../../lib/cn";

export type FlowStep = 1 | 2 | 3;

const LABELS = ["Resume", "Job", "Analysis"] as const;

/** Where you are in the three-step flow. Purely an indicator; navigation uses the Back buttons. */
export function FlowSteps({ current }: { current: FlowStep }) {
  return (
    <ol aria-label="Progress" className="flex items-center gap-2 sm:gap-5">
      {LABELS.map((label, i) => {
        const n = (i + 1) as FlowStep;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-5" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "flex items-center gap-1.5 border-b-2 pb-1.5 font-mono text-label uppercase sm:gap-2",
                active ? "border-pen text-ink" : "border-transparent text-ink-soft",
              )}
            >
              {done ? (
                <Check aria-hidden size={13} strokeWidth={2.5} className="text-match" />
              ) : (
                <span className={active ? "text-pen-deep" : undefined}>{`0${n}`}</span>
              )}
              <span>{label}</span>
              {done && <span className="sr-only"> (done)</span>}
            </span>
            {n < 3 && <span aria-hidden className="h-px w-3 bg-rule sm:w-12" />}
          </li>
        );
      })}
    </ol>
  );
}
