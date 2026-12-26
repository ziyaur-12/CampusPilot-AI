import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const folder = name => fileURLToPath(new URL(name + "/", import.meta.url));
const env = parseEnv(readFileSync(new URL("./backend/.env", import.meta.url), "utf8"));
const children = new Set();

function stop() {
  for (const child of children) child.kill();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function start(name, port, args) {
  const url = "http://localhost:" + port;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    const body = await response.text();
    if (!body.includes(name === "backend" ? "CampusPilot AI Backend" : "/@vite/client")) {
      throw new Error("Another service is running at " + url);
    }
    console.log(name + " already running at " + url);
    return;
  } catch (err) {
    if (err.cause?.code !== "ECONNREFUSED") throw err;
  }
  const child = spawn(process.execPath, args, { cwd: folder(name), stdio: "inherit" });
  children.add(child);
  child.once("exit", code => {
    children.delete(child);
    if (code) process.exitCode = code;
    stop();
  });
}

try {
  await start("backend", process.env.PORT || env.PORT || 5000, ["--watch", "server.js"]);
  await start("frontend", 5173, ["node_modules/vite/bin/vite.js", "--strictPort"]);
} catch (err) {
  stop();
  throw err;
}
