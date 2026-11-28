import { cn } from "../../lib/cn";

export type RuleVariant = "hairline" | "heavy" | "double";

const variants: Record<RuleVariant, string> = {
  hairline: "border-t border-rule",
  heavy: "border-t-2 border-ink",
  double: "border-t-[4px] border-double border-ink",
};

/** Horizontal rule: hairline between items, heavy/double to open a section like a masthead. */
export function Rule({
  variant = "hairline",
  className,
}: {
  variant?: RuleVariant;
  className?: string;
}) {
  return <hr className={cn("m-0 w-full border-0", variants[variant], className)} />;
}
