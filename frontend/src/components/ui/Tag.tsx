import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type TagTone = "neutral" | "matched" | "missing";

interface TagProps {
  tone?: TagTone;
  /** Small secondary text after a divider, e.g. importance: "HIGH". */
  meta?: string;
  children: ReactNode;
  className?: string;
}

const tones: Record<TagTone, string> = {
  neutral: "border-ink/40 border-solid text-ink",
  matched: "border-match border-solid bg-match-wash text-match-deep",
  // dashed edge = a gap in the page
  missing: "border-pen border-dashed text-pen-deep",
};

/** A skill label. Mono type, sharp corners, hairline edge. */
export function Tag({ tone = "neutral", meta, children, className }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-tag",
        tones[tone],
        className,
      )}
    >
      {tone === "matched" && <Check aria-hidden size={12} strokeWidth={2.5} />}
      {children}
      {meta && (
        <>
          <span aria-hidden className="h-3 w-px bg-current opacity-40" />
          <span className="text-label uppercase">{meta}</span>
        </>
      )}
    </span>
  );
}
