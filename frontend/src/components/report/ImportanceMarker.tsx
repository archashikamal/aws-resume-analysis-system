import type { Importance } from "../../api/types";
import { cn } from "../../lib/cn";
import { IMPORTANCE_LEVEL } from "../../lib/report";

/** Three small bars, filled to the importance level. The label is spelled out for screen readers. */
export function ImportanceMarker({ importance }: { importance: Importance }) {
  const level = IMPORTANCE_LEVEL[importance];
  return (
    <span role="img" aria-label={`${importance} importance`} className="inline-flex items-end gap-0.5">
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("w-1.5", i <= level ? "bg-pen" : "bg-rule")} style={{ height: 6 + i * 3 }} />
      ))}
    </span>
  );
}
