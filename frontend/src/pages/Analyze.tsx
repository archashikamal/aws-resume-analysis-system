import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreateAnalysis } from "../api/hooks";
import { AnalyzingStep } from "../components/analyze/AnalyzingStep";
import { FlowSteps, type FlowStep } from "../components/analyze/FlowSteps";
import { JobStep, type JobInput } from "../components/analyze/JobStep";
import { UploadStep, type UploadedResume } from "../components/analyze/UploadStep";
import { Annotation, SectionLabel } from "../components/ui";
import { usePageTitle } from "../lib/usePageTitle";

const STEP_COPY: Record<FlowStep, { title: string; lead: string; noteLabel: string; note: string }> = {
  1: {
    title: "Start with your resume",
    lead: "Upload it as a PDF. We read the text out of it and keep the file with your analysis.",
    noteLabel: "Check first",
    note: "Can you highlight words in your PDF? Then it will work. Scans and photos won't.",
  },
  2: {
    title: "Now the job",
    lead: "Paste the posting you want to be compared against.",
    noteLabel: "Tip",
    note: "Include the requirements section. That's where most of the skills are.",
  },
  3: {
    title: "Reading both",
    lead: "Your resume and the job description are being compared, skill by skill.",
    noteLabel: "Good to know",
    note: "The analysis only uses what's written in the two documents.",
  },
};

export default function Analyze() {
  const navigate = useNavigate();
  const [step, setStep] = useState<FlowStep>(1);
  const [resume, setResume] = useState<UploadedResume | null>(null);
  const [job, setJob] = useState<JobInput>({ title: "", description: "" });
  const analysis = useCreateAnalysis();
  usePageTitle(`Step ${step} of 3: ${STEP_COPY[step].title} – Analyze – ResumeLens`);

  // When the analysis finishes, hold the completed stages on screen briefly, then open the report.
  const reportId = analysis.data?.id;
  useEffect(() => {
    if (reportId === undefined) return;
    const t = setTimeout(() => navigate(`/report/${reportId}`), 800);
    return () => clearTimeout(t);
  }, [reportId, navigate]);

  // Move focus to the step heading when the step changes, for keyboard and screen-reader users.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  function runAnalysis() {
    if (!resume) return;
    setStep(3);
    analysis.mutate({
      resume_id: resume.id,
      job_title: job.title.trim(),
      job_description: job.description.trim(),
    });
  }

  function backToJob() {
    analysis.reset();
    setStep(2);
  }

  function startOver() {
    analysis.reset();
    setResume(null);
    setJob({ title: "", description: "" });
    setStep(1);
  }

  const copy = STEP_COPY[step];

  return (
    <div>
      <SectionLabel>Analyze</SectionLabel>
      <div className="mt-6">
        <FlowSteps current={step} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <section className="lg:col-span-8" aria-labelledby="step-heading">
          <h1
            id="step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-[2rem] leading-tight outline-none sm:text-heading"
          >
            {copy.title}
          </h1>
          <p className="mt-3 max-w-measure text-lead text-ink-soft">{copy.lead}</p>

          <div className="mt-8">
            {step === 1 && (
              <UploadStep
                resume={resume}
                onUploaded={setResume}
                onClear={() => setResume(null)}
                onContinue={() => setStep(2)}
              />
            )}
            {step === 2 && (
              <JobStep value={job} onChange={setJob} onBack={() => setStep(1)} onSubmit={runAnalysis} />
            )}
            {step === 3 && (
              <AnalyzingStep
                status={analysis.isError ? "error" : analysis.isSuccess ? "success" : "pending"}
                jobTitle={job.title.trim()}
                error={analysis.error}
                onRetry={runAnalysis}
                onEditJob={backToJob}
                onNewResume={startOver}
              />
            )}
          </div>
        </section>

        <aside className="lg:col-span-3 lg:col-start-10 lg:pt-3">
          <Annotation label={copy.noteLabel}>{copy.note}</Annotation>
        </aside>
      </div>
    </div>
  );
}
