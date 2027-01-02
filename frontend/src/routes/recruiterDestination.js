// Only these recruiter pages can request a return after authentication.
const destinations = [
  {
    path: "/recruiter/assessments",
    title: "Assessments",
    description: "Only recruiters can publish tests and review student results.",
    studentPath: "/dashboard/aptitude",
    studentLabel: "View student aptitude tests",
  },
  {
    path: "/recruiter/simulations",
    title: "Assignments",
    description: "Only recruiters can publish assignments and review submissions.",
    studentPath: "/dashboard/simulations",
    studentLabel: "View student simulations",
  },
];

export function recruiterDestination(path) {
  if (typeof path !== "string") return;
  const normalized = path.replace(/\/+$/, "").toLowerCase();
  return destinations.find(page => page.path === normalized);
}
