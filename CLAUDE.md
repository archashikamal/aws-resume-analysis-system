# ResumeLens

AI resume analyzer and skill gap recommender.

## Stack

- **Backend:** FastAPI, Python 3.11 (`/backend`)
- **Frontend:** React + Vite + TypeScript (`/frontend`)
- **LLM:** Amazon Bedrock (skill extraction, improvement suggestions)
- **Storage:** Amazon S3 (uploaded resumes)
- **PDF parsing:** PyPDF
- **Database:** SQLite (a local file; **ephemeral `/tmp` when deployed to Lambda**, see Deployment)
- **Deploy:** AWS SAM (`backend/template.yaml`): Lambda (FastAPI via Mangum) + API Gateway HTTP API + S3 (new private bucket or an existing one)

## Workflow

1. Upload resume (PDF)
2. Enter job description (pasted manually)
3. Extract skills (resume + job description) via Bedrock
4. Compare resume skills against job description skills
5. Generate gap report (matched / missing skills)
6. Generate improvement suggestions for the missing skills

## Rules

- **Text-based PDFs only.** No OCR, no scanned/image PDFs. Reject PDFs with no extractable text.
- **Manual job descriptions only.** The user pastes the text in.
- **No job portal integration.** No scraping, no LinkedIn/Indeed/etc. APIs.
- **No complex scoring.** No weighted or composite scores. Report matched and missing skills only.

## Design system ("editor's red pen")

The UI should feel like a mentor marking up a printed resume. Tokens live in
`frontend/tailwind.config.ts` (colors and radii are *replaced*, so only these exist);
primitives live in `frontend/src/components/ui` (Button, Tag, Rule, SectionLabel,
Annotation, Mark). Review everything at `/design`.

- Palette: `paper` #F6F1E7, `ink` #1B1A17, one accent `pen` (proofreader red #C8372D),
  `match` (muted green) used only for matched skills.
- Type: Fraunces (`font-serif`) for headings, Inter for body, JetBrains Mono for tags/labels.
  Headings need `font-serif` explicitly when not an h1-h4.
- Details: hairline rules, margin-note annotations, underline/highlighter marks on key
  words, paper grain, sharp corners (radius is 0), left-aligned layouts.
- Avoid: purple/blue gradients, glassmorphism, emoji icons, 3-card feature rows, stock
  illustrations, centered-everything, rounded pastel cards. Lucide icons only, sparingly.
- Tailwind only emits class names it can see in source: never build class names with
  template strings (e.g. `mark-${v}`); use a lookup map of full names.

### Accessibility (audited with axe-core: zero violations on every page and state)

- Text must be at least 4.5:1. Use `text-ink-soft` for secondary text (never opacity-faded
  text), `text-match-deep` (not `text-match`) for green text on the green wash, `text-pen-deep` for
  red text. `ink-faint` is for placeholders only.
- Margin notes are `role="note"` (not `<aside>`, there can be a dozen per page). Don't hide a control's
  accessible name: the visible "choose a file" button is the upload control, the raw file input is `aria-hidden`.
- Every page calls `usePageTitle(...)`; `Layout` provides the skip link, labelled nav, and moves focus to
  `<main>` on route change. Respect `prefers-reduced-motion` for any new animation.
- Errors use `ErrorNotice` (`role="alert"`); loading states use ruled-line placeholders, not grey blocks.

## Deployment

`backend/template.yaml` (SAM) deploys the backend, and `sam` commands run from `backend/`; the entry point is
`backend/app/lambda_handler.py`.
Full steps and limitations are in the README ("Deploy to AWS"). Things to keep true when changing code:

- **SQLite on Lambda is ephemeral.** Don't assume data survives between requests. The path comes
  from `DATABASE_URL` (the template points it at `/tmp`).
- **Upload cap is `MAX_UPLOAD_MB`** (default 5; the template sets 4 because API Gateway base64-encodes
  the body inside Lambda's 6 MB request limit). The frontend mirrors it via `VITE_MAX_UPLOAD_MB`.
- **API Gateway cuts requests at 30 s**, and an analysis is one synchronous request. The Lambda timeout is
  60 s, but that only lets the function finish after the browser has already got a 503.
- **CORS is configured on the API Gateway** (`CorsOrigins`, default `http://localhost:5173`); FastAPI's
  middleware only serves local development. The HTTP API is declared with native `AWS::ApiGatewayV2::*`
  resources on purpose: SAM's `HttpApi` shortcut drops the whole CORS block when `AllowOrigins` is not a
  literal list. `cfn-lint` checks the template *before* SAM's transform, so it can't catch this kind of thing.
  After changing the API or its CORS, inspect what the transform actually generates.
- **Least-privilege IAM:** the function may only `s3:PutObject` under `resumes/*` and
  `bedrock:InvokeModel` on the listed model ARNs. If code starts reading from S3 or calling another
  AWS service, update the policy in `backend/template.yaml`.
- **Don't set `AWS_REGION` in the template:** it's reserved and the Lambda runtime provides it.

## Layout

```
backend/        FastAPI app (backend/app), template.yaml (AWS SAM), requirements.txt (runtime),
                requirements-dev.txt, pyproject.toml (ruff, mypy)
frontend/       Vite React TS app (frontend/src)
```

## Commands

```
# backend
cd backend && python -m venv .venv && .venv\Scripts\activate
pip install -r requirements-dev.txt   # runtime deps + uvicorn, pytest, httpx
uvicorn app.main:app --reload
pytest && ruff check . && mypy app

# deploy (see README)
cd backend && sam build && sam deploy --guided --region ap-southeast-2

# frontend
cd frontend && npm install && npm run dev
npm run lint        # ESLint incl. jsx-a11y
npm run build       # tsc type check + production build
```

## Conventions

- Config comes from environment variables (see `.env.example`); never commit secrets.
- The analyzer asks Bedrock (Amazon Nova Lite, Converse API, temperature 0.2) for JSON inside a
  2000-token output budget, and strips markdown fences before parsing. If you add fields to
  `AnalysisLLMOutput`, keep the prompt's size limits and `EXAMPLE_OUTPUT` in step, or replies get
  cut off. Bedrock errors shown to users must stay free of ARNs and account IDs
  (`_friendly_bedrock_error`).
- Keep it simple; don't add features beyond the workflow above.
