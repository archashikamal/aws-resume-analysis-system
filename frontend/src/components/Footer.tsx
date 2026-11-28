import { Link } from "react-router-dom";
import { Rule, SectionLabel } from "./ui";

const linkClass = "hover:text-pen-deep hover:underline";

export default function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-6 pb-12 pt-8 print:hidden">
      <Rule variant="heavy" />
      <div className="grid gap-10 pt-8 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <p className="font-serif text-2xl font-medium tracking-tight">
            Resume<span className="italic text-pen">Lens</span>
          </p>
          <p className="mt-3 max-w-xs text-sm text-ink-soft">
            Reads your resume against a job description, marks the gaps, and says what to rewrite.
          </p>
        </div>

        <nav aria-label="Footer" className="md:col-span-3 md:col-start-7">
          <SectionLabel>Read</SectionLabel>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/#how" className={linkClass}>
                How it works
              </Link>
            </li>
            <li>
              <Link to="/#sample" className={linkClass}>
                Sample report
              </Link>
            </li>
            <li>
              <Link to="/#faq" className={linkClass}>
                Questions
              </Link>
            </li>
            <li>
              <Link to="/design" className={linkClass}>
                Design system
              </Link>
            </li>
          </ul>
        </nav>

        <div className="md:col-span-3">
          <SectionLabel>Scope</SectionLabel>
          <ul className="mt-3 space-y-2 text-sm text-ink-soft">
            <li>Text-based PDFs only</li>
            <li>Job descriptions pasted by you</li>
            <li>No job-portal connections</li>
            <li>Matched ÷ required, nothing fancier</li>
          </ul>
        </div>
      </div>
      <p className="mt-10 font-mono text-label uppercase text-ink-soft">
        Skill analysis runs on Amazon Bedrock
      </p>
    </footer>
  );
}
