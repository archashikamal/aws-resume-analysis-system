import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import type { ApiError } from "../../api/client";
import { cn } from "../../lib/cn";
import { Button } from "../ui";
import { ErrorNotice } from "./ErrorNotice";

/**
 * The backend answers with a single response, so there is no real progress to report.
 * These stages describe what the analysis does, in order, and advance on a timer as an
 * estimate; the last one holds until the response arrives. The active stage shows an
 * indeterminate stroke instead of a percentage, so we never imply precision we don't have.
 */
const STAGES = [
  "Loading your resume text",
  "Listing the skills the job asks for",
  "Checking your resume against that list",
  "Writing rewrite notes",
] as const;
const STAGE_STARTS_MS = [0, 1500, 5000, 10000];

export type AnalyzeStatus = "pending" | "success" | "error";

export function AnalyzingStep({
  status,
  jobTitle,
  error,
  onRetry,
  onEditJob,
  onNewResume,
}: {
  status: AnalyzeStatus;
  jobTitle: string;
  error: ApiError | null;
  onRetry: () => void;
  onEditJob: () => void;
  onNewResume: () => void;
}) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (status !== "pending") return;
    setActive(0);
    const timers = STAGE_STARTS_MS.slice(1).map((ms, i) => setTimeout(() => setActive(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [status]);

  if (status === "error" && error) {
    const resumeGone = error.code === "not_found";
    const title =
      error.code === "network_error"
        ? "Can't reach the server"
        : error.code === "upstream_error"
          ? "The analysis didn't finish"
          : resumeGone
            ? "That resume is gone"
            : "Something went wrong";
    return (
      <ErrorNotice title={title} message={error.message} details={error.details}>
        {resumeGone ? (
          <Button onClick={onNewResume}>Upload the resume again</Button>
        ) : (
          <>
            <Button onClick={onRetry}>Try again</Button>
            <Button variant="link" onClick={onEditJob}>
              Edit the job description
            </Button>
          </>
        )}
      </ErrorNotice>
    );
  }

  const complete = status === "success";
  return (
    <div aria-live="polite">
      <p className="font-mono text-label uppercase text-ink-soft">
        Reading against <span className="text-ink">{jobTitle}</span>
      </p>
      <ol className="mt-6 border-t border-rule">
        {STAGES.map((label, i) => {
          const done = complete || i < active;
          const current = !complete && i === active;
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className="border-b border-rule py-4"
            >
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center border",
                    done && "border-match bg-match text-paper",
                    current && "border-pen",
                    !done && !current && "border-rule",
                  )}
                >
                  {done ? (
                    <Check size={12} strokeWidth={3} />
                  ) : current ? (
                    <span className="h-2 w-2 bg-pen" />
                  ) : null}
                </span>
                <span
                  className={cn(
                    "text-base",
                    current ? "font-medium text-ink" : "text-ink-soft",
                  )}
                >
                  {label}
                  <span className="sr-only">{done ? " (done)" : current ? " (in progress)" : ""}</span>
                </span>
              </div>
              {current && (
                <div className="ml-9 mt-3 h-px overflow-hidden bg-rule" aria-hidden>
                  <div className="h-full w-[30%] animate-sweep bg-pen motion-reduce:animate-none" />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-sm text-ink-soft">
        Steps move on as time passes; the report appears when the analysis actually finishes.
      </p>
    </div>
  );
}
