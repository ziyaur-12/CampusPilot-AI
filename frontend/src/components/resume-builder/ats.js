const keywords = new Set(("html css javascript js typescript react angular vue node express mongodb sql mysql postgresql redis python java c++ c# go rust kotlin swift php spring django flask docker kubernetes linux git aws azure gcp api rest graphql testing automation selenium figma excel tableau analytics pandas numpy communication leadership teamwork sales marketing accounting finance design security agile scrum").split(" "));
function terms(text) {
  return new Set((text.toLowerCase().replace(/\b(react|node|vue)\.?js\b/g, "$1")
    .match(/[a-z][a-z0-9+#]*/g) || []).map(word => word === "js" ? "javascript" : word));
}

export function readiness(draft, job = "") {
  const { personal: p, summary, education, projects, experience, skills } = draft;
  const work = [...projects, ...experience];
  const descriptions = work.map(row => row.description || "").join(" ");
  const evidence = terms([summary, ...skills, ...work.flatMap(row => Object.values(row))].join(" "));
  const required = [...terms(job)].filter(word => keywords.has(word));
  const missing = required.filter(word => !evidence.has(word));
  const checks = [
    [10, p.fullName?.trim(), "Full name"],
    [10, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email), "Valid email"],
    [5, p.phone?.replace(/\D/g, "").length >= 7, "Phone number"],
    [10, summary.trim().length >= 60, "Summary of at least 60 characters"],
    [15, education.some(e => e.degree?.trim() && e.college?.trim() && e.endYear?.trim()), "Degree, college and graduation year"],
    [10, new Set(skills.map(s => s.trim().toLowerCase()).filter(Boolean)).size >= 3, "Three distinct skills"],
    [20, work.some(r => (r.title || r.role)?.trim() && r.description?.trim().length >= 60), "Named project or role with 60+ characters of detail"],
    [10, /\b(built|created|improved|designed|developed|implemented|reduced|led|managed|automated|tested|delivered)\b/i.test(descriptions), "Action verb in work details"],
    [10, /\b\d+([.,]\d+)?(%|\s+(users|tests|requests|students|hours|seconds|clients|projects|ms|records)\b)/i.test(descriptions), "Quantified impact or scale, if verifiable"],
  ];
  const base = checks.reduce((sum, [weight, ok]) => sum + (ok ? weight : 0), 0);
  const score = required.length ? Math.round(base * 0.7 + 30 * (1 - missing.length / required.length)) : base;
  return { score, base, checks, required, missing };
}
