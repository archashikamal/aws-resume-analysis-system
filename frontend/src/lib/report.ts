import type { AnalysisRead, AnalysisResult, Importance, Suggestion } from "../api/types";

export interface NumberedNote {
  n: number;
  suggestion: Suggestion;
}

export interface NumberedSection {
  heading: string;
  body: string;
  notes: NumberedNote[];
}

/** Number notes 1..n in reading order (sections first, then unplaced notes). */
export function numberNotes(a: AnalysisRead): { sections: NumberedSection[]; general: NumberedNote[] } {
  let n = 0;
  const sections = a.resume_sections.map((s) => ({
    heading: s.heading,
    body: s.body,
    notes: s.suggestions.map((suggestion) => ({ n: ++n, suggestion })),
  }));
  const general = a.general_suggestions.map((suggestion) => ({ n: ++n, suggestion }));
  return { sections, general };
}

// --- finding skill names in text ---

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function termPattern(terms: string[]): string | null {
  const clean = [...new Set(terms.map((t) => t.trim()).filter((t) => t.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
  if (!clean.length) return null;
  // Not preceded/followed by a letter or digit, so "Git" doesn't match inside "digit".
  return `(?<![A-Za-z0-9])(?:${clean.map(escapeRegExp).join("|")})(?![A-Za-z0-9])`;
}

export function mentions(text: string, term: string): boolean {
  const p = termPattern([term]);
  return p ? new RegExp(p, "i").test(text) : false;
}

export function splitByTerms(text: string, terms: string[]): { text: string; hit: boolean }[] {
  const p = termPattern(terms);
  if (!p) return [{ text, hit: false }];
  const re = new RegExp(p, "gi");
  const parts: { text: string; hit: boolean }[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), hit: false });
    parts.push({ text: m[0], hit: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), hit: false });
  return parts;
}

/** Headings of the resume sections where a skill literally appears. */
export function sectionsMentioning(skill: string, sections: NumberedSection[]): string[] {
  return sections
    .filter((s) => s.heading !== "Header" && s.heading !== "Resume" && mentions(s.body, skill))
    .map((s) => s.heading);
}

/** The first note whose text names this skill, so a missing skill can point at its note. */
export function noteMentioning(
  skill: string,
  numbered: { sections: NumberedSection[]; general: NumberedNote[] },
): NumberedNote | undefined {
  const all = [...numbered.sections.flatMap((s) => s.notes), ...numbered.general];
  return all.find(({ suggestion }) => mentions(`${suggestion.issue} ${suggestion.recommendation}`, skill));
}

// --- copy derived from the data ---

export const IMPORTANCE_LEVEL: Record<Importance, 1 | 2 | 3> = { high: 3, medium: 2, low: 1 };

/** The prompt defines these levels; this just says them back to the reader. */
export const IMPORTANCE_NOTE: Record<Importance, string> = {
  high: "Core to the posting.",
  medium: "Expected for the role.",
  low: "Nice to have.",
};

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function priorityLine(result: AnalysisResult): string {
  if (!result.required_skills.length) {
    return "No specific skills could be read from the job description. Try pasting the full posting.";
  }
  if (!result.missing_skills.length) return "Every required skill appears on the resume.";
  const high = result.missing_skills.filter((m) => m.importance === "high").map((m) => m.skill);
  if (!high.length) return "Nothing the posting treats as core is missing; the gaps are secondary.";
  return `The posting leans hardest on ${joinList(high)}, and the resume doesn't mention ${high.length === 1 ? "it" : "them"}.`;
}
