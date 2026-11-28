import type { AnalysisResult } from "../../api/types";
import { priorityLine } from "../../lib/report";
import { Mark } from "../ui";

/** The match percentage as type, not as a chart. */
export function ScoreBlock({ result, noteCount }: { result: AnalysisResult; noteCount: number }) {
  const total = result.required_skills.length;
  const stats: [string, number][] = [
    ["Matched", result.matched_skills.length],
    ["Missing", result.missing_skills.length],
    ["Notes", noteCount],
  ];

  return (
    <section aria-label="Match summary" className="grid gap-8 py-10 lg:grid-cols-12 lg:items-end lg:gap-10 print:grid-cols-12 print:items-end print:gap-8 print:py-5">
      <p className="font-serif text-[8rem] font-light leading-[0.8] tracking-tighter sm:text-[11rem] lg:col-span-6 lg:text-[13rem] print:col-span-6 print:text-[8rem]">
        {Math.round(result.match_percentage)}
        <span className="ml-1 align-top text-[0.34em] tracking-normal text-ink-soft">%</span>
      </p>

      <div className="lg:col-span-6 lg:pb-3 print:col-span-6">
        {total > 0 && (
          <p className="font-serif text-title">
            <Mark variant="underline">
              {result.matched_skills.length} of {total}
            </Mark>{" "}
            required skills appear on your resume.
          </p>
        )}
        <p className="mt-4 max-w-measure text-base text-ink-soft">{priorityLine(result)}</p>

        <dl className="mt-6 flex divide-x divide-rule border-y border-rule">
          {stats.map(([label, n]) => (
            <div key={label} className="flex-1 px-4 py-3 first:pl-0">
              <dt className="font-mono text-label uppercase text-ink-soft">{label}</dt>
              <dd className="font-serif text-title">{n}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 font-mono text-label uppercase text-ink-soft">
          Matched ÷ required. No weighting.
        </p>
      </div>
    </section>
  );
}
