import { Link } from "react-router-dom";
import { SectionLabel, buttonClasses } from "../components/ui";
import { usePageTitle } from "../lib/usePageTitle";

export default function NotFound() {
  usePageTitle("Page not found – ResumeLens");
  return (
    <section className="max-w-2xl py-6">
      <SectionLabel>404</SectionLabel>
      <h1 className="mt-5 text-heading">That page isn't here.</h1>
      <p className="mt-4 max-w-measure text-lead text-ink-soft">Check the address, or start from the beginning.</p>
      <Link to="/" className={buttonClasses({ className: "mt-8" })}>
        Back to the home page
      </Link>
    </section>
  );
}
