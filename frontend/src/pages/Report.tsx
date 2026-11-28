import { ArrowLeft, Download } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useAnalysis } from "../api/hooks";
import { ErrorNotice } from "../components/analyze/ErrorNotice";
import { ExperienceFound } from "../components/report/ExperienceFound";
import { ReportSkeleton } from "../components/report/ReportSkeleton";
import { ResumeReview } from "../components/report/ResumeReview";
import { ScoreBlock } from "../components/report/ScoreBlock";
import { SkillLists } from "../components/report/SkillLists";
import { Button, Rule, SectionLabel, buttonClasses } from "../components/ui";
import { formatDate } from "../lib/format";
import { numberNotes } from "../lib/report";
import { usePageTitle } from "../lib/usePageTitle";

function NotFound() {
  return (
    <section className="max-w-2xl py-6">
      <SectionLabel>Report</SectionLabel>
      <h1 className="mt-5 text-heading">No report with that number.</h1>
      <p className="mt-4 max-w-measure text-lead text-ink-soft">
        It may have been mistyped, or it was never saved. Your earlier analyses are in History.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Link to="/history" className={buttonClasses()}>
          Open history
        </Link>
        <Link to="/analyze" className={buttonClasses({ variant: "link" })}>
          Run a new analysis
        </Link>
      </div>
    </section>
  );
}

export default function Report() {
  const { id } = useParams();
  const analysisId = id && /^\d+$/.test(id) ? Number(id) : null;
  const query = useAnalysis(analysisId);
  const loaded = query.data;
  const numbered = useMemo(() => (loaded ? numberNotes(loaded) : null), [loaded]);

  // The tab title doubles as the default file name when the report is saved as PDF.
  const notFound = analysisId === null || query.error?.status === 404;
  usePageTitle(
    notFound
      ? "Report not found – ResumeLens"
      : loaded
        ? `ResumeLens report – ${loaded.job_title}`
        : "Report – ResumeLens",
  );

  if (analysisId === null) return <NotFound />;
  if (query.isPending) return <ReportSkeleton />;
  if (query.isError) {
    if (query.error.status === 404) return <NotFound />;
    return (
      <div className="max-w-2xl">
        <ErrorNotice
          title={query.error.code === "network_error" ? "Can't reach the server" : "Couldn't load this report"}
          message={query.error.message}
        >
          <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
            {query.isFetching ? "Trying…" : "Try again"}
          </Button>
          <Link to="/history" className={buttonClasses({ variant: "link" })}>
            Back to history
          </Link>
        </ErrorNotice>
      </div>
    );
  }

  const data = query.data;
  const notes = numbered!;
  const noteCount = notes.sections.reduce((n, s) => n + s.notes.length, 0) + notes.general.length;

  return (
    <article>
      <Link
        to="/history"
        className="mb-6 inline-flex items-center gap-2 font-mono text-label uppercase text-ink-soft hover:text-pen-deep print:hidden"
      >
        <ArrowLeft aria-hidden size={14} /> History
      </Link>

      {/* Only appears on paper */}
      <p className="mb-4 hidden font-mono text-label uppercase text-ink-soft print:block">
        ResumeLens · Report #{data.id}
      </p>

      <header className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
        <div className="min-w-0 max-w-3xl">
          <SectionLabel>Report #{data.id}</SectionLabel>
          <h1 className="mt-4 text-[2.25rem] leading-[1.05] tracking-tight sm:text-display">{data.job_title}</h1>
          <p className="mt-4 font-mono text-tag text-ink-soft">
            {data.resume_filename} · {formatDate(data.created_at)}
          </p>
        </div>
        <div className="print:hidden">
          <Button onClick={() => window.print()}>
            <Download aria-hidden size={16} />
            Download report
          </Button>
          <p className="mt-2 max-w-[16rem] text-sm text-ink-soft">
            Opens your print dialog. Choose “Save as PDF”.
          </p>
        </div>
      </header>

      <Rule variant="double" className="mt-8" />
      <ScoreBlock result={data.result} noteCount={noteCount} />
      <Rule />
      <SkillLists result={data.result} numbered={notes} />
      <Rule />
      <ExperienceFound items={data.result.relevant_experience} />
      <Rule />
      <ResumeReview
        sections={notes.sections}
        general={notes.general}
        matchedSkills={data.result.matched_skills}
        filename={data.resume_filename}
      />
    </article>
  );
}
