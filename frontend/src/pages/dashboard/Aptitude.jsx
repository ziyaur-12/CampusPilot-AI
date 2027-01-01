import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Clock3, Flag, Check, ExternalLink, ListChecks, RotateCcw } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { card, input, primary, secondary } from "../../components/dashboard/JobUI";
import api from "../../api/api";

const base = "/assessments";
const panel = card + " space-y-4";
const hint = "text-sm leading-6 text-slate-600";
const heading = "text-lg font-bold text-slate-900";
const sections = ["Quantitative", "Reasoning", "Verbal", "Technical"];
const colors = ["bg-indigo-600", "bg-teal-600", "bg-amber-500", "bg-sky-600"];
const date = value => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const defaults = { size: 10, negative: false, track: "Mixed" };

function useTests(manage = false) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const reload = () => setRefresh(n => n+1);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    api.get(base + (manage ? "/manage" : ""), { signal: controller.signal })
      .then(r => {
        if (!controller.signal.aborted) setData({ ...r.data, received: Date.now() });
      }).catch(() => {
        if (!controller.signal.aborted) setError("Could not load assessments. Check your connection.");
      });
    return () => controller.abort();
  }, [refresh, manage]);
  async function request(method, path, body) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await api({ method, url: base + path, data: body });
      if (manage) reload();
      else setData(old => ({ ...old, active: response.data, received: Date.now() }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not confirm the update. Reload to check your saved answers.");
    } finally {
      setBusy(false);
    }
  }
  const notice = error ? <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
    {error} <button className="font-bold underline" onClick={reload}>Reload</button>
  </div> : !data && <p role="status">Loading assessments...</p>;
  return { data, busy, request, notice, reload, error };
}

function Settings({ tracks, config, setConfig, manage }) {
  const selected = tracks.find(t => t.name === config.track) || tracks[0];
  const change = patch => setConfig({ ...config, ...patch });
  return <>
    <div className="flex flex-wrap gap-2" aria-label="Practice sets">
      {tracks.map(t => <button key={t.name} type="button" aria-pressed={t === selected}
        onClick={() => change({ track: t.name })}
        className={"rounded-lg border px-3 py-2 text-sm font-semibold " + (t === selected ?
          "border-violet-700 bg-violet-700 text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50")}>
        {t.name}</button>)}
    </div>
    <div className="space-y-3 rounded-xl bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{selected.description}</h3>
        {selected.source && <a href={selected.source} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700">
          Topic reference <ExternalLink size={14}/></a>}
      </div>
      {selected.focus.length > 0 && <p className={hint}>Included topics &middot; {selected.focus.join(", ")}</p>}
      <div className="flex h-2 overflow-hidden rounded-full" aria-hidden="true">
        {selected.mix.map((n,i) => <div key={i} className={colors[i]} style={{ width: n*10 + "%" }} />)}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {selected.mix.map((n,i) => n > 0 && <span key={i} className="flex items-center gap-2">
          <span className={"size-2 rounded-full " + colors[i]} />{n*config.size/10} {sections[i]}</span>)}
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
      <label className="flex items-center gap-2">Questions
        <select className={input} value={config.size} onChange={e => change({ size: Number(e.target.value) })}>
          <option>10</option><option>20</option>
        </select>
      </label>
      {manage ? <label className="flex items-center gap-2">Minutes
        <input className={input} type="number" required min={5} max={60} value={config.minutes}
          onChange={e => change({ minutes: e.target.value })} /></label> :
        <span className="flex items-center gap-2"><Clock3 size={16}/> {config.size*1.2} min</span>}
      <label className="flex items-center gap-2">
        <input type="checkbox" className="size-4 accent-violet-700" checked={config.negative}
          onChange={e => change({ negative: e.target.checked })} /> -0.25 per wrong answer
      </label>
    </div>
  </>;
}

function Home({ data, request, busy, initial }) {
  const [config, setConfig] = useState({ ...defaults, track:
    data.tracks.find(t => t.name === initial)?.name || "Mixed" });
  return <>
    <div className="grid items-start gap-5 lg:grid-cols-[1.8fr_1fr]">
      <section className={panel}>
        <h2 className={heading}>Choose a practice set</h2>
        <Settings tracks={data.tracks} config={config} setConfig={setConfig} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={hint}>+1 for correct, 0 for skipped. Timer continues if you leave.</p>
          <button className={primary} disabled={busy} onClick={() => request("post", "/start", config)}>
            Start practice <ArrowRight size={16}/></button>
        </div>
        <p className={hint}>Original CampusPilot questions. Company names indicate suggested topics only.
          The mix and timing are ours. These are not verified past papers or predictions of selection.</p>
      </section>
      <section className={panel}>
        <h2 className={heading}>Recruiter assessments</h2>
        {!data.available.length && <p className={hint}>No new tests available. Your personal practice results stay private.</p>}
        {data.available.map(t => <div key={t._id} className="space-y-2 break-words border-t border-slate-200 pt-3">
          <h3 className="font-semibold">{t.title}</h3>
          <p className={hint}>{t.track} &middot; {t.size} questions &middot; {t.minutes} min<br/>
            +1 correct, {t.negative ? "-0.25" : "0"} wrong, 0 skipped</p>
          <p className={hint}>One timed attempt. Your name and result will be shared with {t.recruiter?.fullName || "the recruiter"}.</p>
          <button className={secondary} disabled={busy} onClick={() => {
            if (window.confirm("Start your only attempt? The timer cannot be paused.")) request("post", "/start", { assessment: t._id });
          }}>Start assessment</button>
        </div>)}
      </section>
    </div>
    {data.topics.length > 0 && <details className={card}>
      <summary className="cursor-pointer font-semibold">Topic breakdown &middot; Last {data.history.length} attempts</summary>
      <p className={hint + " my-3"}>Lowest correct rates first. Skipped questions count towards the total.</p>
      <div className="max-h-80 overflow-y-auto">
        {data.topics.map(row => <div key={row.section+row.topic}
          className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-3 pr-2 text-sm">
          <span className="font-semibold">{row.topic} <span className={hint}>&middot; {row.section}</span></span>
          <span>{row.hits}/{row.total} correct ({Math.round(100*row.hits/row.total)}%) &middot; {row.skipped} skipped</span>
        </div>)}
      </div>
    </details>}
    <section className={panel}>
      <h2 className={heading}>Recent attempts</h2>
      {!data.history.length && <p className={hint}>Finish a test to review your answers and compare scores here.</p>}
      {data.history.map(a => <button disabled={busy} key={a._id} onClick={() => request("get", "/" + a._id)}
        className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 text-left hover:bg-violet-50">
        <span className="min-w-0 break-words font-semibold">{a.title}
          <span className={"block font-normal " + hint}>{a.assessment ? "Recruiter test" : "Private"} &middot; {date(a.finishedAt)}</span></span>
        <span className="flex items-center gap-3 font-bold text-violet-700">{a.score} / {a.size} <ArrowRight size={16}/></span>
      </button>)}
    </section>
  </>;
}

function Timer({ attempt, received, request, busy, error, children }) {
  const [now, setNow] = useState(Date.now);
  const end = received + Date.parse(attempt.expiresAt) - attempt.serverNow;
  const left = Math.max(0, Math.ceil((end - now)/1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left === 0 && !busy && !error) request("get", "/" + attempt._id);
  }, [attempt._id, left, busy, error, request]);
  return <>
    <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-5 py-3 text-white">
      <h2 className="min-w-0 break-words font-semibold">{attempt.title}</h2>
      <span role="timer" className={"flex items-center gap-2 text-xl font-bold tabular-nums " + (left < 60 ? "text-amber-300" : "text-teal-200")}>
        <Clock3 size={19}/> {Math.floor(left/60)}:{String(left%60).padStart(2,"0")}</span>
    </div>
    {left > 0 ? children : <p>Time is up. Checking your saved result...</p>}
  </>;
}

function Test({ data, request, busy, error }) {
  const a = data.active;
  const { answers, current, flags, revision, questions, size } = a;
  const [pending, setPending] = useState(null);
  const selected = busy && pending !== null ? pending : answers[current];
  const q = questions[current];
  const answered = answers.filter(n => n >= 0).length;
  const flagged = flags.filter(Boolean).length;
  const save = patch => request("put", "/" + a._id, { answers, flags, current, revision, submit: false, ...patch });
  const select = async value => {
    setPending(value);
    await save({ answers: answers.map((n,i) => current === i ? value : n) });
    setPending(null);
  };
  return <Timer attempt={a} received={data.received} request={request} busy={busy} error={error}>
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_18rem]">
      <fieldset className={panel} disabled={busy}>
        <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold text-violet-700">
          <span>{q.section} &middot; {current+1} of {size}</span>
          <span className="text-slate-600">+1 correct / {a.negative ? "-0.25" : "0"} wrong</span>
        </div>
        <h2 className={heading}>{q.prompt}</h2>
        <div className="space-y-2">
          {q.choices.map((choice,i) => <label key={i} className={"flex cursor-pointer items-center gap-3 rounded-xl border p-4 " +
            (selected === i ? "border-violet-600 bg-violet-50 font-semibold" : "border-slate-200 hover:bg-slate-50")}>
            <input type="radio" name="choice" className="size-4 shrink-0 accent-violet-700" checked={selected === i}
              onChange={() => select(i)} />{choice}</label>)}
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <button className={secondary} aria-pressed={flags[current]} onClick={() =>
            save({ flags: flags.map((f,i) => current === i ? !f : f) })}>
            <Flag size={16} className={flags[current] ? "fill-amber-400" : ""}/>{flags[current] ? "Unmark" : "Mark for review"}</button>
          <button className={secondary} disabled={answers[current] < 0} onClick={() => select(-1)}>Clear answer</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <button className={secondary} disabled={!current} onClick={() => save({ current: current-1 })}>Previous</button>
          <span role="status" className={hint}>{busy ? "Saving..." : error ? "Check saved answers" : "Saved"}</span>
          <button className={primary} disabled={current === size-1} onClick={() => save({ current: current+1 })}>Next <ArrowRight size={16}/></button>
        </div>
      </fieldset>
      <fieldset disabled={busy} className={panel}>
        <h2 className={heading}>{answered} / {size} answered</h2>
        <div className="grid grid-cols-5 gap-2">
          {answers.map((answer,i) => <button key={i} aria-current={current === i ? "step" : undefined}
            aria-label={"Question " + (i+1) + (answer >= 0 ? ", answered" : ", skipped") + (flags[i] ? ", marked" : "")}
            className={"relative rounded-lg py-2 font-semibold " + (current === i ? "ring-2 ring-violet-600 ring-offset-2 " : "") +
              (answer >= 0 ? "bg-teal-100 text-teal-900" : "bg-slate-100 text-slate-700")}
            onClick={() => save({ current: i })}>{i+1}
            {flags[i] && <Flag size={12} className="absolute -right-1 -top-1 fill-amber-400"/>}</button>)}
        </div>
        <p className={hint}>{size-answered} unanswered &middot; {flagged} marked<br/>All saved answers count, including marked ones. The test submits when time runs out.</p>
        <button className={primary + " w-full"} onClick={() => {
          if (window.confirm("Submit now? " + (size-answered) + " unanswered, " + flagged + " marked. Answers will be final.")) save({ submit: true });
        }}>Submit test</button>
      </fieldset>
    </div>
  </Timer>;
}

export function Report({ attempt: a, reload, practice }) {
  const [filter, setFilter] = useState("All");
  const rows = a.questions.map((q,i) => ({ ...q, number: i+1, answer: a.answers[i],
    status: a.answers[i] < 0 ? "Skipped" : a.answers[i] === q.correct ? "Correct" : "Wrong" }));
  const breakdown = sections.map(section => {
    const items = rows.filter(q => q.section === section);
    const hits = items.filter(q => q.status === "Correct").length;
    return { section, hits, count: items.length, percent: Math.round(hits/items.length*100) };
  }).filter(s => s.count).sort((x,y) => x.percent-y.percent);
  const weakest = breakdown[0];
  const counts = { All: a.size, Wrong: a.wrong, Skipped: a.skipped, Correct: a.correct };
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="min-w-0 break-words text-xl font-bold">{a.title} &middot; Result</h2>
      <button className={secondary} onClick={reload}><RotateCcw size={16}/> Back to tests</button>
    </div>
    <section className="grid items-center gap-6 rounded-2xl bg-slate-900 p-6 text-white sm:grid-cols-2">
      <div>
        <div className="text-sm font-semibold text-teal-200">Final score</div>
        <div className="my-2 text-4xl font-bold">{a.score} / {a.size}</div>
        <p>{a.correct} correct &middot; {a.wrong} wrong &middot; {a.skipped} skipped</p>
        <p className="mt-2 text-sm text-slate-300">{a.negative ? "Penalty of 0.25 per wrong answer" : "No negative marking"}</p>
      </div>
      <div className="space-y-3">
        {breakdown.map(s => <div key={s.section}>
          <div className="mb-1 flex justify-between text-sm"><span>{s.section}</span>
            <span>{s.hits}/{s.count} correct ({s.percent}%)</span></div>
          <div className="h-2 rounded-full bg-slate-700"><div className="h-full rounded-full bg-teal-300" style={{width: s.percent+"%"}} /></div>
        </div>)}
      </div>
    </section>
    {weakest.percent < 100 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-100 p-4 text-violet-950">
      <p className="min-w-0 flex-1 basis-60"><strong>Review next &middot; </strong>
        {rows.filter(q => q.section === weakest.section && q.status !== "Correct").map(q => q.topic).join(", ")}</p>
      <button className={secondary} onClick={() => practice(weakest.section)}>Practice {weakest.section} <ArrowRight size={16}/></button>
    </div>}
    <div className="flex flex-wrap gap-2">
      {Object.entries(counts).map(([label,n]) => <button className={filter === label ? primary : secondary}
        key={label} aria-pressed={filter === label} onClick={() => setFilter(label)} disabled={!n}>
        {label} ({n})</button>)}
    </div>
    {rows.filter(q => filter === "All" || filter === q.status).map(q =>
      <article className={panel} key={q.number}>
        <div className="flex flex-wrap items-center gap-3">
          <span className={"rounded-md px-2 py-1 text-sm font-bold " + (q.status === "Correct" ?
            "bg-teal-100 text-teal-900" : q.status === "Wrong" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900")}>
            {q.status}</span>
          <span className={hint}>{q.section} &middot; {q.topic}</span>
        </div>
        <h3 className="font-semibold">{q.number}. {q.prompt}</h3>
        {q.status !== "Correct" && <p className={q.answer < 0 ? "text-slate-600" : "text-red-800"}>
          Your answer &middot; {q.choices[q.answer] ?? "No answer"}</p>}
        <p className="flex items-center gap-2 font-semibold text-teal-800"><Check className="shrink-0" size={18}/>
          {q.status === "Correct" ? "Your answer" : "Correct answer"} &middot; {q.choices[q.correct]}</p>
        <p className={hint}>{q.explanation}</p>
      </article>)}
  </>;
}

export function Aptitude() {
  const [params, setParams] = useSearchParams();
  const tests = useTests();
  const { data, notice, reload } = tests;
  const attempt = data?.active;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [attempt?._id, attempt?.active, attempt?.current]);
  return <DashboardLayout><div className="mx-auto max-w-6xl space-y-5">
    <header className="flex items-center gap-3">
      <ListChecks size={32} className="text-violet-700" />
      <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Aptitude tests</h1>
    </header>
    {notice}
    {data && (!attempt ? <Home key={params.get("company")} {...tests} initial={params.get("company")}/> :
      attempt.active ? <Test {...tests}/> :
        <Report attempt={attempt} reload={reload} practice={section => {
          setParams({ company: section });
          reload();
        }}/>)}
  </div></DashboardLayout>;
}

export function Assessments() {
  const { data, busy, request, notice, reload } = useTests(true);
  const [config, setConfig] = useState({ ...defaults, title: "", minutes: 12 });
  return <main className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
    <Link to="/recruiter" className="text-violet-700">&larr; Recruiter dashboard</Link>
    <h1 className="mt-4 text-3xl font-bold">Assessments</h1>
    {notice}
    {data && <>
      <form className={panel} onSubmit={e => {
        e.preventDefault();
        if (window.confirm("Publish this test to all students?")) request("post", "/manage", { ...config, minutes: Number(config.minutes) });
      }}>
        <h2 className={heading}>Create a timed test</h2>
        <p className={hint}>Publish one fixed set of CampusPilot practice questions to all students. Each student gets one attempt and can see solutions after submission. Use for practice only.</p>
        <label className="block space-y-2 font-semibold"><span>Test title</span>
          <input className={input} required name="title" minLength={3} maxLength={80} value={config.title}
            onChange={e => setConfig({ ...config, title: e.target.value })}/></label>
        <Settings tracks={data.tracks} config={config} setConfig={setConfig} manage />
        <button className={primary} disabled={busy || config.title.trim().length < 3}>Publish test</button>
      </form>
      <div className="flex items-center justify-between">
        <h2 className={heading}>Your tests ({data.tests.length})</h2>
        <button className={secondary} disabled={busy} onClick={reload}>Refresh results</button>
      </div>
      {data.tests.map(t => {
        const results = data.results.filter(a => a.assessment === t._id);
        return <section key={t._id} className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={heading + " min-w-0 break-words"}>{t.title}</h3>
            {t.open ? <button className={secondary} disabled={busy} onClick={() => {
              if (window.confirm("Close to new attempts permanently? Students already taking the test can finish.")) request("patch", "/manage/" + t._id);
            }}>Close test</button> : <span>Closed</span>}
          </div>
          <p className={hint}>{t.track} &middot; {t.size} questions &middot; {t.minutes} min &middot; {t.negative ? "-0.25 per wrong answer" : "No penalty"} &middot; {results.length} submitted</p>
          {results.map(a => <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3" key={a._id}>
            <span>{a.student?.fullName || "Former student"} &middot; {date(a.finishedAt)}</span>
            <strong>Score {a.score} / {a.size}</strong>
          </div>)}
        </section>;
      })}
    </>}
  </main>;
}
