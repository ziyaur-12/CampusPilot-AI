import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api from "../api/api";

const Inbox = createContext({ notifications: [], upcoming: [], refresh: () => {} });
export const useInbox = () => useContext(Inbox);

export default function InboxProvider({ children, role }) {
  const [data, setData] = useState({ notifications: [], upcoming: [], loading: true });
  const [error, setError] = useState("");
  const active = useRef(null);
  const refresh = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    try {
      const response = await api.get("/jobs/inbox", { signal: controller.signal });
      if (!controller.signal.aborted) {
        setData(response.data);
        setError("");
      }
    } catch {
      if (!controller.signal.aborted) setError("Unable to refresh notifications.");
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      active.current?.abort();
    };
  }, [refresh]);

  async function read(ids) {
    try {
      for (let i = 0; i < ids.length; i += 500) {
        await api.patch("/jobs/inbox/read", { ids: ids.slice(i, i + 500) });
      }
      await refresh();
    } catch {
      setError("Could not mark notifications as read.");
    }
  }

  return <Inbox.Provider value={{ ...data, error, refresh, read, role }}>{children}</Inbox.Provider>;
}
