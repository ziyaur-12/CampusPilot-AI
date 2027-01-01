import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

test("recruiter overview and edit form render empty and saved profiles", async t => {
  const vite = await createServer({
    cacheDir: "node_modules/.vite-recruiter-tests",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    appType: "custom",
  });
  t.after(() => vite.close());
  const { Overview } = await vite.ssrLoadModule("/src/pages/dashboard/RecruiterDashboard.jsx");
  const { default: Form } = await vite.ssrLoadModule("/src/components/dashboard/RecruiterForm.jsx");
  const render = (component, data) => renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(component, { data })));
  await t.test("listing editor, filtered search and application consent", async () => {
    const { ListingForm } = await vite.ssrLoadModule("/src/components/dashboard/ManageJobs.jsx");
    const { Browse, ApplyForm } = await vite.ssrLoadModule("/src/pages/dashboard/Jobs.jsx");
    const job = { _id: "demo", title: "Developer", company: "Example", skills: ["JS"],
      workMode: "Remote", jobType: "Internship", deadline: "2029-01-15T18:29:59.999Z" };
    const editor = renderToStaticMarkup(createElement(ListingForm, { job }));
    assert.match(editor, /Save changes/);
    assert.match(editor, /2029-01-15/);
    const search = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ["/dashboard/jobs?q=React"] },
      createElement(Browse, { saved: false })));
    assert.match(search, /value="React"/);
    const application = renderToStaticMarkup(createElement(ApplyForm, { job }));
    assert.match(application, /selected resume with Example/);
    assert.match(application, /Submit application/);
  });
  await t.test("timeline, interview details and application filter", async () => {
    const { Timeline, StatusFilter } = await vite.ssrLoadModule("/src/components/dashboard/ApplicationTracking.jsx");
    const { Notifications, timeIST } = await vite.ssrLoadModule("/src/components/dashboard/Notifications.jsx");
    const at = "2029-01-01T05:00:00Z";
    assert.match(timeIST(at), /10:30.*IST/);
    const row = { createdAt: at, interview: { at, mode: "Online", location: "https://example.org/interview" },
      history: [{ _id: "a", label: "Shortlisted", at }, { _id: "b", label: "Interview scheduled", at }] };
    const html = renderToStaticMarkup(createElement(Timeline, { row }));
    assert.match(html, /Applied.*Shortlisted.*Interview scheduled/);
    assert.match(html, /href="https:\/\/example.org\/interview"/);
    assert.match(renderToStaticMarkup(createElement(StatusFilter, { value: "Rejected", onChange() {} })), /Rejected/);
    assert.match(render(Notifications), /Notifications, 0 unread/);
  });
  const empty = { profile: { fullName: "Recruiter" }, email: "work@example.org", missing: ["Industry"], percent: 0 };
  assert.match(render(Overview, empty), /Set up profile/);
  assert.match(render(Form, empty), /Choose logo/);
  const saved = { ...empty, savedAt: "2026-01-01", missing: [], percent: 100,
    profile: { ...empty.profile, company: "Test Company", roles: ["Developer", "Designer"] } };
  const html = render(Overview, saved);
  assert.match(html, /Test Company/);
  assert.match(html, /100% complete/);
  assert.match(render(Form, saved), /Developer, Designer/);
});
