import type { ReactNode } from "react";
import { Annotation, Button, Mark, Rule, SectionLabel, Tag } from "../components/ui";
import { usePageTitle } from "../lib/usePageTitle";

const swatches = [
  { name: "paper", hex: "#F6F1E7", cls: "bg-paper", note: "page" },
  { name: "paper-deep", hex: "#EDE6D6", cls: "bg-paper-deep", note: "inset" },
  { name: "ink", hex: "#1B1A17", cls: "bg-ink", note: "text" },
  { name: "ink-soft", hex: "#57524A", cls: "bg-ink-soft", note: "secondary" },
  { name: "rule", hex: "#CFC6B1", cls: "bg-rule", note: "hairlines" },
  { name: "pen", hex: "#C8372D", cls: "bg-pen", note: "the one accent" },
  { name: "match", hex: "#3F6B4E", cls: "bg-match", note: "matched only" },
  { name: "match-deep", hex: "#2F5740", cls: "bg-match-deep", note: "text on green" },
];

function Section({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <section className="py-10">
      <SectionLabel index={index} as="h2">
        {title}
      </SectionLabel>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function DesignSystem() {
  usePageTitle("Design system – ResumeLens");
  return (
    <div>
      <h1 className="text-heading">Design system</h1>
      <p className="mt-3 max-w-measure text-ink-soft">
        An editor's red pen: warm paper, deep ink, one proofreader red, and a muted green for what
        already matches.
      </p>

      <Rule variant="hairline" className="mt-10" />

      <Section index="01" title="Palette">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
          {swatches.map((s) => (
            <li key={s.name}>
              <div className={`h-16 border border-ink/20 ${s.cls}`} />
              <p className="mt-2 font-mono text-tag text-ink">{s.name}</p>
              <p className="font-mono text-tag text-ink-soft">{s.hex}</p>
              <p className="text-sm text-ink-soft">{s.note}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Rule />

      <Section index="02" title="Typography">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-6">
            <p className="font-serif text-display font-medium">Fraunces, for headings</p>
            <p className="font-serif text-title">
              A quieter title, with <em>italic</em> for emphasis
            </p>
            <p className="max-w-measure text-base">
              Inter carries the body copy. It stays plain so the markup, not the typeface, does the
              talking. Lines are held to a comfortable measure so long suggestions stay readable.
            </p>
            <p className="font-mono text-tag">JetBrains Mono — python · fastapi · sql</p>
          </div>
          <dl className="space-y-3 font-mono text-tag text-ink-soft">
            <div>
              <dt className="text-pen-deep">display / heading / title</dt>
              <dd>Fraunces</dd>
            </div>
            <div>
              <dt className="text-pen-deep">base / lead / sm</dt>
              <dd>Inter</dd>
            </div>
            <div>
              <dt className="text-pen-deep">tag / label</dt>
              <dd>JetBrains Mono</dd>
            </div>
          </dl>
        </div>
      </Section>

      <Rule />

      <Section index="03" title="Marks">
        <p className="max-w-measure text-lead">
          Built <Mark variant="underline">REST APIs</Mark> in Python, but the resume never says{" "}
          <Mark variant="highlight">SQL</Mark>. Already covered:{" "}
          <Mark variant="match">FastAPI</Mark>.
        </p>
      </Section>

      <Rule />

      <Section index="04" title="Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Analyze resume</Button>
          <Button variant="secondary">Upload another</Button>
          <Button variant="link">See the full report</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm" variant="secondary">
            Small
          </Button>
        </div>
      </Section>

      <Rule />

      <Section index="05" title="Tags">
        <div className="flex flex-wrap gap-2">
          <Tag>python</Tag>
          <Tag tone="matched">fastapi</Tag>
          <Tag tone="matched">docker</Tag>
          <Tag tone="missing" meta="high">
            rest apis
          </Tag>
          <Tag tone="missing" meta="med">
            git
          </Tag>
          <Tag tone="missing" meta="low">
            graphql
          </Tag>
        </div>
      </Section>

      <Rule />

      <Section index="06" title="Rules">
        <div className="max-w-measure space-y-6">
          <div>
            <p className="mb-2 font-mono text-tag text-ink-soft">hairline</p>
            <Rule />
          </div>
          <div>
            <p className="mb-2 font-mono text-tag text-ink-soft">heavy</p>
            <Rule variant="heavy" />
          </div>
          <div>
            <p className="mb-2 font-mono text-tag text-ink-soft">double</p>
            <Rule variant="double" />
          </div>
        </div>
      </Section>

      <Rule />

      <Section index="07" title="Annotation">
        <div className="relative max-w-measure border border-rule bg-paper-deep/60 p-6 shadow-sheet">
          <p className="text-base">
            Built backend services with <Mark variant="match">FastAPI</Mark> on AWS. Worked with the
            team to ship features on schedule.
          </p>
          <Annotation placement="margin" label="Issue">
            “Worked with the team” says nothing. Name the endpoints you built.
          </Annotation>
        </div>
        <div className="mt-6 max-w-measure">
          <Annotation label="Try">
            Shipped 12 REST endpoints in FastAPI. Only write this if it's true.
          </Annotation>
        </div>
      </Section>
    </div>
  );
}
