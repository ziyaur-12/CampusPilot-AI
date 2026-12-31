import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readSheet } from "read-excel-file/node";
import { buildReport, headers, parseRows, readRoster } from "./src/services/placementFiles.js";

test("CSV preserves quoted names and rejects blank scores", async () => {
  const file = new File([headers.join(",") + '\n"Demo, Student",demo@example.org,CSE,0,0'], "demo.csv");
  const [row] = await readRoster(file);
  assert.equal(row.name,"Demo, Student");
  assert.equal(row.cgpa,0);
  assert.throws(() => parseRows([headers, ["Test","demo@example.org","IT","",0]]));
});

test("XLSX and PDF reports preserve student rows", async () => {
  const rows = [["Student","Email","Branch","CGPA","Backlogs","Verified","Status"],
    ["Demo Student","demo@example.org","IT",8,0,"Yes","Placed"]];
  const excel = await buildReport("Excel","Demo College",rows);
  const buffer = await excel.toArrayBuffer();
  assert.deepEqual(await readSheet(Buffer.from(buffer)),rows);
  const pdf = await buildReport("PDF","Demo College",rows);
  const parse = createRequire(new URL("../backend/package.json", import.meta.url))("pdf-parse/lib/pdf-parse.js");
  assert.match((await parse(await pdf.getBuffer())).text,/Demo Student/);
});
