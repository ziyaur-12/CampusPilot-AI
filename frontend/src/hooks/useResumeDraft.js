import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/api";
import { normalize } from "../components/resume-builder/resume";

const path = "/resume-builder";

export default function useResumeDraft(id) {
  const active = useRef(id);
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState("Loading draft...");
  const pending = useRef(null);
  const saving = useRef(null);
  const timer = useRef(null);

  const save = useCallback(function flush() {
    clearTimeout(timer.current);
    if (saving.current) return saving.current;
    if (!pending.current) return Promise.resolve(true);
    setStatus("Saving...");
    saving.current = (async () => {
      try {
        while (pending.current) {
          const snapshot = pending.current;
          const response = await api.put(path, snapshot, { params: { id: active.current || undefined } });
          active.current = response.data.resume._id;
          if (pending.current === snapshot) pending.current = null;
        }
        setStatus("Saved");
        return true;
      } catch (error) {
        setStatus(error.response?.data?.message || "Save failed. Retry before leaving.");
        return false;
      } finally {
        saving.current = null;
      }
    })();
    return saving.current;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { params: { id: id || undefined }, signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      active.current = data.resume?._id;
      setDraft(normalize(data.resume || {}));
      setStatus(data.resume ? "Saved" : "New draft");
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("Unable to load draft. Refresh to retry.");
    });
    function warn(event) {
      if (pending.current) {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      controller.abort();
      window.removeEventListener("beforeunload", warn);
      if (pending.current) save();
    };
  }, [save, id]);

  function change(next) {
    setDraft(next);
    pending.current = next;
    setStatus("Unsaved changes");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 900);
  }
  return { draft, change, save, status, active };
}
