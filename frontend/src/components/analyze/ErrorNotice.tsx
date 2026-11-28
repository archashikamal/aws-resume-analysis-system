import type { ReactNode } from "react";
import type { FieldError } from "../../api/types";

/**
 * A problem, in the editor's voice: a red margin rule, a mono label, the message in italic
 * serif (like a note in the margin), then what the person can do next. No box, no warning icon.
 */
export function ErrorNotice({
  title,
  message,
  details,
  children,
}: {
  title: string;
  message: string;
  details?: FieldError[];
  /** Action buttons */
  children?: ReactNode;
}) {
  return (
    <div role="alert" className="max-w-2xl border-l-2 border-pen py-1 pl-5">
      <p className="font-mono text-label font-medium uppercase text-pen-deep">{title}</p>
      <p className="mt-2 font-serif text-[1.25rem] italic leading-snug text-ink">{message}</p>
      {details && details.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-ink-soft">
          {details.map((d) => (
            <li key={`${d.field}-${d.message}`}>
              <span className="font-mono text-tag text-pen-deep">{d.field}</span> {d.message}
            </li>
          ))}
        </ul>
      )}
      {children && <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>}
    </div>
  );
}
