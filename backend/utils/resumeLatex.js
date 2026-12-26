import tectonic from "node-tectonic";
import parse from "pdf-parse/lib/pdf-parse.js";
import { z } from "zod";

const themes = {
  classic: ["111111", 11, 19, true],
  modern: ["3730A3", 11, 16, false],
  compact: ["115E59", 10, 12, false],
  academic: ["173B63", 12, 20, true],
  engineer: ["1E293B", 10, 15, false],
};
const styles = ["name", "heading", "title", "body", "contact"];
const schema = z.strictObject({
  template: z.enum(Object.keys(themes)),
  lines: z.array(z.strictObject({ style: z.enum(styles), text: z.string().trim().min(1).max(22000) })).min(1).max(240),
});
const escapes = { "\\": "\\textbackslash{}", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}",
  "<": "\\textless{}", ">": "\\textgreater{}", "|": "\\textbar{}" };
function escapeText(text) {
  return text.replace(/[\x00-\x1F\x7F]/g, " ").replace(/[\\{}%$&#_^~<>|]/g, c => escapes[c] || "\\" + c);
}

export function latexSource(input) {
  const { template, lines } = schema.parse(input);
  const [accent, size, margin, centered] = themes[template];
  const parts = [
    "\\documentclass[a4paper," + size + "pt]{article}",
    "\\usepackage[margin=" + margin + "mm]{geometry}",
    "\\usepackage{xcolor}",
    "\\definecolor{accent}{HTML}{" + accent + "}",
    "\\pagestyle{empty}\\setlength{\\parindent}{0pt}",
    "\\setlength{\\parskip}{" + (template === "compact" ? 2 : 4) + "pt}",
    "\\begin{document}\\raggedright\\sloppy",
    template === "engineer" || template === "modern" ? "\\sffamily" : "\\rmfamily",
  ];
  for (const { style, text } of lines) {
    const safe = escapeText(text);
    const align = centered ? "\\centering " : "";
    const formats = {
      name: "{" + align + "\\LARGE\\bfseries\\color{accent} " + safe + "\\par}",
      contact: "{" + align + "\\small " + safe + "\\par}",
      heading: "\\medskip{\\large\\bfseries\\color{accent} " + safe + "\\par}\\nopagebreak" +
        (template === "classic" || template === "engineer" ? "\\hrule\\nopagebreak" : ""),
      title: "{\\bfseries " + safe + "\\par}\\nopagebreak",
      body: safe + "\\par",
    };
    parts.push(formats[style]);
  }
  return [...parts, "\\end{document}"].join("\n");
}

export async function compileResume(tex) {
  const result = await tectonic.compile({ tex, returnBuffer: true, args: ["--untrusted"], timeout: 90000, windowsHide: true });
  if (!result.success) throw new Error("Compilation failed");
  return result.pdfBuffer;
}

export async function verifyPdf(bytes, expected) {
  const parsed = await parse(bytes);
  const clean = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const actual = clean(parsed.text);
  const tokens = expected.normalize("NFKC").split(/\s+/).map(clean).filter(Boolean);
  const matched = tokens.filter(token => actual.includes(token)).length;
  return { pages: parsed.numpages, coverage: tokens.length ? Math.round(100 * matched / tokens.length) : 0 };
}

let compiling = false;
export async function exportLatex(req, res) {
  const input = schema.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: "Check the resume fields." });
  const tex = latexSource(input.data);
  res.set("Cache-Control", "no-store");
  if (req.query.source === "1") return res.type("text/plain").send(tex);
  if (compiling) return res.status(429).json({ message: "Compiler busy. Retry shortly." });
  compiling = true;
  try {
    const bytes = await compileResume(tex);
    const check = await verifyPdf(bytes, input.data.lines.map(line => line.text).join(" "));
    res.json({ ...check, pdf: bytes.toString("base64") });
  } catch {
    res.status(503).json({ message: "LaTeX compilation or text extraction failed. Try Quick PDF or download the source." });
  } finally {
    compiling = false;
  }
}
