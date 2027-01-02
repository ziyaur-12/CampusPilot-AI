import { useEffect, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, Building2, CalendarDays, ChevronDown, TrendingUp } from "lucide-react";
import sessions from "../../assets/aryaPlacements.json";

const pageSize = 8;
const options = ["Both sessions", ...sessions.map(item => item.session)];
const colors = [
  "bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-800", "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-800", "bg-indigo-100 text-indigo-700",
  "bg-sky-100 text-sky-800", "bg-fuchsia-100 text-fuchsia-800",
];

export function companySummary(filter) {
  const best = new Map();
  let visits = 0;
  // The snapshot is newest session first. Keep the newer source for an equal package.
  for (const { session, source, drives } of sessions) {
    if (filter !== options[0] && filter !== session) continue;
    visits += drives.length;
    for (const drive of drives) {
      const key = drive.company.trim().toLowerCase();
      const previous = best.get(key);
      if (!previous || drive.lpa > previous.lpa) best.set(key, { ...drive, session, source });
    }
  }
  const companies = [...best.values()].sort((a,b) => b.lpa - a.lpa || a.company.localeCompare(b.company));
  return { visits, companies };
}

function CompanyCard({ drive, color }) {
  const { company, session, lpa, source, date } = drive;
  const initials = company.split(/\s+/).slice(0,2).map(word => word[0]).join("").toUpperCase();
  return <li className="min-w-0">
    <a href={source} target="_blank" rel="noreferrer"
      aria-label={company + ", ₹" + lpa + " LPA, " + date + ". Open Arya College records for " + session + " in a new tab"}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 motion-safe:hover:-translate-y-1">
      <div className="flex items-center gap-3">
        <span className={"grid size-11 shrink-0 place-items-center rounded-xl font-bold " + color} aria-hidden="true">{initials}</span>
        <h3 className="min-w-0 flex-1 text-base leading-tight font-bold break-words text-slate-900 group-hover:text-indigo-700">{company}</h3>
        <ArrowUpRight aria-hidden="true" size={17} className="shrink-0 text-slate-400 group-hover:text-indigo-700"/>
      </div>
      <div className="mt-auto pt-5">
        <p className="text-2xl font-bold tracking-tight text-slate-900">₹{lpa} <span className="text-sm font-semibold text-slate-600">LPA</span></p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-slate-600"><CalendarDays aria-hidden="true" size={14}/>{date}</span>
          <span className="rounded-md bg-indigo-50 px-2 py-1 text-indigo-700">{session}</span>
        </div>
      </div>
    </a>
  </li>;
}

export default function TrustedCompanies() {
  const [filter, setFilter] = useState(options[0]);
  const [limit, setLimit] = useState(pageSize);
  const { companies, visits } = companySummary(filter);
  const stats = [
    [Building2, companies.length, "Distinct company names"],
    [BriefcaseBusiness, visits, "Drive listings"],
    [TrendingUp, companies.filter(d => d.lpa >= 10).length, "Companies at ₹10 LPA or more"],
  ];

  useEffect(() => {
    if (window.location.hash === "#companies") document.getElementById("companies")?.scrollIntoView();
  }, []);

  return <section id="companies" aria-labelledby="companies-title"
    className="scroll-mt-20 border-b border-slate-200 bg-gradient-to-b from-indigo-50/80 to-white py-12 sm:py-16">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-indigo-700 uppercase">Arya College · Jaipur</p>
          <h2 id="companies-title" className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Top companies by listed package
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Each company appears once with its highest listed package. Select a card to check the college record.
          </p>
        </div>
        <div role="group" aria-label="Company listing session" className="flex rounded-xl border border-indigo-100 bg-white p-1 shadow-sm">
          {options.map(value => <button type="button" key={value} aria-pressed={filter === value}
            onClick={() => { setFilter(value); setLimit(pageSize); }}
            className={"rounded-lg px-2 py-2.5 text-xs font-semibold transition sm:px-4 sm:text-sm " +
              (filter === value ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-indigo-50")}>
            {value}
          </button>)}
        </div>
      </div>
      <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {companies.slice(0,limit).map((drive,i) => <CompanyCard key={drive.company} drive={drive} color={colors[i%colors.length]} />)}
      </ol>
      <div className="my-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p role="status" className="text-slate-600">Showing {Math.min(limit,companies.length)} of {companies.length} companies · Listed packages may differ from final offers.</p>
        {limit < companies.length && <button type="button" onClick={() => setLimit(n => n+pageSize)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-4 py-2 font-semibold text-indigo-700 hover:bg-indigo-50">
          Show more companies <ChevronDown size={16} aria-hidden="true"/>
        </button>}
      </div>
      <dl className="grid divide-y divide-white/20 rounded-3xl bg-gradient-to-r from-blue-700 to-violet-700 px-6 py-3 text-white md:grid-cols-3 md:divide-x md:divide-y-0 md:px-0 md:py-7">
        {stats.map(([Icon,value,label]) => <div key={label} className="flex items-center justify-between gap-3 py-3 md:flex-col-reverse md:justify-end md:px-4 md:py-0 md:text-center">
          <dt className="flex items-center gap-2 text-sm font-medium text-indigo-50"><Icon size={17} aria-hidden="true"/>{label}</dt>
          <dd className="text-3xl font-bold tabular-nums md:text-4xl">{value}</dd>
        </div>)}
      </dl>
    </div>
  </section>;
}
