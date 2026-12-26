import { useState } from "react";
import api from "../../api/api";
import { normalize } from "./resume";

const path = "/resume-builder/library";
export default function Library({ draft, save, active, run, button }) {
  const [list, setList] = useState({ drafts: [], versions: [] });
  const [current, setCurrent] = useState(null);
  const [label, setLabel] = useState("");
  async function refresh() {
    if (!await save()) throw new Error("Save changes before managing resumes.");
    setList((await api.get(path)).data);
    setCurrent(active.current);
  }
  function open(id) {
    window.location.replace(window.location.pathname + (id ? "?id=" + id : ""));
  }
  function create(version, data, snapshot) {
    run("Saving copy...", async () => {
      const name = snapshot ? ("Restored " + snapshot.label).slice(0, 80) : label.trim();
      if (snapshot) data = (await api.get(path + "/" + snapshot._id)).data.data;
      if (!name) throw new Error("Enter a name for this copy.");
      if (!await save()) throw new Error("Unable to save current changes.");
      const result = await api.post(path, { label: name, data, version });
      if (!version) return open(result.data.id);
      setLabel("");
      await refresh();
    });
  }
  function remove(row, isDraft) {
    if (!window.confirm("Permanently delete " + row.label + "?")) return;
    run("Deleting...", async () => {
      if (!await save()) throw new Error("Unable to save changes.");
      await api.delete(path + "/" + row._id, { params: { draft: isDraft ? 1 : 0 } });
      if (active.current === row._id) return open();
      await refresh();
    });
  }
  return <details className="rounded-xl border border-slate-200 bg-white p-4"
    onToggle={e => { if (e.currentTarget.open) run("Loading library...", refresh); }}>
    <summary className="cursor-pointer font-semibold">My resumes &amp; version history</summary>
    <div className="my-3 flex flex-wrap gap-2">
      <input className={button} aria-label="Copy name" placeholder="Name, e.g. Frontend intern" maxLength={80}
        value={label} onChange={e => setLabel(e.target.value)} />
      <button className={button} onClick={() => create(false, normalize())}>New blank</button>
      <button className={button} onClick={() => create(false, draft)}>Duplicate</button>
      <button className={button} onClick={() => create(true, draft)}>Save version</button>
    </div>
    {["drafts", "versions"].map(group => <div key={group}>
      <h3 className="mt-3 font-semibold capitalize">{group}</h3>
      {!list[group].length && <p className="text-sm text-slate-500">None saved yet.</p>}
      {list[group].map(row => <div key={row._id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-2 text-sm">
        <span className="mr-auto break-all">{row.label} &middot; {new Date(row.updatedAt || row.createdAt).toLocaleString()}</span>
        {group === "drafts" ? <button className={button} onClick={() => run("Opening...", async () => {
          await refresh();
          open(row._id);
        })}>{current === row._id ? "Current" : "Open"}</button> :
          <button className={button} onClick={() => create(false, null, row)}>Restore as copy</button>}
        <button className="text-red-700" onClick={() => remove(row, group === "drafts")}>Delete</button>
      </div>)}
    </div>)}
  </details>;
}
