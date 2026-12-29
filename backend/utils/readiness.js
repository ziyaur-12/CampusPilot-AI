const day = date => Math.floor((new Date(date).getTime() + 330 * 60000) / 86400000);
const mean = values => values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;

export function readiness({ learning, coding, mocks = [], goal, ats, match }, now = new Date()) {
  const attempts = learning?.attempts || [];
  const plan = learning?.plans?.at(-1);
  const quiz = attempts.at(-1) || learning?.quiz;
  const latest = mocks[0];
  const metrics = [
    { label: "Quiz", score: quiz?.score == null ? null : quiz.score * 20,
      path: "learning?tab=quiz", task: quiz?.topic ? "Practice " + quiz.topic : "Take a five-question quiz" },
    { label: "Interview", score: latest?.score ?? null, path: "interviews",
      task: latest?.weaknesses?.[0] ? "Practice: " + latest.weaknesses[0] : "Complete a mock interview" },
    { label: "Resume", score: ats ?? null, path: "resume", task: ats == null ? "Analyze your resume" : "Review your resume feedback" },
    { label: "Coding", score: coding?.score ?? null, path: "coding", task: "Try the daily coding challenge" },
    { label: "Job fit", score: match ?? null, path: "resume", task: "Compare your resume with a target job" },
  ];
  const scored = metrics.filter(m => m.score != null);
  const tasks = [...metrics].sort((a, b) => (a.score ?? -1) - (b.score ?? -1)).slice(0, 2);
  const next = plan?.tasks?.find(t => !t.done);
  if (next) tasks.push({ task: next.topic + " - " + next.exercise, path: "learning" });

  const today = day(now);
  const events = [
    ...attempts.map(a => ({ day: day(a.at), score: a.score * 20 })),
    ...mocks.map(m => ({ day: day(m.completedAt), score: m.score })),
  ].filter(e => e.day <= today);
  const days = new Set(events.map(e => e.day));
  let streak = 0;
  const start = days.has(today) ? today : today - 1;
  while (days.has(start - streak)) streak++;
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const end = today - (5 - i) * 7;
    const rows = events.filter(e => e.day > end - 7 && e.day <= end);
    return { end: new Date(end * 86400000).toISOString().slice(0, 10), count: rows.length,
      score: mean(rows.map(e => e.score)) };
  });
  const roles = new Map();
  for (const m of mocks) {
    const key = m.role.trim().toLowerCase();
    if (!roles.has(key)) roles.set(key, { role: m.role, score: m.score, count: 0 });
    roles.get(key).count++;
  }
  const topics = new Map();
  for (const a of attempts) topics.set(a.topic.toLowerCase(), a);
  return { metrics, tasks, weeks, streak, roles: [...roles.values()], goal: goal || plan?.goal,
    weak: [...topics.values()].filter(a => a.score < 4).sort((a,b) => a.score - b.score).slice(0, 3),
    score: mean(scored.map(m => m.score)), measured: scored.length };
}
