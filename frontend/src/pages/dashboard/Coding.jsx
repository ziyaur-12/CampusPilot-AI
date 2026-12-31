import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import Editor, { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution";
import "monaco-editor/esm/vs/basic-languages/java/java.contribution";
import "monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution";
import DashboardLayout from "../../layouts/DashboardLayout";
import api from "../../api/api";

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
loader.config({ monaco });
const languages = {
  javascript: ["JavaScript", "function solve(a) {\n  // Return an integer\n  return 0;\n}"],
  python: ["Python", "def solve(a):\n    return 0"],
  java: ["Java", "class Solution {\n  static int solve(int[] a) {\n    return 0;\n  }\n}"],
  cpp: ["C++", "#include <vector>\nint solve(std::vector<int> a) {\n  return 0;\n}"],
  c: ["C", "int solve(int a[], int n) {\n  return 0;\n}"],
};
const button = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-violet-50 disabled:opacity-50";
const card = "min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5";

function Activity({ history, today, problems }) {
  const counts = new Map();
  for (const row of history) counts.set(row.day, (counts.get(row.day) || 0) + 1);
  return <section className={card}>
    <h2 className="font-bold">Submission activity &middot; Last 12 weeks</h2>
    <div className="grid w-fit grid-flow-col grid-rows-7 gap-1">
      {Array.from({ length: 84 }, (_,i) => {
        const day = today - 83 + i;
        const n = counts.get(day) || 0;
        const label = new Date(day*86400000).toISOString().slice(0,10) + " / " + n + " submissions";
        return <span key={day} role="img" aria-label={label} title={label} className={"size-3 rounded-sm " +
          (n >= 4 ? "bg-teal-800" : n >= 2 ? "bg-teal-600" : n ? "bg-teal-300" : "bg-slate-100")} />;
      })}
    </div>
    <p className="text-xs text-slate-600">Darker squares mean more submissions. Based on your latest 500 submissions, IST.</p>
    <details><summary className="cursor-pointer font-semibold">Submission history ({history.length})</summary>
      <ul className="max-h-60 divide-y overflow-auto text-sm">{history.map(row =>
        <li key={row._id} className="flex flex-wrap justify-between gap-2 py-2">
          <span>{problems.find(p => p.id === row.problem)?.title} &middot; {languages[row.language]?.[0]}</span>
          <span>{row.passed}/{row.total} &middot; {new Date(row.createdAt).toLocaleString()}</span>
        </li>)}</ul>
    </details>
  </section>;
}

export default function Coding() {
  const [params] = useSearchParams();
  const target = params.get("problem");
  const [data, setData] = useState(null);
  const [id, setId] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [drafts, setDrafts] = useState({});
  const [result, setResult] = useState(null);
  const [advice, setAdvice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [load, setLoad] = useState(0);
  const key = id + "-" + language;
  const code = drafts[key] ?? languages[language][1];
  const problem = data?.problems.find(p => p.id === id);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/coding", { signal: controller.signal }).then(({data}) => {
      if (!controller.signal.aborted) { setData(data); setId(data.problems.some(p => p.id === target) ? target : data.daily); }
    }).catch(() => { if (!controller.signal.aborted) setError("Could not load coding challenges."); });
    return () => controller.abort();
  }, [load, target]);

  function clear() { setResult(null); setAdvice(""); setError(""); }
  async function request(action) {
    setBusy(action);
    setError("");
    setAdvice("");
    try {
      const response = await api.post("/coding", { action, language, code, problem: id,
        error: action === "explain" ? JSON.stringify(result).slice(0,500) : undefined });
      if (response.data.advice) setAdvice(response.data.advice);
      else setResult(response.data);
      if (action === "submit") {
        try { setData((await api.get("/coding")).data); }
        catch { setError("Submitted. Reload to refresh history."); }
      }
    } catch (err) { setError(err.response?.data?.message || "Could not reach the coding service."); }
    finally { setBusy(""); }
  }
  const solved = new Set(data?.history.filter(r => r.score === 100).map(r => r.problem));
  return <DashboardLayout>
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Coding playground</h1>
        {data && <span className="rounded-full bg-teal-100 px-4 py-2 font-semibold text-teal-900">{solved.size}/{data.problems.length} solved</span>}
      </header>
      {!data && (error ? <button className={button} onClick={() => { setError(""); setLoad(load+1); }}>{error} Retry</button> : <p>Loading challenges...</p>)}
      {problem && <fieldset disabled={!!busy} className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(280px,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-5">
          <section className={card}>
            <button className="text-sm font-bold text-violet-700" onClick={() => { clear(); setId(data.daily); }}>
              Daily challenge &middot; {data.problems.find(p => p.id === data.daily).title} &rarr;
            </button>
            <select className={button + " w-full"} aria-label="Problem" value={id} onChange={e => { clear(); setId(e.target.value); }}>
              {data.problems.map(p => <option key={p.id} value={p.id}>{solved.has(p.id) ? "Solved - " : ""}{p.title}</option>)}
            </select>
            <h2 className="text-xl font-bold">{problem.title} <span className="text-sm text-teal-700">{problem.level}</span></h2>
            <p>{problem.description}</p>
            <p className="text-sm text-slate-600">Input is an array of 1 to 100 integers between -100 and 100. Return one integer from solve.</p>
            {problem.examples.map((example,i) => <div key={i} className="rounded-xl bg-slate-50 p-3 font-mono text-sm">
              {JSON.stringify(example.input)} &rarr; {example.expected}
            </div>)}
          </section>
          <div className="hidden xl:block"><Activity {...data} /></div>
        </div>
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select aria-label="Language" className={button} value={language} onChange={e => { clear(); setLanguage(e.target.value); }}>
              {Object.entries(languages).map(([lang,[name]]) => <option key={lang} value={lang} disabled={!data.languages.includes(lang)}>
                {name}{data.languages.includes(lang) ? "" : " (requires Judge0)"}
              </option>)}
            </select>
            <span className="text-xs text-slate-600">{language === "javascript" ? "QuickJS sandbox" : "Code and inputs sent to configured Judge0 runner"}</span>
          </div>
          <div className="overflow-hidden rounded-xl bg-[#1e1e1e]">
            <Editor key={key} height="350px" theme="vs-dark" language={language} value={code}
              onChange={value => { clear(); setDrafts(prev => ({...prev, [key]: value ?? ""})); }}
              options={{ readOnly: !!busy, minimap: { enabled: false }, fontSize: 15, automaticLayout: true, scrollBeyondLastLine: false, wordWrap: "on" }} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => request("run")}>Run code</button>
            <button className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white" onClick={() => request("submit")}>Submit code</button>
            <button className={button} onClick={() => request("hint")}>AI hint</button>
            {result && result.score < 100 && <button className={button} onClick={() => request("explain")}>Explain error</button>}
          </div>
          <p className="text-xs text-slate-600">Run checks examples. Submit adds six hidden cases and updates readiness. Drafts last until you leave. AI buttons send code to Groq. Avoid secrets.</p>
          {busy && <p role="status">Working on {busy}...</p>}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {result && <div role="status" className="space-y-2 rounded-xl bg-slate-50 p-4">
            <strong>{result.passed}/{result.total} passed &middot; {result.score}%</strong>
            {result.examples.map((row,i) => <p key={i} className={row.value === problem.examples[i].expected ? "text-teal-800" : "text-red-700"}>
              Example {i+1} &middot; {row.error || "Returned " + row.value} &middot; Expected {problem.examples[i].expected}
            </p>)}
          </div>}
          {advice && <p className="whitespace-pre-wrap break-words rounded-xl bg-violet-50 p-4">{advice}</p>}
        </section>
        <div className="xl:hidden"><Activity {...data} /></div>
      </fieldset>}
    </main>
  </DashboardLayout>;
}
