import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, X } from "lucide-react";
import { useInbox } from "../../context/InboxContext";
import { card } from "./JobUI";

export function timeIST(value) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
  }) + " IST";
}

function destination(item, role) {
  return role === "recruiter" ? "/recruiter/jobs?job=" + item.job :
    "/dashboard/applications?application=" + item.application;
}

export function Notifications() {
  const dialog = useRef(null);
  const { notifications, refresh, error, loading, read, role } = useInbox();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const unread = notifications.filter(item => !item.read);
  const items = onlyUnread ? unread : notifications;
  return <div className="shrink-0">
    <button className="relative rounded-full bg-slate-100 p-3 text-slate-700"
      aria-label={"Notifications, " + unread.length + " unread"}
      onClick={() => { refresh(); dialog.current.showModal(); }}>
      <Bell size={20} />
      {unread.length > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-violet-700 px-1.5 text-xs font-bold text-white">{unread.length}</span>}
    </button>
    <dialog ref={dialog} aria-label="Notifications" className="m-auto max-h-[85vh] w-[92vw] max-w-xl rounded-2xl bg-white shadow-xl backdrop:bg-slate-950/40">
      <div className="sticky top-0 space-y-3 border-b border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Notifications ({unread.length} unread)</h2>
          <button aria-label="Close notifications" onClick={() => dialog.current.close()}><X /></button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label><input type="checkbox" checked={onlyUnread} onChange={e => setOnlyUnread(e.target.checked)} /> Unread only</label>
          <button className="font-semibold text-violet-700 disabled:text-slate-400" disabled={!unread.length}
            onClick={() => read(unread.map(item => item.id))}>Mark all as read</button>
        </div>
        {error && <p role="alert">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
      </div>
      {!items.length && !error && <p className="p-5">{loading ? "Loading..." : "No notifications here yet."}</p>}
      <ul className="divide-y divide-slate-200">
        {items.map(item => <li key={item.id} className={"space-y-2 break-words p-5 " + (item.read ? "" : "bg-violet-50")}>
          <Link to={destination(item, role)} state={{ fromInbox: true }} className="block hover:underline"
            onClick={() => { dialog.current.close(); if (!item.read) read([item.id]); }}>
            <strong>{item.label}</strong>
            <p>{[item.candidate, item.title, item.company].filter(Boolean).join(" · ")}</p>
            {item.scheduledAt && <p>Interview · {timeIST(item.scheduledAt)}</p>}
          </Link>
          <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-600">
            <time dateTime={item.at}>{timeIST(item.at)}</time>
            {!item.read && <button className="font-semibold text-violet-700" onClick={() => read([item.id])}>Mark as read</button>}
          </div>
        </li>)}
      </ul>
    </dialog>
  </div>;
}

export function Interview({ slot }) {
  return <div className="space-y-1 break-words rounded-xl bg-violet-50 p-4 text-sm text-slate-800">
    <p className="font-bold">{timeIST(slot.at)} · {slot.mode}</p>
    {slot.mode === "Online" ? <a className="break-all text-violet-800 underline" href={slot.location}
      target="_blank" rel="noopener noreferrer">{slot.location}</a> : <p>{slot.location}</p>}
    <p className="whitespace-pre-wrap">{slot.instructions}</p>
  </div>;
}

export function Upcoming() {
  const { upcoming, role, loading, error, refresh } = useInbox();
  return <section className={card}>
    <h2 className="text-xl font-bold">Upcoming interviews</h2>
    {error && <p role="alert">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
    {!error && !upcoming.length && <p className="mt-2 text-sm text-slate-600">{loading ? "Loading..." : "No upcoming interviews."}</p>}
    {upcoming.map(slot => <div key={slot.application} className="mt-4 space-y-2 break-words">
      <Link className="font-semibold hover:underline" to={destination(slot, role)} state={{ fromInbox: true }}>
        {[slot.candidate, slot.title, slot.company].filter(Boolean).join(" · ")}
      </Link>
      <Interview slot={slot} />
    </div>)}
  </section>;
}
