"""Split extracted resume text into sections and attach suggestions to them.

Heuristic by design: PDF text has no structure, so we look for lines that are *only* a
well-known heading ("Experience", "TECHNICAL SKILLS:"). Anything we don't recognise stays
inside the surrounding section rather than being guessed at.
"""

import re
from dataclasses import dataclass

from app.schemas import ResumeSection, Suggestion

# canonical key -> heading aliases. Dict order is the priority for "contains" lookups.
_ALIASES: dict[str, tuple[str, ...]] = {
    "summary": (
        "professional summary", "career objective", "summary", "profile", "objective",
        "about me", "about",
    ),
    "experience": (
        "work experience", "professional experience", "work history", "employment history",
        "employment", "experience", "internships", "internship",
    ),
    "projects": ("academic projects", "personal projects", "projects", "project"),
    "skills": (
        "technical skills", "key skills", "core competencies", "tech stack", "technologies",
        "skills",
    ),
    "education": ("education", "academic background", "qualifications"),
    "certifications": ("certifications", "certification", "licenses", "courses"),
    "achievements": ("achievements", "awards", "honors", "accomplishments"),
}

MAX_HEADING_CHARS = 40
HEADER = "Header"  # text before the first heading: name, contact details


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


_EXACT = {_norm(alias): key for key, aliases in _ALIASES.items() for alias in aliases}


def canonical_key(name: str) -> str | None:
    """Map a heading or a suggestion's `section` label to a canonical key, if we can."""
    n = _norm(name)
    if n in _EXACT:
        return _EXACT[n]
    padded = f" {n} "
    for key, aliases in _ALIASES.items():
        if any(f" {_norm(a)} " in padded for a in aliases):
            return key
    return None


def _is_heading(line: str) -> bool:
    stripped = line.strip()
    if not stripped or len(stripped) > MAX_HEADING_CHARS:
        return False
    n = _norm(stripped)
    if n in _EXACT:
        return True
    # e.g. "TECHNICAL SKILLS & TOOLS": allow all-caps short lines that contain a known word
    return stripped.isupper() and len(n.split()) <= 4 and canonical_key(stripped) is not None


@dataclass
class RawSection:
    heading: str
    key: str | None
    body: str


def split_sections(text: str) -> list[RawSection]:
    sections: list[RawSection] = []
    heading, key = HEADER, None
    buf: list[str] = []

    def flush() -> None:
        body = re.sub(r"\n{3,}", "\n\n", "\n".join(buf)).strip()
        if body:
            sections.append(RawSection(heading, key, body))

    for line in text.splitlines():
        if _is_heading(line):
            flush()
            heading = line.strip().rstrip(":").strip()
            key, buf = canonical_key(line), []
        else:
            buf.append(line.rstrip())
    flush()

    if not any(s.heading != HEADER for s in sections):
        return [RawSection("Resume", None, text.strip())]
    return sections


def build_sections(
    text: str, suggestions: list[Suggestion]
) -> tuple[list[ResumeSection], list[Suggestion]]:
    """Resume sections with their suggestions, plus suggestions that match no section."""
    raw = split_sections(text)
    sections = [ResumeSection(heading=r.heading, body=r.body, suggestions=[]) for r in raw]

    first_for_key: dict[str, int] = {}
    for i, r in enumerate(raw):
        if r.key and r.key not in first_for_key:
            first_for_key[r.key] = i

    general: list[Suggestion] = []
    for s in suggestions:
        key = canonical_key(s.section)
        idx = first_for_key.get(key) if key else None
        (sections[idx].suggestions if idx is not None else general).append(s)
    return sections, general
