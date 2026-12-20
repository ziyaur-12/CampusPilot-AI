import api from "../api/api";

export const getJobs = (path, signal) => api.get("/jobs" + path, { signal });
export const saveListing = (id, body) => id ? api.put("/jobs/" + id, body) : api.post("/jobs", body);
export const closeListing = id => api.patch("/jobs/" + id + "/close");
export const bookmark = job => api.request({ method: job.saved ? "delete" : "put", url: "/jobs/" + job._id + "/save" });
export const apply = (id, resumeId) => api.post("/jobs/" + id + "/apply", { resumeId });
export const resumeUrl = (job, application) => api.getUri({ url: "/jobs/" + job + "/applicants/" + application + "/resume" });
export const jobError = err => err.response?.data?.message || "Request failed. Please try again.";

export const updateApplicant = (job, id, body) => api.patch("/jobs/" + job + "/applicants/" + id, body);
