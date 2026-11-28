import os
import tempfile

# Must be set before the app is imported: settings are read once at import time.
_TMP = tempfile.mkdtemp(prefix="resumelens-tests-")
os.environ["DATABASE_URL"] = f"sqlite:///{_TMP}/test.db"
os.environ["LOCAL_STORAGE"] = "true"
os.environ["LOCAL_UPLOAD_DIR"] = f"{_TMP}/uploads"
os.environ["MOCK_AI"] = "false"
os.environ["BEDROCK_MODEL_ID"] = "test-model"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas import AnalysisResult  # noqa: E402
from app.services import analyzer  # noqa: E402
from tests.helpers import text_pdf  # noqa: E402

RESUME_TEXT = "Python developer with FastAPI, Django, AWS and Docker experience. " * 3
JOB_DESCRIPTION = "We need a Python Developer who knows REST APIs, Git and SQL. " * 2


@pytest.fixture(autouse=True)
def _fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def fake_result() -> AnalysisResult:
    return analyzer._finalize(analyzer._mock_output())


@pytest.fixture
def mock_analyzer(monkeypatch, fake_result):
    """Replace the real analyzer; records calls in `.calls`."""

    class Spy:
        calls: list[tuple] = []
        error: Exception | None = None

        def __call__(self, resume_text, job_description, job_title=""):
            self.calls.append((resume_text, job_description, job_title))
            if self.error:
                raise self.error
            return fake_result

    spy = Spy()
    spy.calls = []
    monkeypatch.setattr(analyzer, "analyze", spy)
    return spy


@pytest.fixture
def resume_id(client) -> int:
    r = client.post(
        "/api/resumes", files={"file": ("cv.pdf", text_pdf(RESUME_TEXT), "application/pdf")}
    )
    assert r.status_code == 201, r.text
    return r.json()["id"]


@pytest.fixture
def analysis_payload(resume_id) -> dict:
    return {
        "resume_id": resume_id,
        "job_title": "Python Developer",
        "job_description": JOB_DESCRIPTION,
    }
