import test from "node:test";
import assert from "node:assert/strict";
import { demoTabs } from "./demo.js";

test("demo tabs list three invented tabs with one active", () => {
  const tabs = demoTabs();
  assert.deepEqual(tabs.map((tab) => tab.name), ["checkout-flow", "billing-worker", "notes"]);
  assert.deepEqual(tabs.map((tab) => tab.status), ["blocked", "working", "idle"]);
  assert.deepEqual(tabs.filter((tab) => tab.active).map((tab) => tab.name), ["checkout-flow"]);
  assert.equal(new Set(tabs.map((tab) => tab.id)).size, tabs.length);
});
