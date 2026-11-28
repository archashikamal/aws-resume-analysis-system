import { SectionLabel } from "../ui";

export function ExperienceFound({ items }: { items: string[] }) {
  return (
    <section aria-labelledby="fits-heading" className="py-10 print:break-inside-avoid print:py-6">
      <SectionLabel index="02" as="h2">
        <span id="fits-heading">What already fits</span>
      </SectionLabel>
      <p className="mt-4 max-w-measure text-base text-ink-soft">
        Lines from your resume that speak to what this job asks for.
      </p>

      {items.length ? (
        <ul className="mt-6 grid gap-x-12 gap-y-5 lg:grid-cols-2 print:grid-cols-2">
          {items.map((item) => (
            <li key={item} className="border-l-2 border-match pl-4 text-base break-inside-avoid">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 border border-dashed border-ink/40 px-5 py-6 text-base text-ink-soft">
          No lines in this resume stood out as relevant to the role. The notes below suggest where to start.
        </p>
      )}
    </section>
  );
}
