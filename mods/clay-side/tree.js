const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };

export const rank = (status) => RANK[status] ?? 0;

const base = (path) => path.replace(/\/+$/, "").split("/").pop();

const mostUrgent = (list) => list.reduce((top, status) => (rank(status) > rank(top) ? status : top), null);

const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]\uFE0F?(?=\s)|(?!(?:\p{Emoji}\uFE0F|[#*]\u20E3))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();

export function elapsed(since, now) {
  if (typeof since !== "number" || !Number.isFinite(since)) return "";
  const minutes = Math.floor(Math.max(0, now - since) / 60000);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

export function sessionName(agent) {
  const pane = clean(agent.pane_name);
  if (pane) return pane;
  const tab = clean(agent.tab_name);
  if (tab && !/^\d+$/.test(tab)) return tab;
  const title = clean(agent.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((agent.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  if (title && title !== agent.address && !path && !title.includes("@")) return title;
  return clean(agent.space_name) || agent.program?.name || agent.address;
}

export function helperTree(terminals = []) {
  const families = new Map();
  for (const terminal of terminals) {
    if (!terminal.parent || terminal.state !== "live") continue;
    if (!families.has(terminal.parent)) families.set(terminal.parent, []);
    families.get(terminal.parent).push(terminal);
  }
  const walk = (parent, lead = []) => {
    const members = families.get(parent) ?? [];
    return members.flatMap((terminal, i) => {
      const last = i === members.length - 1;
      return [
        { terminal, status: helperStatus(terminal), lines: [...lead, last ? "last" : "mid"] },
        ...walk(terminal.address, [...lead, last ? "" : "pipe"]),
      ];
    });
  };
  return new Map([...families.keys()].map((address) => [address, walk(address)]));
}

function helperStatus(terminal) {
  if (terminal.status === "error") return "blocked";
  if (terminal.status === "done") return "idle";
  return terminal.status ?? "idle";
}

const chipsOf = (sessions) => ({
  blocked: sessions.filter((session) => session.status === "blocked").length,
  done: sessions.filter((session) => session.status === "done").length,
  working: sessions.filter((session) => session.status === "working").length,
  idle: sessions.filter((session) => session.status !== "blocked" && session.status !== "done"
    && session.status !== "working").length,
});

// Sessions of one space by the folder they work in (a repo's top, else the folder itself), the
// space's own folder first. A session whose folder is not known yet stays with the space's own.
export function folderGroups(sessions, folders = {}, home = null) {
  const own = home ?? "";
  const groups = new Map();
  for (const session of sessions) {
    const folder = folders[session.address] ?? null;
    const id = folder?.id ?? own;
    if (!groups.has(id)) groups.set(id, { id, name: null, linked: false, sessions: [] });
    const group = groups.get(id);
    if (folder && group.name === null) Object.assign(group, { name: folder.name, linked: folder.linked === true });
    group.sessions.push(session);
  }
  for (const group of groups.values()) group.name ??= group.id === own && own ? base(own) : null;
  return [...groups.values()].sort((a, b) =>
    (b.id === own) - (a.id === own) || (a.name ?? "").localeCompare(b.name ?? ""));
}

export function buildTree({
  spaces = [],
  agents = [],
  folders = {},
  terminals = [],
  machines = [],
  reconnecting = [],
  foldedSpaces = [],
  foldedMachines = [],
  colors = {},
  now = Date.now(),
  helpersFolded = false,
} = {}) {
  const helpers = helperTree(terminals);
  const foldedSpaceSet = new Set(foldedSpaces);
  const foldedMachineSet = new Set(foldedMachines);
  const down = new Set(reconnecting);
  const sessionsBySpace = new Map();
  const foldersBySpace = new Map();

  for (const entry of spaces) {
    const list = agents
      .filter((agent) => agent.space === entry.w.id)
      .map((agent) => {
        const kids = helpers.get(agent.address) ?? [];
        const status = mostUrgent([agent.status, ...kids.map((kid) => kid.status)]) ?? "idle";
        return {
          kind: "session",
          id: `agent:${agent.address}`,
          address: agent.address,
          spaceId: entry.w.id,
          worktree: entry.tree === true,
          name: sessionName(agent),
          status,
          ownStatus: agent.status,
          since: agent.since ?? null,
          elapsed: elapsed(agent.since, now),
          focused: agent.focused === true,
          seq: agent.seq ?? 0,
          helpers: kids,
        };
      });
    list.sort((a, b) => rank(b.status) - rank(a.status) || b.seq - a.seq);
    const byFolder = folderGroups(list, folders, entry.g?.top ?? entry.home ?? entry.w.folder ?? null);
    foldersBySpace.set(entry.w.id, byFolder.length > 1 ? byFolder : null);
    sessionsBySpace.set(entry.w.id, byFolder.flatMap((item) => item.sessions));
  }

  const names = new Set();
  for (const machine of machines) names.add(machine.name ?? null);
  for (const entry of spaces) names.add(entry.w.machine ?? null);
  for (const name of down) names.add(name);
  const machineNames = [
    ...(names.has(null) ? [null] : []),
    ...[...names].filter((name) => name !== null && !down.has(name)).sort(),
    ...[...names].filter((name) => name !== null && down.has(name)).sort(),
  ];
  const showMachines = machineNames.length > 1;
  const groups = showMachines
    ? machineNames.map((name) => ({ name, entries: spaces.filter((entry) => (entry.w.machine ?? null) === name) }))
    : [{ name: undefined, entries: spaces }];

  const rows = [];
  const allSessions = [...sessionsBySpace.values()].flat();
  for (const group of groups) {
    const groupSessions = group.entries.flatMap((entry) => sessionsBySpace.get(entry.w.id) ?? []);
    const info = group.name === undefined ? null : machines.find((machine) => (machine.name ?? null) === group.name);
    const connected = !down.has(group.name) && info?.connected !== false;
    const foldKey = group.name === undefined ? null : group.name === null ? "__local" : group.name;
    for (const session of groupSessions) session.machineKey = foldKey;
    if (showMachines) {
      rows.push({
        kind: "machine",
        id: `machine:${foldKey}`,
        foldKey,
        machine: group.name,
        name: group.name ?? "This computer",
        connected,
        folded: foldedMachineSet.has(foldKey),
        first: !rows.some((row) => row.kind === "machine"),
        chips: chipsOf(groupSessions),
      });
      if (foldedMachineSet.has(foldKey)) continue;
    }
    for (const entry of group.entries) {
      const sessions = sessionsBySpace.get(entry.w.id) ?? [];
      const folded = foldedSpaceSet.has(entry.w.id);
      rows.push({
        kind: "space",
        id: `space:${entry.w.id}`,
        spaceId: entry.w.id,
        machine: entry.w.machine ?? null,
        name: entry.w.name,
        active: entry.w.active === true,
        folded,
        dimmed: !connected,
        chips: chipsOf(sessions),
        worktree: entry.tree === true,
        git: entry.g ?? null,
        color: colors[entry.w.id] ?? null,
      });
      if (folded) continue;
      const byFolder = foldersBySpace.get(entry.w.id);
      const nest = byFolder ? 18 : 0;
      for (const session of sessions) {
        const folder = byFolder?.find((item) => item.sessions[0] === session);
        if (folder) {
          rows.push({
            kind: "folder",
            id: `folder:${entry.w.id}:${folder.id}`,
            spaceId: entry.w.id,
            name: folder.name ?? entry.g?.name ?? entry.w.name,
            linked: folder.linked || (folder.id === entry.g?.top && entry.g?.linked === true),
            indent: session.worktree ? 58 : 40,
            dimmed: !connected,
          });
        }
        rows.push({ ...session, indent: (session.worktree ? 62 : 44) + nest, dimmed: !connected });
        const forced = session.helpers.some((kid) => kid.status === "blocked");
        if (helpersFolded && !forced) continue;
        rows.push(...session.helpers.map((kid) => ({
          kind: "helper",
          id: `helper:${kid.terminal.address}`,
          address: kid.terminal.address,
          parentAddress: session.address,
          spaceId: session.spaceId,
          worktree: session.worktree,
          indent: 62 + nest,
          dimmed: !connected,
          name: clean(kid.terminal.name) || kid.terminal.template || kid.terminal.program?.name || kid.terminal.address,
          status: kid.status,
          lines: kid.lines,
        })));
      }
    }
  }

  return {
    rows,
    sessions: rows.filter((row) => row.kind === "session"),
    queue: groups.flatMap((group) => group.entries.flatMap((entry) => sessionsBySpace.get(entry.w.id) ?? [])),
    counts: chipsOf(allSessions),
    showMachines,
  };
}

export function nextSession(sessions, fromId, status) {
  if (!sessions.length) return null;
  const start = sessions.findIndex((session) => session.id === fromId);
  for (let step = 1; step <= sessions.length; step += 1) {
    const row = sessions[(start + step + sessions.length) % sessions.length];
    if (row.status === status) return row;
  }
  return null;
}

export function openFolds(session, foldedSpaces, foldedMachines) {
  const space = foldedSpaces.delete(session.spaceId);
  const machine = foldedMachines.delete(session.machineKey);
  return space || machine;
}
