import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

test("recruiter overview and edit form render empty and saved profiles", async t => {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    appType: "custom",
  });
  t.after(() => vite.close());
  const { Overview } = await vite.ssrLoadModule("/src/pages/dashboard/RecruiterDashboard.jsx");
  const { default: Form } = await vite.ssrLoadModule("/src/components/dashboard/RecruiterForm.jsx");
  const render = (component, data) => renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(component, { data })));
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
