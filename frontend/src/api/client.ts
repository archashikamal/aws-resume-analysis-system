import type { FieldError } from "./types";

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/** Every failure from the API layer is an ApiError, so UI code handles one shape. */
export class ApiError extends Error {
  readonly status: number; // 0 = never reached the server
  readonly code: string;
  readonly details?: FieldError[];

  constructor(status: number, code: string, message: string, details?: FieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const NETWORK_MESSAGE = import.meta.env.DEV
  ? `Couldn't reach the server at ${API_URL}. Is the backend running?`
  : "Couldn't reach the server. Check your connection and try again.";

interface ErrorEnvelope {
  error?: { code?: string; message?: string; details?: FieldError[] };
}

function fromResponse(status: number, body: unknown): ApiError {
  const e = (body as ErrorEnvelope | null)?.error;
  if (e?.message) return new ApiError(status, e.code ?? "http_error", e.message, e.details);
  const message =
    status >= 500
      ? "The server hit a problem. Please try again in a moment."
      : `The request failed (${status}).`;
  return new ApiError(status, "http_error", message);
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    if (init?.signal?.aborted) throw new ApiError(0, "aborted", "Cancelled.");
    throw new ApiError(0, "network_error", NETWORK_MESSAGE);
  }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw fromResponse(res.status, body);
  return body as T;
}

/** multipart upload via XHR, because fetch can't report upload progress. */
export function uploadFile<T>(
  path: string,
  file: File,
  opts: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}${path}`);
    xhr.responseType = "json";

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as T);
      else reject(fromResponse(xhr.status, xhr.response));
    };
    xhr.onerror = () => reject(new ApiError(0, "network_error", NETWORK_MESSAGE));
    xhr.onabort = () => reject(new ApiError(0, "aborted", "Cancelled."));

    if (opts.signal) {
      if (opts.signal.aborted) return reject(new ApiError(0, "aborted", "Cancelled."));
      opts.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }

    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
