import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { setTimeout as delay } from "node:timers/promises";

const folder = name => fileURLToPath(new URL(name + "/", import.meta.url));
const env = parseEnv(readFileSync(new URL("./backend/.env", import.meta.url), "utf8"));
const children = new Set();

function stop() {
  for (const child of children) child.kill();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function running(name, url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    const body = await response.text();
    if (!body.includes(name === "backend" ? "CampusPilot AI Backend" : "/@vite/client")) {
      throw new Error("Another service is running at " + url);
    }
    return true;
  } catch (err) {
    if (err.cause?.code !== "ECONNREFUSED") throw err;
    return false;
  }
}

async function start(name, port, args) {
  const url = "http://localhost:" + port;
  if (await running(name, url)) {
    console.log(name + " already running at " + url);
    return;
  }
  const child = spawn(process.execPath, args, { cwd: folder(name), stdio: "inherit" });
  children.add(child);
  child.once("exit", code => {
    children.delete(child);
    if (code) process.exitCode = code;
    stop();
  });
  if (name === "backend") {
    const deadline = Date.now() + 45000;
    while (children.has(child) && Date.now() < deadline) {
      await delay(250);
      try {
        if (await running(name, url)) return;
      } catch (err) {
        // Node watch can restart the server while the readiness request is in flight.
        if (!["ECONNRESET", "UND_ERR_SOCKET"].includes(err.cause?.code)) throw err;
      }
    }
    throw new Error("Backend did not start. Check MongoDB and backend/.env, then rerun npm run dev.");
  }
}

try {
  await start("backend", process.env.PORT || env.PORT || 5000, ["--watch", "server.js"]);
  await start("frontend", 5173, ["node_modules/vite/bin/vite.js", "--strictPort"]);
} catch (err) {
  stop();
  throw err;
}
