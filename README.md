# CampusPilot AI

CampusPilot AI helps students prepare for placements. Students can build a profile, upload a PDF resume, get feedback from Groq, and compare their skills with a job description. Recruiters can register and sign in. Job posting and applications are planned.

**Phase 2 complete** · [Quick start](#quick-start) · [Try the student workflow](#try-the-student-workflow) · [API](#api) · [Testing](#testing) · [Roadmap](#roadmap)

## What works today

| Area | Available functionality |
| --- | --- |
| Accounts | Student and recruiter registration, sign-in, session restore and sign-out. Student routes enforce role and ownership checks. |
| Student profile | Photo, career goal, bio, education, skills, projects, experience and professional links. |
| Dashboard | Profile completion, missing sections, upload count, latest ATS and job match scores, and up to eight recent activities. |
| Resume analysis | PDF text extraction, AI-generated ATS estimate, skills, strengths and improvement suggestions. |
| Job matching | Compare a resume with a pasted job description to see matching skills, gaps and recommendations. |
| Resume builder | Basic form and live preview. Draft API routes exist. Connecting the form to saved drafts and exporting PDFs are planned for Phase 3. |

## Quick start

Use Node.js 22.17 or a compatible newer release, npm and a running MongoDB instance. A Groq API key is needed for AI analysis and matching. You can run the profile and dashboard without it.

### 1. Install dependencies

```powershell
git clone https://github.com/ziyaur-12/CampusPilot-AI.git
cd CampusPilot-AI
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure the backend

Create `backend/.env` on your machine. Replace the placeholders with your own values.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/campuspilot
JWT_SECRET=replace_with_a_random_secret
GROQ_API_KEY=replace_with_your_groq_key
PORT=5000
CLIENT_ORIGINS=http://localhost:5173,http://localhost:5174
```

Generate a random JWT secret locally with this command.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep secrets in the backend environment. The frontend defaults to `http://localhost:5000/api`. If the backend runs elsewhere, set `VITE_API_URL` in `frontend/.env` to its API URL including `/api`. Include the frontend origin in `CLIENT_ORIGINS`.

### 3. Start both apps

From the repository root, run each command in a separate terminal.

```powershell
npm run dev --prefix backend
```

```powershell
npm run dev --prefix frontend
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). Check [localhost:5000](http://localhost:5000) for the backend status.

## Try the student workflow

1. Register as a **Student**, then sign in.
2. Open **Profile**, enter your details and select **Save profile**. Reload to check that the changes persist.
3. Open **Dashboard** to see your completion percentage and missing sections. A photo, phone number and prior employment are optional. A project can satisfy the experience requirement.
4. Upload a text-based PDF up to 5 MB. Run the analysis, then paste a job description to compare it with the uploaded resume.
5. Review the scores and activity on the dashboard. A dash means there is no result yet.

**Data handling** — The backend saves uploaded files in `backend/uploads/` and stores resume metadata and results in MongoDB. AI requests send extracted resume text and, for matching, the supplied job description to Groq. Use sample data when testing. Scores are estimates and may differ from an employer's screening results.

## Architecture

```mermaid
flowchart LR
  A[React + Vite + Tailwind CSS] -->|Axios with cookies| B[Express API]
  B -->|Mongoose| C[(MongoDB)]
  B -->|Multer| D[Local PDF storage]
  B -->|Extracted text| E[Groq]
```

| Directory | Purpose |
| --- | --- |
| `frontend/src/` | React pages, components, layouts, auth context, routes and API services |
| `backend/` | Express server, route middleware, controllers, Mongoose models, prompts and tests |
| `database/` | Database design notes |
| `design/` and `docs/` | UI plans, requirements and project documentation |

## API

All paths below are relative to `/api`. The browser uses an HTTP-only session cookie. Student-only endpoints use the signed-in account to select records.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Public |
| GET | `/auth/me` | Signed in |
| GET, PUT | `/student/profile` | Student |
| GET | `/student/dashboard` | Student |
| POST | `/resume/upload` | Student, multipart field `resume` |
| POST | `/resume/analyze` | Student, JSON field `resumeId` |
| POST | `/resume/match` | Student, JSON fields `resumeId` and `jobDescription` |
| GET, POST, PUT, DELETE | `/resume-builder` | Student |

## Testing

Run the backend tests and frontend production build from the repository root.

```powershell
npm test --prefix backend
npm run build --prefix frontend
```

The database integration test is opt-in locally. With MongoDB running on `127.0.0.1:27017`, use PowerShell to run the full suite.

```powershell
$env:TEST_MONGO = "1"
try { npm test --prefix backend } finally { Remove-Item Env:TEST_MONGO }
```

The integration test creates and removes a temporary database with a unique name. It checks profile persistence, validation, dashboard metrics and isolation between accounts. The suite uses sample scores without calling Groq. GitHub Actions runs the tests with MongoDB and builds the frontend on pushes and pull requests to `main`.

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Authentication, role checks and resume ownership | [Complete](https://github.com/ziyaur-12/CampusPilot-AI/commit/2f78533) |
| 2 | Student profile and dynamic dashboard | [Complete](https://github.com/ziyaur-12/CampusPilot-AI/commit/b1bc929) |
| 3 | Profile import, AI-assisted resume writing, saved drafts, templates and PDF export | Next |
| 4 | Recruiter dashboard and company profiles | Planned |
| 5 | Job posting, search and applications | Planned |
| 6 | Application tracking and notifications | Planned |
| 7 | AI learning and career guidance | Planned |
| 8 | Mock interviews and assessments | Planned |
| 9 | Admin panel | Planned |
| 10 | End-to-end testing, responsive review and deployment | Planned |
