import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { startDictation } from "./src/components/dashboard/dictation.js";

function session() {
  const mics = [], words = [], reasons = [];
  class Mic {
    start() { mics.push(this); }
    stop() { this.stopped = true; }
    abort() { this.aborted = true; }
    say(transcript, isFinal) {
      this.onresult({ resultIndex: 0, results: [{ 0: { transcript }, isFinal }] });
    }
  }
  const control = startDictation(Mic, {
    append: text => words.push(text), partial() {}, finish: reason => reasons.push(reason),
  }, 0);
  return { control, mics, words, reasons };
}

test("pause preserves draft and manual stop accepts final words without restarting", async () => {
  const { control, mics, words, reasons } = session();
  mics[0].say("My project", false);
  mics[0].onerror({ error: "no-speech" });
  mics[0].onend();
  await wait(10);
  assert.equal(mics.length, 2);
  mics[1].say("was", false);
  control.stop();
  mics[1].say("was successful", true);
  mics[1].onend();
  await wait(10);
  assert.deepEqual(words, ["My project", "was successful"]);
  assert.deepEqual(reasons, [""]);
  assert.equal(mics.length, 2);
});

test("permission denial is actionable and never loops", () => {
  const { mics, reasons } = session();
  mics[0].onerror({ error: "not-allowed" });
  assert.match(reasons[0], /Microphone blocked/);
  assert.equal(mics[0].onend, null);
});

test("manual stop or unmount cancels a scheduled restart", async () => {
  for (const action of ["stop", "dispose"]) {
    const { control, mics } = session();
    mics[0].onend();
    control[action]();
    await wait(10);
    assert.equal(mics.length, 1);
  }
});

test("persistent network errors stop after bounded retries", async () => {
  const { mics, reasons } = session();
  for (let i = 0; i < 3; i++) {
    mics[i].onerror({ error: "network" });
    mics[i].onend();
    await wait(10);
  }
  assert.match(reasons[0], /internet/);
  assert.equal(mics.length, 3);
});
