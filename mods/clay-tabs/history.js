// The terminals visited, oldest first, for ⌘[ / ⌘]: like a browser's back and forward.
export const HISTORY_MAX = 50;

/** Records a visit. Visiting after stepping back drops the forward part, as a browser does. */
export function visitHistory(history, terminal) {
  if (!terminal || history.list[history.at] === terminal) return history;
  let list = [...history.list.slice(0, history.at + 1), terminal];
  if (list.length > HISTORY_MAX) list = list.slice(list.length - HISTORY_MAX);
  return { list, at: list.length - 1 };
}

/** Steps back (-1) or forward (+1), skipping terminals that are gone and the current one. */
export function stepHistory(history, delta, alive) {
  const { list, at } = history;
  for (let index = at + delta; index >= 0 && index < list.length; index += delta) {
    const terminal = list[index];
    if (alive.has(terminal) && terminal !== list[at]) return { history: { list, at: index }, target: terminal };
  }
  return { history, target: null };
}
