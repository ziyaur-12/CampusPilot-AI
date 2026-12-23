import { StatusFilter, Timeline } from "../../components/dashboard/ApplicationTracking";
import { useRef, useState } from "react";
import { Link, NavLink, useLocation, useParams, useSearchParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { card, input, primary, secondary, JobInfo, JobState, modes, types } from "../../components/dashboard/JobUI";
import useJobs from "../../hooks/useJobs";
import { apply, bookmark, jobError } from "../../services/jobService";
import { uploadResume } from "../../services/resumeService";

function Bookmark({ job, refresh }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    setBusy(true);
    try { await bookmark(job); refresh(); }
    catch (err) { setError(jobError(err)); }
    finally { setBusy(false); }
  }
  if (!job.saved && job.closed) return null;
  return <>
    <button className={secondary} disabled={busy} onClick={toggle}>{job.saved ? "Unsave" : "Save job"}</button>
    {error && <p role="alert">{error}</p>}
  </>;
}

export function Browse({ saved }) {
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams(params);
  query.set("saved", String(saved));
  const page = Number(params.get("page") || 1);
  const request = useJobs("?" + query);
  const { jobs, total } = request.data || {};
  function search(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (value.trim()) next.set(key, value.trim());
    }
    setParams(next);
  }
  function jump(number) {
    const next = new URLSearchParams(params);
    next.set("page", String(number));
    setParams(next);
  }
  return <>
    <form key={params.toString()} onSubmit={search} className={card + " grid gap-3 sm:grid-cols-2 xl:grid-cols-4"}>
      <input name="q" aria-label="Search jobs" maxLength={100} className={input} placeholder="Title, company or skill" defaultValue={params.get("q") || ""} />
      <input name="location" aria-label="Location" maxLength={100} className={input} placeholder="Location" defaultValue={params.get("location") || ""} />
      <select name="jobType" aria-label="Employment type" className={input} defaultValue={params.get("jobType") || ""}>
        <option value="">All job types</option>{types.map(value => <option key={value}>{value}</option>)}
      </select>
      <select name="workMode" aria-label="Work mode" className={input} defaultValue={params.get("workMode") || ""}>
        <option value="">All work modes</option>{modes.map(value => <option key={value}>{value}</option>)}
      </select>
      <div className="flex gap-2">
        <button className={primary}>Search</button>
        <button type="reset" className={secondary} onClick={() => setParams({})}>Clear</button>
      </div>
    </form>
    {!jobs ? <JobState request={request} /> : <>
      <p className="text-sm font-semibold text-slate-600">{total} {saved ? "saved" : "open"} {total === 1 ? "listing" : "listings"}</p>
      {!jobs.length && <p className={card}>{saved && !params.size ? "Save jobs from the job board to review them here." : "No matching listings on this page."}</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {jobs.map(job => <article key={job._id} className={card + " flex flex-col gap-4"}>
          <JobInfo job={job} />
          <p className="line-clamp-2 break-words text-sm text-slate-600">{job.description}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            <Link className={primary} to={"/dashboard/jobs/" + job._id}>View details</Link>
            <Bookmark job={job} refresh={request.reload} />
            {job.applied && <span className="text-sm font-semibold text-teal-700">Applied</span>}
          </div>
        </article>)}
      </div>
      <div className="flex gap-3">
        {page > 1 && <button className={secondary} onClick={() => jump(page - 1)}>Previous</button>}
        {page * 12 < total && <button className={secondary} onClick={() => jump(page + 1)}>Next</button>}
      </div>
    </>}
  </>;
}

export function ApplyForm({ job, done }) {
  const request = useJobs("/resumes");
  const [selected, setSelected] = useState("");
  const fileInput = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (!selected && !file) return setError("Select a resume or upload a PDF.");
    setError("");
    setBusy(true);
    try {
      let resumeId = selected;
      if (file) {
        if (file.type !== "application/pdf" || file.size > 5 * 1024 ** 2) {
          setError("Choose a PDF up to 5 MB.");
          return;
        }
        const form = new FormData();
        form.append("resume", file);
        const { data } = await uploadResume(form);
        resumeId = data.resume._id;
        setSelected(resumeId);
        if (fileInput.current) fileInput.current.value = "";
        setFile(null);
        request.reload();
      }
      await apply(job._id, resumeId);
      done();
    } catch (err) { setError(jobError(err)); }
    finally { setBusy(false); }
  }
  return <form className={card + " space-y-4"} onSubmit={submit}>
    <h2 className="text-xl font-bold">Apply for this job</h2>
    {request.data ? <label className="grid gap-2 text-sm font-semibold">Previously uploaded resume
      <select disabled={busy || !!file} className={input} value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">Choose a resume</option>
        {request.data.map(row => <option key={row._id} value={row._id}>
          {row.originalName || row.fileName} · {new Date(row.createdAt).toLocaleString()}
        </option>)}
      </select>
    </label> : <JobState request={request} />}
    <label className="grid gap-2 text-sm font-semibold">Or upload a new PDF (up to 5 MB)
      <input ref={fileInput} type="file" accept=".pdf,application/pdf" disabled={busy}
        className="w-full font-normal file:mr-3 file:rounded-lg file:bg-violet-50 file:px-3 file:py-2 file:text-violet-800"
        onChange={e => setFile(e.target.files[0] || null)} />
    </label>
    {file && <p className="break-all">{file.name} <button type="button" disabled={busy} className="underline" onClick={() => { fileInput.current.value = ""; setFile(null); }}>Remove</button></p>}
    <p className="text-sm text-slate-600">Submitting shares your name, email and selected resume with {job.company}. You can apply once per listing.</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <button disabled={busy} className={primary}>{busy ? "Submitting..." : "Submit application"}</button>
  </form>;
}

function Detail({ id }) {
  const request = useJobs("/" + id);
  const job = request.data;
  const [saved, setSaved] = useState(null);
  if (!job) return <JobState request={request} />;
  return <>
    <article className={card + " space-y-5 break-words"}>
      <JobInfo job={job} />
      <Bookmark job={{ ...job, saved: saved ?? job.saved }} refresh={() => setSaved(!(saved ?? job.saved))} />
      <div className="flex flex-wrap gap-2">{job.skills.map(skill =>
        <span key={skill} className="max-w-full rounded-lg bg-violet-50 px-3 py-1 text-sm text-violet-800">{skill}</span>)}</div>
      <h3 className="font-bold">About the role</h3>
      <p className="whitespace-pre-wrap leading-relaxed text-slate-700">{job.description}</p>
    </article>
    {job.applied ? <p role="status" className={card}>Application submitted. <Link className="underline" to="/dashboard/applications">My applications</Link></p>
      : !job.closed && <ApplyForm job={job} done={request.reload} />}
  </>;
}

function Applications() {
  const [params, setParams] = useSearchParams();
  const focus = params.get("application");
  const status = params.get("status") || "";
  const request = useJobs("/applications");
  if (!request.data) return <JobState request={request} />;
  if (!request.data.length) return <p className={card}>Your applications will appear here after you apply.</p>;
  const rows = request.data.filter(row => focus ? row._id === focus : !status || row.status === status);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      {focus ? <button className={secondary} onClick={() => setParams({})}>All applications</button> :
        <StatusFilter value={status} onChange={next => setParams(next ? { status: next } : {})} />}
      <button className={secondary} onClick={request.reload}>Refresh</button>
    </div>
    {!rows.length && <p>No matching applications.</p>}
    {rows.map(row => <article key={row._id} className={card + " space-y-4"}>
      {row.job ? <JobInfo job={row.job} /> : <p>Listing unavailable</p>}
      <p className="font-semibold text-teal-700">Current status · {row.status}</p>
      <p className="break-all text-sm">Resume · {row.resume?.originalName || row.resume?.fileName || "Unavailable"}</p>
      <Timeline row={row} />
      {row.job && <Link className={secondary} to={"/dashboard/jobs/" + row.job._id}>View details</Link>}
    </article>)}
  </>;
}

export default function Jobs({ view }) {
  const { id } = useParams();
  const location = useLocation();
  return <DashboardLayout>
    <div className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-3xl font-bold">{id ? "Job details" : view === "applications" ? "My applications" : view === "saved" ? "Saved jobs" : "Jobs and internships"}</h1>
      <nav className="flex flex-wrap gap-2">
        {[["jobs", "Browse"], ["saved", "Saved jobs"], ["applications", "My applications"]].map(([path, label]) =>
          <NavLink key={path} className={({ isActive }) => isActive ? primary : secondary} to={"/dashboard/" + path}>{label}</NavLink>)}
      </nav>
      {id ? <Detail key={id} id={id} /> : view === "applications" ? <Applications key={location.state?.fromInbox ? location.key : "list"} /> : <Browse saved={view === "saved"} />}
    </div>
  </DashboardLayout>;
}
