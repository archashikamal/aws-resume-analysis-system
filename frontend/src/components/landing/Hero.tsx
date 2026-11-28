import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../Reveal";
import { Mark, buttonClasses } from "../ui";
import { ResumeMockup } from "./ResumeMockup";

export function Hero() {
  return (
    <section className="grid gap-14 pb-16 pt-4 md:pb-24 lg:grid-cols-12 lg:gap-8 lg:pt-10">
      <div className="lg:col-span-7">
        <Reveal>
          <h1 className="text-display">
            Find what your resume <Mark variant="underline">doesn't say</Mark> yet.
          </h1>
          <p className="mt-7 max-w-measure text-lead text-ink-soft">
            Upload your resume as a text PDF and paste the job description. ResumeLens marks the
            required skills you already show, flags the ones you never mention, and tells you which
            line to rewrite.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link to="/analyze" className={buttonClasses({ className: "group" })}>
              Analyze my resume
              <ArrowRight
                aria-hidden
                size={16}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
            <a href="#sample" className={buttonClasses({ variant: "link" })}>
              See a sample report
            </a>
          </div>
          <p className="mt-8 font-mono text-label uppercase text-ink-soft">
            Text-based PDFs only · You paste the job description
          </p>
        </Reveal>
      </div>

      <div className="lg:col-span-5 lg:mt-16">
        <Reveal delay={120}>
          <ResumeMockup />
        </Reveal>
      </div>
    </section>
  );
}
