import { Upcoming } from "../../components/dashboard/Notifications";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatCard from "../../components/dashboard/StatCard";
import ResumeUploadCard from "../../components/dashboard/ResumeUploadCard";
import JobDescriptionCard from "../../components/dashboard/JobDescriptionCard";
import { loadDashboard } from "../../services/studentService";

const Readiness = lazy(() => import("../../components/dashboard/Readiness"));

export default function DashboardHome({ detailed = false }) {
  const [resume, setResume] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion(v => v + 1);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    loadDashboard(controller.signal)
      .then(({ data }) => setStats(data))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [version, detailed]);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">{detailed ? "Placement readiness" : "Placement overview"}</h1>
        {error ? <p role="alert">Could not load activity. <button className="underline" onClick={refresh}>Retry</button></p>
          : !stats ? <p role="status">Loading overview...</p> : detailed ? (
            stats.readiness ? <Suspense fallback={<p>Loading charts...</p>}><Readiness data={stats.readiness} /></Suspense>
              : <p>Restart the backend to load readiness data.</p>
          ) : <>
            {stats.readiness && <Link to="/dashboard/readiness" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-5 text-violet-900">
              <div><h2 className="text-lg font-bold">Placement readiness &rarr;</h2>
                <p className="text-sm">{stats.readiness.measured} of {stats.readiness.metrics.length} areas measured &middot; View progress and next steps</p></div>
              <strong className="text-2xl">{stats.readiness.score == null ? "Pending" : stats.readiness.score + "/100"}</strong>
            </Link>}
            <section className="rounded-2xl bg-slate-900 p-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">Profile {stats.progress.percent}% complete</h2>
                <Link to="/dashboard/profile" className="rounded-lg bg-white px-4 py-2 font-semibold text-violet-800">Edit profile</Link>
              </div>
              <div className="my-4 h-2 overflow-hidden rounded-full bg-slate-700">
                <div className="h-full bg-violet-400" style={{ width: stats.progress.percent + "%" }} />
              </div>
              <p className="text-sm text-slate-200">{stats.progress.missing.length ?
                "Still to add: " + stats.progress.missing.join(", ") : "All profile sections are complete."}</p>
            </section>
            <div className="grid gap-4 md:grid-cols-3">
              <StatCard title="Resumes uploaded" value={stats.count} color="text-blue-700" />
              <StatCard title="Latest ATS score" value={stats.ats == null ? "—" : stats.ats + "%"} color="text-violet-700" />
              <StatCard title="Latest job match" value={stats.match == null ? "—" : stats.match + "%"} color="text-teal-700" />
            </div>
            <Link to="/dashboard/learning" className="block rounded-2xl border border-violet-200 bg-violet-50 p-5">
              <h2 className="text-lg font-bold text-violet-900">AI Learning →</h2>
              <p className="mt-1 break-words text-sm text-slate-700">{stats.learning?.goal ?
                stats.learning.goal + " · " + stats.learning.done + " of " + stats.learning.total + " weeks complete" :
                "Build a study plan, ask your mentor or take a practice quiz."}</p>
              {stats.learning?.score != null && <p className="text-sm">Practice score · {stats.learning.score}/5</p>}
            </Link>
            <Upcoming />
            <section className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="mb-3 text-xl font-bold">Recent activity</h2>
              <ul className="divide-y divide-slate-100">
                {stats.activity.map(({ label, at }, i) => (
                  <li key={i} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    {label}<time dateTime={at} className="text-slate-500">{new Date(at).toLocaleString()}</time>
                  </li>
                ))}
              </ul>
            </section>
          </>}
        {!detailed && <div className="grid gap-6 xl:grid-cols-2">
          <ResumeUploadCard onResumeUploaded={value => { setResume(value); refresh(); }} onRefresh={refresh} />
          <JobDescriptionCard key={resume?._id} uploadedResume={resume} onRefresh={refresh} />
        </div>}
      </div>
    </DashboardLayout>
  );
}
