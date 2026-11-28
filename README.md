# ResumeLens

**Find what your resume doesn't say yet.** Upload a text-based PDF resume, paste a job description, and get a skill gap report with specific rewrite advice, shown as a marked-up resume you can print or save as PDF.

![ResumeLens landing page](docs/screenshots/landing.png)

## Contents

[What it does](#what-it-does) · [Screenshots](#screenshots) · [Architecture](#architecture) · [Quick start](#quick-start) · [Configuration](#configuration) · [Project structure](#project-structure) · [Quality checks](#quality-checks) · [Deploy to AWS](#deploy-to-aws) · [Limitations](#limitations-to-know-before-you-rely-on-this)

For a file-by-file explanation of the code and the API reference, see [DOCUMENTATION.md](DOCUMENTATION.md).

## What it does

1. **Upload** your resume as a text-based PDF.
2. **Paste** the job description you want to be compared against.
3. ResumeLens **extracts the skills** from both, **compares** them, and writes a **gap report**: matched skills, missing skills ranked high/medium/low, the parts of your experience that fit, and a rewrite note for each section that needs one.
4. Read it as a report, **download it** (print-friendly layout), and find it again in **History**.

Scope, on purpose:

- Text-based PDFs only (no OCR; scans are rejected with a clear message)
- Job descriptions are pasted by the user (no job portal integration)
- No complex scoring: the percentage is simply matched skills ÷ required skills

## Screenshots

All screenshots use sample data (`MOCK_AI=true`) and a fictional resume.

### Upload (`/analyze`)

![Upload step with a drop area for the resume PDF](docs/screenshots/analyze.png)

### Report (`/report/:id`)

![Report summary showing a 57% match, 4 of 7 required skills](docs/screenshots/report.png)

### Resume with margin notes

![Resume sections with matched skills highlighted and rewrite notes in the margin](docs/screenshots/report-notes.png)

### History (`/history`)

![List of past analyses, newest first](docs/screenshots/history.png)

### On a phone

<img src="docs/screenshots/report-mobile.png" alt="Report on a 390 px wide phone screen" width="320">

## Architecture

How the pieces fit when deployed. Locally, `uvicorn` stands in for API Gateway + Lambda, `./uploads` for S3, and `MOCK_AI=true` for Bedrock, so you need no AWS account to develop.

```mermaid
flowchart LR
    user(["Browser"]) -->|"HTTPS"| spa["React + Vite SPA<br/>(any static host)"]
    spa -->|"fetch / XHR"| apigw["API Gateway<br/>HTTP API"]

    subgraph aws ["AWS account (backend/template.yaml)"]
        apigw --> fn["Lambda<br/>FastAPI via Mangum"]
        fn -->|"PutObject on resumes/*"| s3[("S3 bucket<br/>private, encrypted")]
        fn -->|"InvokeModel (Converse)"| bedrock["Amazon Bedrock"]
        fn --> db[("SQLite in /tmp<br/>ephemeral")]
    end
```

The life of one analysis:

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React app
    participant API as FastAPI
    participant ST as S3 or ./uploads
    participant DB as SQLite
    participant BR as Bedrock

    U->>FE: drop resume.pdf
    FE->>API: POST /api/resumes (multipart)
    API->>API: check type and size, extract text with PyPDF
    alt no text found (scanned PDF)
        API-->>FE: 422 "looks scanned, upload a text-based PDF"
    else text found
        API->>ST: store resumes/uuid.pdf
        API->>DB: save filename, key, extracted text
        API-->>FE: 201 with resume id
    end

    U->>FE: paste job description
    FE->>API: POST /api/analyses (resume_id, title, description)
    API->>DB: load resume text
    API->>BR: Converse with a strict JSON schema (one retry if malformed)
    BR-->>API: skills, gaps, suggestions
    API->>API: match % = matched / required
    API->>DB: save result
    API-->>FE: 201 analysis (resume split into sections, notes attached)
    FE->>U: open /report/id
```

Design decisions worth knowing:

- **The model never computes the percentage.** It returns skill lists, and the backend divides the required skills that were matched by all required skills.
- **Output is validated.** Bedrock's reply must match a Pydantic schema; malformed JSON gets one retry with the validation error fed back.
- **Resume text lives in the database,** not S3. The PDF is stored for the record; analysis reads the extracted text.
- **Section-wise resume view** is built server-side ([`services/sections.py`](backend/app/services/sections.py)): it splits the text on known headings and attaches each suggestion to the section it names.

## Quick start

You need **Python 3.11** and **Node.js 18.18+**. No AWS account is needed to run it locally.

**1. Configure.** From the repo root:

```bash
cp .env.example .env
```

The defaults already run offline (`MOCK_AI=true`, `LOCAL_STORAGE=true`). See [Configuration](#configuration) for every setting.

**2. Start the backend** (http://localhost:8000):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

**3. Start the frontend** (http://localhost:5173), in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

**4. Try it.** Open http://localhost:5173, go to **Analyze**, upload any text-based PDF resume, paste a job description (30+ characters), and you'll land on the report. With `MOCK_AI=true` the analysis is a canned sample (a Python developer missing REST APIs, Git and SQL) regardless of what you upload; it exercises the whole pipeline without Bedrock.

**Using real Bedrock locally.** Set `MOCK_AI=false` and `BEDROCK_MODEL_ID` in `.env`, make sure your shell has AWS credentials that can call `bedrock:InvokeModel` (`aws configure`, `aws sso login`, or `AWS_PROFILE`), and that the model is enabled for your account in the Bedrock console.

## Configuration

Settings are environment variables, read from `.env` at the repo root (or `backend/.env`); real environment variables win over the file. [`.env.example`](.env.example) is the template.

**Backend**

| Variable | Default | Purpose |
| --- | --- | --- |
| `MOCK_AI` | `false` (`true` in `.env.example`) | `true` returns a canned sample analysis and never calls Bedrock. |
| `BEDROCK_MODEL_ID` | – | Model ID for the Converse API. Required when `MOCK_AI=false`. |
| `AWS_REGION` | `us-east-1` | Region for the S3 and Bedrock clients. |
| `LOCAL_STORAGE` | `false` (`true` in `.env.example`) | `true` saves PDFs under `LOCAL_UPLOAD_DIR` instead of S3. |
| `LOCAL_UPLOAD_DIR` | `./uploads` | Where local uploads go. Git-ignored. |
| `S3_BUCKET_NAME` | – | Bucket for PDFs. Required when `LOCAL_STORAGE=false`. |
| `DATABASE_URL` | `sqlite:///./resumelens.db` | SQLite file. The folder is created if missing. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated browser origins allowed to call the API. |
| `MAX_UPLOAD_MB` | `5` | Resume size cap. Use 4 or less on Lambda (see [limitations](#limitations-to-know-before-you-rely-on-this)). |

**Frontend** (build-time, only `VITE_*` values reach the browser)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000` | Where the API lives. |
| `VITE_MAX_UPLOAD_MB` | `5` | Upload limit shown and enforced in the form. Keep equal to `MAX_UPLOAD_MB`. |

> **AWS credentials never go in `.env`.** That file is not loaded into the process environment, so boto3 wouldn't see them anyway. Use the AWS CLI's credential setup or export them in your shell.

## Project structure

```
backend/                 FastAPI app
  app/
    main.py              app, CORS, error handlers
    lambda_handler.py    AWS Lambda entry point (Mangum)
    routers/             health, resumes, analyses
    services/            pdf, storage (S3 or local), analyzer (Bedrock), sections
    models/ schemas/     SQLAlchemy tables, Pydantic models
    core/                config, database, error format
  tests/                 pytest suite (no AWS needed)
  template.yaml          AWS SAM template (run sam from this folder)
frontend/                React + Vite + TypeScript + Tailwind
  src/
    api/                 typed client, TanStack Query hooks
    components/ui/       design-system primitives (Button, Tag, Rule, Annotation, ...)
    components/          landing, analyze, report sections
    pages/               Home, Analyze, Report, History, DesignSystem, NotFound
docs/screenshots/        README images
```

The UI follows a small design system, an "editor's red pen". Run the frontend and open `/design` to see every token and component. The colour and type tokens are defined in [`frontend/tailwind.config.ts`](frontend/tailwind.config.ts).

## Quality checks

| Check | Command |
| --- | --- |
| Backend tests | `cd backend && pytest` |
| Backend lint | `cd backend && ruff check .` |
| Backend types | `cd backend && mypy app` |
| Frontend lint (includes `jsx-a11y` accessibility rules) | `cd frontend && npm run lint` |
| Frontend types and production build | `cd frontend && npm run build` |
| Deployment template | `pip install cfn-lint && cfn-lint backend/template.yaml` |

**Accessibility.** Pages were audited with axe-core (WCAG 2.0, 2.1 and 2.2 level A/AA plus best practices) across every route and state, including empty, error and loading states, with no violations, and every keyboard tab stop shows a visible focus indicator. Conventions that keep it that way: text/background pairs in the palette meet 4.5:1 (use `text-match-deep` for green text on the green wash, never opacity-faded text), a skip link and labelled landmarks, focus moves to the page content on navigation, every page sets its own title, margin notes use `role="note"`, and animation respects `prefers-reduced-motion`. Re-run the audit after changing colours or markup.

## Deploy to AWS

The backend deploys with [AWS SAM](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/what-is-sam.html). The template is [`backend/template.yaml`](backend/template.yaml), so **run every `sam` command from the `backend/` folder**. These instructions assume region `ap-southeast-2` (Sydney) and Amazon Nova Lite, which are the template's defaults. It creates:

| Resource | Notes |
| --- | --- |
| **API Gateway HTTP API** | One catch-all route to the function. **CORS** is configured on the gateway for `http://localhost:5173` (add your hosted frontend with `CorsOrigins`), so API Gateway answers browser preflight requests itself. Throttled to 5 requests/s (burst 10) as a cost guard. |
| **Lambda function** | `python3.11`, 1024 MB, 60 s timeout (but see limitation 3: API Gateway stops waiting at 30 s). FastAPI wrapped with [Mangum](https://mangum.fastapiexpert.com/) in [`backend/app/lambda_handler.py`](backend/app/lambda_handler.py). Logs kept 14 days. |
| **S3 bucket** | Either **a new one** (private, all public access blocked, ACLs disabled, encrypted with SSE-S3, TLS-only, PDFs expire after 30 days, kept if you delete the stack) **or your existing bucket**, via `ExistingBucketName`. |
| **IAM role** | Least privilege, below. |

The function's IAM role can do exactly this, and nothing else beyond writing its own logs:

| Permission | Resource |
| --- | --- |
| `s3:PutObject` | `<bucket>/resumes/*` only (the bucket the stack created, or your existing one) |
| `bedrock:InvokeModel` (this is what the Converse API requires) | by default exactly `arn:aws:bedrock:ap-southeast-2::foundation-model/amazon.nova-lite-v1:0`. Override with `BedrockModelArns` (below). Not granted at all when `MockAi=true`. |

### Before you start

- An AWS account and the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) signed in as an identity that can **create** CloudFormation stacks, IAM roles, Lambda functions, API Gateway APIs and (for a new bucket) S3 buckets. A narrowly scoped development user (for example one that can only call Bedrock and write to a bucket) usually can't, so deploy with an administrator or deployer profile, e.g. `sam deploy --profile <name>`.
- The [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) and **Python 3.11** on your PATH (`sam build` uses it; add `--use-container` if you'd rather use Docker).
- For real analyses: your account can invoke **Amazon Nova Lite in `ap-southeast-2`** (see step 2 if it can't be called directly).

### 1. Deploy with sample data first

This needs no Bedrock access, so it proves the pipeline end to end. In the commands below, replace `your-bucket-name` with your own bucket. Choose where PDFs go: leave `ExistingBucketName` out to have the stack create a bucket, or point it at your own:

```bash
cd backend
sam build
sam deploy --guided --region ap-southeast-2 \
  --parameter-overrides MockAi=true ExistingBucketName=your-bucket-name
```

`--guided` asks for a stack name (e.g. `resumelens`) and writes `samconfig.toml` (git-ignored). Accept the defaults, and answer **yes** to "allow SAM CLI IAM role creation". When it finishes, note the `ApiUrl` output, then:

```bash
curl https://<ApiUrl>/health
# {"status":"ok"}
```

### 2. Switch on real Bedrock (Nova Lite)

`BedrockModelId` already defaults to `amazon.nova-lite-v1:0` and the template derives the one ARN to allow from it, so this is just:

```bash
sam deploy --region ap-southeast-2 \
  --parameter-overrides MockAi=false ExistingBucketName=your-bucket-name
```

> **Pass the full set of overrides every time.** A `--parameter-overrides` flag replaces the list saved in `samconfig.toml`; anything you leave out goes back to the template default.

**If an analysis fails with "Bedrock can't call this model directly in this region"**, Nova Lite in your region is only available through a cross-region *inference profile*. Use the profile's ID and allow both the profile and the foundation model it routes to (the wildcard region is intentional, because the profile may route to several):

```bash
sam deploy --region ap-southeast-2 --parameter-overrides \
  MockAi=false \
  ExistingBucketName=your-bucket-name \
  BedrockModelId=apac.amazon.nova-lite-v1:0 \
  "BedrockModelArns=arn:aws:bedrock:ap-southeast-2:<account-id>:inference-profile/apac.amazon.nova-lite-v1:0,arn:aws:bedrock:*::foundation-model/amazon.nova-lite-v1:0"
```

`BedrockModelArns` is one quoted value, ARNs separated by a plain comma with no spaces. If an analysis fails with "The server isn't allowed to use this Bedrock model", the ARNs don't cover what the function called; the full detail is in the CloudWatch logs.

### 3. Point the frontend at it

The frontend reads the API address at build time:

```bash
cd frontend
# in the root .env (or your shell):
#   VITE_API_URL=https://<ApiUrl>
#   VITE_MAX_UPLOAD_MB=4
npm run build          # outputs frontend/dist, host it anywhere static
```

Local development at `http://localhost:5173` already works against the deployed API. To allow your hosted frontend as well, list both origins (scheme, host and port must match exactly, comma-separated, no spaces) and redeploy with the same other overrides:

```bash
sam deploy --region ap-southeast-2 --parameter-overrides \
  MockAi=false ExistingBucketName=your-bucket-name \
  "CorsOrigins=http://localhost:5173,https://<your-frontend-host>"
```

Hosting the frontend (S3 + CloudFront, Amplify, Netlify, ...) is not part of this template.

### Using your existing bucket

With `ExistingBucketName` set, the stack **creates no bucket and changes none of its settings**. It only grants the function `s3:PutObject` on `resumes/*`. So check the bucket yourself in the S3 console:

- **Block Public Access** is on (Permissions tab). Resumes are personal data.
- **Default encryption** is on. SSE-S3 needs nothing more. If it uses a customer-managed KMS key, the function also needs `kms:GenerateDataKey` on that key, which the template does not grant.
- **A lifecycle rule** that deletes `resumes/` objects after the retention you want (30 days is what a stack-created bucket gets). Nothing deletes them otherwise.
- It lives in the same AWS account, ideally in `ap-southeast-2` too (cross-region writes work but are slower).

### Parameters

| Parameter | Default | What it does |
| --- | --- | --- |
| `MockAi` | `false` | `true` returns canned analyses and grants no Bedrock permissions. |
| `BedrockModelId` | `amazon.nova-lite-v1:0` | Becomes `BEDROCK_MODEL_ID`. |
| `BedrockModelArns` | empty | Optional comma-separated ARNs allowed for `bedrock:InvokeModel`. Empty means just the foundation model above, in the stack's region. |
| `ExistingBucketName` | empty | Empty creates a new bucket. A name uses that existing bucket instead. |
| `CorsOrigins` | `http://localhost:5173` | Browser origins allowed to call the API (comma-separated). |
| `MaxUploadMb` | `4` | Upload cap. 4 is the maximum, see limitations. |
| `ResumeRetentionDays` | `30` | When PDFs are deleted. Only for a bucket the stack creates. |
| `DatabasePath` | `/tmp/resumelens.db` | SQLite file. Must be under `/tmp`. |
| `ReservedConcurrency` | `0` | `0` = off. `1` keeps a single execution environment (see below). |

### Day-to-day

```bash
cd backend
sam logs -n ApiFunction --stack-name resumelens --region ap-southeast-2 --tail   # live logs
sam deploy --region ap-southeast-2 --parameter-overrides <all your overrides>    # redeploy after changes
sam delete --stack-name resumelens --region ap-southeast-2                       # remove the stack
aws s3 rb s3://<bucket> --force      # only if the stack created the bucket and you want it (and its PDFs) gone
```

## Limitations to know before you rely on this

**The AWS deployment is demo-grade.**

1. **SQLite on Lambda is ephemeral.** Lambda's only writable disk is `/tmp`, and it belongs to one execution environment. It is wiped whenever that environment is recycled (after idle time, on deploys, on scale-out), and a second concurrent environment starts with an *empty* database. What you will see: History empties after a quiet period, and an analysis can fail with "Resume not found" if it lands on a different environment than the upload. The PDFs themselves stay in S3, but the extracted text, reports and history do not. For a single-person demo, set `ReservedConcurrency=1` so every request uses one environment (the data still goes when it is recycled, and overlapping requests are throttled; it needs spare account concurrency). The path is configurable (`DATABASE_URL`, or the `DatabasePath` parameter), but it must stay under `/tmp`. For real use, move metadata to a managed database such as RDS/Aurora (the app uses SQLAlchemy, so this is mostly a `DATABASE_URL` and driver change plus migrations). Don't put SQLite on EFS.
2. **Uploads are capped at 4 MB.** API Gateway passes the file to Lambda base64-encoded (about a third larger) inside a 6 MB request limit, so a 5 MB PDF doesn't fit. Build the frontend with `VITE_MAX_UPLOAD_MB=4` so it shows the same limit. To go higher, upload straight to S3 with a presigned URL.
3. **The Lambda timeout is 60 s, but an analysis effectively has 30.** An HTTP API stops waiting for its integration after 30 seconds and returns a 503 (shown in the app as a generic server error), and that limit can't be raised. A slow analysis (a malformed-output retry adds a second model call) can therefore fail in the browser while the function carries on for up to 60 s and saves the result, so it may show up in History afterwards. The real fix is an asynchronous job (queue plus polling).
4. **The API has no authentication.** Anyone with the URL can upload files, trigger Bedrock calls on your bill, and **list and read every stored report, including resume text**. Throttling bounds the damage but is not protection, and CORS only controls which *websites* may call the API from a browser, not who can call it. Put a JWT authorizer (e.g. Cognito) in front before sharing the URL.
5. **PDFs expire from S3 after `ResumeRetentionDays`** (for a bucket the stack creates; with your own bucket, that's your lifecycle rule). A stack-created bucket is also retained when the stack is deleted, deliberately, because it holds personal data. Empty and delete it yourself.
6. **Cold starts.** The first request after idle adds roughly a second or two while Python imports and the database is created.
