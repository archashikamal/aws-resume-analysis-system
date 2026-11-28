from pathlib import Path

from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models import Resume
from tests.conftest import RESUME_TEXT
from tests.helpers import blank_pdf, text_pdf


def upload(client, name="cv.pdf", data=None, content_type="application/pdf"):
    data = text_pdf(RESUME_TEXT) if data is None else data
    return client.post("/api/resumes", files={"file": (name, data, content_type)})


def test_upload_ok_stores_text_and_file(client):
    r = upload(client)
    assert r.status_code == 201
    rid = r.json()["id"]

    with SessionLocal() as db:
        resume = db.scalars(select(Resume).where(Resume.id == rid)).one()
    assert resume.filename == "cv.pdf"
    assert "FastAPI" in resume.extracted_text
    saved = Path(get_settings().local_upload_dir) / resume.s3_key
    assert saved.exists()


def test_rejects_non_pdf_type(client):
    r = upload(client, "cv.txt", b"hello", "text/plain")
    assert r.status_code == 415
    assert r.json()["error"]["code"] == "unsupported_media_type"


def test_rejects_fake_pdf_content(client):
    r = upload(client, "cv.pdf", b"definitely not a pdf")
    assert r.status_code == 415


def test_rejects_over_5mb(client):
    r = upload(client, "big.pdf", b"%PDF-" + b"0" * (5 * 1024 * 1024))
    assert r.status_code == 413
    assert r.json()["error"]["code"] == "payload_too_large"


def test_upload_limit_is_configurable(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "max_upload_mb", 1)  # e.g. MAX_UPLOAD_MB=1
    r = upload(client, "big.pdf", b"%PDF-" + b"0" * (1024 * 1024))
    assert r.status_code == 413
    assert "1 MB maximum" in r.json()["error"]["message"]
    assert upload(client).status_code == 201  # a normal resume is still fine


def test_rejects_scanned_pdf(client):
    r = upload(client, data=blank_pdf())
    assert r.status_code == 422
    assert "text-based" in r.json()["error"]["message"]


def test_rejects_corrupt_pdf(client):
    r = upload(client, data=b"%PDF-1.4 garbage")
    assert r.status_code == 422


def test_missing_file_is_validation_error(client):
    r = client.post("/api/resumes")
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error"
