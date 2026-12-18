import test from "node:test";
import assert from "node:assert/strict";
import { buildTree, elapsed, nextSession, openFolds } from "./tree.js";
import { demoTree } from "./demo.js";

const NOW = 10_000_000;

const space = (id, machine = null, extra = {}) => ({
  w: { id, name: id, machine, active: false, folder: `/${id}`, branch: "main" },
  g: null,
  tree: false,
  ...extra,
});

const agent = (name, spaceId, status, extra = {}) => ({
  address: `t-${name}`,
  pane: `t-${name}`,
  space: spaceId,
  space_name: spaceId,
  tab: `t-${name}`,
  tab_name: name,
  status,
  since: NOW - 120000,
  seq: 1,
  title: name,
  pane_name: null,
  program: { name: "claude" },
  focused: false,
  ...extra,
});

test("elapsed shows minutes, hours and days", () => {
  assert.equal(elapsed(NOW - 20000, NOW), "<1m");
  assert.equal(elapsed(NOW - 2 * 60000, NOW), "2m");
  assert.equal(elapsed(NOW - 60 * 60000, NOW), "1h");
  assert.equal(elapsed(NOW - 3 * 86400000, NOW), "3d");
  assert.equal(elapsed(null, NOW), "");
});

test("an empty list has no rows and no counts", () => {
  const tree = buildTree({ now: NOW });
  assert.deepEqual(tree.rows, []);
  assert.deepEqual(tree.sessions, []);
  assert.deepEqual(tree.counts, { blocked: 0, done: 0, working: 0, idle: 0 });
  assert.equal(tree.showMachines, false);
});

test("one machine leaves out the machine level", () => {
  const tree = buildTree({
    spaces: [space("web")],
    agents: [agent("build", "web", "working")],
    machines: [{ name: null, connected: true }],
    now: NOW,
  });
  assert.equal(tree.showMachines, false);
  assert.deepEqual(tree.rows.map((row) => row.kind), ["space", "session"]);
});

test("two machines show a row for each, the reconnecting one last", () => {
  const tree = buildTree({
    spaces: [space("web", "studio"), space("infra", "box")],
    agents: [agent("build", "web", "working")],
    machines: [{ name: "studio", connected: true }, { name: "box", connected: false }],
    reconnecting: ["box"],
    now: NOW,
  });
  assert.equal(tree.showMachines, true);
  const machines = tree.rows.filter((row) => row.kind === "machine");
  assert.deepEqual(machines.map((row) => row.name), ["studio", "box"]);
  assert.deepEqual(machines.map((row) => row.connected), [true, false]);
  assert.deepEqual(machines.map((row) => row.first), [true, false]);
});

test("an expanded offline machine dims its spaces, sessions and helpers", () => {
  const tree = buildTree({
    spaces: [space("web", "studio"), space("infra", "box")],
    agents: [agent("build", "web", "working"), agent("deploy", "infra", "done")],
    terminals: [{ address: "h-lint", parent: "t-deploy", state: "live", status: "idle", name: "lint" }],
    machines: [{ name: "studio", connected: true }, { name: "box", connected: false }],
    reconnecting: ["box"],
    now: NOW,
  });
  const pick = (kind, test) => tree.rows.find((row) => row.kind === kind && test(row));
  assert.equal(pick("space", (row) => row.name === "web").dimmed, false);
  assert.equal(pick("session", (row) => row.address === "t-build").dimmed, false);
  assert.equal(pick("space", (row) => row.name === "infra").dimmed, true);
  assert.equal(pick("session", (row) => row.address === "t-deploy").dimmed, true);
  assert.equal(pick("helper", () => true).dimmed, true);
});

test("a folded space keeps its counts as chips and hides its sessions", () => {
  const tree = buildTree({
    spaces: [space("web")],
    agents: [
      agent("one", "web", "blocked", { seq: 3 }),
      agent("two", "web", "blocked", { seq: 2 }),
      agent("three", "web", "done", { seq: 1 }),
    ],
    foldedSpaces: ["web"],
    now: NOW,
  });
  assert.equal(tree.rows.length, 1);
  assert.deepEqual(tree.rows[0].chips, { blocked: 2, done: 1, working: 0, idle: 0 });
  assert.equal(tree.counts.blocked, 2);
  assert.equal(tree.counts.done, 1);
});

test("a folded machine counts every session under it", () => {
  const tree = buildTree({
    spaces: [space("web", "studio"), space("api", "studio"), space("infra", "box")],
    agents: [
      agent("one", "web", "blocked"),
      agent("two", "api", "done"),
      agent("three", "infra", "blocked"),
    ],
    machines: [{ name: "studio", connected: true }, { name: "box", connected: true }],
    foldedMachines: ["studio"],
    now: NOW,
  });
  const studio = tree.rows.find((row) => row.kind === "machine" && row.name === "studio");
  assert.deepEqual(studio.chips, { blocked: 1, done: 1, working: 0, idle: 0 });
  assert.equal(tree.rows.filter((row) => row.spaceId === "web").length, 0);
});

test("a folded space counts working and idle sessions too", () => {
  const tree = buildTree({
    spaces: [space("web")],
    agents: [
      agent("one", "web", "done"),
      agent("two", "web", "working"),
      agent("three", "web", "working"),
      agent("four", "web", "idle"),
    ],
    foldedSpaces: ["web"],
    now: NOW,
  });
  assert.deepEqual(tree.rows[0].chips, { blocked: 0, done: 1, working: 2, idle: 1 });
});

test("the jump queue keeps sessions hidden by folds and says which fold hides them", () => {
  const tree = buildTree({
    spaces: [space("web", "studio"), space("api"), space("infra", "studio")],
    agents: [
      agent("build", "api", "working"),
      agent("ship", "web", "done"),
      agent("deploy", "infra", "done"),
    ],
    machines: [{ name: "studio", connected: true }],
    foldedSpaces: ["api"],
    foldedMachines: ["studio"],
    now: NOW,
  });
  assert.equal(tree.sessions.length, 0);
  assert.deepEqual(tree.queue.map((row) => row.address), ["t-build", "t-ship", "t-deploy"]);
  assert.deepEqual(tree.queue.map((row) => row.machineKey), ["__local", "studio", "studio"]);
  assert.equal(nextSession(tree.queue, null, "done").address, "t-ship");
});

test("a helper rolls its status up to its session", () => {
  const tree = buildTree({
    spaces: [space("web")],
    agents: [agent("build", "web", "working")],
    terminals: [{ address: "h-lint", parent: "t-build", state: "live", status: "error", name: "lint" }],
    helpersFolded: true,
    now: NOW,
  });
  const session = tree.rows.find((row) => row.kind === "session");
  assert.equal(session.status, "blocked");
  const helper = tree.rows.find((row) => row.kind === "helper");
  assert.equal(helper.status, "blocked");
  assert.equal(tree.counts.blocked, 1);
});

test("next goes forward in display order and wraps", () => {
  const sessions = [
    { id: "a", status: "blocked" },
    { id: "b", status: "done" },
    { id: "c", status: "blocked" },
  ];
  assert.equal(nextSession(sessions, "c", "blocked").id, "a");
  assert.equal(nextSession(sessions, "a", "blocked").id, "c");
  assert.equal(nextSession(sessions, "a", "done").id, "b");
  assert.equal(nextSession(sessions, "b", "done").id, "b");
  assert.equal(nextSession(sessions, null, "blocked").id, "a");
  assert.equal(nextSession([], "a", "blocked"), null);
});

test("the demo tree has two machines and starts with the folded space and machine", () => {
  const tree = demoTree(NOW);
  const machines = tree.rows.filter((row) => row.kind === "machine");
  assert.deepEqual(machines.map((row) => row.name), ["studio-mac", "build-box"]);
  const box = machines.find((row) => row.name === "build-box");
  assert.equal(box.connected, false);
  assert.equal(box.folded, true);
  assert.equal(box.chips.done, 1);
  const api = tree.rows.find((row) => row.kind === "space" && row.name === "api");
  assert.equal(api.folded, true);
  assert.equal(api.chips.blocked, 1);
  assert.equal(api.chips.done, 1);
  assert.equal(tree.counts.blocked, 3);
  assert.equal(tree.counts.done, 2);
  assert.equal(tree.rows.filter((row) => row.kind === "helper").length, 1);
  assert.equal(tree.rows.find((row) => row.kind === "session" && row.worktree).indent, 62);
});

test("the demo shows the offline machine expanded when its folds are removed", () => {
  const tree = demoTree(NOW, { foldedMachines: [] });
  const box = tree.rows.find((row) => row.kind === "machine" && row.name === "build-box");
  assert.equal(box.folded, false);
  assert.equal(tree.rows.find((row) => row.kind === "space" && row.name === "infra").dimmed, true);
  assert.equal(tree.rows.filter((row) => row.kind === "session").length, 8);
});

test("sessions under a worktree space indent further", () => {
  const tree = buildTree({
    spaces: [{ ...space("web"), tree: true }],
    agents: [agent("build", "web", "working")],
    now: NOW,
  });
  const session = tree.rows.find((row) => row.kind === "session");
  assert.equal(session.indent, 62);
});

test("opening folds for a jump target unfolds its space and its machine", () => {
  const target = { spaceId: "web", machineKey: "studio" };
  const spaces = new Set(["web", "api"]);
  const machines = new Set(["studio", "box"]);
  assert.equal(openFolds(target, spaces, machines), true);
  assert.deepEqual([...spaces], ["api"]);
  assert.deepEqual([...machines], ["box"]);
  assert.equal(openFolds(target, spaces, machines), false);
});

test("opening folds touches only the fold that hides the target", () => {
  const spaceOnly = new Set(["web"]);
  const noMachines = new Set();
  assert.equal(openFolds({ spaceId: "web", machineKey: null }, spaceOnly, noMachines), true);
  assert.equal(spaceOnly.size, 0);
  const machineOnly = new Set(["studio"]);
  assert.equal(openFolds({ spaceId: "web", machineKey: "studio" }, new Set(), machineOnly), true);
  assert.equal(machineOnly.size, 0);
  assert.equal(openFolds({ spaceId: "web", machineKey: null }, new Set(["api"]), new Set(["box"])), false);
});
