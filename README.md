# CampusPilot AI

CampusPilot AI helps students prepare for placements. Students can build a profile, create or upload a PDF resume, get feedback from Groq, and compare their skills with a job description. Recruiters can manage a company profile and hiring preferences in a private dashboard. Recruiters can publish jobs and review applicants. Students can search, save and apply to listings.

**Phase 18 - [Campus placements](#campus-placements)** | [Aptitude tests](#aptitude-tests) | [Portfolio builder](#portfolio-builder) | [Virtual job simulations](#virtual-job-simulations) · [Quick start](#quick-start) · [Try the student workflow](#try-the-student-workflow) · [Recruiter setup](#recruiter-setup) · [Job portal](#job-portal) · [Application tracking](#application-tracking) · [AI Learning](#ai-learning) · [Mock interviews](#mock-interviews) · [Admin panel](#admin-panel) · [API](#api) · [Testing](#testing) · [Release history](#release-history)

## What works today

| Area | Available functionality |
| --- | --- |
| Accounts | Student and recruiter registration, sign-in, session restore and sign-out. Student and recruiter routes enforce role and ownership checks. |
| Recruiter dashboard | Company logo, business details, recruiter contact information, profile completion, target roles, hiring type and work mode. |
| Job portal | Search and filter listings, save jobs, apply with a PDF, review applications and download submitted resumes as the listing owner. |
| Application tracking | Status filters, application timelines, interview scheduling, upcoming interviews and private in-app notifications for both roles. |
| Mock interviews | English Coach, technical, HR and resume practice with optional voice controls, saved answers and question-level feedback. |
| Aptitude tests | Timed company and section practice, worked solutions, topic history and recruiter assessments. |
| AI Learning | Role-based skill analysis, weekly plans, company practice, project ideas, mentor chat and scored quizzes. |
| Admin panel | Account access, recruiter and company verification, listing moderation, application statistics and Groq usage. |
| Student profile | Photo, career goal, bio, education, skills, projects, experience and professional links. |
| Dashboard | Profile completion, missing sections, upload count, latest ATS and job match scores, and up to eight recent activities. |
| Resume analysis | PDF text extraction, AI-generated ATS estimate, skills, strengths and improvement suggestions. |
| Job matching | Compare a resume with a pasted job description to see matching skills, gaps and recommendations. |
| Resume builder | Profile import, autosave, Groq writing suggestions, live preview, five single-column templates, job matching, version history and LaTeX export. |

## Campus placements

Select **CampusPilot AI** in the homepage header to return to the top of the page and the student dashboard preview.

Open the [homepage](http://localhost:5173/#placements) and scroll past the student dashboard preview. The **Campus placements** section covers Arya College of Engineering & IT, Jaipur. Choose a session and eligible branch to compare companies, package ranges and the five highest listed packages. Select **View all** to search the matching drives and check visit dates and branch eligibility.

The public preview uses a local snapshot of the college's [2026–27 listings](https://www.aryacollege.in/placement-session-2026-27) and [2025–26 listings](https://www.aryacollege.in/placement-session-2025-26), checked on 2 January 2027. The two lists contain 40 and 85 entries respectively. Each company name counts once per filter, even when it has multiple drives. Package amounts are listed in lakhs of rupees per year. The figures describe recruitment opportunities and do not measure selections or salaries received.

The [Companies section](http://localhost:5173/#companies) ranks companies by their highest listed package for one or both sessions. It starts with eight companies. Select **Show more companies** to see the next eight. Each card links to the college's session page for that listing. Equal packages for the same company use the newer session. The summary counts distinct company names, drive listings and companies listing at least ₹10 LPA. These are historical records, not current job openings.

The snapshot is independent of student profiles and private placement office records. To refresh it, check the session pages, update the listings and source URLs in [aryaPlacements.json](frontend/src/assets/aryaPlacements.json), and revise the snapshot date and counts. The site does not fetch college data at runtime.

## Aptitude tests

Open [Aptitude tests](http://localhost:5173/dashboard/aptitude) from the student sidebar or follow **Timed aptitude test** from Company prep. This complements the existing five-question AI quiz. No Groq key, credits or external code runner are needed for timed tests.

1. Choose a company, Mixed, or a single section (Quantitative, Reasoning, Verbal or Technical). The preview shows the topics and question counts. Practice sets have 10 questions in 12 minutes or 20 in 24 minutes.
2. Select an answer, clear it, flag a question for review or jump to any question. Wait for **Saved** before leaving. Reopening the page resumes the same attempt. The server clock keeps running even if the tab closes.
3. Submit or let time expire. Correct answers earn 1 point, skipped answers earn 0. An optional penalty deducts 0.25 per wrong answer. Flags do not change scoring. If disconnected at expiry, the server grades the last saved answers on the next visit.
4. Filter the result by wrong, skipped or correct answers. Compare your choice with the key, read the solution, then practice the weakest section. Recent attempts and topic statistics cover the last 30 completed tests. Correct rates include skips in the denominator.

### Company practice sets

The bank contains 80 original MCQ templates, 20 per section, with shuffled choices and numeric variants for selected questions. Some topics repeat by design. These are CampusPilot practice mixes, not verified previous-year papers, full hiring simulations or guarantees of selection. The links below give topic context only. Formats, timing and eligible roles can vary by hiring cycle.

| Track | Examples of included topics | Reference |
| --- | --- | --- |
| TCS | Percentages, data interpretation, syllogisms, reading comprehension | [NQT foundation areas](https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring) |
| Wipro | Ratios, sequencing, workplace writing, grammar | [WILP](https://app.joinsuperset.com/company/wipro/wilp.html), objective practice only |
| Cognizant | Work rates, weighted averages, data interpretation, state tracking | [PrepInsta](https://prepinsta.com/cognizant/), third-party reference, no game simulation |
| Google | Complexity, graphs, hash tables, arrays | [Technical internship interview preparation](https://services.google.com/fh/files/misc/preparing_for_google_technical_internship_interviews.pdf) |
| Microsoft | Testing, trees, binary search, linked lists | [Technical interview guidance](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing) |
| Infosys and Amazon | Reasoning and technical practice respectively | CampusPilot selections |

### Recruiter assessments

Open **Recruiter dashboard → Assessments** or use the [direct link](http://localhost:5173/recruiter/assessments). Login and registration preserve the destination. If you are signed in as a student, choose **View student aptitude tests** to take a published test or **Sign in as recruiter** to manage tests with a recruiter account. Switching accounts changes the browser session.

From [Assessments](http://localhost:5173/recruiter/assessments), a recruiter chooses a title, track, question count, time limit (5–60 minutes) and scoring rule. Publishing draws one fixed paper from the bank for all students. Each student can take it once. Closing a test prevents new starts and lets current participants finish. Refresh results to see names and scores for your own tests. Personal practice stays private. Solutions are available after submission, so use these assessments for practice, not proctored hiring decisions.

## Portfolio builder

Open [Portfolio builder](http://localhost:5173/dashboard/portfolio) as a student. The first preview imports your profile, including your photo and social links. Your phone number and login email stay out of the import. You can remove any entries and optionally enter a separate public email.

1. Choose Studio, Midnight, Editorial, Terminal or Canvas. Adjust the accent color and review contrast. Set a 3-40 character URL name using letters, numbers and internal hyphens.
2. Edit projects, skills, experience, education and certifications. **Draft bio with Groq** sends the target role, skills, project titles/descriptions and experience for a suggested bio. Review it before selecting **Use bio**.
3. **Save draft** stores a private version. **Publish portfolio** or **Update public page** copies the current preview to /portfolio/:slug. Changing the published slug replaces the old link. **Unpublish** removes public access while retaining the saved draft and reserving the current URL name. Blocked accounts are hidden.
4. Optional resume downloads generate a new PDF from portfolio details only. The QR code uses the frontend origin. Deploy the frontend and API with SPA routing for other devices to open links. Localhost links are local to the computer.
5. Visitor estimates count random browser IDs stored per slug, including your own public visits. Clearing browser storage can increase the count. No IP address or account identifier is needed for counting. The preview does not count.

Student API: GET/PUT /api/portfolio and POST /api/portfolio/bio. Public endpoints: GET /api/portfolio/public/:slug and POST /api/portfolio/public/:slug/visit.

## Virtual job simulations

1. Open [Job simulations](http://localhost:5173/dashboard/simulations) as a student. Choose Campus events explorer, Library reservation API or Placement funnel analysis. Each contains five self-paced tasks. Day labels are suggested milestones.
2. Write 40 to 1,800 characters of evidence per task. Include a decision, file path or test result. Save drafts before navigating away. Use a GitHub repository URL in the form https://github.com/owner/repository. Only URL format is checked. The server does not fetch the repository, verify ownership or run its contents.
3. **Submit project** locks your work and issues a CampusPilot simulation completion record. For recruiter assignments this also shares your name, evidence and repository link with that assignment owner. Do not submit private credentials, sensitive data or client work.
4. **Get AI performance report** sends the brief, tasks and written evidence to Groq. Each task receives a strength, improvement and score out of ten. The server normalizes the average to 100. An unavailable AI service does not prevent downloading the certificate. The server retries an invalid report format once. You can also retry feedback from the completed project.
5. **Download PDF certificate** includes a QR code and a link to /verify/:code on the current frontend origin. Anyone with the link can see the holder, project, role, UTC completion date and verification ID. The certificate attests to submission only, not employment, passing a skill test or an employer endorsement. For phone verification, deploy the frontend and API at reachable addresses with SPA routing and download the PDF again there.
6. Recruiters open [Assignments](http://localhost:5173/recruiter/simulations) to publish a project with 2 to 7 daily tasks, review their own final submissions, pause new work or republish. The direct link returns to Assignments after login. Students can open their simulation catalog or switch to a recruiter account. Use separate browser profiles for simultaneous sessions. Pausing hides unfinished assignments until republished. Completed reports remain accessible.

The API uses /api/simulations for student catalog and history, PUT /:key for drafts and final submission, POST /:key/review for grading, GET/POST /manage and PATCH /manage/:id for recruiters, and public GET /verify/:code for verification.

## Placement office

1. Register as **Training and Placement Officer** with your college name. Sign in at /login to open /tpo. In **Admin > College officers**, independently verify the officer and institution before approving access. A college name alone does not prove affiliation. Each approved officer has a separate roster, even if two accounts enter the same college name.
2. Under **Students**, add departments and students manually or download the CSV template. CSV and XLSX imports accept the first sheet, at most 500 students per upload, 2 MB per file and 3,000 students per office. Use these columns in order:

```csv
name,email,branch,cgpa,backlogs
Demo Student,student@example.org,CSE,8.2,0
```

3. Use a CGPA from 0 to 10 and a whole backlog count from 0 to 100. Email matches update that roster row. Changes require re-verification. Imports do not create accounts. Students sign in separately with the roster email and request verification under **Campus drives**. Check identity with the college before clicking **Verify**.
4. Under **Drives**, select branches and set a future deadline, minimum CGPA and maximum backlogs. Verified students can read the latest 50 announcements and register for eligible drives before the deadline. Campus registrations are independent of recruiter job applications.
5. Select a drive in the student directory to filter eligible, registered or placed students. Record confirmed results using **Mark placed** or **Undo placement**. The overview counts distinct placed students across drives. PDF and Excel exports contain only the filtered rows. Protect exported student information.
6. GET and POST /api/campus/office require an approved TPO. GET and POST /api/campus are student-only. Revoking officer approval suspends access for the office and its students. Refresh to see changes from another account.

## Company preparation

Open [Company prep](http://localhost:5173/dashboard/companies) as a student. Search TCS, Infosys, Wipro, Google, Amazon, Cognizant or Microsoft. The practice tracks and one-minute speaking prompts are CampusPilot exercises. Use each official careers link (checked 31 December 2026) to verify hiring details for the specific opening.

- Select a task to prefill the company, quiz topic, coding problem or mock type. Choose your target role and generate or submit the activity. Return to Company prep to see updated progress.
- GET /api/student/companies derives six milestones from the signed-in student's saved work. A retained company roadmap, two graded quizzes with the suggested topics, a perfect submission for the assigned problem, and completed technical and HR mocks count. Quiz and interview scores of zero count as attempts. Progress measures participation, not hiring eligibility.
- The latest matching results are shown across roles. Quiz history is limited to 200 recent submissions, so older milestones may drop off. AI generation requires Groq. JavaScript runs locally. For C, C++, Java and Python, see [Judge0 setup](#coding-playground).

## Coding playground

Open [Coding playground](http://localhost:5173/dashboard/coding) as a student. Seven original integer-array problems rotate daily at midnight IST. The Monaco editor loads locally on demand. Complete the supplied solve function and return one integer. For Array sum in JavaScript, try the following.

```js
function solve(a) {
  return a.reduce((sum, value) => sum + value, 0);
}
```

- **Run code** checks two public examples. **Submit code** grades those examples and six hidden cases. Only example output and aggregate results are returned. The latest submission percentage counts toward readiness, including a zero. This practice tool uses a small fixed case bank.
- The last 500 submissions power the solved count, history and 12-week activity heatmap. The database stores metadata and scores. Source drafts live in the current page until navigation or refresh. AI hint and error explanation send code to Groq on demand. Never paste secrets.
- JavaScript uses a fresh QuickJS WebAssembly context per case in a worker, with a 16 MiB runtime heap limit, 300 ms execution budget per case and a six-second worker deadline. No Node APIs are provided to submitted code. Before public deployment, isolate runners on dedicated infrastructure and add per-user request quotas.
- For hosted C, C++, Java and Python, subscribe to [Judge0 CE on RapidAPI](https://rapidapi.com/judge0-official/api/judge0-ce/pricing). Review quotas and charges first. Set JUDGE0_RAPIDAPI_KEY in backend/.env only and restart the backend. This key takes precedence over JUDGE0_URL. Run uses two submissions and Submit uses eight. Queued results may require extra requests. Code and inputs go to Judge0 via RapidAPI.
- Alternatively, use a trusted [Judge0 CE runner](https://ce.judge0.com/) with synchronous submissions enabled. Set JUDGE0_URL in backend/.env to its base URL and optionally JUDGE0_TOKEN for X-Auth-Token, then restart the backend. The adapter expects language IDs 50, 54, 62 and 71 respectively. Verify these IDs on your instance. Submitted code and inputs go to that runner with network access disabled in the submission request. Without configuration these four options stay disabled.
- Student API GET /api/coding returns the catalog and personal history. POST /api/coding accepts problem, language, code and action (run, submit, hint or explain).

## Placement readiness

Open **Dashboard > Placement readiness** at /dashboard/readiness. The student dashboard API returns the signed-in student's readiness data. No extra Groq calls are made.

- The score averages the latest available resume analysis, job match, mock interview, coding submission and quiz (correct answers times 20). Zero counts. Missing scores stay pending. The radar appears after all five are available. Results may reflect different roles and job descriptions. This is a preparation indicator, not a hiring forecast.
- Today's priorities link to the two missing or lowest areas and the first unfinished study task, if available. Topics below 4/5 on their latest recorded quiz appear for revision. Role summaries use the latest mock score per role.
- Six rolling seven-day windows show mean quiz and mock scores per attempt. Practice on consecutive IST days through today or yesterday counts toward the streak. Calculations use up to 200 recent completed interviews and 200 new quiz summaries (topic, score and submission time). Older quizzes have no reliable submission date. Only the current legacy result can contribute to the score before replacement.

## Quick start

Use Node.js 22.17 or a compatible newer release, npm and a running MongoDB instance. A Groq API key is needed for AI analysis, matching, writing suggestions and new learning content. You can run the profile and dashboard without it.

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
GROQ_MODEL=openai/gpt-oss-20b
PORT=5000
CLIENT_ORIGINS=http://localhost:5173,http://localhost:5174
```

Generate a random JWT secret locally with this command.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

All AI features use Groq. If the default model is unavailable, set GROQ_MODEL to an accessible chat model supporting JSON output and restart the backend. Keep secrets in the backend environment. The frontend defaults to `http://localhost:5000/api`. If the backend runs elsewhere, set `VITE_API_URL` in `frontend/.env` to its API URL including `/api`. Include the frontend origin in `CLIENT_ORIGINS`.

### 3. Start both apps

After each restart, run this command from either the repository root or the frontend folder. Keep the terminal open. Both commands use the same launcher. It reuses running servers and waits for the backend to connect to MongoDB before starting Vite. If the UI is already open, run the command again to start a missing backend, then refresh the page.

```powershell
npm run dev
```

To manage the servers separately, use two terminals instead.

```powershell
npm run dev --prefix backend
```

```powershell
npm run dev:ui --prefix frontend
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). Check [localhost:5000](http://localhost:5000) for the backend status. Keep both processes running. If login or registration shows “Cannot reach the server”, check the backend terminal and MongoDB connection before retrying. After registration, the login form pre-fills the saved email. Use the eye buttons on the registration and login forms to show or hide each password independently.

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

Each recruiter account has its own private company profile. Recruiters at the same company do not share updates. Hiring preferences do not create job listings.

## Job portal

### Publish and manage a listing

1. Save a company name in **Recruiter profile**, then open **Jobs** at `/recruiter/jobs`. The company name is copied to the listing when published.
2. Choose **Post a job**. Add a title, region, employment type, work mode and description. Optionally include compensation, skills and a deadline. The last day runs through 23:59:59 IST.
3. Publish to the student job board. The recruiter overview shows open listings, closed listings and total applications.
4. Edit an open listing or choose **Close job** to stop applications permanently. The **Applicants** list and submitted PDF downloads remain available to the listing owner after closure.

### Find and apply for a job

1. Open **Find jobs** at `/dashboard/jobs`. Search by keyword, company or skill and filter by location, employment type and work mode. Results show 12 listings per page.
2. Choose **Save job** to bookmark a listing or **View details** to read the description. Closed listings remain visible in saved jobs and application history.
3. Select an uploaded resume or upload a new PDF up to 5 MB. For a builder draft, download the PDF first. **Submit application** shares your name, account email and selected PDF with the listing owner.
4. Review **My applications** at `/dashboard/applications`. Each student can apply once per job. Applications start as **Applied**.

Uploaded PDFs use local disk storage. Keep the backend uploads directory private and persistent. Company names are recruiter-provided. Publishing a listing does not require verification.

## Application tracking

### Recruiters

Open **Jobs → Applicants** for a listing you own. Filter by status or choose **Update status** on an applicant. Choose **Shortlisted**, **Selected**, **Rejected** or **Schedule interview**, then confirm **Save and notify**. Closing a listing stops new applications but keeps existing candidates available for review.

Interview dates and times use India Standard Time (UTC+05:30). Enter a future time, an HTTPS meeting link or an in-person venue, and optional instructions. Use **Reschedule interview** to change the slot. Changing to a different status cancels a future interview. A conflicting edit from another tab requires a refresh before retrying.

### Students

Open **My applications** to filter by current status and review each timeline from the original submission onwards. Current interview instructions appear above the timeline. Both dashboards show upcoming interviews in chronological order. Rescheduling replaces the upcoming slot and preserves the previous time in the timeline.

### Notifications

The bell opens an in-app inbox. Recruiters receive new applications for their own listings. Students receive status changes and scheduling updates. Open an item to jump to the relevant listing or application, filter unread items, or mark one or all items as read. Existing applications appear in the recruiter's inbox on first use.

The inbox refreshes every 30 seconds while the tab is visible, on window focus and when opened. No email, SMS or external calendar invitation is sent.

## AI Learning

Open **AI Learning** at `/dashboard/learning` with a student account.

- **Study plan** starts with the target role and skills from the student profile. Edit those inputs for this plan, choose 2, 4 or 8 weeks and optionally add a company. Generate a skill gap analysis, weekly exercises, two portfolio ideas and optional company preparation tips. Check off exercises to save progress. The student dashboard shows progress on the latest plan. The default Groq model uses structured plan output. Incomplete responses are retried once before saving, and failed requests preserve existing plans.
- **Career mentor** answers career and technical questions with follow-up context. Try asking for a SQL example or a study strategy in English or Hinglish. Use **Clear history** to remove the saved conversation.
- **Practice quiz** selects five validated multiple-choice questions from a batch of seven. Duplicate prompts and questions with repeated options are skipped. Invalid batches are retried once before the saved quiz is left unchanged. Choose a topic at beginner, intermediate or advanced difficulty. Submit all five answers to see your score, missed question numbers, highlighted choices and explanations. The server withholds the answer key until submission. Starting another quiz replaces the previous result.

MongoDB retains the five most recent plans, the latest quiz and up to 30 chat exchanges per student. Groq receives the submitted study preferences, quiz topic and difficulty, or the mentor question with the profile goal, skills and up to three recent exchanges. Avoid entering private details. Generation runs on demand. Reading saved material, checking off tasks and grading an existing quiz do not call Groq.

Company practice is generated from the supplied name and role without live hiring data. Check employer requirements and AI explanations independently.

## Mock interviews

Students can open **Mock interviews** at `/dashboard/interviews`.

1. Choose English Coach, Technical, HR or Resume, enter the target role and select a difficulty. Add a company for tailored practice. Questions are AI-generated practice material, not official company questions.
2. For resume practice, choose one of your uploaded resumes or upload a text-based PDF up to 5 MB. New uploads are saved with your resumes. The server sends up to 8,000 characters of extracted text to Groq for question generation.
3. Choose **Indian English** or **US English** and try **Play sample**. All interview modes auto-play each question by default. Voice and autoplay preferences are remembered in this browser when storage is available. Actual accents depend on installed browser voices. Use **Play** if automatic audio is blocked. Select **Speak answer**, allow the mic, speak in English and choose **Stop & review**. Dictation resumes after browser pauses and retries temporary network interruptions. Check the transcript for missed words, especially during reconnection. Press **Speak answer** again to append more text. If the microphone is blocked, allow it in browser and OS settings. Correct the transcript and click **Send answer and continue**. Typing is also supported. **Interview history** reopens a session at the first unanswered question.
4. Review or edit saved answers, then select **Finish and get feedback**. Groq evaluates the submitted text. The backend adds five scores out of ten and doubles the sum for a score out of 100. Reopen completed reports to review answers, feedback, strengths, weaknesses and suggested next steps.

**English Coach** uses five short spoken prompts covering introductions, motivation, projects, challenges and learning goals. Select Beginner for a gentle start. If automatic playback is blocked, use **Play slowly**. Open **Need a first sentence?** for a starter. Correct any dictation errors before saving. Expand each question in the report for Roman Hinglish advice and an English rewrite. You can listen and rehearse the rewrite without changing the saved score. Check suggested wording against your own experience.

The app saves interview text and reports in MongoDB. Browser speech features depend on browser support and microphone permissions. Dictation uses Indian English and may send audio to the browser's speech provider. CampusPilot does not store audio. English Coach estimates clarity, grammar and relevance from text. Other modes assess content. No mode evaluates pronunciation, accent or confidence. Reading saved reports and saving answers do not require Groq calls.

## Build a resume

1. Open **Resume Builder** from the student dashboard. **Import profile** fills blank contact fields and an empty summary, merges skills and populates empty education, experience and project sections. Later profile edits do not automatically change your draft.
2. Add certifications and achievements. Use **Draft with Groq** for the summary or **Improve with Groq** on an individual project. Check the proposed wording for accuracy and choose **Use suggestion** or **Discard**.
3. Choose **Modern**, **Classic**, **Compact**, **Academic** or **Engineer** in the live preview. Changes autosave after a short pause. Check for **Saved** before leaving, or select **Save now**. The editor reopens the most recent draft for your account.
4. Enter a full name and select **Quick PDF** to generate a text-based A4 document in your browser. Page breaks can differ from the preview. Check names and special characters in the downloaded file.
5. **Analyze Quick PDF** uploads a PDF copy and opens the analyzer. Select **Analyze Resume** to request feedback. Editing the draft later does not change an uploaded copy.

### Phase 9.5 - Resume tools

- Open **My resumes & version history** and enter a name to start a blank draft, duplicate the current one or save a snapshot. Autosave updates the active draft. Restoring a snapshot creates a separate draft. Delete snapshots separately from drafts.
- **ATS readiness** is a local checklist for contact details, education, skills and evidence of work. When supported terms appear in the job description, the estimate combines 70% checklist and 30% distinct keyword overlap. The dictionary is limited and cannot judge proficiency. 80 is a goal. No external score or interview is guaranteed.
- **LaTeX PDF** sends structured resume lines to the backend. The server escapes text and runs Tectonic in untrusted mode. It reads the resulting PDF and reports page count and approximate token coverage. This measures text extraction only. Inspect long links, line breaks and non-Latin characters manually. **Download .tex** exports editable source without compiling it.
- Install backend dependencies including optional platform packages. First compilation requires network access for Tectonic packages and a writable cache. For a cold cache, run `$env:TEST_LATEX="1"; node --test backend/latex.test.js` in PowerShell to warm and verify all templates. If the compiler times out, retry after caching or use Quick PDF.

Writing suggestions use Groq on demand. The summary request includes the existing summary, skills, education, experience and projects. The project tool sends the selected project. Both include any temporary job text (up to 5,000 characters). Contact fields are excluded. Avoid including sensitive details in free text. Manual editing and PDF download work without a Groq key.

## Admin panel

Create a separate admin account from an interactive terminal on the backend host. Check that `backend/.env` points to the intended database first. Run this from the repository root.

```powershell
npm run admin:create --prefix backend
```

Enter an unused email and a password of at least 12 characters and at most 72 bytes. Password input is hidden. The command does not promote existing accounts. Public registration supports students and recruiters only. Use the regular login page to access `/admin`.

- **Overview** shows account and listing totals, current application statuses and Groq usage for the latest 30 UTC calendar days. Tracking begins when the updated backend runs. Counts represent SDK calls, failed calls and provider-reported tokens. Internal retries and billing are not measured. Usage counters contain no prompts or responses.
- **Students** and **Recruiters** support search, filtering, blocking and unblocking. Blocking invalidates existing sessions. Unblocked users must sign in again. Listings from blocked recruiters are unavailable to students until the account is unblocked.
- **Recruiters** supports separate manual decisions for recruiter identity and company information. Check supporting information independently before verifying. A company name and website are needed for company verification. Changes to reviewed identity or company fields reset the corresponding verification. Counts refer to recruiter profiles, not distinct companies.
- **Jobs** lets an admin hide or restore listings without deleting applications. Restoring a listing does not reopen it if closed or expired. Applicants retain their status history even when a listing is hidden.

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
| GET | `/assessments` | Student tracks, open tests, active attempt, history and topic breakdown |
| POST | `/assessments/start` | Start private practice or a published test |
| GET, PUT | `/assessments/:id` | Student owner only. Read, save or submit a revision. Solutions appear after grading. |
| GET, POST | `/assessments/manage` | Recruiter tests and scores, publish a new test |
| PATCH | `/assessments/manage/:id` | Publishing recruiter closes new entries |
| GET | `/admin/overview` | Admin platform metrics and aggregated AI usage |
| GET | `/admin/users`, `/admin/jobs` | Admin search and filters, 15 records per page |
| PATCH | `/admin/users/:id`, `/admin/jobs/:id` | Admin only. Include the displayed record's updatedAt for conflict detection. |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Public |
| GET | `/auth/me` | Signed in |
| GET, PUT | `/student/profile` | Student |
| GET | `/student/dashboard` | Student |
| GET, PUT | `/recruiter/profile` | Recruiter only. Read the overview or replace the signed-in recruiter's profile. |
| GET | `/jobs`, `/jobs/:id` | Student. Filters include q, location, jobType, workMode, saved and page. |
| GET | `/jobs/resumes`, `/jobs/applications` | Student's resume choices and application history |
| PUT, DELETE | `/jobs/:id/save` | Student bookmark |
| POST | `/jobs/:id/apply` | Student, JSON field `resumeId` |
| GET, POST | `/jobs/manage` (GET), `/jobs` (POST) | Recruiter listings and job creation |
| PUT, PATCH | `/jobs/:id` (PUT), `/jobs/:id/close` (PATCH) | Listing owner |
| GET | `/jobs/:id/applicants`, `/jobs/:id/applicants/:application/resume` | Listing owner only |
| PATCH | `/jobs/:id/applicants/:application` | Listing owner. Send status, current revision and interview details when scheduling. |
| GET | `/jobs/inbox` | Student or recruiter. Returns account notifications and upcoming interviews. |
| PATCH | `/jobs/inbox/read` | Student or recruiter. Send an ids array of up to 500 notification IDs per request. |
| GET | `/learning` | Student's saved plans, quiz, mentor chat and profile defaults |
| POST, DELETE | `/learning/chat` | Ask a question or clear chat history |
| POST | `/learning/plans` | Generate a plan from goal, company, skills and weeks |
| PATCH | `/learning/tasks/:id` | Update the signed-in student's task completion |
| POST | `/learning/quiz`, `/learning/quiz/:id/submit` | Generate a quiz or submit five zero-based answer indices |
| GET, POST | `/interviews` | Student history and new mock interview generation |
| PUT | `/interviews/:id/answers` | Save answers with the current revision |
| POST | `/interviews/:id/evaluate` | Evaluate five saved answers with the current revision |
| POST | `/resume/upload` | Student, multipart field `resume` |
| POST | `/resume/analyze` | Student, JSON field `resumeId` |
| POST | `/resume/match` | Student, JSON fields `resumeId` and `jobDescription` |
| GET, POST, PUT, DELETE | `/resume-builder` | Student draft. Optional ?id targets a specific owned draft. PUT without id creates or updates the latest draft. |
| GET, POST | `/resume-builder/library` | List or create named drafts and snapshots. |
| GET, DELETE | `/resume-builder/library/:id` | Read or delete a snapshot. DELETE with ?draft=1 removes a draft. |
| POST | `/resume-builder/latex` | Compile structured lines or add ?source=1 for source. |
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

Aptitude tests check paper sizes, topic coverage, answer shuffling, grading, timeouts, saved progress, attempt limits, role isolation and report labels.

Integration tests create and remove isolated temporary databases. They cover listing ownership, job search, duplicate submissions, deadlines, concurrent status changes, interview updates, notification isolation, PDF downloads, profile persistence, validation, dashboard metrics, recruiter logo updates and isolation between accounts. Learning tests cover private chat context, plan persistence, malformed AI responses and quiz grading. Interview tests cover ownership, resuming sessions, stale edits, grading retries, report rendering and the typed fallback. The tests use sample scores and mocked Groq responses. The frontend tests render empty and saved recruiter profiles, check student profile import and use the backend PDF parser to read multi-page exports from all five templates. GitHub Actions runs the tests with MongoDB and builds the frontend on pushes and pull requests to `main`.

## Release history

| Phase | Features |
| --- | --- |
| [1](https://github.com/ziyaur-12/CampusPilot-AI/commit/2f78533) | Authentication, role checks and resume ownership |
| [2](https://github.com/ziyaur-12/CampusPilot-AI/commit/b1bc929) | Student profile and dynamic dashboard |
| 3 | Profile import, AI-assisted resume writing, saved drafts, templates and PDF export |
| 4 | Recruiter dashboard and company profiles |
| 5 | Job posting, search and applications |
| 6 | Application tracking and notifications |
| 7 | AI learning and career guidance |
| 8 | Mock interviews and assessments |
| 9 | Admin panel |
| 9.5 | LaTeX resume builder and version history |
| 10 | Placement readiness dashboard |
| 11 | Coding playground with local JavaScript, daily challenges, AI hints and readiness scores |
| 12 | Company preparation and saved practice progress |
| 13 | Placement office, student verification, campus drives and reports |
| 14 | Virtual job simulations, recruiter assignments, AI feedback and QR certificates |
| 16 | Portfolio editor, Groq bio, publishing, QR and visitor estimates |
| 17 | Timed aptitude practice, company sets, solution review, topic statistics and recruiter tests |
| 18 | Arya College placement preview with session and branch filters, package distribution and searchable company listings |
