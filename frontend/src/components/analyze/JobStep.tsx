import { ArrowRight } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { cn } from "../../lib/cn";
import { formatNumber } from "../../lib/format";
import { JD_MAX, JD_MIN, TITLE_MAX } from "../../lib/limits";
import { Button } from "../ui";

export interface JobInput {
  title: string;
  description: string;
}

const field =
  "w-full border bg-paper px-3 py-2.5 text-base text-ink placeholder:text-ink-faint " +
  "focus:border-pen focus:outline-none focus:ring-1 focus:ring-pen";

function validate({ title, description }: JobInput) {
  const t = title.trim().length;
  const d = description.trim().length;
  return {
    title: t === 0 ? "Add the job title." : t > TITLE_MAX ? `Keep the title under ${TITLE_MAX} characters.` : null,
    description:
      d < JD_MIN
        ? `Paste more of the posting: at least ${JD_MIN} characters (you have ${d}).`
        : d > JD_MAX
          ? `That's ${formatNumber(d - JD_MAX)} characters over the ${formatNumber(JD_MAX)} limit. Trim it to the responsibilities and requirements.`
          : null,
  };
}

export function JobStep({
  value,
  onChange,
  onBack,
  onSubmit,
}: {
  value: JobInput;
  onChange: (v: JobInput) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const [attempted, setAttempted] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);

  const errors = validate(value);
  const descLen = value.description.trim().length;
  const over = descLen > JD_MAX;
  const showTitleError = attempted && errors.title;
  const showDescError = (attempted || over) && errors.description;

  function submit(e: FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (errors.title) return titleRef.current?.focus();
    if (errors.description) return descRef.current?.focus();
    onSubmit();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <div>
        <label htmlFor="job-title" className="font-mono text-label font-medium uppercase text-ink-soft">
          Job title
        </label>
        <input
          ref={titleRef}
          id="job-title"
          type="text"
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
          placeholder="e.g. Python Developer"
          aria-invalid={Boolean(showTitleError)}
          aria-describedby={showTitleError ? "job-title-error" : undefined}
          className={cn(field, "mt-2", showTitleError ? "border-pen" : "border-ink/40")}
        />
        {showTitleError && (
          <p id="job-title-error" className="mt-2 text-sm text-pen-deep">
            {errors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="job-desc" className="font-mono text-label font-medium uppercase text-ink-soft">
          Job description
        </label>
        <textarea
          ref={descRef}
          id="job-desc"
          rows={12}
          value={value.description}
          onChange={(e) => onChange({ ...value, description: e.target.value })}
          placeholder="Paste the full posting here: responsibilities, requirements, and nice-to-haves."
          aria-invalid={Boolean(showDescError)}
          aria-describedby={`job-desc-count${showDescError ? " job-desc-error" : ""}`}
          className={cn(field, "mt-2 resize-y leading-relaxed", showDescError ? "border-pen" : "border-ink/40")}
        />
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          {showDescError ? (
            <p id="job-desc-error" className="text-sm text-pen-deep">
              {errors.description}
            </p>
          ) : (
            <p className="text-sm text-ink-soft">The whole posting works best, requirements included.</p>
          )}
          <p
            id="job-desc-count"
            aria-live="polite"
            className={cn("font-mono text-tag", over ? "text-pen-deep" : "text-ink-soft")}
          >
            {formatNumber(descLen)} / {formatNumber(JD_MAX)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Button type="submit">
          Analyze
          <ArrowRight aria-hidden size={16} />
        </Button>
        <Button variant="link" onClick={onBack}>
          Back to resume
        </Button>
      </div>
    </form>
  );
}
