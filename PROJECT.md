# Resume Customization Engine — Project Description

A full-stack TypeScript web app that tailors a candidate's resume to a target job description using OpenAI. You keep candidate profiles (contact details, work history, education) with per-field "show on resume" switches. The app sends only the visible parts of a profile, together with a job posting, to an LLM, which writes a tailored summary, a skills list and experience bullet points. The app can also import, store and view PDF documents.

> This file describes the project **as it is built today**. `README.md` describes the full product vision (themes, a job description pulled from a URL, PDF/DOCX export). Those parts are not built yet: see [Status](#status--gaps).

---

## Tech stack

| Layer | Technology |
|---|---|
| Monorepo | npm workspaces: `shared`, `backend`, `frontend` |
| Language | TypeScript 5.9 (ESM everywhere) |
| Shared contract | Zod 4 schemas and types, used by both API and UI |
| Backend | Node 22, Express 5, `pg` (raw SQL, no ORM), Multer (uploads) |
| Database | PostgreSQL 17 (Docker Compose) and plain SQL migrations |
| AI | OpenAI Chat Completions through `fetch` (no SDK), JSON mode; model is set by env, default `gpt-4.1-mini` |
| Frontend | React 19, Vite 7, Chakra UI v3, TanStack Query v5, React Router v8 |
| PDF viewing | `pdfjs-dist` (lazy-loaded) |
| Tests | Node test runner through `tsx --test` (shared package) |

---

## Repository layout

```
resume-customize/
├── shared/            # @resume/shared — the API contract
│   └── src/
│       ├── schemas.ts     # user, list query, theme, job-description schemas
│       ├── profile.ts     # full profile schemas + toResumeData() visibility filter
│       ├── ai.ts          # prompts, API-key & generation schemas, output schema
│       ├── documents.ts   # PDF constants & DocumentFile type
│       ├── api.ts         # Paginated<T>, ApiError, HealthResponse
│       └── *.test.ts      # unit tests (profile, ai)
├── backend/           # @resume/backend — Express REST API
│   ├── db/migrations/     # 001…004 *.sql, applied in order
│   └── src/
│       ├── config/env.ts          # zod-validated environment
│       ├── routes/ → controllers/ → services/ → repositories/
│       ├── services/openai.client.ts     # minimal OpenAI REST client
│       ├── services/openai-key.store.ts  # in-memory API key with TTL
│       ├── middlewares/           # logger, upload, 404, error handler
│       └── db/                    # pool, migrate runner, pg error helpers
├── frontend/          # @resume/frontend — React SPA
│   └── src/
│       ├── pages/         # Home, Users, Documents, DocumentViewer, Ai, NotFound
│       ├── components/    # home/, users/, documents/, ai/, pdf/, layout/, ui/
│       ├── apis/          # fetch client + TanStack Query hooks per resource
│       └── routes/        # router (lazy-loaded pages) and path constants
├── docker-compose.yml # Postgres service
├── .env.example
└── tsconfig.base.json
```

### Backend architecture

There are four layers, each with one job:

- **Routes**: map URLs to controller functions.
- **Controllers**: parse and validate input with the shared Zod schemas, then call a service and shape the HTTP response.
- **Services**: business rules (email-uniqueness conflicts, PDF signature checks, the AI generation flow).
- **Repositories**: parameterized SQL only.

When validation fails, the code throws a `ZodError`. The central error handler turns it into a `400` response with per-field `details`, which the UI maps back onto form fields.

---

## Features

### 1. Users (candidate profiles): `/users`
- Paginated, searchable list (search uses a debounced `q` parameter). You can create, edit and delete users in dialogs.
- Fields: full name, phone, email (trimmed, lowercased, unique; a duplicate gives `409` on the `email` field), and an optional LinkedIn URL (http/https only).

### 2. Profile model with visibility controls (`shared/src/profile.ts`, migration `004`)
- Job title, work experiences (company, address, role, start and end month in `YYYY-MM` form, where an empty end month means "Present") and education entries. Each list holds at most 20 entries and keeps its order.
- Every entry has a `showInResume` switch. Every field has a visibility flag, stored as a JSONB map in which a missing key means "shown".
- `toResumeData()` applies these switches and returns exactly what the resume shows. The AI generator uses it, so hidden data never reaches OpenAI.

### 3. AI resume content: `/ai`
1. **API key card**: the user pastes an OpenAI key. The backend checks it against `GET /models` and then keeps it **in process memory only**. It is never written to the database, disk or logs, it expires after `OPENAI_KEY_TTL_MINUTES`, and the UI only ever sees a masked form (`sk-…abcd`).
2. **Prompt card**: shows the exact system and user prompts. They live in `shared`, so the UI shows what the backend sends.
3. **Generate card**: pick a user, paste a job description (20 to 20,000 characters) and click Generate. The model returns JSON `{ summary, skills[], experiences[{companyName, roleTitle, highlights[]}] }`, which is checked against `resumeContentSchema` before it is displayed.
- Prompt rules: only facts from the profile may be used, nothing may be invented, the summary is 2–4 sentences, and there are at most 15 skills and 2–5 highlights per job.
- Errors are mapped to clear statuses: `412` when no key is saved, `401` for a rejected key, `429` for a rate limit or used-up quota, `504` for a timeout (after 90 s), and `502` for bad, cut-off or empty output.

### 4. Documents (PDF import & viewer): `/documents`, `/documents/:id`
- Upload one PDF (up to 10 MB). The backend checks the `%PDF-` signature, cleans the file name (UTF-8 names such as Japanese are supported) and stores the bytes in a Postgres `BYTEA` column, so no file storage is needed.
- You can list, delete and download documents (`?download=1`), or open one inline in a pdf.js viewer with a text layer.

### 5. Landing page: `/`
- Hero, purpose and 6-step workflow sections, plus a call to action.

---

## REST API (`/api`)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Service and DB health |
| GET | `/users?limit&offset&q` | Paginated user list |
| POST | `/users` | Create user |
| GET | `/users/:id` | Get user |
| PATCH | `/users/:id` | Partially update user |
| DELETE | `/users/:id` | Delete user |
| GET | `/documents` | List PDF metadata |
| POST | `/documents` | Upload PDF (multipart field `file`) |
| GET | `/documents/:id` | PDF metadata |
| GET | `/documents/:id/file[?download=1]` | Stream PDF inline or as an attachment |
| DELETE | `/documents/:id` | Delete PDF |
| GET | `/ai/key` | Key status (masked) |
| PUT | `/ai/key` | Verify and store key `{ apiKey }` |
| DELETE | `/ai/key` | Forget key |
| POST | `/ai/resume-content` | `{ userId, jobDescription }` → tailored content |

Errors share one shape: `{ error: string, details?: { path, message }[] }`.

---

## Database

Migrations live in `backend/db/migrations` and run in order through `npm run db:migrate`. Each one runs in a transaction and is recorded in `schema_migrations`.

| Table | Purpose |
|---|---|
| `users` | Candidate contact info, `job_title`, `visibility` JSONB |
| `experiences` | Work history per user: month-precision dates, `sort_order`, `show_in_resume`, `visibility` |
| `educations` | Education per user: graduation year 1900–2100, ordering, visibility |
| `documents` | Imported PDFs (bytes in the row) |
| `job_descriptions` | Created by the schema; **not used yet** |
| `resumes` | Created by the schema (theme and JSONB content); **not used yet** |

---

## Getting started

Prerequisites: Node.js 22+, npm and Docker.

```bash
npm install
cp .env.example .env          # adjust if needed
npm run db:up                 # start Postgres 17 in Docker
npm run db:migrate            # apply SQL migrations
npm run dev                   # shared (watch) + backend :4000 + frontend :5173
```

Open http://localhost:5173. Vite forwards `/api` to the backend.

| Script | What it does |
|---|---|
| `npm run dev` | Builds `shared`, then runs all three workspaces in watch mode |
| `npm run build` | Production build of shared → backend → frontend |
| `npm run typecheck` | Type-checks every workspace |
| `npm test` | Runs the unit tests (currently in `shared`) |
| `npm run db:up` / `db:down` | Starts or stops the Postgres container |

### Environment variables (`.env`)

| Variable | Default | Notes |
|---|---|---|
| `NODE_ENV` | `development` | |
| `PORT` | `4000` | Backend port |
| `DATABASE_URL` | `postgres://resume:resume@localhost:5432/resume` | |
| `CORS_ORIGIN` | `http://localhost:5173` | |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible endpoint |
| `OPENAI_MODEL` | `gpt-4.1-mini` | |
| `OPENAI_KEY_TTL_MINUTES` | `60` | How long a key entered in the UI is kept |

The OpenAI API key is **not** an environment variable. You enter it in the UI at runtime.

---

## Status & gaps

Checked on 2026-12-10 on branch `work-mine`: `npm run typecheck` passes and `npm test` passes (22 tests, 0 failures).

| Area | State |
|---|---|
| User CRUD | ✅ Done (API and UI) |
| PDF import and viewer | ✅ Done |
| OpenAI key handling and content generation | ✅ Done |
| Profile schema (experience, education, visibility) | ⚠️ Schema, migration, a read-only repository and tests exist, but there is **no API endpoint and no UI to edit them**. `profile.ts` refers to `PUT /api/users/:id/profile`, which is not implemented. Until it is, the AI only receives contact details and job title unless rows are added to the database by hand, so generated experience bullets will be empty. |
| Theme selection (`modern`, `classic`, `technical`, `creative`) | ❌ Enum is defined; no UI or rendering |
| Job description from a URL and keyword extraction | ❌ Schema and table exist; not wired up |
| Saving generated resumes (`resumes` table) | ❌ Generated content is shown but not saved |
| PDF/DOCX resume export | ❌ Not started |
| Authentication / multi-tenant | ❌ None. Every user and document is visible to anyone who can reach the API, and the saved OpenAI key is shared by the whole server process. |
| Backend/frontend tests | ❌ Only `shared` has unit tests |

### Suggested next steps
1. Add `GET/PUT /api/users/:id/profile` and a profile editor UI with a live preview through `toResumeData()`.
2. Save job descriptions and generated content to `job_descriptions` and `resumes`.
3. Add themed resume rendering and PDF/DOCX export.
4. Add authentication, and keep the OpenAI key per session instead of per process.
5. Add API integration tests for the backend.
