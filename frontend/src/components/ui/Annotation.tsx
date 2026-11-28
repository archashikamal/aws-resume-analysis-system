import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

interface AnnotationProps {
  /** Short mono caption above the note, e.g. "Issue" or "Try". */
  label?: string;
  /**
   * "inline": a note under the text.
   * "margin": on large screens, hangs in the right margin of the nearest `relative`
   * parent with a leader line; falls back to inline on small screens.
   */
  placement?: "inline" | "margin";
  children: ReactNode;
  className?: string;
}

/** An editor's margin note: italic serif in red, with a hairline bar. */
export function Annotation({ label, placement = "inline", children, className }: AnnotationProps) {
  return (
    <div
      role="note"
      className={cn(
        "border-l border-pen pl-3",
        placement === "margin" &&
          "lg:absolute lg:left-full lg:top-0 lg:ml-10 lg:w-56 " +
            "lg:before:absolute lg:before:-left-10 lg:before:top-3 lg:before:h-px lg:before:w-9 lg:before:bg-pen",
        className,
      )}
    >
      {label && (
        <p className="mb-1 font-mono text-label font-medium uppercase text-pen-deep">{label}</p>
      )}
      <p className="font-serif text-[0.9375rem] italic leading-snug text-pen-deep">{children}</p>
    </div>
  );
}
