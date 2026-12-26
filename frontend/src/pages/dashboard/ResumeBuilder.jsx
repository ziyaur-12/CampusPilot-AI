import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileSearch, UserRound } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import ResumeForm from "../../components/resume-builder/ResumeForm";
import ResumePreview from "../../components/resume-builder/ResumePreview";
import Library from "../../components/resume-builder/Library";
import { readiness } from "../../components/resume-builder/ats";
import { importProfile, pdfBlob, resumeLines } from "../../components/resume-builder/resume";
import useResumeDraft from "../../hooks/useResumeDraft";
import { useAuth } from "../../hooks/useAuth";
import { loadProfile } from "../../services/studentService";
import { uploadResume } from "../../services/resumeService";
import api from "../../api/api";

const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50";

export default function ResumeBuilder() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { draft, change, save, status, active } = useResumeDraft(new URLSearchParams(window.location.search).get("id"));
  const [job, setJob] = useState("");
  const [report, setReport] = useState(null);
  const ats = draft && readiness(draft, job);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);
  const [imports, setImports] = useState(0);

  async function run(message, task) {
    setBusy(message);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Please try again.");
    } finally {
      setBusy("");
    }
  }

  function fill() {
    run("Importing profile...", async () => {
      const { data } = await loadProfile();
      change(importProfile(draft, data.profile, user.email));
      setImports(n => n + 1);
    });
  }

  function suggest(kind, index) {
    run("Asking Groq...", async () => {
      const { summary, skills, education, projects, experience } = draft;
      const resume = kind === "project" ? { projects: [projects[index]] }
        : { summary, skills, education, projects, experience };
      const { data } = await api.post("/resume-builder/suggest", { kind, resume, jobDescription: job });
      setReview({ index, text: data.suggestion });
    });
  }

  function accept() {
    if (review.index === undefined) change({ ...draft, summary: review.text });
    else change({ ...draft, projects: draft.projects.map((row, i) =>
      i === review.index ? { ...row, description: review.text } : row) });
    setReview(null);
  }

  function exportPdf(analyze, format = "quick") {
    run(analyze ? "Preparing upload..." : "Creating PDF...", async () => {
      if (!draft.personal.fullName?.trim()) throw new Error("Enter your full name before exporting.");
      if (analyze && !await save()) throw new Error("Save your draft before opening the analyzer.");
      let blob;
      if (format === "quick") blob = await pdfBlob(draft);
      else {
        const source = format === "tex";
        const { data } = await api.post("/resume-builder/latex", {
          template: draft.template, lines: resumeLines(draft),
        }, { params: { source: source ? 1 : 0 } });
        blob = source ? new Blob([data], { type: "text/plain" }) :
          new Blob([Uint8Array.from(atob(data.pdf), c => c.charCodeAt(0))], { type: "application/pdf" });
        if (!source) setReport({ draft, coverage: data.coverage, pages: data.pages });
      }
      const filename = draft.personal.fullName.trim().replace(/[^a-z0-9]+/gi, "-") + "-Resume.pdf";
      if (analyze) {
        const form = new FormData();
        form.append("resume", blob, filename);
        const { data } = await uploadResume(form);
        navigate("/dashboard/resume", { state: { resume: { _id: data.resume._id, fileName: filename } } });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = format === "tex" ? filename.replace(/pdf$/, "tex") : filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }
    });
  }

  return <DashboardLayout>
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">Resume builder</h1>
        <span role="status" className="text-sm text-slate-600">{status}</span>
      </div>
      {draft && <>
        <fieldset disabled={Boolean(busy || review)} className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button onClick={fill} className={button}><UserRound size={16} /> Import profile</button>
            <button onClick={save} className={button}>Save now</button>
            <button onClick={() => exportPdf(false, "latex")}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white">
              <Download size={16} /> LaTeX PDF
            </button>
            <button className={button} onClick={() => exportPdf(false, "tex")}>Download .tex</button>
            <button className={button} onClick={() => exportPdf(false)}>Quick PDF</button>
            <button onClick={() => exportPdf(true)} className={button}><FileSearch size={16} /> Analyze Quick PDF</button>
          </div>
          <p className="text-sm text-slate-600">Import fills empty fields and sections and merges skills. Groq writing tools send relevant details and the job description for suggestions. Review them before use.</p>
          {report?.draft === draft && <p role="status">Last LaTeX PDF: {report.pages} page(s), {report.coverage}% estimated word coverage after extraction. Check layout and special characters.</p>}
          <Library {...{ draft, save, active, run, button }} />
          <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2">
            <div>
              <h2 className="font-bold">ATS readiness <span className="text-xl text-violet-700">{ats.score}/100</span></h2>
              <progress className="my-2 w-full accent-violet-700" value={ats.score} max="100" />
              <p className="text-sm text-slate-600">Target 80+. Internal estimate only. External scores vary.</p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-semibold">Content checklist ({ats.base}/100)</summary>
                {ats.checks.map(([weight, ok, item]) => <p className={ok ? "text-emerald-800" : "text-amber-800"} key={item}>
                  {ok ? "Met" : "Review"} &middot; {item} ({weight})
                </p>)}
              </details>
            </div>
            <div className="space-y-2 text-sm">
              <label className="font-semibold">Target job description (optional)
                <textarea maxLength={5000} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 font-normal"
                  placeholder="Paste a job posting to compare skills" value={job} onChange={e => setJob(e.target.value)} />
              </label>
              {ats.required.length ? <>
                <p>70% content + 30% skill match ({ats.required.length - ats.missing.length}/{ats.required.length})</p>
                <p>Matched: {ats.required.filter(k => !ats.missing.includes(k)).join(", ") || "None"}</p>
                <p>Missing: {ats.missing.join(", ") || "None"}. Add only skills you can demonstrate.</p>
                <button className={button} onClick={() => suggest("summary")}>Tailor summary with Groq</button>
              </> : <p>No recognized job keywords yet. Score uses content only.</p>}
              <p className="text-slate-500">Job text is temporary and included in Groq writing requests.</p>
            </div>
          </section>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <ResumeForm key={imports} draft={draft} change={change} suggest={suggest} />
            <aside className="min-w-0 space-y-3 xl:sticky xl:top-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">Live preview</h2>
                <select aria-label="Resume template" value={draft.template} className={button}
                  onChange={e => change({ ...draft, template: e.target.value })}>
                  <option value="modern">Modern</option>
                  <option value="classic">Classic</option>
                  <option value="academic">Academic</option>
                  <option value="engineer">Engineer</option>
                  <option value="compact">Compact</option>
                </select>
              </div>
              <ResumePreview draft={draft} />
              <p className="text-xs text-slate-500">PDF page breaks may differ from this preview.</p>
            </aside>
          </div>
        </fieldset>
        {review && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-label="Groq suggestion"
            className="max-h-[90vh] max-w-xl space-y-4 overflow-auto rounded-xl bg-white p-6">
            <h2 className="text-xl font-bold">Review suggestion</h2>
            <p className="whitespace-pre-wrap">{review.text}</p>
            <button autoFocus className={button} onClick={() => setReview(null)}>Discard</button>
            <button className={button + " ml-2"} onClick={accept}>Use suggestion</button>
          </section>
        </div>}
        {(busy || error) && <div role="status" className="fixed inset-x-4 bottom-5 z-40 mx-auto max-w-lg rounded-xl bg-slate-900 p-4 text-white">
          {busy || error} {error && <button className="ml-3 underline" onClick={() => setError("")}>Dismiss</button>}
        </div>}
      </>}
    </div>
  </DashboardLayout>;
}
