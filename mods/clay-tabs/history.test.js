import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORY_MAX, stepHistory, visitHistory } from "./history.js";

const empty = { list: [], at: -1 };
const visit = (...terminals) => terminals.reduce(visitHistory, empty);

test("visits are recorded once in order", () => {
  assert.deepEqual(visit("t1", "t2", "t2", "t3"), { list: ["t1", "t2", "t3"], at: 2 });
});

test("back and forward walk the visits", () => {
  const alive = new Set(["t1", "t2", "t3"]);
  const back = stepHistory(visit("t1", "t2", "t3"), -1, alive);
  assert.equal(back.target, "t2");
  const again = stepHistory(back.history, -1, alive);
  assert.equal(again.target, "t1");
  assert.equal(stepHistory(again.history, -1, alive).target, null);
  assert.equal(stepHistory(again.history, 1, alive).target, "t2");
});

test("a closed terminal is skipped", () => {
  const { target } = stepHistory(visit("t1", "t2", "t3"), -1, new Set(["t1", "t3"]));
  assert.equal(target, "t1");
});

test("a new visit after stepping back drops the forward part", () => {
  const back = stepHistory(visit("t1", "t2", "t3"), -1, new Set(["t1", "t2", "t3"])).history;
  assert.deepEqual(visitHistory(back, "t4"), { list: ["t1", "t2", "t4"], at: 2 });
});

test("the history keeps the latest visits only", () => {
  const many = visit(...Array.from({ length: HISTORY_MAX + 5 }, (_, i) => `t${i}`));
  assert.equal(many.list.length, HISTORY_MAX);
  assert.equal(many.list[0], "t5");
});

test("a step whose only live target is the current terminal stays put", () => {
  const { history, target } = stepHistory(visit("t1", "t2", "t1"), -1, new Set(["t1"]));
  assert.equal(target, null);
  assert.deepEqual(history, { list: ["t1", "t2", "t1"], at: 2 });
});
