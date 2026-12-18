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

const msaSpace = () => space("ds", null, { g: { name: "msa", top: "/r/msa" } });
const msaFolders = {
  "t-lane-a": { id: "/r/msa-cas", name: "msa-cas", linked: true },
  "t-lane-b": { id: "/r/msa-cas", name: "msa-cas", linked: true },
  "t-lane-c": { id: "/r", name: "r", linked: false },
  "t-one": { id: "/r/msa", name: "msa", linked: false },
  "t-two": { id: "/r/msa", name: "msa", linked: false },
};
const msaAgents = () => [
  agent("lane-a", "ds", "working", { seq: 9 }),
  agent("lane-b", "ds", "done", { seq: 8 }),
  agent("lane-c", "ds", "working", { seq: 7 }),
  agent("one", "ds", "working", { seq: 2 }),
  agent("two", "ds", "idle", { seq: 1 }),
];

test("a space whose sessions work in several folders groups them, its own folder first", () => {
  const tree = buildTree({ spaces: [msaSpace()], agents: msaAgents(), folders: msaFolders, now: NOW });
  const shape = tree.rows.slice(1).map((row) => (row.kind === "folder" ? `[${row.name}]` : row.address));
  assert.deepEqual(shape, ["[msa]", "t-one", "t-two", "[msa-cas]", "t-lane-b", "t-lane-a", "[r]", "t-lane-c"]);
  assert.equal(tree.rows.find((row) => row.kind === "folder" && row.name === "msa-cas").linked, true);
  assert.equal(tree.rows.find((row) => row.address === "t-one").indent, 62);
  assert.deepEqual(tree.queue.map((row) => row.address), ["t-one", "t-two", "t-lane-b", "t-lane-a", "t-lane-c"]);
});

test("a space whose sessions share one folder draws no folder rows", () => {
  const folders = { "t-one": msaFolders["t-one"], "t-two": msaFolders["t-two"] };
  const tree = buildTree({
    spaces: [msaSpace()],
    agents: msaAgents().filter((row) => row.address === "t-one" || row.address === "t-two"),
    folders,
    now: NOW,
  });
  assert.equal(tree.rows.some((row) => row.kind === "folder"), false);
  assert.equal(tree.rows.find((row) => row.address === "t-one").indent, 44);
});

test("a session whose folder is not known yet stays with the space's own folder", () => {
  const folders = { "t-lane-a": msaFolders["t-lane-a"] };
  const tree = buildTree({ spaces: [msaSpace()], agents: msaAgents().slice(0, 1).concat(msaAgents().slice(3, 4)), folders, now: NOW });
  const shape = tree.rows.slice(1).map((row) => (row.kind === "folder" ? `[${row.name}]` : row.address));
  assert.deepEqual(shape, ["[msa]", "t-one", "[msa-cas]", "t-lane-a"]);
});

test("a folder row reads the same whichever of its sessions sorts first", () => {
  const worktree = space("ds", null, { g: { name: "msa", top: "/r/msa-cas", linked: true } });
  const agents = [
    agent("unknown", "ds", "blocked", { seq: 9 }),
    agent("known", "ds", "working", { seq: 1 }),
    agent("other", "ds", "working", { seq: 0 }),
  ];
  const folders = {
    "t-known": { id: "/r/msa-cas", name: "msa-cas", linked: true },
    "t-other": { id: "/r/x", name: "x", linked: false },
  };
  const tree = buildTree({ spaces: [worktree], agents, folders, now: NOW });
  const own = tree.rows.find((row) => row.kind === "folder");
  assert.equal(own.name, "msa-cas");
  assert.equal(own.linked, true);
  const shape = tree.rows.slice(1).map((row) => (row.kind === "folder" ? `[${row.name}]` : row.address));
  assert.deepEqual(shape, ["[msa-cas]", "t-unknown", "t-known", "[x]", "t-other"]);
});

test("a space outside git still lists its own folder first", () => {
  const plain = space("notes", null, { home: "/x" });
  const agents = [agent("here", "notes", "working", { seq: 1 }), agent("away", "notes", "working", { seq: 2 })];
  const folders = { "t-here": { id: "/x", name: "x", linked: false }, "t-away": { id: "/a", name: "a", linked: false } };
  const tree = buildTree({ spaces: [plain], agents, folders, now: NOW });
  const shape = tree.rows.slice(1).map((row) => (row.kind === "folder" ? `[${row.name}]` : row.address));
  assert.deepEqual(shape, ["[x]", "t-here", "[a]", "t-away"]);
});
