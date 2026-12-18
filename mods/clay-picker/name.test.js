import test from "node:test";
import assert from "node:assert/strict";
import { tabLabel } from "./name.js";

const tab = (name, named = false) => ({ name, named });

test("an unnamed tab reads as the session in it, not its number", () => {
  assert.equal(tabLabel(tab("3"), [{ address: "t1", title: "msa-1218-02" }]), "msa-1218-02");
});

test("a named tab keeps its name", () => {
  assert.equal(tabLabel(tab("fix login", true), [{ address: "t1", title: "msa-1218-02" }]), "fix login");
});

test("a tab with no agent keeps its number", () => {
  assert.equal(tabLabel(tab("2"), []), "2");
});

test("a tab with two agents names both", () => {
  const agents = [{ address: "t1", pane_name: "api" }, { address: "t2", pane_name: "web" }];
  assert.equal(tabLabel(tab("4"), agents), "api · web");
});
