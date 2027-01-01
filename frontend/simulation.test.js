import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { certificatePdf } from "./src/services/simulationCertificate.js";
const parse = createRequire(new URL("../backend/package.json", import.meta.url))("pdf-parse/lib/pdf-parse.js");

test("certificate generates one page with holder, simulation and verification code", async () => {
  const row = { holder: "Demo Student", role: "Frontend developer", title: "Campus events explorer",
    completedAt: "2027-01-01T12:00:00Z", certificate: "8cb52112-8079-464a-9663-b0ff9f145993" };
  const doc = await certificatePdf(row, "http://localhost:5173/verify/" + row.certificate);
  const pdf = await parse(await doc.getBuffer());
  assert.equal(pdf.numpages, 1);
  for (const term of [row.title,row.holder,row.certificate]) assert.ok(pdf.text.includes(term));
});
