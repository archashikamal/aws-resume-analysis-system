import { Link } from "react-router-dom";
import { useAnalysisHistory } from "../api/hooks";
import type { AnalysisSummary } from "../api/types";
import { ErrorNotice } from "../components/analyze/ErrorNotice";
import { Button, Rule, SectionLabel, buttonClasses } from "../components/ui";
import { cn } from "../lib/cn";
import { formatDate } from "../lib/format";
import { usePageTitle } from "../lib/usePageTitle";

function Row({ a }: { a: AnalysisSummary }) {
  return (
    <li>
      <Link
        to={`/report/${a.id}`}
        className="group grid items-center gap-x-8 gap-y-2 border-b border-rule px-1 py-5 transition-colors hover:bg-paper-deep/60 md:grid-cols-12"
      >
        <span className="font-mono text-tag text-ink-soft md:col-span-2">{formatDate(a.created_at)}</span>
        <span className="min-w-0 md:col-span-6">
          <span className="block font-serif text-title decoration-pen decoration-2 underline-offset-4 group-hover:underline">
            {a.job_title}
          </span>
          <span className="mt-0.5 block truncate text-sm text-ink-soft">{a.resume_filename}</span>
        </span>
        <span className="font-mono text-tag text-ink-soft md:col-span-2">
          {a.matched_count} of {a.required_count} skills
        </span>
        <span className="font-serif text-[2.5rem] font-light leading-none md:col-span-2 md:text-right">
          {Math.round(a.match_percentage)}
          <span className="text-[0.45em] text-ink-soft">%</span>
        </span>
      </Link>
    </li>
  );
}

/** An empty line on ruled paper: where text will go. */
function Line({ className }: { className?: string }) {
  return <div className={cn("h-5 border-b border-rule", className)} />;
}

function HistorySkeleton() {
  return (
    <div role="status" className="border-t border-rule">
      <span className="sr-only">Loading history…</span>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="grid items-center gap-x-8 gap-y-3 border-b border-rule px-1 py-6 md:grid-cols-12">
            <Line className="w-20 md:col-span-2" />
            <div className="space-y-3 md:col-span-6">
              <Line className="h-7 w-2/3" />
              <Line className="w-1/3" />
            </div>
            <Line className="w-24 md:col-span-2" />
            <Line className="h-9 w-16 md:col-span-2 md:justify-self-end" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function History() {
  usePageTitle("History – ResumeLens");
  const q = useAnalysisHistory();
  const rows = q.data?.pages.flat() ?? [];
  // A failed "Show older" also flips the query to its error state, but keeps the rows we have.
  const { error, isFetchNextPageError } = q;

  return (
    <div>
      <SectionLabel>History</SectionLabel>
      <h1 className="mt-5 text-heading">Past analyses</h1>
      <p className="mt-3 max-w-measure text-lead text-ink-soft">Newest first. Open one to read the full report.</p>

      <Rule variant="heavy" className="mt-8" />

      {q.isPending ? (
        <HistorySkeleton />
      ) : q.isError && !q.data ? (
        <div className="mt-8 max-w-2xl">
          <ErrorNotice
            title={error?.code === "network_error" ? "Can't reach the server" : "Couldn't load your history"}
            message={error?.message ?? "Please try again."}
          >
            <Button onClick={() => void q.refetch()} disabled={q.isFetching}>
              {q.isFetching ? "Trying…" : "Try again"}
            </Button>
          </ErrorNotice>
        </div>
      ) : rows.length === 0 ? (
        <div>
          {/* an empty ledger: the first row says so, the rest are waiting for entries */}
          <div className="grid items-baseline gap-x-8 gap-y-2 border-b border-rule px-1 py-6 md:grid-cols-12">
            <span aria-hidden className="font-mono text-tag text-ink-soft md:col-span-2">
              —
            </span>
            <div className="md:col-span-8">
              <p className="font-serif text-title italic">Nothing here yet.</p>
              <p className="mt-2 max-w-measure text-base text-ink-soft">
                Each time you compare a resume with a job description, the report is saved and listed
                here.
              </p>
              <Link to="/analyze" className={buttonClasses({ className: "mt-6" })}>
                Analyze a resume
              </Link>
            </div>
          </div>
          {[0, 1].map((i) => (
            <div key={i} aria-hidden className="h-16 border-b border-rule" />
          ))}
        </div>
      ) : (
        <>
          <ul>
            {rows.map((a) => (
              <Row key={a.id} a={a} />
            ))}
          </ul>

          {isFetchNextPageError && (
            <div className="mt-6 max-w-2xl">
              <ErrorNotice title="Couldn't load more" message={error?.message ?? "Please try again."} />
            </div>
          )}
          {q.hasNextPage ? (
            <div className="mt-8">
              <Button variant="secondary" onClick={() => void q.fetchNextPage()} disabled={q.isFetchingNextPage}>
                {q.isFetchingNextPage ? "Loading…" : isFetchNextPageError ? "Try again" : "Show older"}
              </Button>
            </div>
          ) : (
            <p className="mt-6 font-mono text-label uppercase text-ink-soft">
              {rows.length} {rows.length === 1 ? "analysis" : "analyses"} · that's all
            </p>
          )}
        </>
      )}
    </div>
  );
}
