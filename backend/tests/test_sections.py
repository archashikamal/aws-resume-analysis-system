from app.schemas import Suggestion
from app.services.sections import build_sections, canonical_key, split_sections
from tests.conftest import JOB_DESCRIPTION
from tests.helpers import lines_pdf

RESUME = """Priya Raman
priya@example.com

SUMMARY
Backend developer who likes small, reliable services.

Work Experience:
Built backend services with FastAPI on AWS.
Worked with the team to ship features.

Technical Skills
Python, FastAPI, Django, Docker, AWS

Projects
Resume parser, two demo APIs.
"""


def sug(section: str) -> Suggestion:
    return Suggestion(section=section, issue="i", recommendation="r")


def test_splits_on_known_headings():
    secs = split_sections(RESUME)
    assert [s.heading for s in secs] == [
        "Header",
        "SUMMARY",
        "Work Experience",
        "Technical Skills",
        "Projects",
    ]
    assert [s.key for s in secs] == [None, "summary", "experience", "skills", "projects"]
    assert "priya@example.com" in secs[0].body
    assert "FastAPI on AWS" in secs[2].body
    assert "Technical Skills" not in secs[2].body  # headings aren't left inside bodies


def test_no_headings_gives_single_section():
    secs = split_sections("Just a paragraph about Python experience and projects I did.")
    assert len(secs) == 1
    assert secs[0].heading == "Resume"


def test_prose_lines_are_not_mistaken_for_headings():
    secs = split_sections("SUMMARY\nBuilt Python projects\nand led the experience team")
    assert [s.heading for s in secs] == ["SUMMARY"]


def test_canonical_key_handles_variants():
    assert canonical_key("Experience") == "experience"
    assert canonical_key("Work Experience") == "experience"
    assert canonical_key("Skills section") == "skills"
    assert canonical_key("Professional Summary") == "summary"
    assert canonical_key("Hobbies") is None


def test_suggestions_attach_to_matching_sections():
    sections, general = build_sections(RESUME, [sug("Skills"), sug("Experience"), sug("Skills")])
    by_heading = {s.heading: len(s.suggestions) for s in sections}
    assert by_heading["Technical Skills"] == 2
    assert by_heading["Work Experience"] == 1
    assert general == []


def test_unmatched_suggestions_go_to_general():
    text = "SUMMARY\nA short summary.\n\nSkills\nPython"
    sections, general = build_sections(
        text, [sug("Education"), sug("Cover letter"), sug("Summary")]
    )
    assert [s.section for s in general] == ["Education", "Cover letter"]
    assert len(sections[0].suggestions) == 1


# --- end to end through a real PDF, so PyPDF's actual output is covered ---


def test_report_from_real_pdf_upload(client, mock_analyzer):
    pdf = lines_pdf(
        [
            "Priya Raman",
            "SUMMARY",
            "Backend developer who likes small and reliable services built with care.",
            "EXPERIENCE",
            "Built backend services with FastAPI and deployed them on AWS for clients.",
            "SKILLS",
            "Python, FastAPI, Django, Docker, AWS",
        ]
    )
    rid = client.post(
        "/api/resumes", files={"file": ("priya.pdf", pdf, "application/pdf")}
    ).json()["id"]
    r = client.post(
        "/api/analyses",
        json={
            "resume_id": rid,
            "job_title": "Python Developer",
            "job_description": JOB_DESCRIPTION,
        },
    )
    assert r.status_code == 201
    body = r.json()
    assert body["resume_filename"] == "priya.pdf"
    headings = [s["heading"] for s in body["resume_sections"]]
    assert headings == ["Header", "SUMMARY", "EXPERIENCE", "SKILLS"]
    skills = body["resume_sections"][3]
    assert [s["section"] for s in skills["suggestions"]] == ["Skills", "Skills"]  # SQL + Git notes
    experience = body["resume_sections"][2]
    assert len(experience["suggestions"]) == 1
    # every sample suggestion found a home beside a section of this resume
    assert body["general_suggestions"] == []
    placed = {s["section"] for sec in body["resume_sections"] for s in sec["suggestions"]}
    assert placed == {"Summary", "Experience", "Skills"}
