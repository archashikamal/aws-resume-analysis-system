import { MAX_UPLOAD_MB } from "../../lib/limits";
import { Reveal } from "../Reveal";
import { SectionHeader } from "./SectionHeader";

const steps = [
  {
    n: "01",
    title: "Upload your resume",
    body: `A text-based PDF, up to ${MAX_UPLOAD_MB} MB. If you can select the words with your cursor, it will work. Scanned pages won't, and the app says so instead of guessing.`,
  },
  {
    n: "02",
    title: "Paste the job description",
    body: "Copy it from wherever the posting lives and paste it in. You decide exactly what your resume gets compared against; nothing is pulled from job sites.",
  },
  {
    n: "03",
    title: "Both get read for skills",
    body: "ResumeLens lists the skills the job asks for, lists the skills your resume actually shows, and checks one list against the other.",
  },
  {
    n: "04",
    title: "Read the gap report",
    body: "Matched skills, missing skills ranked high, medium or low, the parts of your experience that fit the role, and a rewrite note for each section that needs one.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-8 py-16 md:py-24">
      <Reveal>
        <SectionHeader index="01" label="How it works" title="Four steps, about as long as a coffee.">
          No account forms, no scoring rubric to decode. You get the list of gaps and what to do
          about them.
        </SectionHeader>
      </Reveal>

      <ol className="mt-12 border-b border-rule">
        {steps.map((s) => (
          <li key={s.n}>
            <Reveal className="grid gap-3 border-t border-rule py-8 md:grid-cols-12 md:gap-8 md:py-10">
              <span
                aria-hidden
                className="font-serif text-[3.5rem] font-light leading-none text-pen md:col-span-2 md:text-[4.5rem]"
              >
                {s.n}
              </span>
              <h3 className="text-title md:col-span-4 md:pt-2">{s.title}</h3>
              <p className="max-w-measure text-base text-ink-soft md:col-span-5 md:col-start-8 md:pt-2">
                {s.body}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
