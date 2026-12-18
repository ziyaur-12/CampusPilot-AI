# CampusPilot AI

CampusPilot AI helps students prepare for placements. Students can build a profile, create or upload a PDF resume, get feedback from Groq, and compare their skills with a job description. Recruiters can manage a company profile and hiring preferences in a private dashboard. Job posting and applications are planned.

**Phase 4 complete** · [Quick start](#quick-start) · [Try the student workflow](#try-the-student-workflow) · [Recruiter setup](#recruiter-setup) · [API](#api) · [Testing](#testing) · [Roadmap](#roadmap)

## What works today

| Area | Available functionality |
| --- | --- |
| Accounts | Student and recruiter registration, sign-in, session restore and sign-out. Student and recruiter routes enforce role and ownership checks. |
| Recruiter dashboard | Company logo, business details, recruiter contact information, profile completion, target roles, hiring type and work mode. |
| Student profile | Photo, career goal, bio, education, skills, projects, experience and professional links. |
| Dashboard | Profile completion, missing sections, upload count, latest ATS and job match scores, and up to eight recent activities. |
| Resume analysis | PDF text extraction, AI-generated ATS estimate, skills, strengths and improvement suggestions. |
| Job matching | Compare a resume with a pasted job description to see matching skills, gaps and recommendations. |
| Resume builder | Profile import, autosave, Groq writing suggestions, live preview, three single-column templates and searchable PDF download. |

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

## Recruiter setup

1. Register as a **Recruiter** and sign in. The hiring overview opens at `/recruiter`.
2. Select **Set up profile** or **Edit profile** to open `/recruiter/profile`. Enter your name, job title, work phone and LinkedIn URL. The account email is read-only.
3. Add the company name, industry, headquarters, website, headcount and description. An optional JPG, PNG or WebP logo up to 5 MB is resized in the browser and saved as a 192 x 192 JPEG on a white background.
4. Enter up to 20 target roles separated by commas. Choose a hiring type and work mode, then select **Save profile**.
5. Review the saved information and remaining setup items on the overview. Partial profiles can be saved. The completion percentage measures nine profile fields and does not indicate company verification.

Each recruiter account has its own private company profile. Recruiters at the same company do not share updates. Hiring preferences do not create job listings. Job posting and student applications are scheduled for Phase 5.

## Build a resume

1. Open **Resume Builder** from the student dashboard. **Import profile** fills blank contact fields and an empty summary, merges skills and populates empty education, experience and project sections. Later profile edits do not automatically change your draft.
2. Add certifications and achievements. Use **Draft with Groq** for the summary or **Improve with Groq** on an individual project. Check the proposed wording for accuracy and choose **Use suggestion** or **Discard**.
3. Choose **Modern**, **Classic** or **Compact** in the live preview. Changes autosave after a short pause. Check for **Saved** before leaving, or select **Save now**. The editor reopens the most recent draft for your account.
4. Enter a full name and select **Download PDF** to generate a text-based A4 document in your browser. Page breaks can differ from the preview. Check names and special characters in the downloaded file.
5. **Send to analyzer** uploads a PDF copy and opens the analyzer. Select **Analyze Resume** to request feedback. Editing the draft later does not change an uploaded copy.

Writing suggestions use Groq on demand. The summary request includes the existing summary, skills, education, experience and projects. The project tool sends only the selected project. Contact fields are excluded. Avoid including sensitive details in free text. Manual editing and PDF download work without a Groq key.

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
| GET, PUT | `/recruiter/profile` | Recruiter only. Read the overview or replace the signed-in recruiter's profile. |
| POST | `/resume/upload` | Student, multipart field `resume` |
| POST | `/resume/analyze` | Student, JSON field `resumeId` |
| POST | `/resume/match` | Student, JSON fields `resumeId` and `jobDescription` |
| GET, POST, PUT, DELETE | `/resume-builder` | Student draft. PUT creates or updates the latest draft. |
| POST | `/resume-builder/suggest` | Student, JSON fields `kind` (summary or project) and `resume` |

## Testing

Install both packages first. Run the API tests, PDF extraction tests and frontend production build from the repository root.

```powershell
npm test --prefix backend
npm test --prefix frontend
npm run build --prefix frontend
```

The database integration test is opt-in locally. With MongoDB running on `127.0.0.1:27017`, use PowerShell to run the full suite.

```powershell
$env:TEST_MONGO = "1"
try { npm test --prefix backend } finally { Remove-Item Env:TEST_MONGO }
```

The integration test creates and removes a temporary database with a unique name. It checks profile persistence, validation, dashboard metrics, recruiter logo updates and isolation between accounts. The tests use sample scores and mocked Groq responses. The frontend tests render empty and saved recruiter profiles, check student profile import and use the backend PDF parser to read multi-page exports from all three templates. GitHub Actions runs the tests with MongoDB and builds the frontend on pushes and pull requests to `main`.

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Authentication, role checks and resume ownership | [Complete](https://github.com/ziyaur-12/CampusPilot-AI/commit/2f78533) |
| 2 | Student profile and dynamic dashboard | [Complete](https://github.com/ziyaur-12/CampusPilot-AI/commit/b1bc929) |
| 3 | Profile import, AI-assisted resume writing, saved drafts, templates and PDF export | Complete |
| 4 | Recruiter dashboard and company profiles | Complete |
| 5 | Job posting, search and applications | Next |
| 6 | Application tracking and notifications | Planned |
| 7 | AI learning and career guidance | Planned |
| 8 | Mock interviews and assessments | Planned |
| 9 | Admin panel | Planned |
| 10 | End-to-end testing, responsive review and deployment | Planned |
