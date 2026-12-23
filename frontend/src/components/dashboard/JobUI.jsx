export const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
export const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50";
export const secondary = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
export const input = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal text-slate-900 focus:outline-violet-600";
export const modes = ["On-site", "Hybrid", "Remote"];
export const types = ["Internship", "Full-time"];

export function Deadline({ job }) {
  return <span className={job.closed ? "text-red-700" : "text-slate-600"}>
    {job.hidden ? "Hidden by admin" : job.closed ? "Closed" : job.deadline ?
      "Apply by " + new Date(job.deadline).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" }) + " IST" :
      "Open until filled"}
  </span>;
}

export function JobInfo({ job }) {
  return <div className="min-w-0 space-y-2 break-words">
    <p className="text-sm font-semibold text-violet-700">{job.company}</p>
    <h2 className="text-xl font-bold text-slate-900">{job.title}</h2>
    <p className="text-sm text-slate-600">{[job.location, job.workMode, job.jobType, job.pay].filter(Boolean).join(" · ")}</p>
    <p className="text-sm"><Deadline job={job} /></p>
  </div>;
}

export function JobState({ request }) {
  return request.error ? <p role="alert">{request.error} <button onClick={request.reload} className="underline">Retry</button></p>
    : <p role="status">Loading...</p>;
}
