# ResumeLens: Technical Documentation

ResumeLens is an AI resume analyzer and skill gap recommender. A user uploads a text-based PDF resume, pastes a job description, and receives a report listing matched skills, missing skills (ranked high, medium or low), relevant experience, and rewrite suggestions placed beside the resume sections they refer to.

## Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Project structure](#3-project-structure)
4. [Setup and commands](#4-setup-and-commands)
5. [Configuration](#5-configuration)
6. [API reference](#6-api-reference)
7. [Data model](#7-data-model)
8. [Backend code](#8-backend-code)
9. [Frontend code](#9-frontend-code)
10. [Tests](#10-tests)
11. [Deployment](#11-deployment)
12. [Security, limitations and known issues](#12-security-limitations-and-known-issues)

---

## 1. Overview

### User workflow

1. Upload a resume (PDF).
2. Enter a job title and paste the job description.
3. Skills are extracted from both documents using Amazon Bedrock.
4. The resume's skills are compared with the job's requirements.
5. A gap report is generated (matched and missing skills).
6. Improvement suggestions are generated for the gaps.

### Scope rules

| Rule | Meaning |
| --- | --- |
| Text-based PDFs only | There is no OCR. Scanned or image-only PDFs are rejected. |
| Manual job descriptions only | The user pastes the text. |
| No job portal integration | No scraping and no job site APIs. |
| No complex scoring | The only number is matched skills ÷ required skills. |

### Technology stack

| Layer | Technology |
| --- | --- |
| Backend | Python 3.11, FastAPI, Pydantic, SQLAlchemy |
| PDF parsing | pypdf |
| AI model | Amazon Bedrock, Converse API (written for Amazon Nova Lite) |
| File storage | Amazon S3, or a local folder in development |
| Database | SQLite |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Lucide icons |
| Deployment | AWS SAM: Lambda (via Mangum), API Gateway HTTP API, S3 |

---

## 2. Architecture

```mermaid
flowchart LR
    user(["Browser"]) --> spa["React SPA"]
    spa -->|"fetch / XHR"| apigw["API Gateway HTTP API"]
    apigw --> fn["Lambda: FastAPI + Mangum"]
    fn -->|PutObject| s3[("S3: resumes/*")]
    fn -->|Converse| br["Amazon Bedrock"]
    fn --> db[("SQLite")]
```

In local development, `uvicorn` replaces API Gateway and Lambda, a local folder can replace S3 (`LOCAL_STORAGE=true`), and canned output can replace Bedrock (`MOCK_AI=true`). No AWS account is needed in that mode.

### Request lifecycle

**Upload (`POST /api/resumes`)**

1. Check the content type and `.pdf` extension.
2. Check the size against `MAX_UPLOAD_MB`.
3. Check that the file starts with `%PDF-`.
4. Extract the text. Reject encrypted, corrupt or textless files.
5. Save the PDF as `resumes/<random-hex>.pdf`.
6. Store the filename, storage key and extracted text in the database.

**Analysis (`POST /api/analyses`)**

1. Load the resume text from the database (the PDF is not read back from storage).
2. Send the resume and job description to Bedrock with a strict JSON schema.
3. Validate the reply. If it is malformed, retry once and tell the model what was wrong.
4. Compute the match percentage in code.
5. Save the result.
6. Split the resume into sections, attach suggestions to them, and return the report.

---

## 3. Project structure

```
.
├── backend/
│   ├── app/
│   │   ├── main.py               FastAPI application
│   │   ├── lambda_handler.py     AWS Lambda entry point
│   │   ├── core/                 config, database, error format
│   │   ├── models/               database tables
│   │   ├── schemas/              request, response and model-output shapes
│   │   ├── routers/              HTTP endpoints
│   │   └── services/             PDF, storage, AI analysis, section splitting
│   ├── tests/                    pytest suite
│   ├── template.yaml             AWS SAM template
│   ├── requirements.txt          runtime dependencies
│   ├── requirements-dev.txt      development dependencies
│   ├── pyproject.toml            ruff and mypy settings
│   └── pytest.ini                pytest settings
├── frontend/
│   ├── src/
│   │   ├── api/                  HTTP client, endpoints, hooks, types
│   │   ├── components/           ui, analyze, report, landing, layout
│   │   ├── lib/                  small helpers
│   │   ├── pages/                one file per route
│   │   ├── App.tsx, main.tsx     routing and bootstrap
│   │   └── index.css             global styles and print layout
│   ├── public/favicon.svg
│   └── (package and tool configuration)
├── docs/screenshots/             images used by the README
├── .env.example                  configuration template
└── README.md
```

---

## 4. Setup and commands

**Prerequisites:** Python 3.11 and Node.js 18 or later.

```bash
# 1. Configuration (from the project root)
cp .env.example .env

# 2. Backend, http://localhost:8000
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload

# 3. Frontend, http://localhost:5173 (second terminal)
cd frontend
npm install
npm run dev
```

The values in `.env.example` run offline. With `MOCK_AI=true`, every analysis returns the same sample result, whatever you upload.

To use real Bedrock locally, set `MOCK_AI=false` and `BEDROCK_MODEL_ID`, and provide AWS credentials the standard way (`aws configure`, `aws sso login` or `AWS_PROFILE`). Do not put credentials in `.env`.

| Task | Command |
| --- | --- |
| Backend tests | `cd backend && pytest` |
| Backend lint | `cd backend && ruff check .` |
| Backend type check | `cd backend && mypy app` |
| Frontend lint | `cd frontend && npm run lint` |
| Frontend type check | `cd frontend && npm run typecheck` |
| Frontend production build | `cd frontend && npm run build` |

---

## 5. Configuration

Settings are environment variables, read from `.env` in the project root, then `backend/.env`. Real environment variables take priority over both.

### Backend

| Variable | Code default | Purpose |
| --- | --- | --- |
| `AWS_REGION` | `us-east-1` | Region for the S3 and Bedrock clients |
| `BEDROCK_MODEL_ID` | empty | Model ID; required when `MOCK_AI=false` |
| `MOCK_AI` | `false` | Return sample output instead of calling Bedrock |
| `LOCAL_STORAGE` | `false` | Save PDFs to disk instead of S3 |
| `LOCAL_UPLOAD_DIR` | `./uploads` | Folder for local uploads |
| `S3_BUCKET_NAME` | empty | Required when `LOCAL_STORAGE=false` |
| `DATABASE_URL` | `sqlite:///./resumelens.db` | Database location |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins |
| `MAX_UPLOAD_MB` | `5` | Upload size limit; use 4 or less on Lambda |

`.env.example` overrides some code defaults for offline use (`MOCK_AI=true`, `LOCAL_STORAGE=true`).

### Frontend (read at build time)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the API |
| `VITE_MAX_UPLOAD_MB` | `5` | Limit shown and enforced in the form; keep equal to `MAX_UPLOAD_MB` |

---

## 6. API reference

FastAPI also serves interactive documentation at `/docs` when the backend runs.

### `GET /health`

Returns `{"status": "ok"}`.

### `POST /api/resumes`

Multipart form with a `file` field. Returns `201` and `{"id": 1}`.

| Status | Cause |
| --- | --- |
| 413 | File larger than the limit |
| 415 | Not a PDF (type, extension or content) |
| 422 | No file, encrypted, unreadable, or fewer than 100 characters of text |
| 502 | The file could not be stored |

### `POST /api/analyses`

```json
{ "resume_id": 1, "job_title": "Python Developer", "job_description": "..." }
```

`job_title` is 1–255 characters and `job_description` is 30–15,000 characters, both after trimming. `resume_id` must be greater than 0. Returns `201` and the full report. Errors: `404` (unknown resume), `422` (invalid input), `502` (analysis failed; nothing is saved).

Example response (shortened):

```json
{
  "id": 1,
  "resume_id": 1,
  "resume_filename": "cv.pdf",
  "job_title": "Python Developer",
  "job_description": "...",
  "result": {
    "resume_skills": ["Python", "FastAPI"],
    "required_skills": ["Python", "SQL"],
    "matched_skills": ["Python"],
    "missing_skills": [{ "skill": "SQL", "importance": "high" }],
    "relevant_experience": ["Built services in Python"],
    "suggestions": [{ "section": "Skills", "issue": "...", "recommendation": "..." }],
    "match_percentage": 50.0
  },
  "resume_sections": [{ "heading": "Skills", "body": "...", "suggestions": [] }],
  "general_suggestions": [],
  "created_at": "2026-11-28T10:00:00Z"
}
```

### `GET /api/analyses`

Lists summaries, newest first. Query parameters: `limit` (1–100, default 20) and `offset` (default 0). Each item has `id`, `resume_id`, `resume_filename`, `job_title`, `match_percentage`, `matched_count`, `required_count` and `created_at`.

### `GET /api/analyses/{id}`

Returns the full report, or `404`.

### Error format

```json
{ "error": { "code": "validation_error", "message": "Invalid request.", "details": [{ "field": "job_title", "message": "..." }] } }
```

Codes: `bad_request`, `not_found`, `method_not_allowed`, `payload_too_large`, `unsupported_media_type`, `unprocessable_entity`, `validation_error`, `upstream_error`, `internal_error`, `http_error`.

---

## 7. Data model

**`resumes`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | integer | Primary key |
| `filename` | string(255) | Original filename |
| `s3_key` | string(512) | Storage key (also used for local storage) |
| `extracted_text` | text | Text read from the PDF |
| `created_at` | UTC datetime | Set automatically |

**`analyses`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | integer | Primary key |
| `resume_id` | integer | Foreign key to `resumes.id`, indexed |
| `job_title` | string(255) | |
| `job_description` | text | |
| `result_json` | JSON, nullable | The validated analysis result |
| `created_at` | UTC datetime | Set automatically |

Tables are created at startup with `create_all`. There is no migration tool, so changing a column on an existing database needs manual work.

---

## 8. Backend code

### Entry points

#### [backend/app/main.py](backend/app/main.py)

Builds the FastAPI application.

- `lifespan()` calls `init_db()` at startup.
- Adds CORS middleware using the configured origins.
- Installs the shared error handlers.
- Registers the health, resumes and analyses routers.

#### [backend/app/lambda_handler.py](backend/app/lambda_handler.py)

The Lambda handler (`app.lambda_handler.handler`). It wraps the app with Mangum. `init_db()` runs at module level, so once per cold start. Mangum's lifespan support is turned off because it would run the startup hook on every invocation.

### Core

#### [backend/app/core/config.py](backend/app/core/config.py)

- `Settings`: a Pydantic settings class holding every backend setting (see [Configuration](#5-configuration)). Unknown keys are ignored because `.env` is shared with the frontend.
- `cors_origin_list`: splits the comma-separated origins into a list.
- `get_settings()`: returns a cached single instance, so settings are read once.

#### [backend/app/core/database.py](backend/app/core/database.py)

- `ensure_sqlite_dir(url)`: creates the parent folder of a SQLite file. It does nothing for in-memory or non-SQLite URLs.
- `engine`, `SessionLocal`: SQLAlchemy engine and session factory. `check_same_thread` is disabled for SQLite because requests run on different threads.
- `Base`: the declarative base class for models.
- `UTCDateTime`: a column type that always returns timezone-aware UTC values, since SQLite drops timezone information.
- `get_db()`: a FastAPI dependency that opens a session and closes it after the request.
- `init_db()`: imports the models and creates missing tables.

#### [backend/app/core/errors.py](backend/app/core/errors.py)

Gives every failure the same JSON shape.

- `error_response()`: builds the error body.
- `install_error_handlers()`: handles HTTP exceptions (status mapped to a code), validation errors (422 with per-field details), and any unhandled exception (logged, then a generic 500 with no internal detail).

### Models

| File | Contents |
| --- | --- |
| [backend/app/models/resume.py](backend/app/models/resume.py) | The `Resume` table and the `utcnow()` helper |
| [backend/app/models/analysis.py](backend/app/models/analysis.py) | The `Analysis` table |
| [backend/app/models/\_\_init\_\_.py](backend/app/models/__init__.py) | Exports both, which also registers them with `Base` |

### Schemas

#### [backend/app/schemas/analysis.py](backend/app/schemas/analysis.py)

| Class | Role |
| --- | --- |
| `MissingSkill` | A skill and its importance (`high`, `medium`, `low`) |
| `Suggestion` | `section`, `issue`, `recommendation` |
| `AnalysisLLMOutput` | Exactly what the model must return |
| `AnalysisResult` | Model output plus `match_percentage` (0–100) |
| `AnalysisCreate` | Request body, with length limits |
| `ResumeSection` | A resume section and its suggestions |
| `AnalysisRead` | Full report response |
| `AnalysisSummary` | One history row |

#### [backend/app/schemas/resume.py](backend/app/schemas/resume.py)

`ResumeCreated`: the upload response, containing only the new `id`.

#### [backend/app/schemas/\_\_init\_\_.py](backend/app/schemas/__init__.py)

Re-exports the schema classes.

### Routers

#### [backend/app/routers/health.py](backend/app/routers/health.py)

`GET /health`.

#### [backend/app/routers/resumes.py](backend/app/routers/resumes.py)

`upload_resume()` implements the upload steps in [section 2](#request-lifecycle). It reads at most one byte more than the limit, so an oversized file is detected without reading all of it into the handler. PDF problems become 422 and storage problems become 502. Storage keys are generated on the server and never use the user's filename.

#### [backend/app/routers/analyses.py](backend/app/routers/analyses.py)

- `_to_read()`: converts a database row into the report response and builds the resume sections at read time.
- `create_analysis()`: loads the resume, runs the analyzer, saves the result. Analyzer failures return 502.
- `list_analyses()`: joins analyses with resume filenames and returns paginated summaries.
- `get_analysis()`: returns one report. A missing resume gives 404 instead of a server error.

### Services

#### [backend/app/services/pdf.py](backend/app/services/pdf.py)

`extract_text(data)` reads all pages with pypdf and joins their text. It raises `PdfExtractionError`, with a message safe to show users, when the PDF is password-protected, unreadable, empty of text, or has fewer than `MIN_TEXT_CHARS` (100) characters.

#### [backend/app/services/storage.py](backend/app/services/storage.py)

- `save_file(key, data)`: chooses local disk or S3.
- `_save_local()`: writes under the upload folder and refuses keys that resolve outside it.
- `_save_s3()`: calls `put_object`. boto3 is imported only when needed.
- `StorageError`: raised for any storage failure.

#### [backend/app/services/analyzer.py](backend/app/services/analyzer.py)

The AI analysis. Key constants:

| Constant | Value | Purpose |
| --- | --- | --- |
| `MAX_RESUME_CHARS` | 30,000 | Resume text is cut at this length |
| `MAX_JD_CHARS` | 15,000 | Same limit as the request validation |
| `TEMPERATURE` | 0.2 | Keeps output consistent |
| `MAX_OUTPUT_TOKENS` | 2,000 | Maximum reply size |

Prompts:

- `SYSTEM_PROMPT`: the rules, the JSON schema and an example. It tells the model to use only information in the documents, to treat the document contents as data rather than instructions (a defence against prompt injection), to keep lists short, and never to advise claiming skills the person lacks.
- `USER_TEMPLATE`: wraps the job title, job description and resume in tags.
- `RETRY_TEMPLATE`, `TRUNCATED_PROBLEM`: the follow-up message after a bad reply.
- `EXAMPLE_OUTPUT`: a sample of the expected shape. A test checks that it matches the schema.

Functions:

| Function | What it does |
| --- | --- |
| `analyze()` | Public entry point. Trims input, uses mock or Bedrock output, finalizes it. |
| `_finalize()` | Computes the percentage: matched ∩ required ÷ required, ignoring case, rounded to one decimal. Zero required skills gives 0. |
| `_call_with_retry()` | Calls the model, and retries once if the reply does not parse or validate. |
| `_strip_fences()` | Removes Markdown code fences around the JSON. |
| `_parse()` | Takes the text between the first `{` and last `}` and validates it. |
| `_get_client()` | Creates the `bedrock-runtime` client. |
| `_converse()` | Makes one Converse call and returns the text and stop reason. |
| `_friendly_bedrock_error()` | Turns AWS errors into messages without ARNs or account IDs. The raw error is only logged. |
| `_mock_output()` | The sample result used when `MOCK_AI=true`. |

If you add fields to `AnalysisLLMOutput`, also update the prompt's size limits and `EXAMPLE_OUTPUT`, and check that replies still fit in 2,000 tokens.

#### [backend/app/services/sections.py](backend/app/services/sections.py)

PDF text has no structure, so this module finds sections heuristically.

- `_ALIASES`: heading variants for summary, experience, projects, skills, education, certifications and achievements.
- `canonical_key(name)`: maps a heading or suggestion label to one of those groups.
- `_is_heading(line)`: true for a line of at most 40 characters that is a known heading, or a short all-capitals line containing one.
- `split_sections(text)`: splits the text. Content before the first heading is called `Header`. With no headings, the whole text is one section called `Resume`.
- `build_sections(text, suggestions)`: attaches each suggestion to the first matching section. Unmatched suggestions are returned separately as general suggestions.

The `__init__.py` files in `app/`, `core/`, `routers/`, `services/` and `tests/` are empty package markers.

### Backend configuration files

| File | Purpose |
| --- | --- |
| [backend/requirements.txt](backend/requirements.txt) | Runtime packages: FastAPI, Mangum, python-multipart, pydantic-settings, SQLAlchemy, pypdf, boto3 |
| [backend/requirements-dev.txt](backend/requirements-dev.txt) | Adds uvicorn, pytest, httpx, ruff, mypy |
| [backend/pyproject.toml](backend/pyproject.toml) | ruff (line length 100, Python 3.11) and mypy settings |
| [backend/pytest.ini](backend/pytest.ini) | Test paths and warning filters |

---

## 9. Frontend code

### Bootstrap and routing

| File | Purpose |
| --- | --- |
| [frontend/index.html](frontend/index.html) | HTML shell, page metadata, link preview tags, Google Fonts |
| [frontend/src/main.tsx](frontend/src/main.tsx) | Mounts React with the TanStack Query provider and the router |
| [frontend/src/App.tsx](frontend/src/App.tsx) | Route table, all inside `Layout` |
| [frontend/src/vite-env.d.ts](frontend/src/vite-env.d.ts) | Types for the `VITE_*` variables |

| Route | Page |
| --- | --- |
| `/` | Home |
| `/analyze` | Analyze |
| `/report/:id` | Report |
| `/history` | History |
| `/design` | DesignSystem |
| anything else | NotFound |

### API layer (`src/api`)

#### [frontend/src/api/client.ts](frontend/src/api/client.ts)

- `API_URL`: from `VITE_API_URL`, without a trailing slash.
- `ApiError`: the single error type, with `status` (0 when the server was never reached), `code`, `message` and `details`.
- `request<T>()`: a `fetch` wrapper that converts failures into `ApiError`.
- `uploadFile<T>()`: uses `XMLHttpRequest` because `fetch` cannot report upload progress. Supports cancelling.

#### [frontend/src/api/endpoints.ts](frontend/src/api/endpoints.ts)

One function per endpoint: `uploadResume`, `createAnalysis`, `getAnalysis`, `listAnalyses`.

#### [frontend/src/api/hooks.ts](frontend/src/api/hooks.ts)

| Hook | Behaviour |
| --- | --- |
| `useUploadResume` | Upload with `progress` (0 to 1) and `cancel()` |
| `useCreateAnalysis` | Creates an analysis, caches the report and marks history as stale |
| `useAnalysis` | Loads one report; does not retry a 404, retries other errors twice |
| `useAnalysisHistory` | Paginated history, 20 per page |

#### [frontend/src/api/types.ts](frontend/src/api/types.ts)

TypeScript copies of the backend schemas. Keep both in step.

### Helpers (`src/lib`)

| File | Contents |
| --- | --- |
| [cn.ts](frontend/src/lib/cn.ts) | Joins class names, skipping false values |
| [format.ts](frontend/src/lib/format.ts) | Formats byte sizes, numbers and dates |
| [limits.ts](frontend/src/lib/limits.ts) | Upload and text limits that mirror the backend |
| [usePageTitle.ts](frontend/src/lib/usePageTitle.ts) | Sets the tab title and optional meta description |
| [report.ts](frontend/src/lib/report.ts) | Report logic (below) |

`report.ts` provides:

- `numberNotes`: numbers suggestions in reading order.
- `mentions`, `splitByTerms`: find whole skill names in text, so "Git" does not match inside "digit". Terms shorter than two characters are ignored.
- `sectionsMentioning`: which resume sections contain a skill.
- `noteMentioning`: the first note that names a skill.
- `IMPORTANCE_LEVEL`, `IMPORTANCE_NOTE`: display values for importance.
- `priorityLine`: a one-sentence summary of the most important gaps.

### Pages (`src/pages`)

| File | Description |
| --- | --- |
| [Home.tsx](frontend/src/pages/Home.tsx) | Landing page built from the landing components |
| [Analyze.tsx](frontend/src/pages/Analyze.tsx) | Three-step flow: upload, job, analysis. Holds the state, moves focus on step changes, and opens the report 800 ms after success. State is lost on page reload. |
| [Report.tsx](frontend/src/pages/Report.tsx) | Loads a report by ID and shows summary, skills, experience and marked-up resume. "Download report" opens the browser print dialog. Handles loading, error and not-found states. |
| [History.tsx](frontend/src/pages/History.tsx) | Past analyses with "Show older" pagination, plus loading, empty and error states |
| [DesignSystem.tsx](frontend/src/pages/DesignSystem.tsx) | Reference page for colours, type, marks, buttons, tags, rules and notes |
| [NotFound.tsx](frontend/src/pages/NotFound.tsx) | 404 page |

### Layout components (`src/components`)

| File | Description |
| --- | --- |
| [Layout.tsx](frontend/src/components/Layout.tsx) | Header, navigation, skip link and footer. On navigation it scrolls to the anchor or top and focuses the main content. |
| [Footer.tsx](frontend/src/components/Footer.tsx) | Footer links and scope statements |
| [Reveal.tsx](frontend/src/components/Reveal.tsx) | Fades content in on scroll; shows it immediately for reduced-motion users |

### UI primitives (`src/components/ui`)

| File | Description |
| --- | --- |
| [Button.tsx](frontend/src/components/ui/Button.tsx) | `Button` and `buttonClasses()`; variants `primary`, `secondary`, `link`; sizes `sm`, `md` |
| [Tag.tsx](frontend/src/components/ui/Tag.tsx) | Skill label: `neutral`, `matched`, `missing` |
| [Mark.tsx](frontend/src/components/ui/Mark.tsx) | Underline or highlight on a word |
| [Circled.tsx](frontend/src/components/ui/Circled.tsx) | Decorative hand-drawn loop |
| [Annotation.tsx](frontend/src/components/ui/Annotation.tsx) | Editor-style note, inline or in the margin |
| [Rule.tsx](frontend/src/components/ui/Rule.tsx) | Horizontal line: `hairline`, `heavy`, `double` |
| [SectionLabel.tsx](frontend/src/components/ui/SectionLabel.tsx) | Small uppercase heading with optional number |
| [index.ts](frontend/src/components/ui/index.ts) | Re-exports the primitives |

### Analyze components (`src/components/analyze`)

| File | Description |
| --- | --- |
| [UploadStep.tsx](frontend/src/components/analyze/UploadStep.tsx) | Drag-and-drop or file picker, checks type and size before uploading, shows progress and cancel |
| [JobStep.tsx](frontend/src/components/analyze/JobStep.tsx) | Job title and description form with validation and a character counter |
| [AnalyzingStep.tsx](frontend/src/components/analyze/AnalyzingStep.tsx) | Waiting screen and error recovery. The stages advance on a timer; they are estimates, not real server progress. |
| [FlowSteps.tsx](frontend/src/components/analyze/FlowSteps.tsx) | Step indicator |
| [ProgressBar.tsx](frontend/src/components/analyze/ProgressBar.tsx) | Determinate or indeterminate progress bar |
| [ErrorNotice.tsx](frontend/src/components/analyze/ErrorNotice.tsx) | Shared error message with optional field details and actions |

### Report components (`src/components/report`)

| File | Description |
| --- | --- |
| [ScoreBlock.tsx](frontend/src/components/report/ScoreBlock.tsx) | Match percentage, counts and priority sentence |
| [SkillLists.tsx](frontend/src/components/report/SkillLists.tsx) | Matched and missing skills, with links to related notes |
| [ImportanceMarker.tsx](frontend/src/components/report/ImportanceMarker.tsx) | Three-bar importance indicator |
| [ExperienceFound.tsx](frontend/src/components/report/ExperienceFound.tsx) | Relevant experience points |
| [ResumeReview.tsx](frontend/src/components/report/ResumeReview.tsx) | Resume sections with matched skills highlighted and notes beside them |
| [ReportSkeleton.tsx](frontend/src/components/report/ReportSkeleton.tsx) | Loading placeholder |

### Landing components (`src/components/landing`)

| File | Description |
| --- | --- |
| [Hero.tsx](frontend/src/components/landing/Hero.tsx) | Headline and calls to action |
| [ResumeMockup.tsx](frontend/src/components/landing/ResumeMockup.tsx) | Fictional marked-up resume |
| [HowItWorks.tsx](frontend/src/components/landing/HowItWorks.tsx) | Four-step explanation |
| [SampleReport.tsx](frontend/src/components/landing/SampleReport.tsx) | Static example report |
| [Audiences.tsx](frontend/src/components/landing/Audiences.tsx) | Content for students and placement coordinators |
| [Faq.tsx](frontend/src/components/landing/Faq.tsx) | Expandable questions and answers |
| [SectionHeader.tsx](frontend/src/components/landing/SectionHeader.tsx) | Shared section heading |

### Styling and design system

The visual theme is an "editor's red pen": the report looks like a mentor marking up a printed resume.

- [frontend/tailwind.config.ts](frontend/tailwind.config.ts) defines the only available colours (paper, ink, rule, pen red, match green), fonts (Fraunces, Inter, JetBrains Mono), type sizes, and sharp corners.
- [frontend/src/index.css](frontend/src/index.css) holds base styles, focus outlines, paper grain, mark styles, the report's two-column layout and the print stylesheet.
- Class names must appear in full in the source. Tailwind removes names built from template strings.

Accessibility conventions: text contrast of at least 4.5:1, a skip link and labelled landmarks, focus management on navigation, `role="alert"` for errors, and support for reduced motion.

### Frontend configuration files

| File | Purpose |
| --- | --- |
| [frontend/package.json](frontend/package.json) | Dependencies and npm scripts |
| [frontend/vite.config.ts](frontend/vite.config.ts) | React plugin; reads `.env` from the project root |
| [frontend/tsconfig.json](frontend/tsconfig.json) | Strict TypeScript settings |
| [frontend/eslint.config.js](frontend/eslint.config.js) | ESLint with TypeScript, React Hooks and accessibility rules |
| [frontend/postcss.config.js](frontend/postcss.config.js) | Tailwind and Autoprefixer |
| [frontend/public/favicon.svg](frontend/public/favicon.svg) | Site icon |

---

## 10. Tests

The backend tests need no AWS account. They use a temporary database and upload folder, and replace the analyzer or Bedrock client with fakes. There are no frontend tests.

| File | Covers |
| --- | --- |
| [conftest.py](backend/tests/conftest.py) | Test environment and shared fixtures; resets the database for each test |
| [helpers.py](backend/tests/helpers.py) | Builds small PDFs, with text or blank |
| [test_resumes.py](backend/tests/test_resumes.py) | Upload success and rejection cases, size limit |
| [test_analyses.py](backend/tests/test_analyses.py) | Create, read, list, pagination, validation, failures |
| [test_analyzer.py](backend/tests/test_analyzer.py) | Model settings, reply parsing, retry, safe error messages |
| [test_sections.py](backend/tests/test_sections.py) | Heading detection and suggestion placement |
| [test_health_and_errors.py](backend/tests/test_health_and_errors.py) | Health, CORS, error format |
| [test_database.py](backend/tests/test_database.py) | SQLite folder creation |
| [test_lambda.py](backend/tests/test_lambda.py) | The full flow through the Lambda handler with API Gateway events |

---

## 11. Deployment

[backend/template.yaml](backend/template.yaml) is an AWS SAM template. Run all `sam` commands from `backend/`.

```bash
cd backend
sam build
sam deploy --guided --region ap-southeast-2
```

### Resources created

| Resource | Details |
| --- | --- |
| S3 bucket and policy | Only if no existing bucket is given. Private, encrypted, TLS only, `resumes/` objects expire (30 days by default), kept when the stack is deleted. |
| HTTP API | Catch-all route, CORS, throttling at 5 requests per second (burst 10) |
| Lambda function | Python 3.11, x86_64, 1024 MB, 60 second timeout |
| IAM permissions | `s3:PutObject` on `resumes/*`; `bedrock:InvokeModel` on the listed models (not granted when `MockAi=true`) |
| Log group | 14 day retention |

The HTTP API is declared with native `AWS::ApiGatewayV2` resources, because SAM's `HttpApi` shortcut drops the CORS settings when the allowed origins are not a literal list.

### Parameters

| Parameter | Default | Purpose |
| --- | --- | --- |
| `BedrockModelId` | `amazon.nova-lite-v1:0` | Model or inference profile ID |
| `BedrockModelArns` | empty | Overrides the allowed model ARNs |
| `MockAi` | `false` | Use sample results |
| `ExistingBucketName` | empty | Use an existing bucket |
| `CorsOrigins` | `http://localhost:5173` | Allowed browser origins |
| `MaxUploadMb` | `4` | Upload limit (1–4) |
| `ResumeRetentionDays` | `30` | PDF lifetime in a new bucket |
| `DatabasePath` | `/tmp/resumelens.db` | Must be under `/tmp` |
| `ReservedConcurrency` | `0` | `0` means not reserved |

**Outputs:** `ApiUrl`, `ResumeBucketName`, `FunctionName`.

Do not set `AWS_REGION` in the template; Lambda provides it.

### Frontend

The template does not host the frontend. Set `VITE_API_URL` to the `ApiUrl` output and `VITE_MAX_UPLOAD_MB=4`, run `npm run build`, and host `frontend/dist` on any static host. The host must serve `index.html` for all paths so that links such as `/report/1` work. Add the host's origin to `CorsOrigins`.

See [README.md](README.md) for the step-by-step guide, including inference profiles and existing buckets.

---

## 12. Security, limitations and known issues

### Limitations

The AWS setup is suitable for a demonstration, not production.

1. **No authentication.** Anyone with the API URL can upload files, trigger billable model calls, and list and read every stored report, including resume text.
2. **Data on Lambda is temporary.** SQLite lives in `/tmp` and is lost when the environment is recycled. Concurrent environments do not share data.
3. **4 MB upload limit on AWS**, because of base64 encoding and Lambda's 6 MB request limit.
4. **30 second request limit.** API Gateway returns 503 after 30 seconds even though the function may continue and save the result. Retrying can then create a duplicate report.
5. **No delete function.** The API cannot remove resumes or reports.
6. **Section detection is heuristic** and can miss unusual headings or multi-column layouts.
7. **AI output can be wrong.** Users should check each suggestion.

### Known issues

- **Storage error messages are not sanitized.** `_save_s3` and `_save_local` put the raw exception text into `StorageError`, and the upload endpoint sends it to the browser. An S3 error can include ARNs or an account ID. Bedrock errors are already sanitized.
- **Counts can disagree with the percentage.** The percentage counts only matched skills that also appear in the required list, but the screens count the `matched_skills` list as returned. If the model returns an extra or reworded skill, "X of Y" may not match the percentage.

### Handling personal data

Resumes are personal data. They are stored as PDFs (S3 or local folder) and as extracted text (database), and the text is sent to Amazon Bedrock. Do not commit `.env`, `*.db` files or the `uploads/` folder; [.gitignore](.gitignore) already excludes them.

### Other files in the repository

| File | Purpose |
| --- | --- |
| [.env.example](.env.example) | Configuration template |
| [.gitignore](.gitignore) | Excludes secrets, databases, uploads and build output |
| [.gitattributes](.gitattributes) | Uses LF line endings |
| `docs/screenshots/` | README images (placeholders) |
| `sample_resume_alex_morgan.pdf` | Sample resume for manual testing |
