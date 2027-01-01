import Learning from "../models/Learning.js";
import Interview from "../models/Interview.js";
import Submission from "../models/Submission.js";
import { challenges } from "../utils/challenges.js";

// Suggested practice, independent of the employer's actual selection process.
const tracks = [
  ["TCS", "https://www.tcs.com/careers/india", "Percentages and ratios", "SQL joins and keys", "sum", "Explain a database project to a client who has never used SQL."],
  ["Infosys", "https://www.infosys.com/careers.html", "Number sequences", "Object-oriented programming", "distinct", "Describe how you would simplify a class with too many responsibilities."],
  ["Wipro", "https://careers.wipro.com/", "Logical deductions", "Networking and HTTP", "even", "Walk a teammate through diagnosing a slow web page."],
  ["Google", "https://www.google.com/about/careers/applications/", "Combinatorics", "Hash tables and complexity", "pairs", "Explain how repeated values affect your algorithm and test cases."],
  ["Amazon", "https://www.amazon.jobs/content/en/how-we-hire", "Data interpretation", "Arrays and sliding windows", "profit", "Describe a time you took ownership of a user problem. What changed?"],
  ["Microsoft", "https://careers.microsoft.com/", "Probability", "Dynamic programming and testing", "segment", "How would you explain your solution to a teammate and handle an all-negative input?"],
  ["Cognizant", "https://careers.cognizant.com/", "Ratios and data interpretation", "SQL queries and filters", "max", "Explain how you would check a report for missing data."],
];

const key = s => s?.trim().toLowerCase();
export function buildTracks(learning, interviews, solved) {
  return tracks.map(([name, url, aptitude, technical, problem, prompt]) => {
    const company = key(name);
    const plan = [...(learning?.plans || [])].reverse().find(p => key(p.company) === company);
    const quizzes = [aptitude, technical].map(subject => {
      const topic = name + " practice - " + subject;
      const attempt = learning?.attempts?.findLast(a => key(a.topic) === key(topic));
      return { subject, topic, score: attempt?.score ?? null };
    });
    const mocks = ["Technical", "HR"].map(type => ({
      type, score: interviews.find(i => key(i.company) === company && i.type === type)?.score ?? null,
    }));
    const code = { problem, title: challenges.find(c => c.id === problem).title, solved: solved.includes(problem) };
    const done = Number(!!plan) + Number(code.solved) + [...quizzes, ...mocks].filter(item => item.score != null).length;
    return { name, url, prompt, plan: plan?.goal, quizzes, mocks, code, done };
  });
}

export async function companyPrep(req, res) {
  const student = req.user._id;
  const [learning, interviews, solved] = await Promise.all([
    Learning.findOne({ student }).select("plans.company plans.goal attempts").lean(),
    Interview.find({ student, completedAt: { $ne: null }, type: { $in: ["Technical","HR"] } })
      .sort({ completedAt: -1 }).select("company type score").lean(),
    Submission.distinct("problem", { student, score: 100 }),
  ]);
  res.set("Cache-Control", "no-store").json(buildTracks(learning, interviews, solved));
}
