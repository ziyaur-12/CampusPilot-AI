export default function PlacementStats({ data }) {
  const placed = new Set(data.drives.flatMap(d => d.placed));
  const stats = { Students: data.roster.length, Verified: data.roster.filter(s => s.verified).length,
    "Open drives": data.drives.filter(d => Date.parse(d.deadline) > Date.now()).length, Placed: placed.size };
  return <>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Object.entries(stats).map(([name,value]) => <div className="rounded-xl border border-slate-200 bg-white p-5" key={name}>
        <p className="text-sm text-slate-600">{name}</p><strong className="text-3xl text-violet-700">{value}</strong>
      </div>)}
    </div>
    <section className="space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-lg font-bold">Placement by department</h2>
      {!data.departments.length && <p>Open Students to add departments or import a roster.</p>}
      {data.departments.map(b => {
        const list = data.roster.filter(s => s.branch === b);
        const n = list.filter(s => placed.has(s._id)).length;
        return <div key={b}>
          <p className="flex justify-between gap-3"><strong>{b}</strong>{n}/{list.length} placed ({list.length ? Math.round(n*100/list.length) : 0}%)</p>
          <progress className="w-full accent-teal-600" value={n} max={list.length || 1} />
        </div>;
      })}
    </section>
  </>;
}
