import { useState } from "react";
import { useInbox } from "../../context/InboxContext";
import { updateApplicant, jobError } from "../../services/jobService";
import { input, primary, secondary } from "./JobUI";
import { Interview, timeIST } from "./Notifications";

const choices = ["Shortlisted", "Interview", "Selected", "Rejected"];

export function StatusFilter({ value, onChange }) {
  return <label className="flex flex-wrap items-center gap-3 text-sm font-semibold">
    Application status
    <select className={input + " max-w-xs"} value={value} onChange={e => onChange(e.target.value)}>
      <option value="">All statuses</option>
      {["Applied", ...choices].map(status => <option key={status}>{status}</option>)}
    </select>
  </label>;
}

function localTime(at) {
  return at ? new Date(Date.parse(at) + 330 * 60000).toISOString().slice(0, 16) : "";
}

export function StatusEditor({ job, row, reload }) {
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState(row.interview ? "Interview" : "");
  const [mode, setMode] = useState(row.interview?.mode || "Online");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { refresh } = useInbox();
  const scheduled = row.interview && Date.parse(row.interview.at) > Date.now();

  async function submit(event) {
    event.preventDefault();
    const body = { status, revision: row.revision || 0 };
    if (status === "Interview") {
      const fields = new FormData(event.currentTarget);
      body.interview = { mode, at: fields.get("at") + ":00+05:30",
        location: fields.get("location"), instructions: fields.get("instructions") };
    }
    if (!window.confirm("Notify " + row.student?.fullName + " of this update?")) return;
    setBusy(true);
    setError("");
    try {
      await updateApplicant(job, row._id, body);
      refresh();
      reload();
    } catch (err) {
      setError(jobError(err));
    } finally {
      setBusy(false);
    }
  }

  return <div className="w-full space-y-3">
    {row.interview && <Interview slot={row.interview} />}
    {!editing ? <button className={secondary} onClick={() => setEditing(true)}>Update status</button> :
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 p-4">
        <label className="grid gap-1 text-sm font-semibold">New status
          <select className={input} value={status} required onChange={e => setStatus(e.target.value)}>
            <option value="">Choose a status</option>
            {choices.map(value => <option key={value} value={value} disabled={value === row.status && value !== "Interview"}>
              {value === "Interview" ? (row.interview ? "Reschedule interview" : "Schedule interview") : value}
            </option>)}
          </select>
        </label>
        {status === "Interview" && <div className="grid gap-3 text-sm sm:grid-cols-2">
          <label>Interview date and time (IST)
            <input className={input} type="datetime-local" name="at" required defaultValue={localTime(row.interview?.at)} />
          </label>
          <label>Format
            <select className={input} value={mode} onChange={e => setMode(e.target.value)}>
              <option>Online</option><option>In person</option>
            </select>
          </label>
          <label className="sm:col-span-2">{mode === "Online" ? "Meeting link (HTTPS)" : "Venue"}
            <input key={mode} className={input} name="location" type={mode === "Online" ? "url" : "text"}
              maxLength={500} required defaultValue={row.interview?.mode === mode ? row.interview.location : ""} />
          </label>
          <label className="sm:col-span-2">Instructions for the student (optional)
            <textarea className={input} name="instructions" maxLength={1000} defaultValue={row.interview?.instructions} />
          </label>
        </div>}
        {scheduled && status && status !== "Interview" &&
          <p className="text-sm text-amber-800">This change will cancel the upcoming interview.</p>}
        {error && <p role="alert" className="text-red-700">{error} <button type="button" onClick={reload} className="underline">Refresh</button></p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={primary}>{busy ? "Saving..." : "Save and notify"}</button>
          <button disabled={busy} type="button" className={secondary} onClick={() => { setEditing(false); setError(""); setStatus(row.interview ? "Interview" : ""); setMode(row.interview?.mode || "Online"); }}>Cancel</button>
        </div>
      </form>}
  </div>;
}

export function Timeline({ row }) {
  return <div className="space-y-3">
    {row.interview && <Interview slot={row.interview} />}
    <h3 className="font-semibold">Application timeline</h3>
    <ol className="ml-1 space-y-3 border-l-2 border-violet-200 pl-4 text-sm">
      {[{ _id: "initial", label: "Applied", at: row.createdAt }, ...(row.history || [])].map(entry =>
        <li key={entry._id}>
          <div className="flex flex-wrap justify-between gap-1">
            <strong>{entry.label}</strong>
            <time className="text-slate-500" dateTime={entry.at}>{timeIST(entry.at)}</time>
          </div>
          {entry.interview && <p>Interview slot · {timeIST(entry.interview.at)}</p>}
        </li>)}
    </ol>
  </div>;
}
