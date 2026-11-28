import { Fragment, type ReactNode } from "react";
import { splitByTerms, type NumberedNote, type NumberedSection } from "../../lib/report";
import { Mark, SectionLabel } from "../ui";

/** One margin note: the issue in red italics, the fix in plain type. */
function Note({ note }: { note: NumberedNote }) {
  const { n, suggestion } = note;
  return (
    <div role="note" id={`note-${n}`} className="note-leader scroll-mt-6 border-l border-pen pl-3 break-inside-avoid">
      <p className="font-mono text-label font-medium uppercase text-pen-deep">
        Note {n} · {suggestion.section}
      </p>
      <p className="mt-1 font-serif text-[0.9375rem] italic leading-snug text-pen-deep">{suggestion.issue}</p>
      <p className="mt-2 text-sm text-ink">
        <span className="mr-1.5 font-mono text-label uppercase text-ink-soft">Try</span>
        {suggestion.recommendation}
      </p>
    </div>
  );
}

/** A section of the resume on the left, its notes in the margin on the right. */
function Row({ notes, first, last, children }: { notes: NumberedNote[]; first: boolean; last: boolean; children: ReactNode }) {
  return (
    <div className="report-grid break-inside-avoid">
      <div
        className={
          "report-main border-x border-rule bg-paper-deep/50 px-5 py-5 print:bg-transparent sm:px-6 " +
          (first ? "border-t " : "") +
          (last ? "border-b " : "border-b ")
        }
      >
        {children}
      </div>
      {notes.length > 0 && (
        <div className="report-margin space-y-5 pb-6 pt-1 lg:pt-5 print:pt-5">
          {notes.map((note) => (
            <Note key={note.n} note={note} />
          ))}
        </div>
      )}
    </div>
  );
}

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  return (
    <>
      {splitByTerms(text, terms).map((part, i) =>
        part.hit ? (
          <Mark key={i} variant="match">
            {part.text}
          </Mark>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}

export function ResumeReview({
  sections,
  general,
  matchedSkills,
  filename,
}: {
  sections: NumberedSection[];
  general: NumberedNote[];
  matchedSkills: string[];
  filename: string;
}) {
  return (
    <section aria-labelledby="review-heading" className="py-10">
      <SectionLabel index="03" as="h2">
        <span id="review-heading">Your resume, marked up</span>
      </SectionLabel>
      <p className="mt-4 max-w-measure text-base text-ink-soft">
        Notes sit beside the section they're about. Skills the job asks for are{" "}
        <Mark variant="match">highlighted</Mark> where they appear in <span className="font-mono text-tag">{filename}</span>.
      </p>

      <div className="mt-8">
        {sections.map((s, i) => (
          <Row key={`${s.heading}-${i}`} notes={s.notes} first={i === 0} last={i === sections.length - 1 && general.length === 0}>
            <h3 className="font-mono text-label font-medium uppercase text-ink-soft">{s.heading}</h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">
              <Highlighted text={s.body} terms={matchedSkills} />
            </p>
          </Row>
        ))}

        {general.length > 0 && (
          <Row notes={general} first={sections.length === 0} last>
            <h3 className="font-mono text-label font-medium uppercase text-ink-soft">Not tied to a section</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              These notes are about something your resume doesn't have a section for yet.
            </p>
          </Row>
        )}
      </div>
    </section>
  );
}
