import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type MarkVariant = "underline" | "highlight" | "match";

// Full class names so Tailwind can see them (dynamic `mark-${v}` would be purged).
const variants: Record<MarkVariant, string> = {
  underline: "mark-underline",
  highlight: "mark-highlight",
  match: "mark-match",
};

/** Inline editor's mark on a key word: red underline, red highlighter, or green highlighter. */
export function Mark({
  variant = "underline",
  children,
  className,
}: {
  variant?: MarkVariant;
  children: ReactNode;
  className?: string;
}) {
  return <mark className={cn(variants[variant], className)}>{children}</mark>;
}
