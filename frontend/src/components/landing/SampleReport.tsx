import { Reveal } from "../Reveal";
import { Annotation, Mark, Rule, SectionLabel, Tag } from "../ui";
import { SectionHeader } from "./SectionHeader";

const suggestions = [
  {
    section: "Skills",
    issue: "SQL isn't listed, and no database work appears anywhere.",
    fix: "If you've used a database, name it in Skills and in the bullet where you used it. If not, build one small project on SQLite or PostgreSQL first.",
  },
  {
    section: "Experience",
    issue: "FastAPI is mentioned, but the API work isn't described.",
    fix: "Say what you built: the endpoints, what they served, roughly how many. Only write it if it's true.",
  },
  {
    section: "Projects",
    issue: "Nothing shows version control, which this role expects.",
    fix: "Add Git to Skills and link your repositories in the header, so the reader can see your commits.",
  },
];

export function SampleReport() {
  return (
    <section id="sample" className="scroll-mt-8 py-16 md:py-24">
      <Reveal>
        <SectionHeader
          index="02"
          label="Sample report"
          title="What the report looks like."
        >
          This one is for a Python Developer posting that asks for REST APIs, Git and SQL. The
          resume is fictional; the layout is real.
        </SectionHeader>
      </Reveal>

      <Reveal className="mt-12">
        <article className="border border-rule bg-paper-deep/50 p-6 shadow-sheet sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-4">
            <p className="font-serif text-2xl">Python Developer</p>
            <p className="font-mono text-label uppercase text-pen-deep">Sample · example data</p>
          </div>
          <Rule variant="heavy" />

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="font-serif text-[5.5rem] font-light leading-none tracking-tight">
                57<span className="text-[3rem] text-ink-soft">%</span>
              </p>
              <p className="mt-3 text-base">
                <Mark variant="underline">4 of 7</Mark> required skills appear on the resume.
              </p>
              <p className="mt-3 max-w-xs font-mono text-label uppercase text-ink-soft">
                Matched ÷ required. That's the whole formula.
              </p>
            </div>

            <div className="space-y-8 lg:col-span-8">
              <div>
                <SectionLabel>Matched</SectionLabel>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["python", "fastapi", "aws", "docker"].map((s) => (
                    <Tag key={s} tone="matched">
                      {s}
                    </Tag>
                  ))}
                </div>
              </div>

              <div>
                <SectionLabel>Missing</SectionLabel>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Tag tone="missing" meta="high">
                    rest apis
                  </Tag>
                  <Tag tone="missing" meta="high">
                    sql
                  </Tag>
                  <Tag tone="missing" meta="med">
                    git
                  </Tag>
                </div>
              </div>

              <div>
                <SectionLabel>What already fits</SectionLabel>
                <ul className="mt-3 space-y-2 text-base">
                  <li>
                    Built and deployed backend services in Python with{" "}
                    <Mark variant="match">FastAPI</Mark> on AWS.
                  </li>
                  <li>Containerized applications with Docker for repeatable deployments.</li>
                </ul>
              </div>
            </div>
          </div>

          <Rule className="mt-10" />

          <div className="mt-8">
            <SectionLabel>Where to change the resume</SectionLabel>
            <ul className="mt-2">
              {suggestions.map((s) => (
                <li
                  key={s.section}
                  className="grid gap-3 border-b border-rule py-5 last:border-b-0 md:grid-cols-12 md:gap-8"
                >
                  <p className="font-mono text-label uppercase text-ink-soft md:col-span-2 md:pt-1">
                    {s.section}
                  </p>
                  <p className="text-base md:col-span-5">{s.issue}</p>
                  <div className="md:col-span-5">
                    <Annotation label="Try">{s.fix}</Annotation>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </Reveal>
    </section>
  );
}
