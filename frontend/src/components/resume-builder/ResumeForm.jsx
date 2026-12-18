import { useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { personalFields, sections } from "./resume";

const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal focus:outline-violet-500";
const group = "rounded-xl border border-slate-200 bg-white p-5";
const grid = "grid gap-3 sm:grid-cols-2";
const action = "inline-flex items-center gap-1 text-sm font-semibold text-violet-700 disabled:opacity-50";

function Fields({ fields, values, update }) {
  return <div className={grid}>
    {Object.entries(fields).map(([key, label]) => (
      <label key={key} className={"text-sm font-medium " + (key === "description" ? "sm:col-span-2" : "")}>
        {label}
        {key === "description" ?
          <textarea className={input} rows={4} maxLength={2000} value={values[key] || ""}
            onChange={e => update(key, e.target.value)} /> :
          <input className={input} maxLength={label.includes("URL") ? 500 : 250}
            value={values[key] || ""} onChange={e => update(key, e.target.value)} />}
      </label>
    ))}
  </div>;
}

export default function ResumeForm({ draft, change, suggest }) {
  const [skills, setSkills] = useState(draft.skills.join(", "));
  const patch = values => change({ ...draft, ...values });
  return <div className="space-y-4 text-slate-800">
    <details open className={group}>
      <summary className="mb-4 cursor-pointer font-bold">Contact details</summary>
      <Fields fields={personalFields} values={draft.personal}
        update={(key, value) => patch({ personal: { ...draft.personal, [key]: value } })} />
    </details>
    <section className={group}>
      <div className="mb-2 flex flex-wrap justify-between gap-2">
        <label htmlFor="summary" className="font-bold">Professional summary</label>
        <button className={action} onClick={() => suggest("summary")}><Sparkles size={15} /> Draft with Groq</button>
      </div>
      <textarea id="summary" className={input} rows={5} maxLength={2000}
        value={draft.summary} onChange={e => patch({ summary: e.target.value })} />
      <label className="mt-4 block font-bold">Skills
        <textarea className={input} rows={2} placeholder="React, Node.js, MongoDB"
          value={skills} onChange={e => {
            const text = e.target.value;
            const list = text.split(",").map(value => value.trim()).filter(Boolean);
            if (list.length > 80 || list.some(value => value.length > 250)) return;
            setSkills(text);
            patch({ skills: list });
          }} />
      </label>
      <p className="text-xs text-slate-500">Separate skills with commas.</p>
    </section>
    {Object.entries(sections).map(([key, [label, fields]]) => {
      const rows = draft[key];
      return <section key={key} className={group}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{label}</h2>
          <button className={action} disabled={rows.length >= 15} aria-label={"Add " + label}
            onClick={() => patch({ [key]: [...rows, key === "achievements" ? { description: "" } : {}] })}>
            <Plus size={16} /> Add
          </button>
        </div>
        {rows.map((row, index) => (
          <div key={index} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
            <Fields fields={fields} values={row}
              update={(field, value) => patch({ [key]: rows.map((item, i) =>
                i === index ? { ...item, [field]: value } : item) })} />
            <div className="flex flex-wrap justify-between gap-2">
              {key === "projects" && <button className={action} onClick={() => suggest("project", index)}>
                <Sparkles size={15} /> Improve with Groq
              </button>}
              <button className="inline-flex items-center gap-1 text-sm text-red-700"
                onClick={() => patch({ [key]: rows.filter((_, i) => i !== index) })}>
                <Trash2 size={14} /> Remove entry
              </button>
            </div>
          </div>
        ))}
      </section>;
    })}
  </div>;
}
