export const personalFields = {
  fullName: "Full name", email: "Email", phone: "Phone", location: "Location",
  linkedin: "LinkedIn URL", github: "GitHub URL", portfolio: "Portfolio URL",
};

export const sections = {
  education: ["Education", { college: "College", degree: "Degree", branch: "Branch", startYear: "Start year", endYear: "End year", cgpa: "CGPA" }],
  experience: ["Experience", { company: "Company", role: "Role", duration: "Dates", description: "Responsibilities and results" }],
  projects: ["Projects", { title: "Project name", techStack: "Tech stack", github: "Project URL", description: "Description" }],
  certifications: ["Certifications", { title: "Certificate", issuer: "Issuer", year: "Year" }],
  achievements: ["Achievements", { description: "Achievement" }],
};

export function normalize(data = {}) {
  const draft = { template: data.template || "modern", summary: data.summary || "",
    personal: data.personal || {}, skills: data.skills || [] };
  for (const key of Object.keys(sections)) draft[key] = data[key] || [];
  return draft;
}

export function importProfile(current, profile, email) {
  const personal = { ...current.personal };
  for (const key of Object.keys(personalFields)) {
    if (!personal[key]?.trim()) personal[key] = key === "email" ? email : profile[key] || "";
  }
  const result = { ...current, personal, summary: current.summary.trim() || profile.bio || "",
    skills: [...new Set([...current.skills, ...(profile.technical || []), ...(profile.soft || [])])] };
  if (!current.education.length) result.education = (profile.education || []).map(
    ({ college, degree, year }) => ({ college, degree, endYear: year }));
  if (!current.projects.length) result.projects = (profile.projects || []).map(
    ({ title, description, link }) => ({ title, description, github: link }));
  if (!current.experience.length) result.experience = profile.experience || [];
  return result;
}

const join = (...items) => items.filter(item => item?.trim()).join("  |  ");

export function resumeLines(draft) {
  const lines = [];
  const add = (style, text) => {
    if (text?.trim()) lines.push({ style, text: text.trim() });
  };
  const p = draft.personal;
  add("name", p.fullName);
  add("contact", join(p.email, p.phone, p.location));
  add("contact", join(p.linkedin, p.github, p.portfolio));
  if (draft.summary.trim()) {
    add("heading", "Professional summary");
    add("body", draft.summary);
  }
  if (draft.skills.some(skill => skill.trim())) {
    add("heading", "Skills");
    add("body", draft.skills.filter(Boolean).join(", "));
  }
  for (const [key, [label]] of Object.entries(sections)) {
    const entries = draft[key].map(row => {
      if (key === "education") return [join(row.degree, row.branch, row.college),
        join([row.startYear, row.endYear].filter(Boolean).join(" - "), row.cgpa && "CGPA " + row.cgpa)];
      if (key === "experience") return [join(row.role, row.company, row.duration), row.description];
      if (key === "projects") return [join(row.title, row.techStack), row.description, row.github];
      if (key === "certifications") return [join(row.title, row.issuer, row.year)];
      return ["", row.description];
    }).filter(entry => entry.some(value => value?.trim()));
    if (entries.length) add("heading", label);
    for (const [title, body, link] of entries) {
      add("title", title);
      add("body", body);
      add("contact", link);
    }
  }
  return lines;
}

export function documentFor(draft) {
  const classic = ["academic", "classic"].includes(draft.template);
  const compact = draft.template === "compact";
  const accent = draft.template === "academic" ? "#173b63" : draft.template === "engineer" ? "#1e293b" : classic ? "#171717" : compact ? "#115e59" : "#3730a3";
  const space = compact ? 2 : 4;
  return {
    pageSize: "A4", pageMargins: compact ? 32 : 44,
    defaultStyle: { fontSize: draft.template === "academic" ? 12 : draft.template === "engineer" || compact ? 10 : 11, color: "#1e293b", lineHeight: compact ? 1.05 : 1.18 },
    styles: {
      name: { fontSize: compact ? 19 : 24, bold: true, color: accent, alignment: classic ? "center" : "left", marginBottom: 5 },
      contact: { fontSize: 9, alignment: classic ? "center" : "left", marginBottom: space },
      heading: { fontSize: compact ? 11 : 13, bold: true, color: accent, marginTop: space * 2, marginBottom: space },
      title: { bold: true, marginTop: space, marginBottom: 2 },
      body: { marginBottom: space },
    },
    content: resumeLines(draft),
    pageBreakBefore: (node, container) =>
      ["heading", "title"].includes(node.style) && !container.getFollowingNodesOnPage().length,
  };
}

export async function pdfBlob(draft) {
  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake.js"), import("pdfmake/build/vfs_fonts.js"),
  ]);
  pdfMake.addVirtualFileSystem(fonts);
  return pdfMake.createPdf(documentFor(draft)).getBlob();
}
