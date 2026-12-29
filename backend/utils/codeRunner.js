import { Worker } from "node:worker_threads";

const languages = {
  python: [71, "print(solve(list(map(int, input().split()))))"],
  c: [50, "#include <stdio.h>\nint main(void){int a[100],n=0;while(n<100 && scanf(\"%d\",&a[n])==1)n++;printf(\"%d\",solve(a,n));}"],
  cpp: [54, "#include <iostream>\n#include <vector>\nint main(){std::vector<int> a;int x;while(std::cin>>x)a.push_back(x);std::cout<<solve(a);}"],
  java: [62, "class Main {public static void main(String[] args){int[] a=java.util.Arrays.stream(new java.util.Scanner(System.in).nextLine().split(\" \")).mapToInt(Integer::parseInt).toArray();System.out.print(Solution.solve(a));}}"],
};
export const enabled = () => ["javascript", ...((process.env.JUDGE0_URL || process.env.JUDGE0_RAPIDAPI_KEY?.trim()) ? Object.keys(languages) : [])];

function local(code, inputs) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./codingWorker.js", import.meta.url), {
      workerData: { code, inputs }, execArgv: [], resourceLimits: { maxOldGenerationSizeMb: 64 },
    });
    const timer = setTimeout(() => { worker.terminate(); reject(new Error("Timeout")); }, 6000);
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", () => { clearTimeout(timer); reject(new Error("Worker stopped")); });
  });
}

async function remote(language, code, inputs) {
  const [language_id, wrapper] = languages[language];
  const key = process.env.JUDGE0_RAPIDAPI_KEY?.trim();
  const host = "judge0-ce.p.rapidapi.com";
  const base = key ? "https://" + host : process.env.JUDGE0_URL.replace(/\/$/, "");
  const auth = key ? { "X-RapidAPI-Key": key, "X-RapidAPI-Host": host } :
    process.env.JUDGE0_TOKEN ? { "X-Auth-Token": process.env.JUDGE0_TOKEN } : {};
  const results = [];
  for (const input of inputs) {
    const response = await fetch(base + "/submissions?wait=true", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", ...auth },
      body: JSON.stringify({ language_id, source_code: code + "\n" + wrapper, stdin: input.join(" ") + "\n",
        enable_network: false, cpu_time_limit: 2, wall_time_limit: 5 }),
    });
    if (!response.ok) throw new Error("Runner unavailable");
    let row = await response.json();
    const token = row.token;
    for (let n = 0; token && n < 6 && (!row.status || row.status.id < 3); n++) {
      await new Promise(resolve => setTimeout(resolve, 750));
      const poll = await fetch(base + "/submissions/" + encodeURIComponent(token), {
        headers: auth, redirect: "error", signal: AbortSignal.timeout(5000),
      });
      if (!poll.ok) throw new Error("Runner unavailable");
      row = await poll.json();
    }
    if (!row.status || row.status.id < 3 || row.status.id === 13) throw new Error("Runner unavailable");
    const output = row.stdout?.trim();
    results.push(row.status.id !== 3 ? { error: row.status.description } :
      /^-?\d+$/.test(output) ? { value: Number(output) } : { error: "Return one integer without extra output." });
  }
  return results;
}

export async function grade(problem, language, code, submit) {
  const cases = problem.cases.slice(0, submit ? undefined : 2);
  const inputs = cases.map(c => c.input);
  const output = await (language === "javascript" ? local(code, inputs) : remote(language, code, inputs));
  const passed = cases.filter((c,i) => output[i].value === c.expected).length;
  return { passed, total: cases.length, examples: output.slice(0,2), score: Math.round(100*passed/cases.length) };
}
