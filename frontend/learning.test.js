import { MemoryRouter } from "react-router-dom";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("learning views", async t => {
  const vite = await createServer({
    cacheDir: "node_modules/.vite-learning-tests",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true }, appType: "custom",
  });
  t.after(() => vite.close());
  await t.test("student dashboard preview comes before the public Arya placement snapshot", async () => {
    const { default: LandingPage } = await vite.ssrLoadModule("/src/pages/public/LandingPage.jsx");
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(LandingPage)));
    const start = html.indexOf('id="placements"');
    assert.ok(start > 0 && html.includes('href="#placements"'));
    const hero = html.slice(0,start);
    for (const label of ["Dashboard Preview", "ATS Score", "Matched Jobs", "Mock Interviews", "Profile"]) {
      assert.ok(hero.includes(label), label);
    }
    const preview = html.slice(start,html.indexOf("</section>",start));
    for (const label of ["Arya College", "Placement session", "Eligible branch", "Package distribution",
      "Flipkart", "₹32 LPA", "https://www.aryacollege.in/placement-session-2026-27"]) {
      assert.ok(preview.includes(label), label);
    }
  });
  await t.test("company cards rank distinct Arya listings and link to the matching college session", async () => {
    const { default: Companies, companySummary } = await vite.ssrLoadModule("/src/components/public/TrustedCompanies.jsx");
    const { companies, visits } = companySummary("Both sessions");
    assert.equal(visits,125);
    assert.equal(companies.length,111);
    assert.equal(new Set(companies.map(row => row.company)).size,111);
    assert.ok(companies.every((row,i) => !i || row.lpa <= companies[i-1].lpa));
    assert.equal(companies[0].company,"Flipkart");
    assert.equal(companies[0].session,"2026-27");
    assert.equal(companySummary("2026-27").companies.length,40);
    const previous = companySummary("2025-26");
    assert.equal(previous.companies.length,84);
    assert.equal(previous.companies.find(row => row.company === "WyreFlow Technologies").lpa,9);
    const html = renderToStaticMarkup(createElement(Companies));
    assert.equal((html.match(/<li\b/g) || []).length,8);
    for (const row of companies.slice(0,8)) {
      assert.ok(html.includes(row.company) && html.includes('href="' + row.source + '"'));
    }
    assert.doesNotMatch(html,/Placement Success Rate|Registered Students|Trusted Companies/);
  });
  await t.test("Arya snapshot preserves repeat visits and branch eligibility", async () => {
    const { default: sessions } = await vite.ssrLoadModule("/src/assets/aryaPlacements.json");
    for (const { session, drives, source } of sessions) {
      assert.equal(source, "https://www.aryacollege.in/placement-session-" + session);
      for (const drive of drives) {
        assert.ok(drive.company && drive.date && drive.lpa > 0 && drive.branches.length);
      }
    }
    assert.deepEqual(sessions.map(({ session, drives }) => [
      session, drives.length, new Set(drives.map(d => d.company)).size,
      drives.filter(d => d.branches.includes("CSE")).length,
    ]), [["2026-27",40,40,29], ["2025-26",85,84,61]]);
  });
  await t.test("recruiter links preserve the intended page and offer students the matching view", async () => {
    const { default: AppRoutes } = await vite.ssrLoadModule("/src/routes/AppRoutes.jsx");
    const { AuthContext } = await vite.ssrLoadModule("/src/context/AuthContext.jsx");
    const render = (pathname, role, recruiterPath) => renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: [{ pathname, state: { recruiterPath } }] },
        createElement(AuthContext.Provider, { value: { user: role ? { role } : null, loading: false } },
          createElement(AppRoutes))));
    for (const [path, title, alternate] of [
      ["/recruiter/assessments", "Assessments", "/dashboard/aptitude"],
      ["/recruiter/simulations", "Assignments", "/dashboard/simulations"],
    ]) {
      const student = render(path + "/", "student");
      assert.match(student, /Recruiter account required/);
      assert.ok(student.includes(alternate));
      assert.match(student, /Sign in as recruiter/);
      assert.ok(render("/login", null, path).includes("open " + title));
      assert.match(render("/register", null, path), /value="recruiter" selected/);
      assert.ok(render(path, "recruiter").toLowerCase().includes(title.toLowerCase()));
    }
    assert.doesNotMatch(render("/login", null, "https://example.org"), /Sign in with your recruiter account/);
    assert.match(render("/register"), /value="student" selected/);
  });
  await t.test("aptitude report labels mistakes, skips and worked solutions", async () => {
    const { Report } = await vite.ssrLoadModule("/src/pages/dashboard/Aptitude.jsx");
    const attempt = { title: "Placement test", score: 0.75, size: 3, correct: 1, wrong: 1,
      skipped: 1, answers: [0,1,-1], negative: true, questions: [1,2,3].map(n => ({
        section: "Quantitative", topic: "Ratios", prompt: "Example " + n, choices: ["25","30","40","50"],
        correct: 0, explanation: "Divide by four.",
      })) };
    const html = renderToStaticMarkup(createElement(Report, { attempt }));
    for (const text of ["Wrong (1)", "Your answer", "30", "Correct answer", "25", "No answer",
      "Divide by four.", "Practice Quantitative", "0.75 / 3"]) assert.ok(html.includes(text),text);
  });
  await t.test("portfolio templates only render selected profile fields", async () => {
    const { default: PortfolioView, themes, fromProfile, publicResume } = await vite.ssrLoadModule("/src/components/dashboard/PortfolioView.jsx");
    const imported = fromProfile({ fullName: "Student", phone: "555-0100", email: "private@example.org",
      projects: [{ title: "Library", description: "Books", link: "https://example.org" }] });
    assert.equal(imported.email, undefined);
    assert.equal(imported.phone, undefined);
    for (const template of Object.keys(themes)) {
      const data = { ...imported, template, certifications: [], email: "", resume: false };
      const html = renderToStaticMarkup(createElement(PortfolioView, { data }));
      assert.match(html, /Library/);
      assert.doesNotMatch(html, /555-0100|private@example.org|Download resume/);
      assert.equal(publicResume(data).projects[0].github, "https://example.org");
    }
  });
  await t.test("company preparation links and completed scores", async () => {
    const { Track } = await vite.ssrLoadModule("/src/pages/dashboard/Companies.jsx");
    const track = { name: "TCS", done: 1, quizzes: [{ topic: "TCS practice - SQL", subject: "SQL", score: 0 }],
      mocks: [{ type: "HR", score: null }], code: { problem: "sum", title: "Array sum" } };
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Track, { track })));
    for (const part of ["tab=quiz", "topic=TCS+practice+-+SQL", "coding?problem=sum", "company=TCS", "type=HR", "0/5"]) {
      assert.ok(html.includes(part), part);
    }
  });
  await t.test("interviewer voice matches the selected accent and falls back to English", async () => {
    const { chooseVoice } = await vite.ssrLoadModule("/src/components/dashboard/InterviewVoice.jsx");
    const voices = [{ lang: "fr-FR" }, { lang: "en_US" }, { lang: "en-IN" }];
    assert.equal(chooseVoice(voices, "en-IN"), voices[2]);
    assert.equal(chooseVoice(voices, "en-US"), voices[1]);
    assert.equal(chooseVoice(voices.slice(0, 2), "en-IN"), voices[1]);
    assert.equal(chooseVoice([], "en-IN"), undefined);
  });
  await t.test("interview report and voice fallback", async () => {
    const { Report } = await vite.ssrLoadModule("/src/pages/dashboard/Interviews.jsx");
    const { default: Voice } = await vite.ssrLoadModule("/src/components/dashboard/InterviewVoice.jsx");
    const row = { score: 80, strengths: ["Clear"], weaknesses: ["Examples"], nextSteps: ["Practice"],
      questions: ["Explain SQL"], answers: ["My answer"], feedback: [{ points: 8, advice: "Show a query" }] };
    const html = renderToStaticMarkup(createElement(Report, { row }));
    assert.match(html, /80\/100/);
    assert.match(html, /Show a query/);
    row.type = "English Coach";
    row.feedback[0].rewrite = "I use SQL to query data.";
    const coach = renderToStaticMarkup(createElement(Report, { row }));
    assert.match(coach, /I use SQL to query data/);
    assert.match(coach, /Practice again/);
    assert.match(renderToStaticMarkup(createElement(Voice)), /Type your answer/);
  });
  const { Roadmap, Quiz } = await vite.ssrLoadModule("/src/pages/dashboard/Learning.jsx");
  await t.test("roadmap shows exercises, project and company preparation", () => {
    const plan = { goal: "Engineer", company: "Example", strengths: ["CSS"], gaps: ["Testing"],
      tasks: [{ _id: "t", week: 1, topic: "Testing", exercise: "Add a unit test", done: true }],
      projects: [{ _id: "p", title: "Library", brief: "Build a catalog" }], companyPrep: ["Practice debugging"] };
    const html = renderToStaticMarkup(createElement(Roadmap, { plan }));
    for (const text of ["1/1 complete", "Add a unit test", "Build a catalog", "Prepare for Example", "Practice debugging"]) {
      assert.ok(html.includes(text));
    }
  });
  await t.test("quiz renders feedback only after submission including a zero score", () => {
    const question = { prompt: "Question", options: ["A", "B", "C", "D"], correct: 1, explanation: "Reason" };
    const quiz = { topic: "Git", questions: [question] };
    const render = props => renderToStaticMarkup(createElement(Quiz, { quiz: props }));
    assert.doesNotMatch(render(quiz), /Reason/);
    const result = render({ ...quiz, score: 0, answers: [0] });
    assert.match(result, /Score 0 \/ 5/);
    const mixed = render({ ...quiz, questions: Array(5).fill(question), answers: [0,1,1,1,0], score: 3 });
    assert.match(mixed, /Incorrect questions: Q1, Q5/);
    assert.equal(mixed.match(/>Incorrect</g).length, 2);
    assert.equal(mixed.match(/Your answer/g).length, 5);
    assert.match(render({ ...quiz, answers: [1], score: 1 }), /All answers correct/);
    assert.match(result, /Correct answer · B/);
  });
});
