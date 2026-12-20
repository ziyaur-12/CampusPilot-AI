import { StatusEditor, StatusFilter } from "./ApplicationTracking";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useJobs from "../../hooks/useJobs";
import { closeListing, jobError, resumeUrl, saveListing } from "../../services/jobService";
import { card, input, primary, secondary, JobInfo, JobState, types, modes } from "./JobUI";

export function ListingForm({ job, company, done, cancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    body.skills = [...new Set(body.skills.split(",").map(value => value.trim()).filter(Boolean))];
    setBusy(true);
    try {
      await saveListing(job._id, body);
      done();
    } catch (err) {
      setError(jobError(err));
    } finally {
      setBusy(false);
    }
  }
  function field(name, label, choices) {
    return <label className="grid min-w-0 gap-2 text-sm font-semibold">{label}
      {choices ? <select className={input} name={name} defaultValue={job[name] || ""} required>
        <option value="">Choose an option</option>
        {choices.map(value => <option key={value}>{value}</option>)}
      </select> : <input className={input} name={name} required={name !== "pay"}
        defaultValue={job[name] || ""} maxLength={name === "pay" ? 100 : 150} />}
    </label>;
  }
  return <form className={card + " space-y-5"} onSubmit={submit}>
    <h2 className="text-xl font-bold">{job._id ? "Edit listing" : "Post a job"} · {job.company || company}</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      {field("title", "Job title")}{field("location", "Location or region")}
      {field("jobType", "Employment type", types)}{field("workMode", "Work mode", modes)}
      {field("pay", "Salary or stipend (optional)")}
      <label className="grid min-w-0 gap-2 text-sm font-semibold">Last day to apply (IST, optional)
        <input type="date" name="deadline" className={input} defaultValue={job.deadline?.slice(0, 10) || ""} />
      </label>
    </div>
    <label className="grid gap-2 text-sm font-semibold">Skills (comma separated, up to 30)
      <input name="skills" className={input} defaultValue={job.skills?.join(", ")} />
    </label>
    <label className="grid gap-2 text-sm font-semibold">Description, responsibilities and eligibility
      <textarea name="description" rows={8} required maxLength={10000} className={input} defaultValue={job.description} />
    </label>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex gap-3">
      <button className={primary} disabled={busy}>{busy ? "Saving..." : job._id ? "Save changes" : "Publish job"}</button>
      <button type="button" disabled={busy} className={secondary} onClick={cancel}>Cancel</button>
    </div>
  </form>;
}

function Applicants({ id }) {
  const [status, setStatus] = useState("");
  const request = useJobs("/" + id + "/applicants");
  if (!request.data) return <JobState request={request} />;
  if (!request.data.length) return <p>No applications yet.</p>;
  const rows = request.data.filter(row => !status || status === row.status);
  return <>
    <StatusFilter value={status} onChange={setStatus} />
    {!rows.length && <p>No applicants match this status.</p>}
    <ul className="divide-y divide-slate-200">
    {rows.map(row => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0 break-words">
        <p className="font-semibold">{row.student?.fullName || "Account unavailable"}</p>
        <p className="text-sm">{row.student?.email}</p>
        <p className="text-sm text-slate-500">{row.status} · {new Date(row.createdAt).toLocaleDateString()}</p>
      </div>
      <a className={secondary} href={resumeUrl(id, row._id)}>Download resume</a>
      <StatusEditor job={id} row={row} reload={request.reload} />
    </li>)}
  </ul></>;
}

export default function ManageJobs({ company, overview = false }) {
  const request = useJobs("/manage");
  const [editing, setEditing] = useState(null);
  const [params, setParams] = useSearchParams();
  const expanded = params.get("job");
  const setExpanded = id => setParams(id ? { job: id } : {});
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const rows = request.data;
  if (!rows) return <JobState request={request} />;
  const open = rows.filter(job => !job.closed).length;
  const total = rows.reduce((sum, job) => sum + job.applicants, 0);
  if (overview) return <Link to="/recruiter/jobs" className={card + " grid gap-4 sm:grid-cols-3 hover:border-violet-400"}>
    {Object.entries({ "Open listings": open, "Closed listings": rows.length - open, Applications: total }).map(([label, value]) =>
      <div key={label}><p className="text-sm text-slate-600">{label}</p><p className="text-3xl font-bold">{value}</p></div>)}
    <span className="text-sm font-semibold text-violet-700">Manage jobs →</span>
  </Link>;
  if (editing) return <ListingForm job={editing} company={company} cancel={() => setEditing(null)}
    done={() => { setEditing(null); setExpanded(null); request.reload(); }} />;
  async function close(job) {
    if (!window.confirm("Close " + job.title + "? This stops applications and cannot be undone.")) return;
    setClosing(true);
    setError("");
    try { await closeListing(job._id); request.reload(); }
    catch (err) { setError(jobError(err)); }
    finally { setClosing(false); }
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">Manage jobs</h1>
      {company ? <button className={primary} onClick={() => setEditing({})}>Post a job</button> :
        <Link className={secondary} to="/recruiter/profile">Add company name to post jobs</Link>}
    </div>
    {error && <p role="alert">{error}</p>}
    {!rows.length && <p className={card}>Your published jobs and internships will appear here.</p>}
    {[...rows].sort((a, b) => Number(b._id === expanded) - Number(a._id === expanded)).map(job => <article key={job._id} className={card + " space-y-4"}>
      <JobInfo job={job} />
      <div className="flex flex-wrap gap-2">
        <button className={primary} aria-expanded={expanded === job._id}
          onClick={() => setExpanded(expanded === job._id ? null : job._id)}>Applicants ({job.applicants})</button>
        {!job.closed && <>
          <button className={secondary} onClick={() => setEditing(job)}>Edit</button>
          <button className={secondary} disabled={closing} onClick={() => close(job)}>Close job</button>
        </>}
      </div>
      {expanded === job._id && <Applicants id={job._id} />}
    </article>)}
  </div>;
}
