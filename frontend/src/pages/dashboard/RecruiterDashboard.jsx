import { Notifications, Upcoming } from "../../components/dashboard/Notifications";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Building2, LogOut, Pencil } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { getRecruiter } from "../../services/recruiterService";
import { logoutUser } from "../../services/authService";
import ManageJobs from "../../components/dashboard/ManageJobs";
import RecruiterForm from "../../components/dashboard/RecruiterForm";

const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-6";
const tab = ({ isActive }) => "rounded-lg px-3 py-2 text-sm font-semibold " +
  (isActive ? "bg-violet-100 text-violet-800" : "text-slate-600 hover:bg-slate-100");

export function Overview({ data }) {
  const { profile: p, savedAt, missing, percent, email } = data;
  return <div className="space-y-6 break-words">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Hiring overview</h1>
        <p className="mt-1 text-sm text-slate-600">{savedAt ?
          "Profile saved " + new Date(savedAt).toLocaleString() : "Set up your company and hiring preferences."}</p>
      </div>
      <Link className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-3 font-semibold text-white" to="/recruiter/profile">
        <Pencil size={16} />{savedAt ? "Edit profile" : "Set up profile"}
      </Link>
    </div>
    <ManageJobs overview />
    <Upcoming />
    <section className="rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
      <div className="flex flex-wrap items-center gap-5">
        {p.logo ? <img className="size-20 rounded-xl" alt="Company logo" src={p.logo} /> :
          <Building2 className="size-16 rounded-xl bg-slate-800 p-4 text-violet-300" />}
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="text-2xl font-bold">{p.company || "Add your company"}</h2>
          <p className="mt-1 text-slate-300">{[p.industry, p.location, p.size && p.size + " employees"].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="w-full sm:w-52">
          <p className="mb-2 text-sm font-semibold">Profile {percent}% complete</p>
          <div className="h-2 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full bg-violet-400" style={{ width: percent + "%" }} />
          </div>
        </div>
      </div>
      {missing.length > 0 && <p className="mt-5 border-t border-slate-700 pt-4 text-sm text-slate-300">Still to add: {missing.join(", ")}</p>}
    </section>
    <div className="grid gap-5 lg:grid-cols-3">
      <section className={card + " lg:col-span-2"}>
        <h2 className="text-xl font-bold">Hiring preferences</h2>
        <dl className="my-5 grid grid-cols-2 gap-4">
          <div><dt className="text-sm text-slate-500">Hiring type</dt><dd className="mt-1 text-lg font-semibold">{p.hiringType || "Not set"}</dd></div>
          <div><dt className="text-sm text-slate-500">Work mode</dt><dd className="mt-1 text-lg font-semibold">{p.workMode || "Not set"}</dd></div>
        </dl>
        <h3 className="text-sm text-slate-500">Target roles</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {p.roles?.length ? p.roles.map(role => <span key={role} className="max-w-full rounded-lg bg-violet-50 px-3 py-1 text-sm font-semibold text-violet-800">{role}</span>) :
            <p>No roles added yet.</p>}
        </div>
        <p className="mt-4 text-sm font-semibold">Recruiter · {data.verified ? "Verified" : "Unverified"} / Company · {data.companyVerified ? "Verified" : "Unverified"}</p>
        <p className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-500">These roles are private preferences. Publish a listing in Jobs to start accepting applications.</p>
      </section>
      <section className={card}>
        <h2 className="text-xl font-bold">Recruiter</h2>
        <p className="mt-5 font-semibold">{p.fullName}</p>
        <p className="text-sm text-slate-600">{p.designation}</p>
        <p className="mt-4 break-all text-sm">{email}</p>
        <p className="text-sm">{p.phone}</p>
        {p.linkedin && <a href={p.linkedin} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center font-semibold text-violet-700">LinkedIn <ArrowUpRight size={16} /></a>}
      </section>
    </div>
    <section className={card}>
      <h2 className="text-xl font-bold">About the company</h2>
      <p className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-600">{p.about || "Add a description of your team and what you build."}</p>
      {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block break-all font-semibold text-violet-700">{p.website}</a>}
    </section>
  </div>;
}

export default function RecruiterDashboard({ editing = false, managing = false }) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    getRecruiter(controller.signal).then(response => {
      if (!controller.signal.aborted) setData(response.data);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Unable to load your recruiter profile.");
    });
    return () => controller.abort();
  }, [retry]);

  async function signOut() {
    try {
      await logoutUser();
      setUser(null);
      navigate("/login", { replace: true });
    } catch {
      setError("Sign out failed. Please try again.");
    }
  }

  function saved(next) {
    setData(next);
    setUser(prev => ({ ...prev, fullName: next.profile.fullName }));
    navigate("/recruiter", { replace: true });
  }

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4 sm:px-8">
        <Link to="/recruiter" className="mr-auto text-xl font-bold tracking-tight text-violet-700">CampusPilot AI</Link>
        <div className="order-last flex flex-wrap w-full gap-2 sm:order-none sm:w-auto">
          <NavLink to="/recruiter" end className={tab}>Overview</NavLink>
          <NavLink to="/recruiter/assessments" className={tab}>Assessments</NavLink>
          <NavLink to="/recruiter/simulations" className={tab}>Assignments</NavLink>
          <NavLink to="/recruiter/jobs" className={tab}>Jobs</NavLink>
          <NavLink to="/recruiter/profile" className={tab}>Recruiter profile</NavLink>
        </div>
        <Notifications />
        <button onClick={signOut} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><LogOut size={16} /> Sign out</button>
      </nav>
    </header>
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      {error && <p role="alert" className="mb-4 text-red-700">{error} {!data && <button className="underline" onClick={() => setRetry(n => n + 1)}>Retry</button>}</p>}
      {!data ? !error && <p role="status">Loading recruiter profile...</p> :
        managing ? <ManageJobs key={location.state?.fromInbox ? location.key : "manage"} company={data.profile.company} /> :
        editing ? <RecruiterForm data={data} onSaved={saved} /> : <Overview data={data} />}
    </main>
  </div>;
}
