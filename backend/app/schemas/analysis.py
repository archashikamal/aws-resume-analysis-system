from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

Importance = Literal["high", "medium", "low"]


class MissingSkill(BaseModel):
    skill: str
    importance: Importance


class Suggestion(BaseModel):
    section: str
    issue: str
    recommendation: str


class AnalysisLLMOutput(BaseModel):
    """What the model must return. match_percentage is computed in code, not by the model."""

    resume_skills: list[str]
    required_skills: list[str]
    matched_skills: list[str]
    missing_skills: list[MissingSkill]
    relevant_experience: list[str]
    suggestions: list[Suggestion]


class AnalysisResult(AnalysisLLMOutput):
    match_percentage: float = Field(ge=0, le=100)


# --- API schemas ---

JobTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
# max matches the analyzer's cap, so nothing is silently truncated
JobDescription = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=30, max_length=15_000)
]


class AnalysisCreate(BaseModel):
    resume_id: int = Field(gt=0)
    job_title: JobTitle
    job_description: JobDescription


class ResumeSection(BaseModel):
    """One section of the resume, with the suggestions that belong beside it."""

    heading: str
    body: str
    suggestions: list[Suggestion]


class AnalysisRead(BaseModel):
    id: int
    resume_id: int
    resume_filename: str
    job_title: str
    job_description: str
    result: AnalysisResult
    resume_sections: list[ResumeSection]
    # Suggestions that don't match any section of this resume (e.g. "add a Skills section")
    general_suggestions: list[Suggestion]
    created_at: datetime


class AnalysisSummary(BaseModel):
    id: int
    resume_id: int
    resume_filename: str
    job_title: str
    match_percentage: float
    matched_count: int
    required_count: int
    created_at: datetime
