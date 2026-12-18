import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileSearch, UserRound } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import ResumeForm from "../../components/resume-builder/ResumeForm";
import ResumePreview from "../../components/resume-builder/ResumePreview";
import { importProfile, pdfBlob } from "../../components/resume-builder/resume";
import useResumeDraft from "../../hooks/useResumeDraft";
import { useAuth } from "../../hooks/useAuth";
import { loadProfile } from "../../services/studentService";
import { uploadResume } from "../../services/resumeService";
import api from "../../api/api";

const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50";

export default function ResumeBuilder() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { draft, change, save, status } = useResumeDraft();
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
      const { data } = await api.post("/resume-builder/suggest", { kind, resume });
      setReview({ index, text: data.suggestion });
    });
  }

  function accept() {
    if (review.index === undefined) change({ ...draft, summary: review.text });
    else change({ ...draft, projects: draft.projects.map((row, i) =>
      i === review.index ? { ...row, description: review.text } : row) });
    setReview(null);
  }

  function exportPdf(analyze) {
    run(analyze ? "Preparing upload..." : "Creating PDF...", async () => {
      if (!draft.personal.fullName?.trim()) throw new Error("Enter your full name before exporting.");
      if (analyze && !await save()) throw new Error("Save your draft before opening the analyzer.");
      const blob = await pdfBlob(draft);
      const filename = draft.personal.fullName.trim().replace(/[^a-z0-9]+/gi, "-") + "-Resume.pdf";
      if (analyze) {
        const form = new FormData();
        form.append("resume", blob, filename);
        const { data } = await uploadResume(form);
        navigate("/dashboard/resume", { state: { resume: { _id: data.resume._id, fileName: filename } } });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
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
            <button onClick={() => exportPdf(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white">
              <Download size={16} /> Download PDF
            </button>
            <button onClick={() => exportPdf(true)} className={button}><FileSearch size={16} /> Send to analyzer</button>
          </div>
          <p className="text-sm text-slate-600">Import fills empty fields and sections and merges skills. Groq writing tools send the relevant details for suggestions. Review them before use.</p>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <ResumeForm key={imports} draft={draft} change={change} suggest={suggest} />
            <aside className="min-w-0 space-y-3 xl:sticky xl:top-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">Live preview</h2>
                <select aria-label="Resume template" value={draft.template} className={button}
                  onChange={e => change({ ...draft, template: e.target.value })}>
                  <option value="modern">Modern</option>
                  <option value="classic">Classic</option>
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
