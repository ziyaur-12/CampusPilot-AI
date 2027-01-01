import test from "node:test";
import assert from "node:assert/strict";
import { bank, tracks, paper } from "./utils/aptitudeBank.js";

test("aptitude templates have distinct options and worked solutions in every numeric variant", () => {
  for (let n=1; n<=9; n++) {
    const groups = bank(n);
    assert.deepEqual(groups.map(group => group.length), [20,20,20,20]);
    for (const q of groups.flat()) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4, q.prompt);
      assert.ok(q.choices.every(c => c.trim() && !/undefined|NaN/.test(c)));
      assert.ok(q.topic && q.section && q.explanation.length > 15);
    }
    const key = topic => Number(groups[0].find(q => q.topic === topic).choices[0]);
    assert.equal(key("Successive percentages"), 108+54*n);
    assert.equal(key("Profit and discount"), 50+10*n);
    assert.equal(key("Combinations"), (10+n)*(9+n)/2);
  }
});

test("all company and section sets preserve keys after shuffling and follow the advertised mix", () => {
  const groups = bank(1);
  const keys = new Map(Array.from({ length: 9 }, (_,i) => bank(i+1)).flat(2).map(q => [q.prompt, q.choices[0]]));
  for (const track of tracks) for (const size of [10,20]) {
    const items = paper(track,size);
    assert.equal(new Set(items.map(q => q.prompt)).size, size);
    assert.deepEqual(groups.map(g => items.filter(q => q.section === g[0].section).length),
      track.mix.map(n => n*size/10));
    for (const topic of track.focus) assert.ok(items.some(q => q.topic === topic), track.name + ' / ' + topic);
    for (const q of items) assert.equal(q.choices[q.correct], keys.get(q.prompt));
  }
});
