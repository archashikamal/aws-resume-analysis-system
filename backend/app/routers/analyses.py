from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Analysis, Resume
from app.schemas import AnalysisCreate, AnalysisRead, AnalysisResult, AnalysisSummary
from app.services import analyzer
from app.services.sections import build_sections

router = APIRouter(prefix="/api/analyses", tags=["analyses"])


def _to_read(a: Analysis, resume: Resume) -> AnalysisRead:
    result = AnalysisResult.model_validate(a.result_json)
    sections, general = build_sections(resume.extracted_text, result.suggestions)
    return AnalysisRead(
        id=a.id,
        resume_id=a.resume_id,
        resume_filename=resume.filename,
        job_title=a.job_title,
        job_description=a.job_description,
        result=result,
        resume_sections=sections,
        general_suggestions=general,
        created_at=a.created_at,
    )


@router.post("", response_model=AnalysisRead, status_code=status.HTTP_201_CREATED)
def create_analysis(body: AnalysisCreate, db: Session = Depends(get_db)) -> AnalysisRead:
    resume = db.get(Resume, body.resume_id)
    if resume is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Resume {body.resume_id} not found.")

    try:
        result = analyzer.analyze(resume.extracted_text, body.job_description, body.job_title)
    except analyzer.AnalyzerError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc

    analysis = Analysis(
        resume_id=resume.id,
        job_title=body.job_title,
        job_description=body.job_description,
        result_json=result.model_dump(),
    )
    db.add(analysis)
    db.commit()
    return _to_read(analysis, resume)


@router.get("", response_model=list[AnalysisSummary])
def list_analyses(
    db: Session = Depends(get_db),
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[AnalysisSummary]:
    rows = db.execute(
        select(Analysis, Resume.filename)
        .join(Resume, Resume.id == Analysis.resume_id)
        .order_by(Analysis.created_at.desc(), Analysis.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    summaries = []
    for a, filename in rows:
        result = a.result_json or {}
        summaries.append(
            AnalysisSummary(
                id=a.id,
                resume_id=a.resume_id,
                resume_filename=filename,
                job_title=a.job_title,
                match_percentage=result.get("match_percentage", 0.0),
                matched_count=len(result.get("matched_skills", [])),
                required_count=len(result.get("required_skills", [])),
                created_at=a.created_at,
            )
        )
    return summaries


@router.get("/{analysis_id}", response_model=AnalysisRead)
def get_analysis(analysis_id: int, db: Session = Depends(get_db)) -> AnalysisRead:
    analysis = db.get(Analysis, analysis_id)
    if analysis is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Analysis {analysis_id} not found.")
    resume = db.get(Resume, analysis.resume_id)
    if resume is None:  # can't happen through the API today, but don't turn it into a 500
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, f"The resume for analysis {analysis_id} is no longer stored."
        )
    return _to_read(analysis, resume)
