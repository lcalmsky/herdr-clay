// Same naming as clay-side/tree.js, so a session reads the same in the sidebar and in Go to.
const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]\uFE0F?(?=\s)|(?!(?:\p{Emoji}\uFE0F|[#*]\u20E3))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();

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

export function tabLabel(tab, agents = []) {
  if (tab.named || !agents.length) return tab.name;
  return agents.map(sessionName).join(" · ");
}
