import api from "../api/api";

const base = "/learning";
export const loadLearning = signal => api.get(base, { signal });
export const sendQuestion = question => api.post(base + "/chat", { question });
export const clearChat = () => api.delete(base + "/chat");
export const generatePlan = input => api.post(base + "/plans", input);
export const markTask = (id, done) => api.patch(base + "/tasks/" + id, { done });
export const generateQuiz = input => api.post(base + "/quiz", input);
export const submitQuiz = (id, answers) => api.post(base + "/quiz/" + id + "/submit", { answers });
