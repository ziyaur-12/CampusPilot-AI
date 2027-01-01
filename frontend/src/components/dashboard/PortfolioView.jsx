import { useState } from "react";
import { ArrowUpRight, Download, Code2, Briefcase, Mail } from "lucide-react";
import { normalize, pdfBlob } from "../resume-builder/resume";

export const themes = {
  Studio: { accent: "#4338ca", layout: "bg-white text-slate-950", hero: "bg-indigo-50", grid: "sm:grid-cols-2" },
  Midnight: { accent: "#5eead4", layout: "bg-slate-950 text-slate-100", hero: "bg-gradient-to-br from-slate-900 to-indigo-950", grid: "sm:grid-cols-2" },
  Editorial: { accent: "#9f1239", layout: "bg-[#fffaf2] text-stone-950 font-serif", hero: "border-b-2", grid: "" },
  Terminal: { accent: "#bef264", layout: "bg-zinc-950 text-zinc-100 font-mono", hero: "border-y border-zinc-700", grid: "" },
  Canvas: { accent: "#0f766e", layout: "bg-stone-50 text-stone-950", hero: "bg-teal-50", grid: "sm:grid-cols-2" },
};

export function fromProfile(p) {
  const pick = (rows, keys) => (rows || []).map(row => Object.fromEntries(keys.map(k => [k, row[k] || ""])));
  return {
    name: p.fullName || "", role: p.goal || "", bio: p.bio || "", avatar: p.avatar || "",
    skills: [...new Set([...(p.technical || []), ...(p.soft || [])])],
    projects: pick(p.projects, ["title","link","description"]),
    education: pick(p.education, ["degree","college","year"]),
    experience: pick(p.experience, ["role","company","duration","description"]),
    github: p.github || "", linkedin: p.linkedin || "",
  };
}

export function publicResume(d) {
  return normalize({
    personal: { fullName: d.name, email: d.email, github: d.github, linkedin: d.linkedin },
    summary: [d.role,d.bio].filter(Boolean).join(" - "), skills: d.skills,
    projects: d.projects.map(p => ({ title:p.title, description:p.description, github:p.link })),
    education: d.education.map(e => ({ degree:e.degree, college:e.college, endYear:e.year })),
    certifications: d.certifications, experience: d.experience,
  });
}

function safe(url) {
  try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; }
}

export default function PortfolioView({ data: d }) {
  const [error, setError] = useState(false);
  const theme = themes[d.template];
  const centered = d.template === "Canvas";
  const terminal = d.template === "Terminal";
  const editorial = d.template === "Editorial";
  const accent = { color: d.accent };
  const section = "border-t border-current/15 py-7";
  const title = "mb-4 text-xl font-bold";
  const contact = d.email || safe(d.github) || safe(d.linkedin);
  async function download() {
    setError(false);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await pdfBlob(publicResume(d)));
      a.download = (d.slug || "portfolio") + "-resume.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href),30000);
    } catch { setError(true); }
  }
  return <article className={"min-w-0 min-h-screen break-words " + theme.layout}>
    <div className="h-1.5" style={{backgroundColor:d.accent}} />
    <div className="mx-auto max-w-5xl px-5 py-6 sm:px-8">
      <nav className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <strong className="mr-auto text-lg" style={accent}>{terminal ? "~/ " : ""}{d.name || "Your name"}</strong>
        {d.projects.length > 0 && <a href="#projects">Projects</a>}
        {d.experience.length > 0 && <a href="#experience">Experience</a>}
        {contact && <a href="#contact">Contact</a>}
      </nav>
      <header className={theme.hero + " flex flex-wrap items-center gap-6 px-5 py-10 sm:px-8 " +
        (centered ? "flex-col text-center rounded-3xl" : editorial || terminal ? "" : " rounded-2xl")}>
        {d.avatar && <img alt="" src={d.avatar} className={"size-28 object-cover " + (centered ? "rounded-full" : "rounded-2xl")} />}
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest" style={accent}>{terminal ? "$ " : ""}{d.role || "Your target role"}</p>
          <h1 className={"text-4xl font-bold tracking-tight sm:text-5xl " + (editorial ? "italic" : "")}>{d.name || "Your name"}</h1>
          {d.bio && <p className="mt-5 max-w-2xl whitespace-pre-line leading-7 opacity-90">{d.bio}</p>}
          {d.resume && <button onClick={download} className="mt-5 inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-semibold"><Download size={16} /> Download resume</button>}
          {error && <p role="alert">PDF unavailable. Try again.</p>}
        </div>
      </header>
      {d.skills.length > 0 && <div className="flex flex-wrap gap-2 py-6">{d.skills.map((s,i) =>
        <span className="max-w-full rounded-full border border-current/25 px-3 py-1 text-sm" key={i}>{s}</span>)}</div>}
      {d.projects.length > 0 && <section id="projects" className={section}>
        <h2 className={title}>Selected projects</h2>
        <div className={"grid gap-4 " + (d.projects.length > 1 ? theme.grid : "")}>{d.projects.map((p,i) =>
          <div key={i} className={"min-w-0 border border-current/20 p-5 " + (editorial || terminal ? "" : "rounded-2xl")}>
            <p className="mb-3 text-xs font-semibold" style={accent}>PROJECT {String(i+1).padStart(2,"0")}</p>
            <h3 className="text-lg font-bold">{p.title}</h3>
            <p className="my-2 whitespace-pre-line leading-6 opacity-85">{p.description}</p>
            {safe(p.link) && <a href={p.link} rel="noopener noreferrer" target="_blank" className="inline-flex items-center gap-1 underline">View project <ArrowUpRight size={15} /></a>}
          </div>)}</div>
      </section>}
      {["experience","education","certifications"].map(key => d[key].length > 0 && <section key={key} id={key} className={section}>
        <h2 className={title + " capitalize"}>{key}</h2>
        {d[key].map((r,i) => <div key={i} className="mb-4">
          <strong>{[r.role || r.degree || r.title,r.company || r.college || r.issuer].filter(Boolean).join(" / ")}</strong>
          <p className="text-sm opacity-75">{r.duration || r.year}</p>
          {r.description && <p className="mt-2 whitespace-pre-line">{r.description}</p>}
        </div>)}
      </section>)}
      {contact && <footer className={section} id="contact"><h2 className={title}>Contact</h2>
        <div className="flex flex-wrap gap-5 font-semibold">
          {safe(d.github) && <a href={d.github} target="_blank" rel="noreferrer"><Code2 className="inline" size={18} /> GitHub</a>}
          {safe(d.linkedin) && <a href={d.linkedin} target="_blank" rel="noreferrer"><Briefcase className="inline" size={18} /> LinkedIn</a>}
          {d.email && <a className="min-w-0" href={"mailto:" + d.email}><Mail className="inline" size={18} /> {d.email}</a>}
        </div>
      </footer>}
    </div>
  </article>;
}
