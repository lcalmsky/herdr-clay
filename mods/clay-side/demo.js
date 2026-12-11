import { buildTree } from "./tree.js";

const MINUTE = 60000;

const SPACES = [
  { id: "web-app", machine: "studio-mac", branch: "feat/checkout", color: "ansi4", active: false },
  { id: "api", machine: "studio-mac", branch: "main", color: "ansi2", active: false },
  { id: "design-kit", machine: "studio-mac", branch: "main", color: "ansi5", active: true },
  { id: "checkout-fix", machine: "studio-mac", branch: "feat/checkout", color: "ansi1", active: false, worktree: true },
  { id: "infra", machine: "build-box", branch: "deploy/pipeline", color: "ansi6", active: false },
  { id: "notes", machine: "build-box", branch: "main", color: "ansi3", active: false },
];

const SESSIONS = [
  { name: "checkout-flow", space: "web-app", status: "blocked", age: 2, seq: 9 },
  { name: "billing-worker", space: "web-app", status: "working", age: 12, seq: 8 },
  { name: "auth-service", space: "api", status: "done", age: 5, seq: 7 },
  { name: "mail-digest", space: "api", status: "blocked", age: 19, seq: 6 },
  { name: "token-audit", space: "design-kit", status: "blocked", age: 8, seq: 5 },
  { name: "palette-sync", space: "design-kit", status: "working", age: 0, seq: 4, focused: true },
  { name: "checkout-tests", space: "checkout-fix", status: "working", age: 6, seq: 3 },
  { name: "deploy-watch", space: "infra", status: "done", age: 3, seq: 2 },
  { name: "backup-job", space: "infra", status: "idle", age: 120, seq: 1 },
  { name: "release-notes", space: "notes", status: "working", age: 25, seq: 0 },
];

const HELPERS = [
  { name: "grep-logs", parent: "auth-service", status: "idle" },
  { name: "figma-export", parent: "palette-sync", status: "working" },
];

export const DEMO_FOLDS = { spaces: ["api"], machines: ["build-box"] };

export function demoTree(now = Date.now(), { foldedSpaces = DEMO_FOLDS.spaces, foldedMachines = DEMO_FOLDS.machines } = {}) {
  const machineOf = Object.fromEntries(SPACES.map((space) => [space.id, space.machine]));
  const spaceOf = Object.fromEntries(SESSIONS.map((session) => [session.name, session.space]));
  const address = (name, space) => `${machineOf[space]}/${name}`;
  const spaces = SPACES.map((space) => ({
    w: {
      id: space.id,
      name: space.id,
      machine: space.machine,
      folder: `/work/${space.id}`,
      branch: space.branch,
      active: space.active,
    },
    g: { name: space.id, branch: space.branch, ahead: space.ahead ?? 0, behind: space.behind ?? 0 },
    tree: space.worktree === true,
  }));
  const agents = SESSIONS.map((session) => ({
    address: address(session.name, session.space),
    pane: address(session.name, session.space),
    space: session.space,
    space_name: session.space,
    tab: address(session.name, session.space),
    tab_index: session.seq,
    tab_name: session.name,
    status: session.status,
    since: now - session.age * MINUTE,
    app: "claude-code",
    program: { name: "claude" },
    title: session.name,
    pane_name: null,
    seq: session.seq,
    pinned: false,
    focused: session.focused === true,
  }));
  const terminals = HELPERS.map((helper) => ({
    address: address(helper.name, spaceOf[helper.parent]),
    parent: address(helper.parent, spaceOf[helper.parent]),
    state: "live",
    status: helper.status,
    name: helper.name,
    template: null,
    program: { name: "claude" },
  }));
  const colors = Object.fromEntries(SPACES.map((space) => [space.id, space.color]));
  return buildTree({
    spaces,
    agents,
    terminals,
    machines: [
      { name: "studio-mac", connected: true },
      { name: "build-box", connected: false },
    ],
    reconnecting: ["build-box"],
    foldedSpaces,
    foldedMachines,
    colors,
    now,
  });
}
