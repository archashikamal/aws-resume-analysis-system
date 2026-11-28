import { Plus } from "lucide-react";
import { MAX_UPLOAD_MB } from "../../lib/limits";
import { Reveal } from "../Reveal";
import { SectionHeader } from "./SectionHeader";

const faqs = [
  {
    q: "What kind of PDF does it accept?",
    a: `A text-based PDF, up to ${MAX_UPLOAD_MB} MB. If you can highlight the words in your PDF viewer, it's text-based. A scan or a photo of a printed page has no text to read, so it's rejected with a message saying so. Export your resume again from Word or Google Docs and it will work.`,
  },
  {
    q: "Can I link a job from LinkedIn or Indeed?",
    a: "No. You paste the job description yourself. That keeps the comparison on the exact posting you care about, and it works the same for postings that were emailed to you or printed on a campus notice.",
  },
  {
    q: "How is the match percentage worked out?",
    a: "Required skills your resume shows, divided by the required skills in the job description. Four of seven is 57%. There are no weights or hidden points; the number is there to orient you, and the missing-skills list is the part to act on.",
  },
  {
    q: "Can the AI invent skills I don't have?",
    a: "It's instructed to use only what's written in your resume and the job description, and its advice is never to claim a skill you lack. It can still misread a line, though. Treat the report as a careful second reader, and check each note against your own work.",
  },
  {
    q: "Where does my resume go?",
    a: "Your PDF is saved to Amazon S3, and the extracted text and your reports are kept in the app's database. To produce a report, the text is sent to Amazon Bedrock. Nothing is sent to job sites.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-8 py-16 md:py-24">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <Reveal className="lg:col-span-4">
          <SectionHeader index="04" label="Questions" title="Plain answers." />
        </Reveal>

        <Reveal className="lg:col-span-7 lg:col-start-6">
          <div className="border-t-2 border-ink">
            {faqs.map((f) => (
              <details key={f.q} className="group border-b border-rule">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="font-serif text-[1.25rem] leading-snug">{f.q}</span>
                  <Plus
                    aria-hidden
                    size={18}
                    className="mt-1.5 shrink-0 text-pen transition-transform duration-200 group-open:rotate-45"
                  />
                </summary>
                <p className="max-w-measure pb-6 text-base text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
