import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight, BriefcaseBusiness, Building2, CalendarDays, ChevronDown,
  GraduationCap, Landmark, Search, Trophy, X,
} from "lucide-react";
import sessions from "../../assets/aryaPlacements.json";
import skyline from "../../assets/jaipur.svg";

const bands = [
  ["Below ₹4 LPA", 0, 4, "#7855ec"],
  ["₹4 to <5 LPA", 4, 5, "#4085fa"],
  ["₹5 to <8 LPA", 5, 8, "#0ebda0"],
  ["₹8 to <12 LPA", 8, 12, "#ffa632"],
  ["₹12 LPA and above", 12, Infinity, "#f46288"],
];
const branches = ["CSE", "IT", "AI&DS", "ECE", "EE", "ME", "MBA"];
const card = "min-w-0 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-7";
const heading = "text-xl font-bold tracking-tight text-slate-900";

function Filter({ icon: Icon, label, value, options, onChange }) {
  return <label className="relative flex min-w-0 items-center gap-2 rounded-xl border border-white/35 bg-white/15 transition hover:bg-white/25 focus-within:ring-2 focus-within:ring-white">
    <Icon className="pointer-events-none absolute left-3 hidden min-[360px]:block" size={17} aria-hidden="true"/>
    <select aria-label={label} value={value} onChange={e => onChange(e.target.value)}
      className="w-full cursor-pointer appearance-none rounded-xl bg-transparent py-3 pr-8 pl-3 text-sm min-[360px]:pl-9 font-semibold text-white outline-none sm:pr-10 sm:pl-10">
      {options.map(option => <option className="bg-white text-slate-900" key={option}>{option}</option>)}
    </select>
    <ChevronDown size={16} className="pointer-events-none absolute right-2.5" aria-hidden="true"/>
  </label>;
}

function PackageChart({ drives }) {
  const counts = bands.map(([, min, max]) => drives.filter(d => d.lpa >= min && d.lpa < max).length);
  let offset = 0;
  return <div className={card + " flex flex-col"}>
    <h3 className={heading}>Package distribution</h3>
    <div className="mt-5 flex flex-1 flex-col items-center justify-evenly gap-5 sm:flex-row lg:gap-3">
      <div className="relative w-44 shrink-0 xl:w-52">
        <svg viewBox="0 0 120 120" className="-rotate-90" aria-hidden="true">
          {counts.map((count,i) => {
            if (!count) return null;
            const start = offset;
            const percent = count / drives.length * 100;
            offset += percent;
            const gap = percent === 100 ? 0 : 0.65;
            return <circle key={i} cx="60" cy="60" r="50" pathLength="100" strokeWidth="17" fill="none"
              stroke={bands[i][3]} strokeDasharray={percent-gap + " " + (100-percent+gap)} strokeDashoffset={-start}/>;
          })}
        </svg>
        <p className="absolute inset-0 grid content-center text-center text-sm text-slate-500">
          <strong className="text-4xl tracking-tight text-slate-900">{drives.length}</strong>Drive listings
        </p>
      </div>
      <ul className="w-full space-y-3 text-sm sm:max-w-60">
        {bands.map(([label,,,color],i) => <li className="flex items-center gap-2.5" key={label}>
          <span className="size-3 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-slate-600">{label}</span>
          <strong className="ml-auto tabular-nums">{counts[i]}</strong>
        </li>)}
      </ul>
    </div>
  </div>;
}

function DriveList({ drives, detailed = false }) {
  const tones = ["bg-blue-100 text-blue-700", "bg-rose-100 text-rose-700", "bg-violet-100 text-violet-700",
    "bg-teal-100 text-teal-700", "bg-amber-100 text-amber-800"];
  return <ul className="divide-y divide-slate-100">
    {drives.map(({ company, date, lpa, branches }, i) =>
      <li key={company + date} className="flex items-center gap-3 py-2.5 last:pb-0">
        <span aria-hidden="true" className={"grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold " + tones[i%tones.length]}>
          {company[0]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold break-words text-slate-800 sm:text-base">{company}</p>
          {detailed && <p className="mt-1 text-xs leading-5 text-slate-600">{date} · {branches.join(", ")}</p>}
        </div>
        <span className="shrink-0 text-sm font-bold text-emerald-700 sm:text-base">₹{lpa} LPA</span>
      </li>)}
  </ul>;
}

function BrowseDrives({ drives, session, branch }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = drives.filter(({ company }) => company.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current.showModal(); }}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-semibold whitespace-nowrap text-violet-700 hover:bg-violet-50">
      View all <ArrowUpRight size={16} aria-hidden="true"/>
    </button>
    <dialog ref={dialog} onClose={() => { setOpen(false); setQuery(""); }} aria-labelledby="drive-title"
      className="fixed inset-0 m-auto max-h-[85dvh] w-[min(92vw,40rem)] overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm">
      <div className="flex max-h-[85dvh] flex-col p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div><h3 className={heading} id="drive-title">Placement drives</h3>
            <p className="text-sm text-slate-600">{session} · {branch} · Highest package first</p>
          </div>
          <button type="button" aria-label="Close drive list" onClick={() => dialog.current.close()}
            className="rounded-full bg-slate-100 p-2 hover:bg-slate-200"><X size={18}/></button>
        </div>
        <label className="mt-5 flex items-center gap-3 rounded-xl border border-slate-300 px-3 focus-within:ring-2 focus-within:ring-violet-600">
          <Search size={18} className="text-slate-500"/>
          <input type="search" aria-label="Search companies" placeholder="Search companies" value={query}
            onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1 py-3 outline-none"/>
        </label>
        <p role="status" className="mt-3 mb-2 text-sm text-slate-600">{matches.length ?
          matches.length + " of " + drives.length + " listings" : "No companies found. Try another name."}</p>
        <div className="overflow-y-auto overscroll-contain pr-2">
          {open && <DriveList drives={matches} detailed />}
        </div>
      </div>
    </dialog>
  </>;
}

export default function CollegePlacements() {
  useEffect(() => {
    if (window.location.hash === "#placements") document.getElementById("placements")?.scrollIntoView();
  }, []);

  const [session, setSession] = useState(sessions[0].session);
  const [branch, setBranch] = useState("All branches");
  const data = sessions.find(item => item.session === session);
  const drives = data.drives.filter(d => branch === "All branches" || d.branches.includes(branch))
    .sort((a,b) => b.lpa-a.lpa);
  const metrics = [
    [Building2, "Companies", new Set(drives.map(d => d.company)).size, "bg-indigo-100 text-indigo-600"],
    [Trophy, "Highest listed package", drives.length ? "₹" + drives[0].lpa + " LPA" : "—", "bg-amber-100 text-amber-700"],
    [BriefcaseBusiness, "Drives at ₹5 LPA or more", drives.filter(d => d.lpa >= 5).length, "bg-teal-100 text-teal-700"],
  ];
  return <section id="placements" aria-labelledby="placement-title"
    className="scroll-mt-20 bg-gradient-to-b from-white to-indigo-50/80 py-12 text-slate-900 sm:py-16">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_42px_-20px_#5142a94d] ring-1 ring-indigo-100">
        <div className="relative isolate overflow-hidden bg-gradient-to-r from-[#201757] via-[#492ab3] to-[#7452f9] text-white">
          <img src={skyline} alt="" className="absolute right-0 bottom-0 -z-10 h-auto w-full max-w-[700px] sm:h-full sm:w-[49%] lg:w-[53%] xl:w-[58%] sm:object-cover sm:object-right"
            style={{maskImage: "linear-gradient(to right, transparent, black 38%), linear-gradient(to bottom, transparent, black 28%)", maskComposite: "intersect"}}/>
          <div className="px-5 pt-7 pb-[34vw] sm:px-8 sm:py-10 lg:px-12 lg:py-12">
            <p className="flex items-center gap-2 text-sm font-medium text-indigo-100 sm:max-w-[54%] md:text-base">
              <Landmark size={19} className="shrink-0 text-amber-200"/> Arya College of Engineering &amp; IT · Jaipur
            </p>
            <h2 id="placement-title" className="mt-3 text-3xl font-extrabold tracking-tight sm:text-[clamp(1.875rem,4.2vw,3rem)]">
              Campus placements
            </h2>
            <div className="mt-6 flex flex-wrap gap-2 sm:gap-3">
              <Filter icon={CalendarDays} label="Placement session" value={session}
                options={sessions.map(s => s.session)} onChange={setSession}/>
              <Filter icon={GraduationCap} label="Eligible branch" value={branch}
                options={["All branches", ...branches]} onChange={setBranch}/>
            </div>
          </div>
        </div>
        <dl aria-live="polite" className="grid divide-y divide-slate-100 px-5 py-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-0 sm:py-6">
          {metrics.map(([Icon,label,value,tone]) => <div key={label} className="flex items-center gap-3 py-3 sm:justify-center sm:px-3 sm:py-0 lg:gap-4">
            <dt className="flex items-center gap-3 text-sm font-medium text-slate-600 sm:contents">
              <span className={"grid size-10 shrink-0 place-items-center rounded-2xl lg:size-13 " + tone}><Icon size={23} aria-hidden="true"/></span>
              <span className="sm:sr-only">{label}</span>
            </dt>
            <dd className="ml-auto text-xl font-bold tracking-tight whitespace-nowrap sm:ml-0 sm:text-2xl lg:text-3xl">
              <span aria-hidden="true" className="mb-0.5 hidden text-sm font-medium tracking-normal whitespace-normal text-slate-600 sm:block">{label}</span>{value}
            </dd>
          </div>)}
        </dl>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <PackageChart drives={drives}/>
        <div className={card}>
          <div className="-mt-1 mb-2 flex items-center justify-between gap-2">
            <h3 className={heading}>Top listed packages</h3>
            <BrowseDrives drives={drives} session={session} branch={branch}/>
          </div>
          <DriveList drives={drives.slice(0,5)}/>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-slate-600">
        <p>Snapshot from 2 Jan 2027. Listed packages are advertised amounts. Actual offers may vary.</p>
        <a className="inline-flex items-center gap-1 font-semibold text-violet-700 hover:underline"
          href={data.source} target="_blank" rel="noreferrer">College placement records <ArrowUpRight size={15}/></a>
      </div>
    </div>
  </section>;
}
