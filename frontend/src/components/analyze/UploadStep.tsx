import { ArrowRight, Check, FileText, FileUp } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { useUploadResume } from "../../api/hooks";
import { cn } from "../../lib/cn";
import { formatBytes } from "../../lib/format";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "../../lib/limits";
import { Button } from "../ui";
import { ErrorNotice } from "./ErrorNotice";
import { ProgressBar } from "./ProgressBar";

export interface UploadedResume {
  id: number;
  filename: string;
  size: number;
}

function validateFile(f: File): string | null {
  const looksPdf =
    f.name.toLowerCase().endsWith(".pdf") &&
    (!f.type || f.type === "application/pdf" || f.type === "application/x-pdf");
  if (!looksPdf) return `“${f.name}” isn't a PDF. Export your resume as a PDF and try again.`;
  if (f.size === 0) return `“${f.name}” is empty.`;
  if (f.size > MAX_UPLOAD_BYTES) {
    return `“${f.name}” is ${formatBytes(f.size)}. The limit is ${MAX_UPLOAD_MB} MB.`;
  }
  return null;
}

interface Props {
  resume: UploadedResume | null;
  onUploaded: (r: UploadedResume) => void;
  onClear: () => void;
  onContinue: () => void;
}

export function UploadStep({ resume, onUploaded, onClear, onContinue }: Props) {
  const upload = useUploadResume();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<{ name: string; size: number } | null>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = validateFile(file);
    if (problem) {
      setClientError(problem);
      return;
    }
    setClientError(null);
    onClear();
    setAttempt({ name: file.name, size: file.size });
    // Some OSes hand over PDFs with no MIME type; the server checks it, so supply it.
    const pdf = file.type ? file : new File([file], file.name, { type: "application/pdf" });
    upload.mutate(pdf, {
      onSuccess: (data) => onUploaded({ id: data.id, filename: file.name, size: file.size }),
    });
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  // --- uploading ---
  if (upload.isPending && attempt) {
    const reading = upload.progress >= 1;
    return (
      <div aria-live="polite">
        <FileRow name={attempt.name} size={attempt.size} />
        <div className="mt-4">
          <ProgressBar
            value={upload.progress}
            indeterminate={reading}
            label={reading ? "Reading text from your PDF" : "Uploading"}
          />
          <div className="mt-2 flex items-baseline justify-between gap-4">
            <p className="font-mono text-label uppercase text-ink-soft">
              {reading ? "Reading the text in your PDF…" : `Uploading… ${Math.round(upload.progress * 100)}%`}
            </p>
            {!reading && (
              <Button variant="link" size="sm" onClick={upload.cancel}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- uploaded ---
  if (resume) {
    return (
      <div>
        <FileRow name={resume.filename} size={resume.size} done />
        <p className="mt-3 text-sm text-ink-soft">
          Text read successfully. This is the resume the analysis will use.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button onClick={onContinue}>
            Continue
            <ArrowRight aria-hidden size={16} />
          </Button>
          <Button
            variant="link"
            onClick={() => {
              onClear();
              upload.reset();
              setAttempt(null);
            }}
          >
            Use a different file
          </Button>
        </div>
      </div>
    );
  }

  // --- empty (with any error above it) ---
  const serverError = upload.error && upload.error.code !== "aborted" ? upload.error : null;
  return (
    <div>
      {serverError && (
        <div className="mb-5">
          <ErrorNotice
            title={attempt ? `Couldn't use ${attempt.name}` : "Upload failed"}
            message={serverError.message}
          />
        </div>
      )}
      {clientError && !serverError && (
        <div className="mb-5">
          <ErrorNotice title="Wrong kind of file" message={clientError} />
        </div>
      )}

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={onDrop}
        className={cn(
          "border border-dashed px-6 py-12 transition-colors sm:px-10 sm:py-16",
          dragging ? "border-pen bg-pen-wash" : "border-ink/50 bg-paper-deep/40",
        )}
      >
        <FileUp aria-hidden size={26} strokeWidth={1.5} className={dragging ? "text-pen" : "text-ink"} />
        <p className="mt-5 font-serif text-title">
          {dragging ? "Drop it here." : "Drop your resume here."}
        </p>
        <p className="mt-2 text-base text-ink-soft">
          or{" "}
          <Button variant="link" aria-describedby="upload-hint" onClick={() => inputRef.current?.click()}>
            choose a file
          </Button>
        </p>
        <p id="upload-hint" className="mt-6 font-mono text-label uppercase text-ink-soft">
          PDF · text-based · up to {MAX_UPLOAD_MB} MB
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          aria-hidden="true"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = ""; // allow re-selecting the same file after an error
          }}
        />
      </div>
    </div>
  );
}

function FileRow({ name, size, done = false }: { name: string; size: number; done?: boolean }) {
  return (
    <div className="flex items-center gap-4 border border-rule bg-paper-deep/40 px-4 py-3">
      <FileText aria-hidden size={20} strokeWidth={1.5} className="shrink-0 text-ink-soft" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{name}</p>
        <p className="font-mono text-tag text-ink-soft">{formatBytes(size)}</p>
      </div>
      {done && (
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-label uppercase text-match">
          <Check aria-hidden size={14} strokeWidth={2.5} /> Uploaded
        </span>
      )}
    </div>
  );
}
