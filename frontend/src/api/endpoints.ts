import { request, uploadFile } from "./client";
import type { AnalysisCreate, AnalysisRead, AnalysisSummary, ResumeCreated } from "./types";

export function uploadResume(
  file: File,
  opts?: { onProgress?: (fraction: number) => void; signal?: AbortSignal },
) {
  return uploadFile<ResumeCreated>("/api/resumes", file, opts);
}

export function createAnalysis(body: AnalysisCreate) {
  return request<AnalysisRead>("/api/analyses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getAnalysis(id: number) {
  return request<AnalysisRead>(`/api/analyses/${id}`);
}

export function listAnalyses({ limit, offset }: { limit: number; offset: number }) {
  return request<AnalysisSummary[]>(`/api/analyses?limit=${limit}&offset=${offset}`);
}
