import { useEffect, useState } from "react";
import { Camera, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../hooks/useAuth";
import { loadProfile, saveProfile } from "../../services/studentService";

const empty = {
  fullName: "", avatar: "", phone: "", location: "", goal: "", bio: "",
  technical: "", soft: "", linkedin: "", github: "", portfolio: "",
  education: [], projects: [], experience: [],
};
const groups = [
  ["education", "Education", { college: "College or school", degree: "Degree or course", year: "Graduation year" }],
  ["projects", "Projects", { title: "Project name", link: "Project URL (optional)", description: "What did you build?" }],
  ["experience", "Experience", { company: "Organization", role: "Role", duration: "Dates", description: "Responsibilities (optional)" }],
];
const card = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5";
const grid = "grid gap-4 sm:grid-cols-2";
const split = value => value.split(",").map(item => item.trim()).filter(Boolean);

function fromServer(profile) {
  return { ...empty, ...profile, technical: profile.technical?.join(", ") || "",
    soft: profile.soft?.join(", ") || "" };
}

async function thumbnail(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 ** 2)
    throw new Error("Choose a JPG, PNG or WebP under 5 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const side = Math.min(image.width, image.height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 192, 192);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2,
    side, side, 0, 0, 192, 192);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.76);
}

export default function StudentProfile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [percent, setPercent] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function apply(data) {
    setForm(fromServer(data.profile));
    setPercent(data.progress.percent);
  }
  useEffect(() => {
    let active = true;
    loadProfile().then(({ data }) => { if (active) apply(data); })
      .catch(() => { if (active) setError("Could not load your profile. Refresh to retry."); });
    return () => { active = false; };
  }, []);

  function change(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
    setMessage("Unsaved changes");
    setError("");
  }
  async function photo(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try { change("avatar", await thumbnail(file)); }
    catch { setError("Choose a valid JPG, PNG or WebP under 5 MB."); }
    finally { setBusy(false); }
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await saveProfile({ ...form, technical: split(form.technical), soft: split(form.soft) });
      apply(data);
      setUser(prev => ({ ...prev, fullName: data.profile.fullName, avatar: data.profile.avatar }));
      setMessage("Profile saved");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save. Please try again.");
    } finally { setBusy(false); }
  }

  function field(key, label, group, index) {
    const area = ["bio", "description"].includes(key);
    const Input = area ? "textarea" : "input";
    const url = ["linkedin", "github", "portfolio", "link"].includes(key);
    const required = key === "fullName" || (Boolean(group) && !label.includes("optional"));
    return (
      <label key={key} className={"block text-sm font-medium text-slate-700 " + (area ? "sm:col-span-2" : "")}>
        {label}{required && " *"}
        <Input className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal focus:outline-violet-600"
          required={required} rows={area ? 3 : undefined}
          type={url ? "url" : key === "phone" ? "tel" : "text"}
          pattern={key === "year" ? "(19|20)[0-9]{2}" : url ? "https?://.+" : undefined}
          placeholder={url ? "https://" : key === "year" ? "2027" : undefined}
          maxLength={area ? 600 : url ? 500 : ["technical", "soft"].includes(key) ? 1800 : 120}
          value={group ? form[group][index][key] : form[key]}
          onChange={event => {
            const value = event.target.value;
            if (group) change(group, form[group].map((row, i) => i === index ? { ...row, [key]: value } : row));
            else change(key, value);
          }} />
      </label>
    );
  }
  return (
    <DashboardLayout>
      {!form ? <p role="status">{error || "Loading profile..."}</p> :
        <form className="mx-auto max-w-4xl space-y-5" onSubmit={submit}>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-3xl font-bold">My profile</h1>
            <span className="text-sm font-semibold text-violet-700">{percent}% complete</span>
          </div>
          <fieldset disabled={busy} className="min-w-0 space-y-5">
            <section className={card}>
              <div className="flex flex-wrap items-center gap-4">
                {form.avatar ? <img className="size-20 rounded-full" src={form.avatar} alt="Profile" /> :
                  <Camera className="size-16 rounded-full bg-violet-50 p-4 text-violet-700" />}
                <div className="min-w-0">
                  <p className="mb-2 break-all text-sm text-slate-600">{user.email}</p>
                  <label className="cursor-pointer rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700 focus-within:ring">
                    Choose photo
                    <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={photo} />
                  </label>
                  {form.avatar && <button type="button" className="ml-3 text-sm text-red-700" onClick={() => change("avatar", "")}>Remove</button>}
                </div>
              </div>
              <div className={grid}>
                {field("fullName", "Full name")}{field("goal", "Target role")}
                {field("location", "Location")}{field("phone", "Phone")}
                {field("bio", "About me")}
              </div>
            </section>
            <section className={card}>
              <h2 className="text-xl font-bold">Skills and links</h2>
              <p className="text-sm text-slate-500">Separate skills with commas. Add up to 30 per category.</p>
              <div className={grid}>
                {field("technical", "Technical skills")}{field("soft", "Soft skills")}
                {field("github", "GitHub")}{field("linkedin", "LinkedIn")}{field("portfolio", "Portfolio")}
              </div>
            </section>
            {groups.map(([key, title, fields]) => (
              <section key={key} className={card}>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">{title}</h2>
                  <button type="button" aria-label={"Add " + title} className="flex items-center gap-1 font-semibold text-violet-700 disabled:opacity-40"
                    disabled={form[key].length >= (key === "education" ? 8 : 10)}
                    onClick={() => change(key, [...form[key], Object.fromEntries(Object.keys(fields).map(k => [k, ""]))])}>
                    <Plus size={18} /> Add
                  </button>
                </div>
                {form[key].map((row, i) => (
                  <div key={i} className={grid + " border-t border-slate-200 pt-4"}>
                    {Object.entries(fields).map(([name, label]) => field(name, label, key, i))}
                    <button type="button" className="flex items-center gap-2 text-sm text-red-700"
                      onClick={() => change(key, form[key].filter((_, n) => n !== i))}>
                      <Trash2 size={15} /> Remove entry
                    </button>
                  </div>
                ))}
              </section>
            ))}
          </fieldset>
          <div className="sticky bottom-2 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
            <p className={error ? "text-sm text-red-700" : "text-sm text-slate-600"} role="status">{error || message}</p>
            <button disabled={busy} className="shrink-0 rounded-lg bg-violet-700 px-4 py-3 font-semibold text-white disabled:opacity-50">
              {busy ? "Please wait..." : "Save profile"}
            </button>
          </div>
        </form>}
    </DashboardLayout>
  );
}
