import { useEffect, useState } from "react";
import { getJobs, jobError } from "../services/jobService";

export default function useJobs(path) {
  const [result, setResult] = useState({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (path == null) return;
    const controller = new AbortController();
    getJobs(path, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ path, data, version });
    }).catch(err => {
      if (!controller.signal.aborted) setResult({ path, error: jobError(err), version });
    });
    return () => controller.abort();
  }, [path, version]);
  const current = result.path === path && result.version === version;
  return { data: current ? result.data : null, error: current ? result.error : null,
    reload: () => setVersion(v => v + 1) };
}
