import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, MessagesSquare, ListChecks, Send } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import * as service from "../../services/learningService";

const panel = "min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const field = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 focus:outline-violet-600";
const button = "inline-flex items-center justify-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60";
const tabs = [
  ["plan", "Study plan", BookOpen],
  ["mentor", "Career mentor", MessagesSquare],
  ["quiz", "Practice quiz", ListChecks],
];

function Mentor({ chat, run, active }) {
  const [question, setQuestion] = useState("");
  const history = useRef(null);
  useEffect(() => {
    if (active) history.current.scrollTop = history.current.scrollHeight;
  }, [active, chat]);
  async function send(event) {
    event.preventDefault();
    if (await run("Asking your mentor...", () => service.sendQuestion(question))) setQuestion("");
  }
  return <section className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">Career mentor</h2>
      {chat.length > 0 && <button className="text-sm font-semibold text-red-700" onClick={() => {
        if (window.confirm("Delete your saved mentor conversation?")) run("Clearing chat...", service.clearChat);
      }}>Clear history</button>}
    </div>
    <div ref={history} role="log" className="max-h-[48vh] space-y-5 overflow-y-auto pr-2">
      {!chat.length && <div className="space-y-3">
        <p>Ask about a career decision or work through a technical concept.</p>
        {["How can I prepare for my first developer interview?", "Explain SQL joins with a small example.",
          "Suggest a portfolio project based on my skills."].map(value =>
          <button key={value} className="block rounded-xl bg-violet-50 px-4 py-3 text-left text-sm text-violet-800"
            onClick={() => setQuestion(value)}>{value}</button>)}
      </div>}
      {chat.map(item => <div key={item._id} className="space-y-3 whitespace-pre-wrap break-words text-sm leading-6">
        <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-violet-700 px-4 py-3 text-white">{item.question}</p>
        <p className="rounded-2xl bg-slate-100 p-4">{item.answer}</p>
      </div>)}
    </div>
    <form onSubmit={send}>
      <label className="text-sm font-semibold">Ask a question
        <textarea rows={3} required maxLength={1500} className={field} value={question}
          onChange={e => setQuestion(e.target.value)} placeholder="Ask in English or Hinglish..." />
      </label>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-xs text-slate-600">The last 30 exchanges are saved. Groq receives your question, recent conversation, profile goal and skills.</p>
        <button className={button} disabled={!question.trim()}><Send size={16} /> Send</button>
      </div>
    </form>
  </section>;
}

export function Roadmap({ plan, run }) {
  const done = plan.tasks.filter(task => task.done).length;
  return <div className="space-y-4 break-words">
    <section className={panel}>
      <h2 className="text-xl font-bold">{plan.goal}</h2>
      <div className="flex items-center gap-4">
        <progress aria-label="Weekly progress" className="h-3 min-w-0 flex-1 accent-violet-700" max={plan.tasks.length} value={done} />
        <span className="text-sm font-semibold">{done}/{plan.tasks.length} complete</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[["Current strengths", plan.strengths], ["Skills to practice", plan.gaps]].map(([label, items]) =>
          <div key={label} className="rounded-xl bg-slate-50 p-4">
            <h3 className="mb-2 font-bold">{label}</h3>
            {items.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((item, i) => <li key={i}>{item}</li>)}</ul> :
              <p className="text-sm text-slate-500">None identified from your inputs.</p>}
          </div>)}
      </div>
      <h3 className="font-bold">Weekly exercises</h3>
      {plan.tasks.map(task => <label key={task._id} className="flex cursor-pointer items-start gap-3 border-t border-slate-200 pt-4">
        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-violet-700" checked={task.done}
          onChange={e => run("Saving progress...", () => service.markTask(task._id, e.target.checked))} />
        <span><strong className={task.done ? "text-teal-700" : ""}>Week {task.week} · {task.topic}</strong>
          <span className="mt-1 block text-sm leading-6 text-slate-600">{task.exercise}</span></span>
      </label>)}
    </section>
    {plan.company && <section className={panel}>
      <h3 className="text-lg font-bold">Prepare for {plan.company}</h3>
      <ul className="list-disc space-y-2 pl-5 text-sm">{plan.companyPrep.map((tip, i) => <li key={i}>{tip}</li>)}</ul>
      <p className="text-xs text-slate-500">Practice suggestions only. Verify hiring details with the employer.</p>
    </section>}
    <section className={panel}>
      <h3 className="text-lg font-bold">Portfolio projects</h3>
      {plan.projects.map(project => <div key={project._id}>
        <strong className="text-violet-800">{project.title}</strong>
        <p className="mt-1 text-sm leading-6">{project.brief}</p>
      </div>)}
    </section>
  </div>;
}

function Plans({ plans, profile, run, company }) {
  const [selected, setSelected] = useState("");
  const current = plans.find(row => row._id === selected) || plans[0];
  async function generate(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.weeks = Number(data.weeks);
    data.skills = [...new Set(data.skills.split(",").map(value => value.trim()).filter(Boolean))];
    if (data.skills.length > 60) return window.alert("Use up to 60 skills.");
    if (plans.length >= 5 && !window.confirm("Creating a plan will replace your oldest saved plan and its progress. Continue?")) return;
    if (await run("Building your roadmap...", () => service.generatePlan(data))) setSelected("");
  }
  return <div className="grid items-start gap-5 xl:grid-cols-[minmax(280px,1fr)_2fr]">
    <form className={panel + " text-sm font-semibold"} onSubmit={generate}>
      <h2 className="text-xl font-bold">Create a roadmap</h2>
      <label className="block">Target role
        <input name="goal" className={field} defaultValue={profile.goal} required maxLength={120} placeholder="Frontend developer" />
      </label>
      <label className="block">Current skills
        <textarea name="skills" rows={4} defaultValue={profile.skills.join(", ")} className={field} placeholder="JavaScript, CSS, Git" />
      </label>
      <label className="block">Target company (optional)
        <input className={field} name="company" defaultValue={company} maxLength={120} />
      </label>
      <label className="block">Study period
        <select className={field} name="weeks" defaultValue="4">
          {[2, 4, 8].map(n => <option key={n} value={n}>{n} weeks</option>)}
        </select>
      </label>
      <button className={button}>Generate plan</button>
      <p className="text-xs font-normal text-slate-600">Your <Link className="underline" to="/dashboard/profile">profile</Link> fills the starting values. Edits here apply to this plan only. We keep your five latest plans.</p>
    </form>
    <div className="min-w-0 space-y-4">
      {current ? <>
        <label className="block text-sm font-semibold">Saved plans
          <select className={field} value={current._id} onChange={e => setSelected(e.target.value)}>
            {plans.map(row => <option key={row._id} value={row._id}>
              {[row.goal, row.company, row.weeks + " weeks", new Date(row.generatedAt).toLocaleString()].filter(Boolean).join(" · ")}
            </option>)}
          </select>
        </label>
        <Roadmap plan={current} run={run} />
      </> : <section className={panel}>
        <h2 className="text-xl font-bold">What to learn next</h2>
        <p className="leading-7 text-slate-600">Enter a target role and your skills to see gaps, weekly exercises and two project ideas. Add a company for targeted practice.</p>
      </section>}
    </div>
  </div>;
}

export function Quiz({ quiz, run, topic }) {
  const missed = quiz?.answers ? quiz.questions.flatMap((item, i) =>
    quiz.answers[i] === item.correct ? [] : [i + 1]) : [];
  async function generate(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (quiz && !window.confirm("Replace the current quiz and its result?")) return;
    await run("Creating five questions...", () => service.generateQuiz(data));
  }
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const answers = quiz.questions.map((_, i) => Number(values.get("q" + i)));
    run("Checking your answers...", () => service.submitQuiz(quiz._id, answers));
  }
  return <div className="space-y-5">
    <form className={panel + " grid items-end gap-3 sm:grid-cols-[2fr_1fr_auto]"} onSubmit={generate}>
      <label className="text-sm font-semibold">Practice topic
        <input className={field} name="topic" required maxLength={120} defaultValue={topic || quiz?.topic} placeholder="Arrays and strings" />
      </label>
      <label className="text-sm font-semibold">Difficulty
        <select className={field} name="difficulty" defaultValue={quiz?.difficulty}>
          <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
        </select>
      </label>
      <button className={button}>New quiz</button>
    </form>
    {quiz ? <form key={quiz._id} onSubmit={submit} className={panel}>
      <h2 className="break-words text-xl font-bold">{quiz.topic} · {quiz.difficulty}</h2>
      {quiz.answers && <div role="status" className="rounded-xl bg-slate-50 p-4">
        <p className="text-xl font-bold text-violet-700">Score {quiz.score} / 5</p>
        {missed.length ? <p className="mt-1 font-semibold text-red-800">Incorrect questions: {missed.map(n => "Q" + n).join(", ")}</p>
          : <p className="font-semibold text-emerald-800">All answers correct!</p>}
      </div>}
      {quiz.questions.map((item, i) => <fieldset key={i} className="min-w-0 space-y-2 break-words" disabled={!!quiz.answers}>
        <legend className="mb-2 font-semibold">{i + 1}. {item.prompt}
          {quiz.answers && (quiz.answers[i] === item.correct ?
            <span className="ml-2 inline-block rounded-md bg-emerald-100 px-2 py-1 text-xs text-emerald-900">Correct</span> :
            <span className="ml-2 inline-block rounded-md bg-red-100 px-2 py-1 text-xs text-red-900">Incorrect</span>)}
        </legend>
        {item.options.map((option, j) => <label key={j} className={"flex items-start gap-3 rounded-lg border p-3 text-sm " +
          (quiz.answers && j === item.correct ? "border-emerald-400 bg-emerald-50 text-emerald-950" :
            quiz.answers?.[i] === j ? "border-red-400 bg-red-50 text-red-950" : "border-transparent bg-slate-50")}>
          <input className="mt-1 accent-violet-700" type="radio" name={"q" + i} value={j} required
            defaultChecked={quiz.answers?.[i] === j} />
          <span className="min-w-0">{option}
            {quiz.answers?.[i] === j && <strong className="block">Your answer</strong>}
          </span>
        </label>)}
        {quiz.answers && <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <strong className="text-emerald-800">Correct answer · {item.options[item.correct]}</strong>
          <p>{item.explanation}</p>
        </div>}
      </fieldset>)}
      {!quiz.answers && <button className={button}>Check answers</button>}
    </form> : <p className={panel}>Choose a topic for five multiple-choice questions. Submit all five to see a score and explanations.</p>}
  </div>;
}

export default function Learning() {
  const [params, setParams] = useSearchParams();
  const tab = tabs.some(([id]) => id === params.get("tab")) ? params.get("tab") : "plan";
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    service.loadLearning(controller.signal).then(response => {
      if (!controller.signal.aborted) setData(response.data);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Unable to load saved learning. Refresh to retry.");
    });
    return () => controller.abort();
  }, []);

  async function run(label, action) {
    setBusy(label);
    setError("");
    try {
      const response = await action();
      setData(previous => ({ ...previous, ...response.data }));
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Request failed. Please try again.");
      return false;
    } finally {
      setBusy("");
    }
  }

  return <DashboardLayout>
    <div className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI Learning</h1>
      <p className="text-sm text-slate-600">Groq processes your inputs when you generate content. Avoid sharing private details and double-check AI answers.</p>
      <nav className="flex flex-wrap gap-2">
        {tabs.map(([id, title, Icon]) => <button key={id} aria-pressed={tab === id}
          onClick={() => { setParams({ tab: id }); setError(""); }}
          className={tab === id ? button : "flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700"}>
          <Icon size={17} />{title}
        </button>)}
      </nav>
      {data ? <fieldset disabled={!!busy} className="min-w-0">
        <div hidden={tab !== "plan"}><Plans company={params.get("company")?.slice(0,120)} plans={data.plans} profile={data.profile} run={run} /></div>
        <div hidden={tab !== "mentor"}><Mentor chat={data.chat} active={tab === "mentor"} run={run} /></div>
        <div hidden={tab !== "quiz"}><Quiz topic={params.get("topic")?.slice(0,120)} quiz={data.quiz} run={run} /></div>
      </fieldset> : !error && <p role="status">Loading saved learning...</p>}
      {(busy || error) && <div role="status" className="sticky bottom-4 rounded-xl bg-slate-900 p-4 text-white shadow-lg">
        {busy || error}
        {error && <button className="ml-3 underline" onClick={() => data ? setError("") : window.location.reload()}>{data ? "Dismiss" : "Retry"}</button>}
      </div>}
    </div>
  </DashboardLayout>;
}
