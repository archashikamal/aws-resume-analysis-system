import { Reveal } from "../Reveal";
import { SectionLabel } from "../ui";
import { SectionHeader } from "./SectionHeader";

interface Audience {
  label: string;
  title: string;
  lead: string;
  points: string[];
}

const audiences: Audience[] = [
  {
    label: "For students",
    title: "Before you apply",
    lead: "Paste the posting you actually want. See which required skills your resume never mentions, and what to change in the wording.",
    points: [
      "Find the gap before a recruiter does.",
      "Advice never tells you to claim a skill you don't have. It points you to learn it, or to surface related work you've really done.",
      "Reports are saved, so you can run a revised draft and see what moved.",
    ],
  },
  {
    label: "For placement coordinators",
    title: "Before a campus drive",
    lead: "Paste the company's job description, then run a student's resume against it to see exactly what's missing.",
    points: [
      "Give a student “add SQL to Skills and describe the query work in your project” instead of “improve your resume.”",
      "The same description works for every student, one resume at a time.",
      "Past reports stay in history, so you can pick a conversation back up.",
    ],
  },
];

export function Audiences() {
  return (
    <section id="who" className="scroll-mt-8 py-16 md:py-24">
      <Reveal>
        <SectionHeader index="03" label="Who it's for" title="Written for two kinds of reader." />
      </Reveal>

      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-0">
        {audiences.map((a, i) => (
          <Reveal
            key={a.label}
            delay={i * 100}
            className={i === 1 ? "lg:border-l lg:border-rule lg:pl-12" : "lg:pr-12"}
          >
            <SectionLabel>{a.label}</SectionLabel>
            <h3 className="mt-4 text-title">{a.title}</h3>
            <p className="mt-3 max-w-measure text-base text-ink-soft">{a.lead}</p>
            <ul className="mt-6 border-t border-rule">
              {a.points.map((p) => (
                <li key={p} className="max-w-measure border-b border-rule py-3 text-base">
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
