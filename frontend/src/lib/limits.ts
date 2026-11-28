// Mirrors the backend's validation (routers/resumes.py, schemas/analysis.py).

// Keep in sync with the backend's MAX_UPLOAD_MB (set VITE_MAX_UPLOAD_MB at build time).
// A Lambda deployment caps it at 4 MB, see README "Deploy to AWS".
export const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 5;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

export const TITLE_MAX = 255;
export const JD_MIN = 30;
export const JD_MAX = 15_000;
