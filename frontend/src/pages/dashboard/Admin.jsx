import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { logoutUser } from "../../services/authService";
import api from "../../api/api";
import { card, primary, secondary, input, JobInfo } from "../../components/dashboard/JobUI";

const tabs = { overview: "Overview", student: "Students", recruiter: "Recruiters", tpo: "College officers", jobs: "Jobs" };

export function Analytics({ data }) {
  const total = data.applications.reduce((sum, item) => sum + item.count, 0);
  const numbers = {
    Students: data.students, Recruiters: data.recruiters, Listings: data.listings, Applications: total,
    "Blocked accounts": data.blocked, "Verified recruiters": data.verified,
    "Verified company profiles": data.companies, "Hidden listings": data.hidden,
  };
  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Object.entries(numbers).map(([name, value]) => <section className={card} key={name}>
        <p className="text-sm text-slate-600">{name}</p>
        <p className="mt-2 text-3xl font-bold text-violet-800">{value.toLocaleString()}</p>
      </section>)}
    </div>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={card + " space-y-4"}>
        <h2 className="text-xl font-bold">Application status</h2>
        {!total && <p>No applications yet.</p>}
        {data.applications.map(item => <div key={item._id}>
          <p className="flex justify-between text-sm">{item._id}<strong>{item.count}</strong></p>
          <progress className="w-full accent-violet-700" max={total} value={item.count} />
        </div>)}
      </section>
      <section className={card + " space-y-4"}>
        <h2 className="text-xl font-bold">Groq usage</h2>
        <p className="text-sm text-slate-600">Last 30 UTC days · Recorded calls since tracking started</p>
        {!data.usage.length ? <p>No requests recorded.</p> : <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead><tr><th className="text-left">Feature</th><th>Calls</th><th>Failed</th><th>Tokens</th></tr></thead>
            <tbody>{data.usage.map(item => <tr className="border-t border-slate-200" key={item._id}>
              <td className="py-3 pr-3 text-left">{item._id}</td><td>{item.requests}</td><td>{item.failures}</td><td>{item.tokens.toLocaleString()}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
    </div>
  </div>;
}

export function AdminRecord({ row, change }) {
  const profile = row.recruiter;
  if (!row.role) return <section className={card + " space-y-3 break-words"}>
    <JobInfo job={row} />
    <p className="text-sm">{profile?.email} {profile?.blocked && "· Account blocked"}</p>
    <details><summary className="cursor-pointer font-semibold">Review listing</summary>
      <p className="my-3">{row.skills.join(", ")}</p>
      <p className="whitespace-pre-wrap">{row.description}</p>
    </details>
    <button className={secondary} onClick={() => change(row, "hidden")}>{row.hidden ? "Restore listing" : "Hide listing"}</button>
  </section>;
  return <section className={card + " space-y-4 break-words"}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><h2 className="text-lg font-bold">{row.fullName}</h2>
        <p className="text-sm text-slate-600">{row.email} · Joined {new Date(row.createdAt).toLocaleDateString()}</p>
      </div>
      <button className={secondary} onClick={() => change(row, "blocked")}>{row.blocked ? "Unblock account" : "Block account"}</button>
    </div>
    {row.role === "tpo" && <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>{row.college}</strong>
      <button className={secondary} onClick={() => change(row, "isVerified")}>{row.isVerified ? "Revoke approval" : "Approve college officer"}</button>
    </div>}
    {row.role === "recruiter" && <>
      <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
        <p className="font-bold">{profile?.company || "Company details pending"}</p>
        <p>{[profile?.designation, profile?.phone, profile?.industry, profile?.location].filter(Boolean).join(" · ")}</p>
        <p className="whitespace-pre-wrap">{profile?.about}</p>
        {profile?.website && <p>Website · {profile.website}</p>}
        {profile?.linkedin && <p>LinkedIn · {profile.linkedin}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={secondary} onClick={() => change(row, "isVerified")}>
          {row.isVerified ? "Revoke recruiter verification" : "Verify recruiter"}
        </button>
        <button className={secondary} disabled={!row.companyVerified && (!profile?.company || !profile?.website)}
          onClick={() => change(row, "companyVerified")}>
          {row.companyVerified ? "Revoke company verification" : "Verify company"}
        </button>
      </div>
      {!profile?.website && <p className="text-sm text-slate-600">Company verification requires a name and website.</p>}
    </>}
  </section>;
}

function Directory({ tab }) {
  const [query, setQuery] = useState({ q: "", page: 1, filter: "all" });
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endpoint = "/admin/" + (tab === "overview" || tab === "jobs" ? tab : "users");
  const refresh = () => setQuery(previous => ({ ...previous }));
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    const params = endpoint.endsWith("users") ? { role: tab, ...query } : query;
    api.get(endpoint, { params, signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setData(result.data);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Unable to load admin data. Check your session.");
    });
    return () => controller.abort();
  }, [tab, endpoint, query]);

  async function change(row, field) {
    const action = { blocked: row.blocked ? "Unblock" : "Block", hidden: row.hidden ? "Restore" : "Hide",
      isVerified: row.isVerified ? "Revoke verification for" : "Verify account",
      companyVerified: row.companyVerified ? "Revoke company verification for" : "Verify company" }[field];
    if (!window.confirm(action + " " + (field === "companyVerified" ? row.recruiter?.company : row.email || row.title) + "?")) return;
    setBusy(true);
    try {
      const body = field === "hidden" ? { hidden: !row.hidden } : { field, value: !row[field] };
      await api.patch(endpoint + "/" + row._id, { ...body, updatedAt: row.updatedAt });
      refresh();
    } catch (err) { setError(err.response?.data?.message || "Update failed. Please retry."); }
    finally { setBusy(false); }
  }

  function search(event) {
    event.preventDefault();
    setQuery({ ...Object.fromEntries(new FormData(event.currentTarget)), page: 1 });
  }

  return <fieldset disabled={busy} className="min-w-0 space-y-5">
    <div className="flex items-center justify-between">
      <h1 className="text-3xl font-bold">{tabs[tab]}</h1>
      <button className={secondary} onClick={refresh}>Refresh</button>
    </div>
    {tab !== "overview" && <form className="grid gap-2 sm:grid-cols-[2fr_1fr_auto]" onSubmit={search}>
      <input className={input} name="q" maxLength={100} aria-label="Search" placeholder={tab === "jobs" ? "Job title or company" : "Name or email"} />
      <select className={input} name="filter" aria-label="Filter">
        <option value="all">All records</option>
        {tab === "jobs" ? <option value="hidden">Hidden</option> : <option value="blocked">Blocked</option>}
        {["recruiter","tpo"].includes(tab) && <option value="pending">Verification pending</option>}
      </select>
      <button className={primary}>Search</button>
    </form>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!data ? !error && <p>Loading...</p> : tab === "overview" ? <Analytics data={data} /> : <>
      <p className="text-sm text-slate-600">{data.total} results · Page {query.page}</p>
      {data.items.map(row => <AdminRecord key={row._id} row={row} change={change} />)}
      <div className="flex gap-3">
        {query.page > 1 && <button className={secondary} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>}
        {query.page * 15 < data.total && <button className={secondary} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>}
      </div>
    </>}
  </fieldset>;
}

export default function Admin() {
  const { setUser } = useAuth();
  const [tab, setTab] = useState("overview");
  async function logout() {
    try { await logoutUser(); setUser(null); }
    catch { window.alert("Sign out failed. Please retry."); }
  }
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 p-5">
        <span className="mr-auto text-lg font-bold text-violet-800">CampusPilot Admin</span>
        {Object.entries(tabs).map(([key, label]) =>
          <button key={key} className={tab === key ? primary : secondary} onClick={() => setTab(key)}>{label}</button>)}
        <button className={secondary} onClick={logout}>Sign out</button>
      </nav>
    </header>
    <main className="mx-auto max-w-6xl p-5"><Directory tab={tab} key={tab} /></main>
  </div>;
}
