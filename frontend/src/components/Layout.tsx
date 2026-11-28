import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer";
import { Rule } from "./ui";

const navLink = "hover:text-pen-deep hover:underline";

export default function Layout() {
  const { pathname, hash } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Router navigation doesn't scroll or move focus on its own. Honour #anchors; otherwise start
  // at the top and put focus on the new page, so keyboard and screen-reader users land on it
  // (but not on the very first load, where the browser's own starting point is right).
  useEffect(() => {
    const isFirst = firstRender.current;
    firstRender.current = false;
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
    if (!isFirst) mainRef.current?.focus({ preventScroll: true });
  }, [pathname, hash]);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-paper"
      >
        Skip to content
      </a>
      <header className="mx-auto max-w-6xl px-6 pt-6 print:hidden">
        <div className="flex items-baseline justify-between gap-6 pb-4">
          <Link to="/" className="font-serif text-2xl font-medium tracking-tight">
            Resume<span className="italic text-pen">Lens</span>
          </Link>
          <nav
            aria-label="Primary"
            className="flex items-baseline gap-6 font-mono text-label uppercase text-ink-soft"
          >
            <Link to="/#how" className={`hidden sm:inline ${navLink}`}>
              How it works
            </Link>
            <Link to="/#sample" className={`hidden sm:inline ${navLink}`}>
              Sample
            </Link>
            <Link to="/#faq" className={`hidden sm:inline ${navLink}`}>
              FAQ
            </Link>
            <Link to="/history" className={navLink}>
              History
            </Link>
            <Link to="/analyze" className="text-ink underline decoration-pen decoration-2 underline-offset-4">
              Analyze
            </Link>
          </nav>
        </div>
        <Rule variant="double" />
      </header>
      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto max-w-6xl px-6 py-10 outline-none">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
