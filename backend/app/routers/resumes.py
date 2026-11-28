import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models import Resume
from app.schemas import ResumeCreated
from app.services import pdf, storage

router = APIRouter(prefix="/api/resumes", tags=["resumes"])

PDF_CONTENT_TYPES = {"application/pdf", "application/x-pdf"}


@router.post("", response_model=ResumeCreated, status_code=status.HTTP_201_CREATED)
def upload_resume(file: UploadFile, db: Session = Depends(get_db)) -> Resume:
    filename = file.filename or "resume.pdf"
    if file.content_type not in PDF_CONTENT_TYPES or not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Only PDF files are accepted."
        )

    max_mb = get_settings().max_upload_mb
    max_bytes = max_mb * 1024 * 1024
    data = file.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(413, f"File is too large ({max_mb} MB maximum).")
    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "File content is not a valid PDF."
        )

    try:
        text = pdf.extract_text(data)
    except pdf.PdfExtractionError as exc:
        raise HTTPException(422, str(exc)) from exc

    try:
        s3_key = storage.save_file(f"resumes/{uuid.uuid4().hex}.pdf", data)
    except storage.StorageError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc

    resume = Resume(filename=filename[:255], s3_key=s3_key, extracted_text=text)
    db.add(resume)
    db.commit()
    return resume
