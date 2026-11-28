import type { ReactNode } from "react";
import { SectionLabel } from "../ui";

export function SectionHeader({
  index,
  label,
  title,
  children,
}: {
  index: string;
  label: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="max-w-2xl">
      <SectionLabel index={index}>{label}</SectionLabel>
      <h2 className="mt-5 text-[2rem] leading-[2.3rem] tracking-tight sm:text-heading">{title}</h2>
      {children && <p className="mt-4 max-w-measure text-lead text-ink-soft">{children}</p>}
    </header>
  );
}
