import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { card, input, primary, secondary } from "../../components/dashboard/JobUI";
import api from "../../api/api";
import { certificatePdf } from "../../services/simulationCertificate";

const base = "/simulations";
const stack = card + " space-y-4 break-words";
const heading = "text-xl font-bold";
const hint = "text-sm leading-6 text-slate-600";

function useRecords(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [retry, setRetry] = useState(0);
  const refresh = () => setRetry(n => n+1);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    api.get(path, { signal: controller.signal }).then(r => {
      if (!controller.signal.aborted) setData(r.data);
    }).catch(e => {
      if (!controller.signal.aborted) setError(e.response?.status === 404 ? "Record not found." : "Unable to load records.");
    });
    return () => controller.abort();
  }, [path, retry]);
  async function run(message, action) {
    setBusy(message);
    setError("");
    try { await action(); }
    catch (err) { setError(err.response?.data?.message || err.message || "Please retry."); }
    finally { setBusy(""); }
  }
  const status = (error || busy || !data) && <p className="sticky top-2 z-10 rounded-xl bg-slate-900 p-4 text-white" role="status">
    {error || busy || "Loading..."} {error && <button className="underline" onClick={() => data ? setError("") : refresh()}>{data ? "Dismiss" : "Retry"}</button>}
  </p>;
  return { data, setData, status, busy, run, refresh };
}

export function VerifyCertificate() {
  const { code } = useParams();
  const { data, status } = useRecords(base + "/verify/" + encodeURIComponent(code));
  return <main className="grid min-h-screen place-items-center bg-slate-100 p-5">
    <section className={stack + " max-w-xl"}>
      <Link className="font-bold text-violet-700" to="/">CampusPilot AI</Link>
      {status}
      {data && <>
        <h1 className="text-2xl font-bold text-teal-800">Simulation completion verified</h1>
        <p><strong>{data.holder}</strong> submitted all tasks for {data.title} ({data.role}).</p>
        <p>{data.completedAt.slice(0,10)} UTC</p><code className="break-all">{data.certificate}</code>
        <p className={hint}>This record confirms practice submission only. It does not certify employment or independent skill assessment.</p>
      </>}
    </section>
  </main>;
}

export function Results({ row, run, update }) {
  const link = "/verify/" + row.certificate;
  return <section className={stack}>
    <p className="text-sm font-bold text-teal-700">SIMULATION COMPLETE</p>
    <h2 className={heading}>{row.title}</h2>
    <div className="flex flex-wrap gap-3">
      <button className={primary} onClick={() => run("Preparing certificate...", async () => {
        const doc = await certificatePdf(row, window.location.origin + link);
        await doc.download("CampusPilot-simulation.pdf");
      })}>Download PDF certificate</button>
      <Link className={secondary} to={link} target="_blank">Verify certificate</Link>
    </div>
    <p className={hint}>Anyone with this link can see your name, simulation and completion date. Localhost QR links work on this computer only.</p>
    <a className="text-violet-700 underline" href={row.repository} target="_blank" rel="noreferrer">Open submitted repository</a>
    {row.score == null ? <div className="space-y-2">
      <p className={hint}>Groq receives the brief, tasks and written evidence. It cannot inspect or run the repository.</p>
      <button className={secondary} onClick={() => run("Reviewing evidence...", async () =>
        update((await api.post(base + "/" + row.key + "/review")).data))}>Get AI performance report</button>
    </div> : <h3 className={heading}>Evidence score &middot; {row.score}/100</h3>}
    {row.tasks.map((task,i) => <article key={i} className="space-y-2 rounded-xl bg-slate-50 p-4">
      <h3 className="font-bold">Day {i+1} &middot; {task}</h3>
      <p className="whitespace-pre-wrap">{row.evidence[i]}</p>
      {row.feedback[i] && <>
        <p className="text-teal-800"><strong>{row.feedback[i].points}/10</strong> &middot; {row.feedback[i].strength}</p>
        <p><strong>Improve</strong> &middot; {row.feedback[i].improvement}</p>
      </>}
    </article>)}
  </section>;
}

function Workspace({ item, row, update, run }) {
  const [repository, setRepository] = useState(row?.repository || "");
  const [evidence, setEvidence] = useState(row?.evidence || item.tasks.map(() => ""));
  const [dirty, setDirty] = useState(false);
  const count = evidence.filter(s => s.trim().length >= 40).length;
  function save(submit) {
    if (submit && !window.confirm("Submit and lock this work? A shareable completion certificate will be issued.")) return;
    run(submit ? "Submitting..." : "Saving...", async () => {
      const result = await api.put(base + "/" + item.key, { repository, evidence, submit, revision: row?.__v ?? -1 });
      update(result.data);
      setDirty(false);
    });
  }
  return <section className={stack}>
    <h2 className={heading}>{item.title}</h2><p>{item.brief}</p>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>{count}/{item.tasks.length} tasks ready &middot; {dirty ? "Unsaved changes" : row ? "Saved" : "New"}</span>
      <button className={secondary} onClick={() => save(false)}>Save draft</button>
    </div>
    <progress className="w-full accent-teal-600" max={item.tasks.length} value={count} />
    <p className={hint}>Self-paced. Write 40 to 1,800 characters per task. Save before leaving. Use sample data and exclude secrets.</p>
    {item.tasks.map((task,i) => <label key={i} className="block font-semibold">
      <span className="text-violet-700">Day {i+1} &middot; </span>{task}
      <textarea rows={3} className={input + " mt-2"} maxLength={1800} value={evidence[i]}
        placeholder="What did you build? Include a file path, decision or test result."
        onChange={e => { setDirty(true); setEvidence(evidence.map((s,j) => i === j ? e.target.value : s)); }} />
    </label>)}
    <label className="block font-semibold">GitHub repository
      <input className={input} type="url" value={repository} maxLength={300} placeholder="https://github.com/owner/repo"
        onChange={e => { setDirty(true); setRepository(e.target.value); }} /></label>
    <p className={hint}>{item.author ? "Submitting shares your name, link and evidence with the assignment owner, " + item.author + ". Drafts stay private." :
      "Your evidence and link stay private. Only certificate details are visible through the verification link."} Final submissions cannot be edited.</p>
    <div className="flex flex-wrap gap-3">
      <button className={secondary} onClick={() => save(false)}>Save draft</button>
      <button disabled={count !== item.tasks.length || !repository.trim()} className={primary} onClick={() => save(true)}>Submit project</button>
    </div>
  </section>;
}

export function Simulations() {
  const { data, setData, status, busy, run } = useRecords(base);
  const [params, setParams] = useSearchParams();
  const key = params.get("track");
  const item = data?.items.find(i => i.key === key);
  const row = data?.work.find(r => r.key === key);
  const update = result => setData(prev => ({ ...prev, work: [result,...prev.work.filter(r => r.key !== result.key)] }));
  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-5">
    <h1 className="text-3xl font-bold">Virtual job simulations</h1>{status}
    {data && <fieldset disabled={!!busy} className="min-w-0 space-y-5">
      {key && <button className={secondary} onClick={() => setParams({})}>&larr; All simulations</button>}
      {row?.completedAt ? <Results row={row} run={run} update={update} /> :
        item ? <Workspace key={key} {...{ item, row, run, update }} /> : key ?
        <p>This assignment is unavailable. Saved drafts remain private.</p> : <>
        <section className="rounded-2xl bg-gradient-to-r from-indigo-950 to-violet-800 p-6 text-white">
          <h2 className="text-xl font-semibold">Build a project at your own pace</h2>
          <p className="mt-2">Complete daily tasks, submit a GitHub link and get a QR certificate. These are practice projects, not employment offers.</p>
        </section>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...data.items, ...data.work.filter(w => w.completedAt && !data.items.some(t => t.key === w.key))].map(track => {
            const work = data.work.find(r => r.key === track.key);
            return <article className={stack + " flex flex-col"} key={track.key}>
              <p className="text-sm font-semibold text-violet-700">{track.role} &middot; {track.tasks.length} days</p>
              <h2 className={heading}>{track.title}</h2><p className="flex-1">{track.brief}</p>
              <p className={hint}>{track.author ? "Recruiter: " + track.author : track.completedAt ? "Archived" : "CampusPilot AI"}</p>
              <button className={primary} onClick={() => setParams({ track: track.key })}>
                {work?.completedAt ? "Report & certificate" : work ? "Resume project" : "Start simulation"}</button>
            </article>;
          })}
        </div>
      </>}
    </fieldset>}
  </main></DashboardLayout>;
}

export function Assignments() {
  const path = base + "/manage";
  const { data, status, run, busy, refresh } = useRecords(path);
  function publish(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    values.tasks = values.tasks.split("\n").map(line => line.trim()).filter(Boolean);
    run("Publishing...", async () => { await api.post(path, values); refresh(); });
  }
  return <main className="mx-auto max-w-5xl space-y-5 p-5">
    <Link to="/recruiter" className="text-violet-700">&larr; Recruiter dashboard</Link>
    <h1 className="text-3xl font-bold">Simulation assignments</h1>{status}
    {data && <fieldset disabled={!!busy} className="min-w-0 space-y-5">
      <form onSubmit={publish} className={stack}>
        <p className={hint}>Publish a practice project to students. Use fictional data and avoid real client work or requests for private information.</p>
        <label className="block">Project title<input name="title" className={input} required maxLength={100} /></label>
        <label className="block">Target role<input name="role" className={input} required maxLength={100} /></label>
        <label className="block">Project brief<textarea name="brief" className={input} required maxLength={800} /></label>
        <label className="block">Daily tasks (2 to 7 lines, up to 400 characters each)
          <textarea rows={5} name="tasks" required className={input} placeholder="Write one task per line" /></label>
        <button className={primary}>Publish assignment</button>
      </form>
      {data.items.map(item => {
        const work = data.work.filter(w => w.key === item._id);
        return <section className={stack} key={item._id}>
          <h2 className={heading}>{item.title} &middot; {work.length} {work.length === 1 ? "submission" : "submissions"}</h2>
          <p>{item.role} &middot; {item.tasks.length} days</p>
          <button className={secondary} onClick={() => run("Updating...", async () => {
            await api.patch(path + "/" + item._id, { published: !item.published });
            refresh();
          })}>{item.published ? "Pause assignment" : "Republish"}</button>
          {work.map(w => <details className="rounded-xl bg-slate-50 p-4" key={w._id}>
            <summary className="cursor-pointer font-semibold">{w.holder} &middot; {new Date(w.completedAt).toLocaleString()}</summary>
            <a href={w.repository} className="text-violet-700 underline" target="_blank" rel="noreferrer">GitHub repository</a>
            {w.evidence.map((text,i) => <div className="mt-3" key={i}><strong>{item.tasks[i]}</strong><p>{text}</p></div>)}
          </details>)}
        </section>;
      })}
    </fieldset>}
  </main>;
}
