import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2 } from "lucide-react";
import { saveRecruiter } from "../../services/recruiterService";

const blank = {
  fullName: "", designation: "", phone: "", linkedin: "", company: "", industry: "",
  website: "", location: "", size: "", about: "", logo: "", hiringType: "", workMode: "",
};
const card = "space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7";
const grid = "grid gap-4 sm:grid-cols-2";
const input = "mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base font-normal focus:outline-violet-600";

async function resizeLogo(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 ** 2)
    throw new Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const context = canvas.getContext("2d");
    context.fillStyle = "white";
    context.fillRect(0, 0, 192, 192);
    const scale = 192 / Math.max(image.width, image.height);
    const w = image.width * scale, h = image.height * scale;
    context.drawImage(image, (192 - w) / 2, (192 - h) / 2, w, h);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    image.close();
  }
}

export default function RecruiterForm({ data, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...blank, ...data.profile, roles: (data.profile.roles || []).join(", "),
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function change(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
    setError("");
  }

  async function chooseLogo(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try { change("logo", await resizeLogo(file)); }
    catch { setError("Choose a readable JPG, PNG or WebP up to 5 MB."); }
    finally { setBusy(false); }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const roles = form.roles.split(",").map(value => value.trim()).filter(Boolean);
      const response = await saveRecruiter({ ...form, roles });
      onSaved(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your profile. Please retry.");
    } finally { setBusy(false); }
  }

  function field(key, label, options) {
    const props = { className: input, value: form[key], onChange: e => change(key, e.target.value) };
    const url = key === "website" || key === "linkedin";
    return <label className="block text-sm font-semibold text-slate-700">
      {label}
      {options ? <select {...props}>
        <option value="">Select an option</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select> : <input {...props} required={key === "fullName"}
        type={url ? "url" : key === "phone" ? "tel" : "text"}
        placeholder={url ? "https://" : key === "roles" ? "Frontend engineer, Product designer" : ""}
        maxLength={url ? 500 : key === "roles" ? 2500 : key === "phone" ? 25 : 120} />}
    </label>;
  }

  return <form onSubmit={submit} className="mx-auto max-w-4xl space-y-5">
    <h1 className="text-3xl font-bold tracking-tight">Recruiter profile</h1>
    <fieldset disabled={busy} className="min-w-0 space-y-5">
      <section className={card}>
        <h2 className="text-xl font-semibold">Your details</h2>
        <p className="break-all text-sm text-slate-600">Account email · {data.email}</p>
        <div className={grid}>
          {field("fullName", "Full name *")}{field("designation", "Job title")}
          {field("phone", "Work phone")}{field("linkedin", "LinkedIn URL")}
        </div>
      </section>
      <section className={card}>
        <h2 className="text-xl font-semibold">Company profile</h2>
        <div className="flex flex-wrap items-center gap-4">
          {form.logo ? <img alt="Company logo preview" src={form.logo} className="size-20 rounded-xl border border-slate-200" /> :
            <Building2 className="size-16 rounded-xl bg-violet-50 p-4 text-violet-700" />}
          <div>
            <label className="inline-block cursor-pointer rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800 focus-within:ring">
              Choose logo
              <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={chooseLogo} />
            </label>
            {form.logo && <button type="button" className="ml-3 text-sm text-red-700" onClick={() => change("logo", "")}>Remove</button>}
            <p className="mt-1 text-xs text-slate-500">JPG, PNG or WebP up to 5 MB</p>
          </div>
        </div>
        <div className={grid}>
          {field("company", "Company name")}{field("industry", "Industry")}
          {field("website", "Company website")}{field("location", "Headquarters")}
          {field("size", "Employees", ["1-10", "11-50", "51-200", "201-1000", "1001+"])}
        </div>
        <label className="block text-sm font-semibold">About the company
          <textarea rows={5} maxLength={1500} className={input} value={form.about} onChange={e => change("about", e.target.value)} />
        </label>
      </section>
      <section className={card}>
        <h2 className="text-xl font-semibold">Hiring preferences</h2>
        {field("roles", "Target roles (up to 20, separated by commas)")}
        <div className={grid}>
          {field("hiringType", "Hiring type", ["Internships", "Full-time", "Both"])}
          {field("workMode", "Work mode", ["On-site", "Hybrid", "Remote", "Flexible"])}
        </div>
        <p className="text-sm text-slate-600">Saving these preferences does not publish jobs.</p>
      </section>
    </fieldset>
    <div className="sticky bottom-2 flex flex-wrap items-center justify-end gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
      {error && <p role="alert" className="mr-auto text-sm text-red-700">{error}</p>}
      {!busy && <Link to="/recruiter" className="text-sm font-semibold">Cancel</Link>}
      <button disabled={busy} className="rounded-lg bg-violet-700 px-5 py-3 font-semibold text-white disabled:opacity-50">
        {busy ? "Please wait..." : "Save profile"}
      </button>
    </div>
  </form>;
}
