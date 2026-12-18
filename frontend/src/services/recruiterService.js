import api from "../api/api";

export const getRecruiter = signal => api.get("/recruiter/profile", { signal });
export const saveRecruiter = profile => api.put("/recruiter/profile", profile);
