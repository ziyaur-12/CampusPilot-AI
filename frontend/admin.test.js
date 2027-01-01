import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("admin views", async t => {
  const vite = await createServer({
    cacheDir: "node_modules/.vite-admin-tests",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true }, appType: "custom",
  });
  t.after(() => vite.close());
  const { AdminRecord, Analytics } = await vite.ssrLoadModule("/src/pages/dashboard/Admin.jsx");
  const render = row => renderToStaticMarkup(createElement(AdminRecord, { row }));
  const student = { fullName: "Sample", role: "student", email: "user@example.org", createdAt: new Date() };
  assert.match(render(student), /Block account/);
  assert.doesNotMatch(render(student), /Verify recruiter/);
  const recruiter = { ...student, role: "recruiter", blocked: true, isVerified: true };
  assert.match(render(recruiter), /Revoke recruiter verification/);
  assert.match(render(recruiter), /Unblock account/);
  assert.match(render({ title: "Engineer", company: "Test", skills: [], hidden: true }), /Restore listing/);
  const html = renderToStaticMarkup(createElement(Analytics, { data: {
    students: 1, recruiters: 2, blocked: 0, verified: 0, companies: 0, listings: 1, hidden: 0,
    applications: [{ _id: "Shortlisted", count: 2 }],
    usage: [{ _id: "Learning", requests: 4, failures: 1, tokens: 123 }],
  } }));
  assert.match(html, /Shortlisted/);
  assert.match(html, /Learning/);
});
