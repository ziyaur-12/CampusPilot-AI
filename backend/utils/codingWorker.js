import { parentPort, workerData } from "node:worker_threads";
import { getQuickJS } from "quickjs-emscripten";

const engine = await getQuickJS();
const { code, inputs } = workerData;
const results = [];
for (const input of inputs) {
  const vm = engine.newContext();
  try {
    const deadline = Date.now() + 300;
    vm.runtime.setMemoryLimit(16 * 1024 * 1024);
    vm.runtime.setMaxStackSize(512 * 1024);
    vm.runtime.setInterruptHandler(() => Date.now() >= deadline);
    const result = vm.evalCode(code + "\n;solve(" + JSON.stringify(input) + ")");
    if (result.error) {
      result.error.dispose();
      results.push({ error: Date.now() >= deadline ? "Time limit exceeded" : "Check your syntax and solve function." });
    } else {
      const value = vm.typeof(result.value) === "number" ? vm.getNumber(result.value) : NaN;
      result.value.dispose();
      results.push(Number.isSafeInteger(value) ? { value } : { error: "Return an integer from solve." });
    }
  } finally { vm.dispose(); }
}
parentPort.postMessage(results);
