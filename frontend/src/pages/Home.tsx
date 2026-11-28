import { Audiences } from "../components/landing/Audiences";
import { Faq } from "../components/landing/Faq";
import { Hero } from "../components/landing/Hero";
import { HowItWorks } from "../components/landing/HowItWorks";
import { SampleReport } from "../components/landing/SampleReport";
import { Rule } from "../components/ui";
import { usePageTitle } from "../lib/usePageTitle";

export default function Home() {
  usePageTitle("ResumeLens – Find what your resume doesn't say yet", "Upload your resume as a text PDF, paste a job description, and get a marked-up skill gap report with specific rewrite advice.");
  return (
    <>
      <Hero />
      <Rule />
      <HowItWorks />
      <Rule />
      <SampleReport />
      <Rule />
      <Audiences />
      <Rule />
      <Faq />
    </>
  );
}
