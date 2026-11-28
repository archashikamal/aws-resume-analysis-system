// Mirrors backend/app/schemas.

export type Importance = "high" | "medium" | "low";

export interface MissingSkill {
  skill: string;
  importance: Importance;
}

export interface Suggestion {
  section: string;
  issue: string;
  recommendation: string;
}

export interface AnalysisResult {
  resume_skills: string[];
  required_skills: string[];
  matched_skills: string[];
  missing_skills: MissingSkill[];
  relevant_experience: string[];
  suggestions: Suggestion[];
  match_percentage: number;
}

export interface ResumeCreated {
  id: number;
}

export interface AnalysisCreate {
  resume_id: number;
  job_title: string;
  job_description: string;
}

export interface ResumeSection {
  heading: string;
  body: string;
  /** Suggestions that belong beside this section */
  suggestions: Suggestion[];
}

export interface AnalysisRead {
  id: number;
  resume_id: number;
  resume_filename: string;
  job_title: string;
  job_description: string;
  result: AnalysisResult;
  resume_sections: ResumeSection[];
  /** Suggestions that match no section of this resume */
  general_suggestions: Suggestion[];
  created_at: string; // ISO 8601, UTC
}

export interface AnalysisSummary {
  id: number;
  resume_id: number;
  resume_filename: string;
  job_title: string;
  match_percentage: number;
  matched_count: number;
  required_count: number;
  created_at: string;
}

export interface FieldError {
  field: string;
  message: string;
}
