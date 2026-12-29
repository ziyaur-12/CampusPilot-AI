import { Link } from "react-router-dom";
import { Flame, ArrowUpRight } from "lucide-react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5";
const heading = "text-lg font-bold text-slate-900";
const note = "mt-2 text-sm text-slate-600";

export default function Readiness({ data }) {
  const { score, metrics, measured, tasks, roles, weeks, streak, weak, goal } = data;
  return <>
    <section className="grid gap-6 rounded-3xl bg-gradient-to-br from-slate-950 to-indigo-900 p-6 text-white lg:grid-cols-2">
      <div className="flex flex-wrap items-center gap-5">
        <div className="grid size-36 place-items-center rounded-full p-2"
          style={{ background: "conic-gradient(#5eead4 " + (score ?? 0) + "%, #ffffff26 0)" }}>
          <div className="grid size-full place-content-center rounded-full bg-slate-950 text-center">
            <strong className="text-4xl">{score ?? "-"}</strong>
            <span className="text-xs text-slate-300">{measured ? "OUT OF 100" : "PENDING"}</span>
          </div>
        </div>
        <div className="min-w-0 flex-1 basis-44">
          <p className="text-sm font-semibold text-teal-200">{measured} of {metrics.length} areas measured</p>
          <h2 className="my-2 break-words text-2xl font-bold">{goal || "Your preparation"}</h2>
          <p className="flex items-center gap-2"><Flame size={18} className="text-orange-300" />{streak} day practice streak</p>
        </div>
      </div>
      <div className="space-y-3">
        {metrics.map(m => <Link key={m.label} className="block text-sm" to={"/dashboard/" + m.path}>
          <span className="flex justify-between">{m.label}<b>{m.score == null ? "Pending" : m.score + "%"}</b></span>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-teal-300" style={{ width: (m.score ?? 0) + "%" }} />
          </div>
        </Link>)}
      </div>
      <p className="text-sm text-indigo-100 lg:col-span-2">Equal average of the latest available results. Pending areas are excluded. This tracks preparation across roles and does not predict hiring.</p>
    </section>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={card}>
        <h2 className={heading}>Today's priorities</h2>
        <p className={note}>Start with missing results, then work on your lowest scores.</p>
        {tasks.map((t, i) => <Link key={t.path + i} to={"/dashboard/" + t.path}
          className="mt-3 flex items-center gap-3 rounded-xl bg-violet-50 p-3 text-sm font-medium text-violet-900 hover:bg-violet-100">
          <span className="font-bold">0{i + 1}</span><span className="min-w-0 flex-1 break-words">{t.task}</span><ArrowUpRight size={17} />
        </Link>)}
        <h3 className="mt-5 font-semibold">Quiz topics to revisit</h3>
        {weak.length ? weak.map(a => <p key={a.topic} className="mt-2 break-words text-sm">{a.topic} &middot; {a.score}/5</p>) :
          <p className={note}>Topics appear here when the latest attempt scores below 4/5.</p>}
      </section>
      <section className={card}>
        <h2 className={heading}>Weekly practice</h2>
        <p className={note}>Average quiz and interview scores by week ending. Blank weeks have no attempts.</p>
        {weeks.some(w => w.count) ? <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeks}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="end" tickFormatter={s => s.slice(5)} fontSize={11} />
              <YAxis domain={[0,100]} width={32} fontSize={11} />
              <Tooltip filterNull={false} content={({ active, payload }) => {
                const w = payload?.[0]?.payload;
                return active && w ? <p className="rounded-lg bg-slate-900 p-2 text-sm text-white">{w.end} &middot; {w.count} attempts &middot; {w.score ?? "-"} / 100</p> : null;
              }} />
              <Bar dataKey="score" minPointSize={3} fill="#6d28d9" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div> : <p className="my-8 rounded-xl bg-slate-50 p-5">Finish a quiz or mock interview to start your chart.</p>}
        <p className={note}>Streak counts consecutive practice days ending today or yesterday (IST).</p>
      </section>
      <section className={card}>
        <h2 className={heading}>Skill radar</h2>
        {measured === metrics.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%">
          <RadarChart data={metrics} outerRadius="60%">
            <PolarGrid /><PolarAngleAxis dataKey="label" fontSize={12} />
            <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false} />
            <Radar dataKey="score" stroke="#6d28d9" fill="#8b5cf6" fillOpacity={0.35} /><Tooltip />
          </RadarChart>
        </ResponsiveContainer></div> : <p className={note}>Complete all areas to unlock your radar. Still pending: {metrics.filter(m => m.score == null).map(m => m.label).join(", ")}.</p>}
      </section>
      <section className={card}>
        <h2 className={heading}>Interview practice by role</h2>
        <p className={note}>Latest mock score and completed interviews for each role.</p>
        {roles.map(r => <div key={r.role} className="flex justify-between gap-3 border-b border-slate-100 py-3">
          <span className="min-w-0 break-words">{r.role} ({r.count})</span><b>{r.score}%</b>
        </div>)}
        <Link className="mt-4 inline-block font-semibold text-violet-700" to="/dashboard/interviews">Practice a role &rarr;</Link>
      </section>
    </div>
  </>;
}
