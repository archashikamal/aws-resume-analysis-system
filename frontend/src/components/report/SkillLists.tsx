import { Check } from "lucide-react";
import type { AnalysisResult } from "../../api/types";
import {
  IMPORTANCE_NOTE,
  noteMentioning,
  sectionsMentioning,
  type NumberedNote,
  type NumberedSection,
} from "../../lib/report";
import { SectionLabel } from "../ui";
import { ImportanceMarker } from "./ImportanceMarker";

interface Props {
  result: AnalysisResult;
  numbered: { sections: NumberedSection[]; general: NumberedNote[] };
}

export function SkillLists({ result, numbered }: Props) {
  return (
    <section aria-labelledby="skills-heading" className="py-10 print:py-6">
      <SectionLabel index="01" as="h2">
        <span id="skills-heading">Skills</span>
      </SectionLabel>

      <div className="mt-6 grid gap-12 lg:grid-cols-2 lg:gap-16 print:grid-cols-2 print:gap-10 print:break-inside-avoid">
        <div>
          <h3 className="flex items-baseline gap-3 font-serif text-title">
            Matched <span className="font-mono text-tag text-match">{result.matched_skills.length}</span>
          </h3>
          {result.matched_skills.length ? (
            <ul className="mt-3 border-t-2 border-match">
              {result.matched_skills.map((skill) => {
                const where = sectionsMentioning(skill, numbered.sections);
                return (
                  <li
                    key={skill}
                    className="flex items-baseline justify-between gap-4 border-b border-rule py-3 break-inside-avoid"
                  >
                    <span className="flex items-baseline gap-2.5 font-medium">
                      <Check aria-hidden size={14} strokeWidth={2.5} className="shrink-0 translate-y-0.5 text-match" />
                      {skill}
                    </span>
                    {where.length > 0 && (
                      <span className="text-right font-mono text-tag text-ink-soft">
                        in {where.slice(0, 2).join(", ")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 border-t-2 border-match pt-3 text-base text-ink-soft">
              None of the required skills were found on this resume.
            </p>
          )}
        </div>

        <div>
          <h3 className="flex items-baseline gap-3 font-serif text-title">
            Missing <span className="font-mono text-tag text-pen-deep">{result.missing_skills.length}</span>
          </h3>
          {result.missing_skills.length ? (
            <ul className="mt-3 border-t-2 border-pen">
              {result.missing_skills.map((m) => {
                const note = noteMentioning(m.skill, numbered);
                return (
                  <li key={m.skill} className="border-b border-rule py-3 break-inside-avoid">
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-3 font-medium">
                        <ImportanceMarker importance={m.importance} />
                        {m.skill}
                      </span>
                      <span className="font-mono text-label uppercase text-pen-deep">{m.importance}</span>
                    </div>
                    <p className="mt-1 pl-[1.65rem] font-serif text-sm italic text-pen-deep">
                      {IMPORTANCE_NOTE[m.importance]}
                      {note && (
                        <>
                          {" "}
                          <a href={`#note-${note.n}`} className="font-mono text-tag not-italic underline underline-offset-2">
                            See note {note.n}
                          </a>
                        </>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 border-t-2 border-pen pt-3 text-base text-ink-soft">
              Nothing missing. Every required skill appears.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
