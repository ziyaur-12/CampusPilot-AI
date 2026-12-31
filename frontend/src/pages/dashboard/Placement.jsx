import PlacementStats from "../../components/dashboard/PlacementStats";
import { useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { card, input, primary, secondary } from "../../components/dashboard/JobUI";
import { useAuth } from "../../hooks/useAuth";
import { logoutUser } from "../../services/authService";
import { readRoster, parseRows, headers, report } from "../../services/placementFiles";
import api from "../../api/api";

const stack = card + " space-y-4";
const heading = "text-lg font-bold text-slate-900";
const date = value => new Date(value).toLocaleString();

function useCampus(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion(n => n+1);
  useEffect(() => {
    const c = new AbortController();
    setBusy(true);
    api.get(path, { signal: c.signal }).then(({data}) => {
      if (!c.signal.aborted) { setData(data); setError(""); }
    }).catch(err => {
      if (!c.signal.aborted) { setData(null); setError(err.response?.data?.message || "Cannot load campus data."); }
    }).finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [path, version]);

  async function save(body, form) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const value = typeof body === "function" ? await body() : body;
      if (value) {
        await api.post(path, value);
        setSuccess(value.rows ? value.rows.length + " student records saved." : "Changes saved.");
        form?.reset();
        refresh();
      }
    } catch (err) { setError(err.response?.data?.message || err.message || "Please retry."); }
    finally { setBusy(false); }
  }
  const status = <div className="flex flex-wrap items-center gap-3 text-sm" role="status">
    {!error && !busy && success && <span className="text-teal-800">{success}</span>}
    {error && <span className="text-red-700">{error}</span>}
    <button className={secondary} disabled={busy} onClick={refresh}>{busy ? "Working..." : "Refresh"}</button>
  </div>;
  return { data, busy, save, status };
}

function Notices({ notices }) {
  return <section className={stack}><h2 className={heading}>Announcements</h2>
    {!notices.length && <p>No notices yet.</p>}
    {notices.map(n => <div key={n._id} className="border-t border-slate-100 pt-3">
      <small>{date(n.at)}</small><p className="whitespace-pre-wrap break-words">{n.text}</p>
    </div>)}
  </section>;
}

export function Campus() {
  const { data, busy, save, status } = useCampus("/campus");
  return <DashboardLayout><main className="mx-auto max-w-5xl space-y-5">
    <h1 className="text-3xl font-bold">Campus drives</h1>{status}
    {data?.length === 0 && <p className={card}>Ask your placement officer to add your CampusPilot email to the college roster.</p>}
    {data?.map(o => <fieldset disabled={busy} key={o.id} className="min-w-0 space-y-4">
      <h2 className="break-words rounded-2xl bg-slate-900 p-5 text-xl font-bold text-white">{o.college} {o.branch}</h2>
      {!o.verified ? o.linked ? <p>Waiting for your placement officer to verify your student record.</p> :
        <button className={primary} onClick={() => save({ campus: o.id })}>Request college verification</button> : <>
        <Notices notices={o.notices} />
        {!o.drives.length && <p>No campus drives yet.</p>}
        {o.drives.map(d => {
          const closed = Date.parse(d.deadline) <= Date.now();
          return <section key={d.id} className={stack + " break-words"}>
            <h3 className={heading}>{d.company} &middot; {d.title}</h3>
            <p>{d.branches.join(", ")} &middot; Minimum CGPA {d.min} &middot; Up to {d.max} backlogs</p>
            <p>Deadline {date(d.deadline)}</p>
            {d.placed ? <strong className="text-teal-700">Placed</strong> :
              d.registered ? <strong>Registered</strong> : closed ? <p>Registration closed</p> :
              d.reasons.length ? <p className="text-amber-800">{d.reasons.join(" / ")}</p> :
              <button className={primary} onClick={() => save({ campus: o.id, drive: d.id })}>Register for drive</button>}
          </section>;
        })}
      </>}
    </fieldset>)}
  </main></DashboardLayout>;
}

function submit(save, make) {
  return event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    save(() => make(Object.fromEntries(values), values), form);
  };
}

function Field({ name, label, ...props }) {
  return <label className="block min-w-0 text-sm font-semibold">{label}
    <input name={name} required className={input + " mt-1"} maxLength={120} {...props} />
  </label>;
}

function RosterForms({ save }) {
  return <div className="grid gap-4 lg:grid-cols-2">
    <form className={stack} onSubmit={submit(save, v => ({ type: "import", rows: parseRows([headers, headers.map(h => v[h])]) }))}>
      <h2 className={heading}>Add or update student</h2>
      <Field name="name" label="Full name" /><Field name="email" label="CampusPilot email" type="email" />
      <div className="grid grid-cols-3 gap-2">
        <Field name="branch" label="Branch" maxLength={40} />
        <Field name="cgpa" label="CGPA" type="number" min="0" max="10" step="0.01" />
        <Field name="backlogs" label="Backlogs" type="number" min="0" max="100" />
      </div>
      <button className={primary}>Save student</button>
    </form>
    <div className="space-y-4">
      <form className={stack} onSubmit={submit(save, v => ({ type: "department", ...v }))}>
        <Field name="branch" label="New department code" maxLength={40} />
        <button className={secondary}>Add department</button>
      </form>
      <form className={stack} onSubmit={submit(save, async ({ file }) => {
        const rows = await readRoster(file);
        if (window.confirm("Import " + rows.length + " rows? Matching emails update student records. Changed records require verification again.")) return { type: "import", rows };
      })}>
        <h2 className={heading}>Import CSV or Excel</h2>
        <p className="text-sm">First row: {headers.join(", ")}. Up to 500 rows. New branches are added automatically.</p>
        <a className="block text-violet-700 underline" download="students.csv" href={"data:text/csv;charset=utf-8," + encodeURIComponent(headers.join(",") + "\n")}>Download CSV template</a>
        <input className="block w-full" type="file" required name="file" accept=".csv,.xlsx" aria-label="Student roster" />
        <button className={primary}>Import students</button>
      </form>
    </div>
  </div>;
}

function DriveForm({ save, departments }) {
  return <form className={stack} onSubmit={submit(save, (v, fields) => ({
    ...v, type: "drive", min: +v.min, max: +v.max, branches: fields.getAll("branches"), deadline: new Date(v.deadline).toISOString(),
  }))}>
    <h2 className={heading}>Create campus drive</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field name="company" label="Company" /><Field name="title" label="Job title" />
      <Field name="min" label="Minimum CGPA" type="number" min="0" max="10" step="0.01" />
      <Field name="max" label="Maximum backlogs" type="number" min="0" max="100" />
      <Field name="deadline" label="Registration deadline (local time)" type="datetime-local" />
    </div>
    <p className="font-semibold">Eligible branches</p>
    <div className="flex flex-wrap gap-4">{departments.map(b => <label key={b}>
      <input type="checkbox" name="branches" value={b} /> {b}</label>)}</div>
    {!departments.length && <p>Add a department under Students first.</p>}
    <button disabled={!departments.length} className={primary}>Publish drive</button>
  </form>;
}

export function Directory({ data, save }) {
  const [branch, setBranch] = useState("");
  const [filter, setFilter] = useState("");
  const [drive, setDrive] = useState("");
  const [search, setSearch] = useState("");
  const d = data.drives.find(row => row._id === drive);
  const placed = new Set(data.drives.flatMap(row => row.placed));
  const outcome = s => d ? d.placed.includes(s._id) ? "Placed" : d.registered.includes(s._id) ? "Registered" :
    d.eligible.includes(s._id) ? "Eligible" : "Ineligible" : placed.has(s._id) ? "Placed" : "Not placed";
  const rows = data.roster.filter(s => (!branch || s.branch === branch) &&
    (s.name + " " + s.email).toLowerCase().includes(search.trim().toLowerCase()) &&
    (!filter || (filter === "pending" ? !s.verified : d[filter].includes(s._id))));
  const title = data.college + (d ? " / " + d.company + " - " + d.title : " / Placement report");
  const download = format => save(async () => {
    await report(format, title, [["Student","Email","Branch","CGPA","Backlogs","Verified","Status"],
      ...rows.map(s => [s.name,s.email,s.branch,s.cgpa,s.backlogs,s.verified ? "Yes" : "No",outcome(s)])]);
  });
  return <section className={stack}>
    <p className="text-sm text-slate-600">Confirm student identity against college records before verifying access. Email alone does not prove identity.</p>
    <h2 className={heading}>Student directory &middot; {rows.length} results</h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <input className={input} placeholder="Name or email" aria-label="Search" value={search} onChange={e => setSearch(e.target.value)} />
      <select className={input} aria-label="Branch" value={branch} onChange={e => setBranch(e.target.value)}>
        <option value="">All branches</option>{data.departments.map(b => <option key={b}>{b}</option>)}
      </select>
      <select className={input} aria-label="Drive" value={drive} onChange={e => { setDrive(e.target.value); setFilter(""); }}>
        <option value="">All drives</option>{data.drives.map(r => <option key={r._id} value={r._id}>{r.company} - {r.title} / {date(r.deadline)}</option>)}
      </select>
      <select className={input} aria-label="Status" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All students</option><option value="pending">Unverified</option>
        {d && <><option value="eligible">Eligible</option><option value="registered">Registered</option><option value="placed">Placed</option></>}
      </select>
    </div>
    {d && <p>{d.eligible.length} eligible &middot; {d.registered.length} registered &middot; {d.placed.length} placed</p>}
    <div className="flex flex-wrap gap-2">{["PDF","Excel"].map(f => <button key={f} disabled={!rows.length} className={secondary} onClick={() => download(f)}>Export {f}</button>)}</div>
    <div className="max-h-[32rem] overflow-auto">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-slate-100"><tr>{["Student","Branch","CGPA","Backlogs","Verification","Outcome"].map(h => <th className="p-3" key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(s => <tr key={s._id} className="border-b border-slate-100 [&>td]:p-3">
          <td><strong>{s.name}</strong><br />{s.email}</td><td>{s.branch}</td><td>{s.cgpa}</td><td>{s.backlogs}</td>
          <td>{s.account ? <button className={secondary} onClick={() => save({ type: "verify", member: s._id, verified: !s.verified })}>
            {s.verified ? "Revoke" : "Verify"}</button> : "Awaiting request"}</td>
          <td>{outcome(s)}{d?.registered.includes(s._id) && <button className="block text-violet-700 underline"
            onClick={() => save({ type: "placement", drive, member: s._id, placed: !d.placed.includes(s._id) })}>
            {d.placed.includes(s._id) ? "Undo placement" : "Mark placed"}</button>}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

export function Officer() {
  const { data, busy, save, status } = useCampus("/campus/office");
  const { setUser } = useAuth();
  const [tab, setTab] = useState("Overview");
  return <main className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8">
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-950 to-indigo-900 p-6 text-white">
        <div className="min-w-0"><p className="text-sm font-semibold text-teal-200">CampusPilot AI &middot; Placement office</p>
          <h1 className="mt-1 break-words text-2xl font-bold">{data?.college || "College verification"}</h1></div>
        <button className={secondary} onClick={() => save(async () => { await logoutUser(); setUser(null); })}>Sign out</button>
      </header>
      <div className="sticky top-0 z-10 rounded-xl bg-slate-100 py-2">{status}</div>
      {data && <fieldset disabled={busy} className="min-w-0 space-y-5">
        <nav className="flex flex-wrap gap-2">{["Overview","Students","Drives","Announcements"].map(t =>
          <button className={tab === t ? primary : secondary} key={t} onClick={() => setTab(t)}>{t}</button>)}</nav>
        {tab === "Overview" && <PlacementStats data={data} />}
        {tab === "Students" && <RosterForms save={save} />}
        {tab === "Drives" && <>
          <DriveForm save={save} departments={data.departments} />
          {data.drives.map(d => <article key={d._id} className={stack}>
            <h2 className={heading}>{d.company} &middot; {d.title}</h2>
            <p>{date(d.deadline)} &middot; {d.branches.join(", ")} &middot; CGPA &ge; {d.min} &middot; Backlogs &le; {d.max}</p>
            <p>{d.eligible.length} eligible / {d.registered.length} registered / {d.placed.length} placed</p>
          </article>)}
        </>}
        {tab === "Announcements" ? <>
          <form className={stack} onSubmit={submit(save, v => ({ type: "notice", ...v }))}>
            <label className="block">Message for verified students<textarea className={input} required maxLength={1000} name="text" /></label>
            <button className={primary}>Publish announcement</button>
          </form>
          <Notices notices={data.notices} />
        </> : <Directory data={data} save={save} />}
      </fieldset>}
    </div>
  </main>;
}
