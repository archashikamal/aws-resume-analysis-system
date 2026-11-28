import pytest

from app.services.analyzer import AnalyzerError
from tests.conftest import JOB_DESCRIPTION, RESUME_TEXT


def test_create_analysis(client, mock_analyzer, analysis_payload):
    r = client.post("/api/analyses", json=analysis_payload)
    assert r.status_code == 201
    body = r.json()
    assert body["resume_id"] == analysis_payload["resume_id"]
    assert body["job_title"] == "Python Developer"
    assert body["result"]["match_percentage"] == 57.1
    assert {m["skill"] for m in body["result"]["missing_skills"]} == {"REST APIs", "Git", "SQL"}
    assert body["result"]["suggestions"]

    # analyzer got the stored resume text, the JD and the title
    resume_text, jd, title = mock_analyzer.calls[0]
    assert "FastAPI" in resume_text
    assert jd == JOB_DESCRIPTION.strip()
    assert title == "Python Developer"


def test_create_trims_whitespace(client, mock_analyzer, analysis_payload):
    analysis_payload["job_title"] = "  Python Developer  "
    r = client.post("/api/analyses", json=analysis_payload)
    assert r.json()["job_title"] == "Python Developer"


def test_create_unknown_resume_404(client, mock_analyzer, analysis_payload):
    analysis_payload["resume_id"] = 9999
    r = client.post("/api/analyses", json=analysis_payload)
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"
    assert mock_analyzer.calls == []


@pytest.mark.parametrize(
    ("patch", "field"),
    [
        ({"job_title": ""}, "job_title"),
        ({"job_title": "   "}, "job_title"),
        ({"job_title": "x" * 256}, "job_title"),
        ({"job_description": "too short"}, "job_description"),
        ({"job_description": "x" * 15_001}, "job_description"),
        ({"resume_id": 0}, "resume_id"),
        ({"resume_id": "abc"}, "resume_id"),
    ],
)
def test_create_validation(client, mock_analyzer, analysis_payload, patch, field):
    r = client.post("/api/analyses", json={**analysis_payload, **patch})
    assert r.status_code == 422
    err = r.json()["error"]
    assert err["code"] == "validation_error"
    assert field in [d["field"] for d in err["details"]]
    assert mock_analyzer.calls == []


def test_create_missing_fields(client, mock_analyzer):
    r = client.post("/api/analyses", json={})
    assert r.status_code == 422
    fields = {d["field"] for d in r.json()["error"]["details"]}
    assert fields == {"resume_id", "job_title", "job_description"}


def test_create_analyzer_failure_502_and_nothing_stored(client, mock_analyzer, analysis_payload):
    mock_analyzer.error = AnalyzerError("The AI returned malformed output twice.")
    r = client.post("/api/analyses", json=analysis_payload)
    assert r.status_code == 502
    assert r.json()["error"]["code"] == "upstream_error"
    assert client.get("/api/analyses").json() == []


def test_get_analysis(client, mock_analyzer, analysis_payload):
    created = client.post("/api/analyses", json=analysis_payload).json()
    r = client.get(f"/api/analyses/{created['id']}")
    assert r.status_code == 200
    assert r.json() == created


def test_get_analysis_404(client):
    r = client.get("/api/analyses/12345")
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"


def test_get_analysis_bad_id(client):
    r = client.get("/api/analyses/abc")
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error"


def test_list_empty(client):
    r = client.get("/api/analyses")
    assert r.status_code == 200
    assert r.json() == []


def test_list_newest_first_with_summaries(client, mock_analyzer, analysis_payload):
    ids = []
    for title in ("First role", "Second role", "Third role"):
        payload = {**analysis_payload, "job_title": title}
        ids.append(client.post("/api/analyses", json=payload).json()["id"])

    r = client.get("/api/analyses")
    assert r.status_code == 200
    rows = r.json()
    assert [row["id"] for row in rows] == ids[::-1]
    assert set(rows[0]) == {
        "id", "resume_id", "resume_filename", "job_title",
        "match_percentage", "matched_count", "required_count", "created_at",
    }
    assert rows[0]["match_percentage"] == 57.1
    assert (rows[0]["matched_count"], rows[0]["required_count"]) == (4, 7)
    assert rows[0]["resume_filename"] == "cv.pdf"


def test_list_pagination(client, mock_analyzer, analysis_payload):
    for i in range(5):
        client.post("/api/analyses", json={**analysis_payload, "job_title": f"Role {i}"})

    page1 = client.get("/api/analyses", params={"limit": 2}).json()
    page2 = client.get("/api/analyses", params={"limit": 2, "offset": 2}).json()
    page3 = client.get("/api/analyses", params={"limit": 2, "offset": 4}).json()
    assert [len(page1), len(page2), len(page3)] == [2, 2, 1]
    seen = [row["id"] for row in page1 + page2 + page3]
    assert len(set(seen)) == 5


@pytest.mark.parametrize("params", [{"limit": 0}, {"limit": 101}, {"offset": -1}])
def test_list_param_validation(client, params):
    r = client.get("/api/analyses", params=params)
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error"


def test_analyzer_receives_resume_not_jd_mixup(client, mock_analyzer, analysis_payload):
    client.post("/api/analyses", json=analysis_payload)
    resume_text, jd, _ = mock_analyzer.calls[0]
    assert "REST APIs" in jd and "REST APIs" not in resume_text
    assert "Django" in resume_text and "Django" not in jd
    assert RESUME_TEXT.strip()[:20] in resume_text


def test_analysis_with_deleted_resume_is_404_not_500(client, mock_analyzer, analysis_payload):
    from app.core.database import SessionLocal
    from app.models import Resume

    created = client.post("/api/analyses", json=analysis_payload).json()
    with SessionLocal() as db:
        db.delete(db.get(Resume, created["resume_id"]))
        db.commit()
    r = client.get(f"/api/analyses/{created['id']}")
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"
