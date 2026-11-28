import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

interface SectionLabelProps {
  /** Section number, shown in red: "01". */
  index?: string;
  as?: "p" | "h2" | "h3";
  children: ReactNode;
  className?: string;
}

/** Mono uppercase running head, e.g. "01 — Matched skills". */
export function SectionLabel({ index, as: Tag = "p", children, className }: SectionLabelProps) {
  return (
    <Tag
      className={cn(
        "flex items-center gap-3 font-mono text-label font-medium uppercase text-ink-soft",
        className,
      )}
    >
      {index && <span className="text-pen-deep">{index}</span>}
      {index && <span aria-hidden className="h-px w-6 bg-rule" />}
      <span>{children}</span>
    </Tag>
  );
}
