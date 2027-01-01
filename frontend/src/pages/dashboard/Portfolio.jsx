import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Sparkles, ExternalLink } from "lucide-react";
import api from "../../api/api";
import { loadProfile } from "../../services/studentService";
import DashboardLayout from "../../layouts/DashboardLayout";
import PortfolioView, { themes, fromProfile } from "../../components/dashboard/PortfolioView";
import { card, input, primary, secondary } from "../../components/dashboard/JobUI";

const path = "/portfolio";
const stack = card + " space-y-4";
const hint = "text-sm text-slate-600";
const sections = {
  projects: ["title","description","link"],
  experience: ["role","company","duration","description"],
  education: ["degree","college","year"],
  certifications: ["title","issuer","year"],
};
const split = value => [...new Set(value.split(",").map(s => s.trim()).filter(Boolean))];

export function PublicPortfolio() {
  const { slug } = useParams();
  const [data,setData] = useState(null);
  const [error,setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const endpoint = path + "/public/" + encodeURIComponent(slug);
    setError("");
    setData(null);
    api.get(endpoint,{signal: controller.signal}).then(({data}) => {
      if (controller.signal.aborted) return;
      setData(data);
      try {
        const key = "portfolio-visit:" + slug;
        const visitor = localStorage.getItem(key) || crypto.randomUUID();
        localStorage.setItem(key,visitor);
        api.post(endpoint + "/visit", { visitor }).catch(() => {});
      } catch { /* Visitors without local storage can still read the page. */ }
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.status === 404 ? "This portfolio is unavailable." : "Unable to load portfolio. Refresh to retry.");
    });
    return () => controller.abort();
  }, [slug]);
  if (!data || data.slug !== slug) return <p role="status" className="p-8">{error || "Loading portfolio..."}</p>;
  return <PortfolioView data={data} />;
}

function Field({ label, value, change, area, max = 120, ...props }) {
  const Control = area ? "textarea" : "input";
  return <label className="block text-sm font-semibold">{label}
    <Control className={input + " mt-1"} maxLength={max} rows={area ? 4 : undefined} value={value}
      onChange={e => change(e.target.value)} {...props} />
  </label>;
}

function Sharing({ meta, unpublish }) {
  const url = window.location.origin + "/portfolio/" + meta.published;
  const [message,setMessage] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText(url); setMessage("Copied"); }
    catch { setMessage("Select the link above to copy it manually."); }
  }
  return <div className={stack}>
    <div className="flex flex-wrap items-center gap-5">
      <QRCodeSVG value={url} size={112} marginSize={3} title="Public portfolio QR code" />
      <div className="min-w-0 flex-1 basis-52 space-y-2">
        <p className="font-bold text-teal-800">Published &middot; {meta.visitors} {meta.visitors === 1 ? "visitor" : "visitors"}</p>
        <a className="block break-all text-violet-700 underline" target="_blank" rel="noreferrer" href={url}>{url} <ExternalLink className="inline" size={14} /></a>
        <button className={secondary} onClick={copy}>Copy link</button>
        <button className={secondary + " ml-2"} onClick={unpublish}>Unpublish</button>
        <p role="status">{message}</p>
      </div>
    </div>
    <p className={hint}>Estimated browser count as of last refresh, including your own public visits. Preview is excluded. {["localhost","127.0.0.1"].includes(location.hostname) && "This local link works on this computer only."}</p>
  </div>;
}

export function PortfolioEditor() {
  const [draft,setDraft] = useState(null);
  const [skills,setSkills] = useState("");
  const [meta,setMeta] = useState({});
  const [error,setError] = useState("");
  const [busy,setBusy] = useState("");
  const [status,setStatus] = useState("");
  const [bio,setBio] = useState("");
  const [retry,setRetry] = useState(0);
  function fill(next) {
    setDraft(next);
    setSkills(next.skills.join(", "));
  }
  useEffect(() => {
    const c = new AbortController();
    setError("");
    async function load() {
      const {data} = await api.get(path,{ signal:c.signal });
      const next = data.draft || {
        ...fromProfile((await loadProfile()).data.profile), email:"", certifications:[], template:"Studio",
        slug:"", resume:false, accent:themes.Studio.accent,
      };
      if (c.signal.aborted) return;
      fill(next);
      setMeta(data);
      setStatus(data.draft ? "Saved draft" : "Profile imported into a private preview");
    }
    load().catch(() => { if (!c.signal.aborted) setError("Could not load portfolio."); });
    return () => c.abort();
  }, [retry]);
  function change(patch) {
    setDraft(prev => ({...prev,...patch}));
    setStatus("Unsaved changes");
    setError("");
  }
  async function run(label, action) {
    setBusy(label);
    setError("");
    try { await action(); }
    catch (e) { setError(e.response?.data?.message || "Unable to complete request. Please retry."); }
    finally { setBusy(""); }
  }
  function save(action) {
    if (action === "publish" && !window.confirm("Publish the current preview including all visible personal details, links and any enabled resume? Anyone with the URL can access it.")) return;
    if (action === "unpublish" && !window.confirm("Take your portfolio offline? Your saved draft stays private.")) return;
    run("Saving...",async () => {
      const {data} = await api.put(path, { action, revision:meta.revision, draft: action === "unpublish" ? undefined : draft });
      setMeta(data);
      if (action !== "unpublish") fill(data.draft);
      setStatus(action === "publish" ? "Portfolio published" : action === "save" ? "Draft saved privately" : "Unpublished. Save any pending edits.");
    });
  }
  function importData() {
    if (!window.confirm("Replace name, role, bio, photo, skills, social links, education, projects and experience with your saved profile?")) return;
    run("Importing...",async () => {
      const next = fromProfile((await loadProfile()).data.profile);
      setSkills(next.skills.join(", "));
      setBio("");
      change(next);
    });
  }
  function suggest() {
    run("Writing bio...",async () => setBio((await api.post(path + "/bio",draft)).data.bio));
  }
  const field = (key,label,props) => <Field label={label} value={draft[key]} change={v => change({[key]:v})} {...props} />;
  return <DashboardLayout>
    <div className="mx-auto max-w-[1500px] space-y-5">
      <h1 className="text-3xl font-bold">Portfolio builder</h1>
      {!draft ? <p>{error || "Preparing preview..."} {error && <button onClick={() => setRetry(n=>n+1)}>Retry</button>}</p> :
        <fieldset disabled={!!busy} className="min-w-0 space-y-5">
          <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-xl bg-slate-900 p-3 text-white shadow-lg">
            <span className="mr-auto text-sm" role="status">{busy || status}</span>
            <a href="#preview" className="px-2 text-sm underline lg:hidden">Preview</a>
            <button className={secondary} onClick={() => save("save")}>Save draft</button>
            <button className={primary} onClick={() => save("publish")}>{meta.published ? "Update public page" : "Publish portfolio"}</button>
            {error && <p className="w-full text-sm text-rose-200" role="alert">{error}</p>}
          </div>
          {meta.published && <Sharing key={meta.published} meta={meta} unpublish={() => save("unpublish")} />}
          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(300px,38%)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
              <section className={stack}>
                <h2 className="text-lg font-bold">Design and URL</h2>
                <div className="grid grid-cols-2 gap-2">{Object.entries(themes).map(([name,t]) =>
                  <button key={name} aria-pressed={draft.template === name} onClick={() => change({template:name,accent:t.accent})}
                    className={"rounded-xl border border-slate-200 py-3 font-semibold aria-pressed:ring-2 aria-pressed:ring-violet-600 " + t.layout}>
                    <span style={{color:t.accent}}>{name}</span>
                  </button>)}</div>
                <label className="flex items-center justify-between text-sm font-semibold">Accent color
                  <input type="color" value={draft.accent} onChange={e=>change({accent:e.target.value})} /></label>
                {field("slug","Public URL name",{max:40,placeholder:"your-name"})}
                <p className={hint + " break-all"}>/portfolio/{draft.slug || "your-name"}</p>
                <p className={hint}>Only Publish or Update changes the public page. Check all personal details in the preview first.</p>
              </section>
              <section className={stack}>
                <button className={secondary} onClick={importData}>Import profile</button>
                {draft.avatar && <button className={secondary} onClick={() => change({avatar:""})}>Remove photo</button>}
                {field("name","Display name")}{field("role","Target role")}
                <Field label="Skills (comma separated)" value={skills} change={v=>{ setSkills(v); change({skills:split(v)}); }} max={3700} area />
                {field("bio","About me",{area:true,max:800})}
                <button className={secondary} onClick={suggest}><Sparkles size={16} /> Draft bio with Groq</button>
                <p className={hint}>Groq receives your role, skills, project text and experience. Review its suggestion before using it.</p>
                {bio && <div className="space-y-3 rounded-xl bg-violet-50 p-4">
                  <p>{bio}</p><button className={primary} onClick={() => { change({bio}); setBio(""); }}>Use bio</button>
                  <button className={secondary} onClick={() => setBio("")}>Discard</button>
                </div>}
              </section>
              {Object.entries(sections).map(([key,keys]) => {
                const rows = draft[key];
                return <details className={stack} key={key}>
                  <summary className="cursor-pointer font-bold capitalize">{key} ({rows.length})</summary>
                  {rows.map((r,i) => <div className="space-y-2 border-t pt-3" key={i}>
                    {keys.map(k => <Field key={k} label={k[0].toUpperCase()+k.slice(1)} value={r[k]} area={k==="description"}
                      max={k==="description"?800:k==="link"?500:120}
                      change={v=>change({[key]:rows.map((row,j)=>i===j?{...row,[k]:v}:row)})} />)}
                    <button className="text-sm text-red-700" onClick={()=>change({[key]:rows.filter((_,j)=>i!==j)})}>Remove entry</button>
                  </div>)}
                  <button disabled={rows.length>=10} className={secondary} onClick={()=>change({[key]:[...rows,Object.fromEntries(keys.map(k=>[k,""]))]})}>Add entry</button>
                </details>;
              })}
              <section className={stack}>
                <h2 className="font-bold">Public contact and resume</h2>
                {field("email","Public email (optional)",{max:254,type:"email"})}
                {field("github","GitHub URL",{max:500})}{field("linkedin","LinkedIn URL",{max:500})}
                <label className="block"><input type="checkbox" checked={draft.resume} onChange={e=>change({resume:e.target.checked})} /> Enable resume download</label>
                <p className={hint}>Generates a PDF from this portfolio only. Private uploads stay private.</p>
              </section>
            </div>
            <aside className="min-w-0 lg:sticky lg:top-24">
              <h2 id="preview" className="mb-2 scroll-mt-40 font-bold">Live preview</h2>
              <div className="overflow-auto rounded-2xl border border-slate-200 lg:max-h-[75vh]"><PortfolioView data={draft} /></div>
            </aside>
          </div>
        </fieldset>}
    </div>
  </DashboardLayout>;
}
