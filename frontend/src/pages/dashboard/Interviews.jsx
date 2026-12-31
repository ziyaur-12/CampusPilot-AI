import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import InterviewVoice from "../../components/dashboard/InterviewVoice";
import { card, primary, secondary, input } from "../../components/dashboard/JobUI";
import { uploadResume } from "../../services/resumeService";
import api from "../../api/api";

const starters = [
  "I am a student interested in ...",
  "I am interested in this role because ...",
  "In my project, I worked on ...",
  "One challenge I faced was ... I handled it by ...",
  "I want to improve my ... by ...",
];

function Setup({ run, resumes }) {
  const [params] = useSearchParams();
  const [type, setType] = useState(params.get("type") === "HR" ? "HR" : "Technical");
  const [resumeId, setResumeId] = useState("");
  function start(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run("Generating questions...", async () => {
      const settings = { type, role: form.get("role"), company: form.get("company"), difficulty: form.get("difficulty") };
      if (type === "Resume") {
        if (resumeId) settings.resumeId = resumeId;
        else {
          const file = form.get("resume");
          if (!file?.size || file.size > 5 * 1024 ** 2) throw new Error("Choose a PDF up to 5 MB.");
          const data = new FormData();
          data.append("resume", file);
          const upload = await uploadResume(data);
          settings.resumeId = upload.data.resume._id;
          setResumeId(settings.resumeId);
        }
      }
      return api.post("/interviews", settings);
    });
  }
  return <form className={card + " space-y-5"} onSubmit={start}>
    <h2 className="text-xl font-bold">Set up a practice session</h2>
    <button type="button" aria-pressed={type === "English Coach"} onClick={() => setType("English Coach")}
      className="block w-full rounded-xl border border-violet-200 bg-violet-50 p-4 text-left text-violet-950 aria-pressed:ring-2 aria-pressed:ring-violet-600">
      <strong className="block text-lg">{type === "English Coach" ? "English Coach selected" : "Practice speaking with English Coach"}</strong>
      <span className="text-sm">Five spoken questions at your pace. Get Hinglish tips and clearer English versions of your answers.</span>
    </button>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Target role<input className={input} name="role" required maxLength={120} placeholder="Backend developer" /></label>
      <label>Company (optional)<input className={input} name="company" defaultValue={params.get("company")?.slice(0,120)} maxLength={120} /></label>
      <label>Interview type<select className={input} value={type} onChange={e => setType(e.target.value)}>
        <option>English Coach</option><option>Technical</option><option>HR</option><option>Resume</option>
      </select></label>
      <label>Difficulty<select className={input} name="difficulty">
        <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
      </select></label>
    </div>
    {type === "Resume" && <div className="space-y-3">
      <label>Choose a resume<select className={input} value={resumeId} onChange={e => setResumeId(e.target.value)}>
        <option value="">Upload a new PDF</option>
        {resumeId && !resumes.some(row => row._id === resumeId) && <option value={resumeId}>Recently uploaded PDF</option>}
        {resumes.map(row => <option key={row._id} value={row._id}>{row.originalName || row.fileName} · {new Date(row.createdAt).toLocaleString()}</option>)}
      </select></label>
      {!resumeId && <input type="file" name="resume" required accept="application/pdf" className={input} />}
      <p className="text-sm">New PDFs are saved to your uploads. Extracted resume text is sent to Groq to generate questions.</p>
    </div>}
    <p className="text-sm text-slate-600">Five AI-generated practice questions. Groq receives your settings and, when you request feedback, your answers. Avoid sharing private information.</p>
    <InterviewVoice preview question="Welcome to your interview. Could you tell me a little about yourself?" />
    <button className={primary}>Start interview</button>
  </form>;
}

export function Report({ row }) {
  return <section className={card + " space-y-5 break-words"}>
    <div className="rounded-xl bg-slate-900 p-5 text-white">
      <p>Practice score</p><h2 className="text-4xl font-bold">{row.score}/100</h2>
      <p className="mt-2 text-sm">{row.type === "English Coach" ? "Based on transcript clarity, grammar and relevance. Accent and pronunciation are not evaluated." : "AI feedback on answer content only."} This score does not predict hiring decisions.</p>
    </div>
    {[["Strengths", row.strengths], ["Weaknesses", row.weaknesses], ["Next steps", row.nextSteps]].map(([title, notes]) =>
      <div key={title}><h3 className="font-bold">{title}</h3>
        <ul className="list-disc pl-5">{notes.map((note, i) => <li key={i}>{note}</li>)}</ul>
      </div>)}
    <h3 className="text-lg font-bold">Question review</h3>
    {row.questions.map((question, i) => <details key={i} className="rounded-xl bg-slate-50 p-4">
      <summary className="cursor-pointer font-semibold">{i + 1}. {question} · {row.feedback[i].points}/10</summary>
      <p className="my-3 whitespace-pre-wrap"><strong>Your answer: </strong>{row.answers[i]}</p>
      <p className="text-violet-800">{row.feedback[i].advice}</p>
      {row.feedback[i].rewrite && <Rehearse text={row.feedback[i].rewrite} />}
    </details>)}
  </section>;
}

function Rehearse({ text }) {
  const [attempt, setAttempt] = useState("");
  const [listening, setListening] = useState(false);
  return <div className="mt-4 space-y-3 rounded-xl bg-white p-4">
    <h4 className="font-semibold text-teal-800">Try saying it this way</h4>
    <p>{text}</p>
    <InterviewVoice question={text} onListening={setListening}
      append={words => setAttempt(prev => (prev + " " + words).trim().slice(0, 2500))} />
    <label className="block text-sm">Practice again (not saved or graded)
      <textarea className={input} rows={3} value={attempt} maxLength={2500}
        onChange={e => setAttempt(e.target.value)} />
    </label>
    <button type="button" className={secondary} disabled={listening} onClick={() => setAttempt("")}>Clear practice</button>
  </div>;
}

function Session({ row, run, listening, setListening, setDirty }) {
  const [index, setIndex] = useState(Math.min(row.answers.length, 5));
  const [value, setValue] = useState("");
  function open(i) {
    setIndex(i);
    setValue(row.answers[i] || "");
    setDirty(false);
  }
  if (index === 5) return <section className={card + " space-y-4"}>
    <h2 className="text-xl font-bold">Review your answers</h2>
    {row.questions.map((question, i) => <div key={i} className="space-y-2 break-words border-b border-slate-200 pb-3">
      <strong>{i + 1}. {question}</strong><p className="whitespace-pre-wrap">{row.answers[i]}</p>
      <button className={secondary} onClick={() => open(i)}>Edit answer</button>
    </div>)}
    <button className={primary} onClick={() => run("Evaluating answers...", () =>
      api.post("/interviews/" + row._id + "/evaluate", { revision: row.__v }))}>Finish and get feedback</button>
  </section>;

  async function save() {
    const answers = [...row.answers];
    answers[index] = value.trim();
    const saved = await run("Saving answer...", () => api.put("/interviews/" + row._id + "/answers",
      { answers, revision: row.__v }));
    if (saved) open(saved.answers.length);
  }
  return <section className={card + " space-y-5"}>
    <p className="text-sm font-semibold text-violet-700">Question {index + 1} of 5</p>
    <progress className="w-full accent-violet-700" value={row.answers.length} max={5} />
    <h2 className="break-words text-xl font-bold">{row.questions[index]}</h2>
    {row.type === "English Coach" && <div className="rounded-xl bg-violet-50 p-4 text-sm text-violet-950">
      <p>Take your time. Start with one short sentence, then give an example. You can pause and try again.</p>
      <details key={index} className="mt-2"><summary className="cursor-pointer font-semibold">Need a first sentence?</summary>
        <p className="mt-2">{starters[index]}</p></details>
    </div>}
    <InterviewVoice key={index} autoRead question={row.questions[index]} onListening={setListening}
      append={text => { setValue(prev => (prev + " " + text).trim()); setDirty(true); }} />
    <label className="block">Your answer
      <textarea className={input} rows={8} value={value} maxLength={2500}
        onChange={e => { setValue(e.target.value); setDirty(true); }} />
    </label>
    <p className="text-sm">{value.length}/2500 characters · Send each answer before leaving. Only text is saved.</p>
    {row.type === "English Coach" && value && <button type="button" className={secondary} disabled={listening}
      onClick={() => { setValue(""); setDirty(true); }}>Clear and retry</button>}
    <button disabled={listening || !value.trim() || value.length > 2500} className={primary} onClick={save}>
      {row.answers.length === 5 || index === 4 ? "Send answer and review" : "Send answer and continue"}
    </button>
  </section>;
}

export default function Interviews() {
  const [rows, setRows] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([api.get("/interviews", config), api.get("/jobs/resumes", config)])
      .then(([history, files]) => { setRows(history.data); setResumes(files.data); })
      .catch(() => { if (!controller.signal.aborted) setError("Could not load interviews. Refresh to retry."); });
    return () => controller.abort();
  }, []);
  function select(next) {
    if (dirty && !window.confirm("Discard the unsaved answer?")) return;
    setDirty(false);
    setError("");
    setId(next);
  }
  async function run(label, action) {
    setError("");
    setBusy(label);
    try {
      const { data } = await action();
      setRows(previous => [data, ...previous.filter(row => row._id !== data._id)]);
      setId(data._id);
      return data;
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Please retry.");
    } finally { setBusy(""); }
  }
  const row = rows?.find(item => item._id === id);
  return <DashboardLayout>
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-3xl font-bold">Mock interviews</h1>
      {rows ? <fieldset disabled={!!busy} className="min-w-0 space-y-4">
        <label className="block font-semibold">Interview history
          <select className={input} disabled={listening} value={id} onChange={e => select(e.target.value)}>
            <option value="">New interview</option>
            {rows.map(item => <option key={item._id} value={item._id}>
              {[item.role, item.company, item.type, item.difficulty, new Date(item.createdAt).toLocaleString(),
                item.completedAt ? item.score + "/100" : item.answers.length + "/5 saved"].filter(Boolean).join(" · ")}
            </option>)}
          </select>
        </label>
        {!row ? <Setup run={run} resumes={resumes} /> : row.completedAt ? <Report row={row} /> :
          <Session key={id} {...{ row, run, listening, setListening, setDirty }} />}
      </fieldset> : !error && <p>Loading interviews...</p>}
      {(busy || error) && <p role="status" className="sticky bottom-4 rounded-xl bg-slate-900 p-4 text-white">{busy || error}</p>}
    </div>
  </DashboardLayout>;
}
