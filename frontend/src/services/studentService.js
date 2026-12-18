import api from "../api/api";

export const loadProfile = () => api.get("/student/profile");
export const saveProfile = profile => api.put("/student/profile", profile);
export const loadDashboard = signal => api.get("/student/dashboard", { signal });
