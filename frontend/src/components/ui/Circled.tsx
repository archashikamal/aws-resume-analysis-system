import type { ReactNode } from "react";

/** A loose, hand-drawn red-pen loop around a word or phrase. Decorative. */
export function Circled({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block px-2">
      {children}
      <svg
        aria-hidden
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -left-2 -top-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] overflow-visible text-pen"
      >
        <path
          d="M9 24 C 4 9, 40 3, 72 5 C 98 8, 101 31, 70 36 C 38 41, 6 35, 7 17 C 8 10, 20 6, 32 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}
