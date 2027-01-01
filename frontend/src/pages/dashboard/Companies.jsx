import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, ExternalLink, Search } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import api from "../../api/api";

const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5";
const path = (page, params) => "/dashboard/" + page + "?" + new URLSearchParams(params);

export function Track({ track }) {
  const { name: company, quizzes, mocks, code, plan, done } = track;
  const tasks = [
    ["Study plan", plan || "Generate a plan for your target role", path("learning", { company }), !!plan],
    ...quizzes.map(({ topic, subject, score }, i) => [
      i ? "Technical quiz" : "Aptitude quiz", subject, path("learning", { tab: "quiz", topic }),
      score != null, score != null && score + "/5",
    ]),
    ["Coding challenge", code.title, path("coding", { problem: code.problem }), code.solved],
    ...mocks.map(({ type, score }) => [
      type + " interview", "Practice with five questions", path("interviews", { company, type }),
      score != null, score != null && score + "/100",
    ]),
  ];
  return <section className="min-w-0 space-y-4">
    <header className="space-y-4 rounded-2xl bg-gradient-to-br from-slate-950 to-indigo-900 p-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">{company} preparation</h2>
        <span className="text-sm font-semibold text-teal-200">{done} of 6 completed</span>
      </div>
      <progress className="block h-2 w-full accent-teal-400" aria-label="Practice completed" max={6} value={done} />
      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <Link className="underline" to={path("aptitude", { company })}>Timed aptitude test</Link>
        <Link className="underline" to={path("jobs", { q: company })}>Search CampusPilot jobs</Link>
        <a className="inline-flex items-center gap-1 underline" href={track.url} target="_blank" rel="noreferrer">
          Official hiring information <ExternalLink size={14} />
        </a>
      </div>
      <p className="text-xs text-indigo-100">CampusPilot practice only. Check the specific job listing for eligibility, rounds and deadlines.</p>
    </header>
    <div className={panel}>
      <h3 className="text-lg font-bold">Practice checklist</h3>
      <p className="mb-2 mt-1 text-sm text-slate-600">Keep the suggested company and quiz topics. Generate a plan, submit both quizzes, pass all coding tests and finish both mocks.</p>
      {tasks.map(([title, subtitle, to, complete, result], i) =>
        <Link key={title} to={to} className="flex items-center gap-3 border-t border-slate-100 py-4 hover:text-violet-700">
          {complete ? <CheckCircle2 aria-label="Completed" className="shrink-0 text-teal-700" /> :
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-violet-50 text-sm font-semibold text-violet-700">{i+1}</span>}
          <span className="min-w-0 flex-1 break-words"><strong>{title}</strong>
            <span className="block text-sm text-slate-600">{subtitle}</span></span>
          <span className="text-sm font-semibold">{result || (complete ? "Done" : "Start")}</span><ArrowRight size={16} />
        </Link>)}
    </div>
    <div className="rounded-2xl bg-violet-100 p-5 text-violet-950">
      <h3 className="font-bold">One-minute speaking drill</h3>
      <p className="mt-2">{track.prompt}</p>
    </div>
  </section>;
}

export default function Companies() {
  const [params, setParams] = useSearchParams();
  const [tracks, setTracks] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/student/companies", { signal: controller.signal })
      .then(({ data }) => setTracks(data))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [retry]);
  const filtered = tracks.filter(t => t.name.toLowerCase().includes(search.trim().toLowerCase()));
  const selected = filtered.find(t => t.name === params.get("company")) || filtered[0];
  return <DashboardLayout>
    <main className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-3xl font-bold text-slate-900">Company preparation</h1>
      {error ? <button onClick={() => { setError(false); setRetry(n => n+1); }}>Could not load progress. Retry</button> :
        !tracks.length ? <p role="status">Loading your tracks...</p> :
        <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <section className={panel}>
            <label className="mb-3 flex items-center gap-2 rounded-xl border border-slate-300 p-3">
              <Search size={17} /><input aria-label="Find company" className="min-w-0 flex-1" value={search}
                onChange={e => setSearch(e.target.value)} type="search" placeholder="Find company" />
            </label>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {filtered.map(t => <button key={t.name} aria-pressed={selected === t}
                className="flex flex-wrap justify-between gap-1 rounded-xl bg-slate-50 p-3 text-sm font-semibold aria-pressed:bg-violet-700 aria-pressed:text-white"
                onClick={() => setParams({ company: t.name }, { replace: true })}>
                {t.name}<span>{t.done}/6</span>
              </button>)}
            </div>
            {!selected && <p>No matching company. Try another name.</p>}
          </section>
          {selected && <Track track={selected} />}
        </div>}
    </main>
  </DashboardLayout>;
}
