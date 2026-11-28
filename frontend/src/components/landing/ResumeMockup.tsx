import type { ReactNode } from "react";
import { Annotation, Circled, Mark } from "../ui";

/** One block of the resume, with an optional editor's note in the margin (below it on phones). */
function Block({
  heading,
  note,
  children,
}: {
  heading: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 border-t border-rule py-4 first:border-t-0 first:pt-0 sm:grid-cols-[1fr_9.5rem] sm:gap-5">
      <div>
        <p className="mb-1.5 font-mono text-label uppercase text-ink-soft">{heading}</p>
        <div className="space-y-1.5 text-sm text-ink">{children}</div>
      </div>
      <div className="sm:pt-5">{note && <Annotation>{note}</Annotation>}</div>
    </div>
  );
}

export function ResumeMockup() {
  return (
    <figure aria-label="A sample resume with an editor's notes in red" className="m-0">
      <div className="relative border border-rule bg-paper-deep/50 p-5 shadow-sheet sm:p-7 lg:rotate-[0.6deg]">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-ink pb-3">
          <p className="font-serif text-2xl font-medium">Priya Raman</p>
          <p className="font-mono text-label uppercase text-ink-soft">Python Developer · Pune</p>
        </div>

        <Block heading="Summary">
          <p>Backend developer who likes building small, reliable services.</p>
        </Block>

        <Block heading="Experience" note="Vague. Name the endpoints. How many?">
          <p>
            Built backend services with <Mark variant="match">FastAPI</Mark> and deployed them on{" "}
            <Mark variant="match">AWS</Mark>.
          </p>
          <p>
            <Circled>Worked with the team</Circled> to ship features on schedule.
          </p>
        </Block>

        <Block heading="Skills" note="Add SQL here.">
          <p>
            Python, FastAPI, Django, Docker, AWS
            <span className="relative ml-0.5 inline-block font-serif italic text-pen-deep">
              , SQL
              <span aria-hidden className="absolute -bottom-3 left-0 text-xs not-italic leading-none">
                ^
              </span>
            </span>
          </p>
        </Block>

        <Block heading="Projects" note="Link the repo. Git isn't mentioned anywhere.">
          <p>
            Resume parser; two demo <Mark variant="underline">APIs</Mark> for a college fest.
          </p>
        </Block>
      </div>
      <figcaption className="mt-3 font-mono text-label uppercase text-ink-soft">
        Fictional resume, marked up by ResumeLens
      </figcaption>
    </figure>
  );
}
