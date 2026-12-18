import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import {
  agents, checking, focused, keys, layout, layoutOptions, machines, nextCommand, openOverlay, panes, props, run, setShared,
  settings, shared, spaces, terminals, theme, window,
} from "herdr";
import { DEFAULT_COLOR, PALETTE, STRONG, SpaceList, markFill } from "./spaces.js";
import { SidebarMenu, formatShortcut } from "./menus.js";
import {
  DEFAULT_SIDEBAR_WIDTH, SIDEBAR, expanded, findNode, rememberWidth, sidebarMode, toggleSidebar,
} from "./sidebar.js";
import { buildTree, nextSession, openFolds } from "./tree.js";
import { DEMO_FOLDS, demoTree } from "./demo.js";
import { avatar, chip, iconPath, keycap, rowColors, statusMark, topLine } from "./status.js";

const FOCUS_WATCH_MS = 200;

export default class ClaySide extends View {
  init(_props, cx) {
    const options = props() ?? {};
    if (options.menu) {
      this.menu = new SidebarMenu(options, cx);
      return;
    }
    this.part = options.part ?? "tree";
    this.demo = options.demo === true;
    this.demoExpandOffline = options.demoExpandOffline === true;
    this.handle = cx.focus_handle();
    this.cursorId = null;
    this.keyboard = false;
    this.pressed = null;
    this.over = null;
    this.foldedSpaces = new Set(this.demo ? DEMO_FOLDS.spaces : this.loadFolds("clay.folded.spaces"));
    this.foldedMachines = new Set(this.demo
      ? (this.demoExpandOffline ? [] : DEMO_FOLDS.machines)
      : this.loadFolds("clay.folded.machines"));
    if (this.part === "tree") {
      this.scroll = ScrollHandle.new();
      if (!checking()) this.spaces = new SpaceList(cx, true);
    }
    if (checking()) return;
    if (this.part === "tree") {
      cx.spawn(async (cx) => {
        for (;;) {
          const command = await nextCommand();
          this.command(command, cx);
          cx.notify();
        }
      });
      cx.timer.every(30000, (cx) => {
        if (window()?.visible) cx.notify();
      });
      // GPUI tells a view nothing when its focus leaves, so the cursor tint is checked on this beat.
      cx.timer.every(FOCUS_WATCH_MS, (cx) => {
        if (window()?.visible && this.handle.is_focused() !== this.keyboard) cx.notify();
      });
    }
  }

  loadFolds(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  saveFolds() {
    if (this.demo || checking()) return;
    try {
      localStorage.setItem("clay.folded.spaces", JSON.stringify([...this.foldedSpaces]));
      localStorage.setItem("clay.folded.machines", JSON.stringify([...this.foldedMachines]));
    } catch {}
  }

  command(raw, cx) {
    if (this.part !== "tree") return;
    const name = String(raw).replace(/^clay-side[.:]/, "");
    if (name === "toggle") {
      if (this.handle.is_focused()) this.leaveTree();
      else {
        this.syncCursor();
        this.handle.focus();
        cx.notify();
      }
    } else if (name === "next_turn") this.jump("blocked", cx);
    else if (name === "next_done") this.jump("done", cx);
  }

  button(t, id, glyph, label, action) {
    return h_flex().id(id).size(26).flex_none().items_center().justify_center().rounded(8)
      .text_color(t.dim).hover((s) => s.bg(t.raised).text_color(t.foreground)).cursor_pointer().tooltip(label)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action)
      .child(svg(iconPath(glyph)).size(15).flex_none());
  }

  search(t, mac, width) {
    const hint = formatShortcut(keys().find((k) => k.section === "global" && k.action === "app.palette")?.keys, mac);
    return h_flex().id("clay-search").h(28).flex_1().min_w(0).items_center().px(9).gap(8).rounded(9)
      .bg(t.raised).text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => run("app.palette"))
      .child(svg(iconPath("search")).size(14).flex_none())
      .child(div().flex_1().min_w(0).truncate().text_size(12.5).child("Search or run"))
      .when(Boolean(hint) && width >= 210, (el) => el.child(div().flex_none().text_size(11).child(hint)));
  }

  top(t, narrow, mac, width) {
    const label = narrow ? "Expand sidebar" : sidebarMode() === "hide" ? "Hide sidebar" : "Fold sidebar";
    const toggle = this.button(t, "clay-sidebar-toggle", "sidebar", label, toggleSidebar);
    const hasLights = mac && !window()?.fullscreen;
    if (narrow) {
      const rail = h_flex().size_full().justify_center().items_center();
      return hasLights && window()?.titlebar === "none" ? rail : rail.pt(11).child(toggle);
    }
    if (hasLights) return h_flex().size_full().pt(11).pr(8).items_center().justify_end().child(toggle);
    return h_flex().size_full().pt(11).pl(10).pr(8).gap(6).items_center()
      .child(this.search(t, mac, width)).child(toggle);
  }

  footer(t, narrow) {
    const newSpace = h_flex().id("clay-new-space").h(26).min_w(0).px(8).gap(7).flex_none().items_center().rounded(8)
      .text_size(12.5).text_color(t.muted).hover((s) => s.bg(t.raised).text_color(t.foreground)).cursor_pointer()
      .on_click(() => run("space.new"))
      .child(svg(iconPath("plus")).size(13).flex_none())
      .when(!narrow, (el) => el.child("New space"));
    return h_flex().size_full().px(8).items_center().justify_between()
      .child(newSpace)
      .child(this.button(t, "clay-settings", "settings", "Settings", () => run("app.settings")));
  }

  render(cx) {
    const t = theme();
    if (this.menu) return this.menu.render(t);
    const root = layout();
    const node = findNode(root, SIDEBAR.id);
    const width = node?.size?.px ?? DEFAULT_SIDEBAR_WIDTH;
    const narrow = !expanded(width);
    if (this.part === "top") {
      rememberWidth(root, node);
      return this.top(t, narrow, window()?.platform === "macos", width);
    }
    if (this.part === "foot") return this.footer(t, narrow);
    return this.treeView(t, narrow, cx);
  }

  treeView(t, narrow, cx) {
    const dark = settings()?.dark === true;
    const now = Date.now();
    const model = this.buildModel(now);
    this.model = model;
    this.keyboard = this.handle.is_focused();
    if (this.cursorId && !model.rows.some((row) => row.id === this.cursorId)) this.cursorId = null;
    const last = focused()?.terminal;
    if (last) this.lastTerminal = last;
    return v_flex().id("clay-tree").size_full().min_h(0).text_size(13)
      .track_focus(this.handle)
      .on_key_down((event, cx) => this.onKey(event, cx))
      .on_window_mouse_move((event, cx) => {
        if (event.pressed_button !== "left") this.cancelDrag(cx);
      })
      .on_mouse_up("left", (_event, cx) => this.cancelDrag(cx))
      .child(v_flex().flex_none().pt(6).gap(6).children([
        this.queueRow(t, "blocked", model.counts.blocked, dark),
        this.queueRow(t, "done", model.counts.done, dark),
      ]))
      .child(v_flex().id("clay-tree-list").flex_1().min_h(0).pt(4).px(8).gap(2).overflow_y_scrollbar().mode("hover")
        .track_scroll(this.scroll)
        .children(model.rows.length
          ? model.rows.map((row) => this.row(t, row, dark, narrow, cx))
          : [div().px(16).py(10).text_size(12).text_color(t.dim).child("No spaces yet.")]));
  }

  buildModel(now) {
    if (this.demo) return demoTree(now, { foldedSpaces: [...this.foldedSpaces], foldedMachines: [...this.foldedMachines] });
    return checking() ? buildTree({ now }) : this.liveModel(now);
  }

  liveModel(now) {
    const list = spaces();
    const ps = panes();
    const ordered = this.spaces?.ordered(list, machines(), ps) ?? [];
    return buildTree({
      spaces: ordered,
      agents: agents(),
      folders: this.spaces?.folders(list, ps) ?? {},
      terminals: terminals(),
      machines: this.machineInfo(),
      reconnecting: Object.keys(this.spaces?.reconnecting ?? {}),
      foldedSpaces: [...this.foldedSpaces],
      foldedMachines: [...this.foldedMachines],
      colors: this.spaceColors(list),
      now,
      helpersFolded: layoutOptions()?.helpers === "folded",
    });
  }

  machineInfo() {
    const byName = new Map();
    for (const machine of machines()) {
      byName.set(machine.name ?? null, { name: machine.name ?? null, connected: machine.layout !== "unavailable" });
    }
    for (const machine of this.spaces?.machines ?? []) {
      if (!machine.state) continue;
      byName.set(machine.name ?? null, { name: machine.name ?? null, connected: machine.state === "connected" });
    }
    byName.set(null, { name: null, connected: true });
    for (const name of Object.keys(this.spaces?.reconnecting ?? {})) byName.set(name, { name, connected: false });
    return [...byName.values()];
  }

  spaceColors(list) {
    const chosen = { ...(shared("space.colors") ?? {}) };
    const counts = new Map(PALETTE.map(([token]) => [token, 0]));
    for (const color of Object.values(chosen)) if (counts.has(color)) counts.set(color, counts.get(color) + 1);
    let changed = false;
    for (const space of list) {
      if (chosen[space.id] || space.name === "~") continue;
      let color = DEFAULT_COLOR;
      for (const [token, count] of counts) if (count < counts.get(color)) color = token;
      chosen[space.id] = color;
      counts.set(color, counts.get(color) + 1);
      changed = true;
    }
    if (changed && !checking()) setShared("space.colors", chosen);
    return chosen;
  }

  overlay(t, id, dark, visible, background, shadow, keyboard) {
    // While the tree has the keyboard, the cursor takes the focused pane header's tint: no outline (P-EMPH-1).
    if (keyboard) background = dark ? "#5B4F94" : "#DFD5FF";
    return div().id(`clay-overlay-${id}`).absolute().left(0).right(0).top(0).bottom(0).rounded(12)
      .opacity(visible ? 1 : 0)
      .when(visible && Boolean(background), (el) => el.bg(rowColors(dark).highlight))
      .when(visible && shadow === "lg", (el) => el.shadow_lg())
      .when(visible && shadow === "md", (el) => el.shadow_md())
      .transition("opacity", { duration: 120 })
      .when(visible && Boolean(background), (el) => el.child(topLine(background)));
  }

  queueRow(t, kind, count, dark) {
    const ink = rowColors(dark);
    const blocked = kind === "blocked";
    return h_flex().id(`clay-queue-${kind}`).relative().h(32).mx(8).flex_none().rounded(12).px(10).gap(8).items_center()
      .opacity(count > 0 ? 1 : 0.5).cursor_pointer()
      .on_click((_event, cx) => this.jump(blocked ? "blocked" : "done", cx))
      .child(div().absolute().left(0).right(0).top(0).bottom(0).rounded(12)
        .bg(ink.highlight).shadow_md().child(topLine(blocked ? ink.blockedCard : ink.doneCard)))
      .child(statusMark(t, blocked ? "blocked" : "done", 16, dark, this.demo))
      .child(div().relative().text_size(13).font_bold().text_color(blocked ? ink.blockedText : ink.doneText).child(String(count)))
      .child(div().relative().flex_1().truncate().text_size(13).font_semibold()
        .text_color(blocked ? ink.blockedText : ink.doneText).child(blocked ? "Needs you" : "Done"))
      .child(keycap(t, blocked ? "Space" : "⇧Space", dark));
  }

  row(t, row, dark, narrow, cx) {
    switch (row.kind) {
      case "machine": return this.machineRow(t, row, dark, cx);
      case "space": return this.spaceRow(t, row, dark, cx);
      case "folder": return this.folderRow(t, row, dark);
      case "session": return this.sessionRow(t, row, dark, cx);
      case "helper": return this.helperRow(t, row, dark, cx);
      default: return div();
    }
  }

  machineRow(t, row, dark, cx) {
    const cursor = this.cursorId === row.id;
    return h_flex().id(`clay-machine-${row.foldKey}`).relative().h(28).pl(8).pr(8).gap(7).flex_none().rounded(12)
      .items_center().opacity(row.connected ? 1 : 0.62).cursor_pointer()
      .when(!row.first, (el) => el.mt(8))
      .on_click((_event, cx) => {
        this.cursorId = row.id;
        this.toggleFold(row);
        cx.notify();
      })
      .child(this.overlay(t, row.id, dark, cursor, t.raised, "lg", cursor && this.keyboard))
      .child(svg(iconPath(row.folded ? "chevron-right" : "chevron-down")).size(12).flex_none().text_color(t.dim))
      .child(svg(iconPath(row.machine ? "server" : "monitor")).size(13).flex_none().text_color(t.dim))
      .child(div().flex_1().min_w(0).truncate().text_size(12).font_semibold()
        .text_color(rowColors(dark).machineText).child(row.name))
      .when(!row.connected, (el) => el.child(div().flex_none().text_size(12).text_color(t.muted).child("Reconnecting")))
      .when(row.connected && row.folded, (el) => el.child(this.chips(t, row.chips, dark)));
  }

  spaceRow(t, row, dark, cx) {
    const cursor = this.cursorId === row.id;
    const fill = STRONG[row.color ?? DEFAULT_COLOR] ?? markFill(t, row.color ?? DEFAULT_COLOR);
    const ghost = this.pressed !== null && this.pressed !== row.spaceId;
    const drop = this.pressed !== null && this.over === row.spaceId && this.pressed !== row.spaceId;
    const fade = ghost ? 0.5 : row.dimmed ? 0.62 : 1;
    return h_flex().id(`clay-space-${row.spaceId}`).relative().h(30).pl(18).pr(8).gap(7).flex_none().rounded(12)
      .items_center().mt(4).opacity(fade)
      .on_mouse_down("left", () => {
        this.pressed = row.spaceId;
        this.over = row.spaceId;
      })
      .on_mouse_move((_event, cx) => {
        if (this.pressed === null) return;
        const over = this.sameMachine(this.pressed, row.spaceId) ? row.spaceId : null;
        if (this.over !== over) {
          this.over = over;
          cx.notify();
        }
      })
      .on_mouse_up("left", (_event, cx) => this.releaseSpace(row.spaceId, cx))
      .on_mouse_down("right", () => {
        if (this.demo) return;
        this.cursorId = row.id;
        openOverlay({ mod: "clay-side", kind: "popup", width: 216, height: 260,
          props: { menu: "space", space: row.spaceId } });
      })
      .child(this.overlay(t, row.id, dark, cursor, t.raised, "lg", cursor && this.keyboard))
      .when(drop, (el) => el.child(div().absolute().left(12).right(12).top(0).h(2).rounded(1).bg(t.accent)))
      .child(this.foldButton(t, row, `clay-fold-${row.spaceId}`))
      .child(row.worktree
        ? svg(iconPath("branch")).size(13).flex_none().text_color(t.dim)
        : avatar(t, fill, row.name, dark))
      .child(div().flex_1().min_w(40).truncate().text_size(13).font_semibold()
        .text_color(t.foreground).child(row.name))
      .when(row.folded, (el) => el.child(this.chips(t, row.chips, dark)))
      .when(!row.folded, (el) => el.child(this.gitTail(t, row)));
  }

  foldButton(t, row, id) {
    return div().id(id).size(18).flex_none().flex().items_center().justify_center().rounded(5)
      .text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
      .on_mouse_down("left", (_event, cx) => cx.stop_propagation())
      .on_click((_event, cx) => {
        this.cursorId = row.id;
        this.toggleFold(row);
        cx.notify();
      })
      .child(svg(iconPath(row.folded ? "chevron-right" : "chevron-down")).size(12).flex_none());
  }

  gitTail(t, row) {
    const git = row.git;
    if (!git) return div().flex_1();
    const name = (row.name ?? "").toLowerCase();
    const raw = git.branch ?? "detached";
    const branch = raw.toLowerCase() === name || raw === "main" || raw === "master" ? "" : raw;
    const repo = !git.linked && git.name && git.name.toLowerCase() !== name ? git.name : "";
    const text = [repo, branch].filter(Boolean).join(" · ");
    return h_flex().flex_none().gap(5).items_center().text_size(12).text_color(t.muted)
      .when(Boolean(text), (el) => el.child(div().max_w(96).truncate().font_family("JetBrains Mono").child(text)))
      .when((git.ahead ?? 0) > 0, (el) => el.child(div().flex_none().child(`↑${git.ahead}`)))
      .when((git.behind ?? 0) > 0, (el) => el.child(div().flex_none().child(`↓${git.behind}`)));
  }

  chips(t, counts, dark) {
    return h_flex().gap(4).flex_none().children([
      counts.blocked > 0 ? chip(t, "blocked", counts.blocked, dark, this.demo) : null,
      counts.done > 0 ? chip(t, "done", counts.done, dark, this.demo) : null,
      counts.working + counts.idle > 0
        ? chip(t, counts.working > 0 ? "working" : "idle", counts.working + counts.idle, dark, this.demo)
        : null,
    ].filter(Boolean));
  }

  folderRow(t, row, dark) {
    const cursor = this.cursorId === row.id;
    return h_flex().id(`clay-folder-${row.id}`).relative().h(24).pl(row.indent).pr(8).gap(6).flex_none().rounded(12)
      .items_center().opacity(row.dimmed ? 0.62 : 1)
      .child(this.overlay(t, row.id, dark, cursor, t.raised, "lg", cursor && this.keyboard))
      .child(div().relative().w(12).flex_none().when(row.linked,
        (el) => el.child(svg(iconPath("branch")).size(12).flex_none().text_color(t.dim))))
      .child(div().relative().flex_1().min_w(0).truncate().text_size(11.5).font_family("JetBrains Mono")
        .text_color(t.dim).child(row.name));
  }

  sessionRow(t, row, dark, cx) {
    const cursor = this.cursorId === row.id;
    const ink = rowColors(dark);
    const blocked = row.status === "blocked";
    const background = cursor
      ? blocked ? ink.blockedLift : t.raised
      : blocked ? ink.blockedCard : row.focused ? t.surface : null;
    const shadow = cursor ? "lg" : background ? "md" : null;
    return h_flex().id(`clay-session-${row.address}`).relative().h(blocked ? 44 : 30).my(2).pl(row.indent).pr(8).gap(8)
      .flex_none().rounded(12).items_center().cursor_pointer()
      .opacity(row.dimmed ? 0.62 : 1)
      .on_click((_event, cx) => this.activateSession(row, cx))
      .child(this.overlay(t, row.id, dark, Boolean(background), background, shadow, cursor && this.keyboard))
      .child(statusMark(t, row.status, 16, dark, this.demo))
      .when(blocked, (el) => el.child(v_flex().flex_1().min_w(0)
        .child(div().truncate().text_size(13).font_bold().text_color(t.foreground).child(row.name))
        .child(div().text_size(12).font_semibold().text_color(ink.blockedText)
          .child(`Needs you · ${row.elapsed || "now"}`))))
      .when(!blocked, (el) => el.child(div().flex_1().min_w(0).truncate().text_size(13)
        .when(row.status === "done", (name) => name.font_bold())
        .when(row.status !== "done", (name) => name.font_medium())
        .text_color(row.status === "idle" ? t.muted : t.foreground).child(row.name)))
      .when(!blocked && row.status === "done",
        (el) => el.child(div().flex_none().text_size(12).font_bold().text_color(ink.doneText).child("Done")))
      .when(!blocked && row.status !== "done",
        (el) => el.child(div().flex_none().text_size(12).text_color(t.muted).child(row.elapsed)));
  }

  helperRow(t, row, dark, cx) {
    const cursor = this.cursorId === row.id;
    return h_flex().id(`clay-helper-${row.address}`).relative().h(24).pl(row.indent).pr(8).gap(6).flex_none().rounded(12)
      .items_center().cursor_pointer().opacity(row.dimmed ? 0.62 : 1)
      .on_click((_event, cx) => this.activateHelper(row, cx))
      .child(this.overlay(t, row.id, dark, cursor, t.raised, "lg", cursor && this.keyboard))
      .children((row.lines ?? []).map((line) => this.connector(t, line)))
      .child(statusMark(t, row.status, 16, dark, this.demo))
      .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.muted).child(row.name));
  }

  connector(t, line) {
    const bar = () => div().absolute().left(0).w(1).bg(t.idle).opacity(0.5);
    // A tree guide: the bar runs the row's full height (├) or stops at its middle (└),
    // and the branch leaves from that middle toward the status mark.
    return div().relative().w(9).h(24).flex_none()
      .when(line === "pipe" || line === "mid", (el) => el.child(bar().top(0).h_full()))
      .when(line === "last", (el) => el.child(bar().top(0).h(12)))
      .when(line === "mid" || line === "last",
        (el) => el.child(div().absolute().left(0).top(12).w(9).h(1).bg(t.idle).opacity(0.5)));
  }

  onKey(event, cx) {
    const stroke = event.keystroke ?? event.key;
    let handled = true;
    if (stroke === "up") this.moveCursor(-1);
    else if (stroke === "down") this.moveCursor(1);
    else if (stroke === "left") this.foldAtCursor(true);
    else if (stroke === "right") this.foldAtCursor(false);
    else if (stroke === "enter" || stroke === "return") this.activateCursor(cx);
    else if (stroke === "space") this.jump("blocked", cx);
    else if (stroke === "shift-space") this.jump("done", cx);
    else if (stroke === "escape") this.leaveTree();
    else handled = false;
    if (handled) {
      cx.stop_propagation?.();
      cx.notify();
    }
  }

  moveCursor(delta) {
    const rows = this.model?.rows ?? [];
    if (!rows.length) return;
    const at = rows.findIndex((row) => row.id === this.cursorId);
    const next = at < 0
      ? delta > 0 ? 0 : rows.length - 1
      : Math.max(0, Math.min(rows.length - 1, at + delta));
    this.cursorId = rows[next].id;
    this.scroll?.scroll_to_item(next);
  }

  syncCursor() {
    const model = this.model;
    if (!model) return;
    if (this.cursorId && model.rows.some((row) => row.id === this.cursorId)) return;
    const row = model.sessions.find((session) => session.focused) ?? model.sessions[0] ?? model.rows[0] ?? null;
    this.cursorId = row?.id ?? null;
    if (row) this.scrollTo(row.id);
  }

  scrollTo(id) {
    const rows = this.model?.rows ?? [];
    const at = rows.findIndex((row) => row.id === id);
    if (at >= 0) this.scroll?.scroll_to_item(at);
  }

  activateCursor(cx) {
    const row = this.model?.rows.find((item) => item.id === this.cursorId);
    if (!row) return;
    if (row.kind === "machine" || row.kind === "space") this.toggleFold(row);
    else if (row.kind === "session") this.activateSession(row, cx);
    else if (row.kind === "helper") this.activateHelper(row, cx);
  }

  foldAtCursor(fold) {
    const row = this.model?.rows.find((item) => item.id === this.cursorId);
    if (!row) return;
    if (row.kind === "machine" || row.kind === "space") {
      this.toggleFold(row, fold);
    } else if (row.spaceId) {
      const space = this.model.rows.find((item) => item.kind === "space" && item.spaceId === row.spaceId);
      if (space) {
        this.cursorId = space.id;
        this.toggleFold(space, fold);
      }
    }
  }

  toggleFold(row, force) {
    const machine = row.kind === "machine";
    const set = machine ? this.foldedMachines : this.foldedSpaces;
    const key = machine ? row.foldKey : row.spaceId;
    if (key === undefined || key === null) return;
    const fold = force === undefined ? !set.has(key) : force;
    if (fold) set.add(key);
    else set.delete(key);
    this.saveFolds();
  }

  activateSession(row, cx) {
    this.cursorId = row.id;
    this.scrollTo(row.id);
    if (!this.demo) {
      run("agent.focus", { terminal: row.address });
      run("pane.focus", { terminal: row.address });
    }
    cx.notify();
  }

  activateHelper(row, cx) {
    this.cursorId = row.id;
    this.scrollTo(row.id);
    if (!this.demo) {
      if (agents().some((agent) => agent.address === row.address)) run("pane.focus", { terminal: row.address });
      else run("terminal.peek", { terminal: row.address });
    }
    cx.notify();
  }

  jump(kind, cx) {
    const model = this.model;
    if (!model) return;
    const queue = model.queue ?? model.sessions;
    const from = this.cursorId && queue.some((session) => session.id === this.cursorId)
      ? this.cursorId
      : queue.find((session) => session.focused)?.id ?? null;
    const target = nextSession(queue, from, kind);
    if (!target) return;
    if (openFolds(target, this.foldedSpaces, this.foldedMachines)) {
      this.saveFolds();
      this.model = this.buildModel(Date.now());
    }
    this.cursorId = target.id;
    this.scrollTo(target.id);
    if (!this.demo) {
      run("agent.focus", { terminal: target.address });
      run("pane.focus", { terminal: target.address });
    }
    cx?.notify();
  }

  leaveTree() {
    const terminal = focused()?.terminal ?? this.lastTerminal ?? null;
    if (terminal) run("pane.focus", { terminal });
    else run("pane.go", { direction: "right" });
  }

  sameMachine(a, b) {
    const one = spaces().find((space) => space.id === a);
    const two = spaces().find((space) => space.id === b);
    return one && two && (one.machine ?? null) === (two.machine ?? null);
  }

  cancelDrag(cx) {
    if (this.pressed === null) return;
    this.pressed = null;
    this.over = null;
    cx.notify();
  }

  releaseSpace(hover, cx) {
    const from = this.pressed;
    const over = this.over;
    this.pressed = null;
    this.over = null;
    if (from !== null && over === hover && from !== hover) {
      const index = spaces().findIndex((space) => space.id === hover);
      if (index !== -1 && !this.demo) run("space.move", { id: from, index: index + 1 });
    } else if (from === hover && !this.demo) {
      run("space.select", { id: from });
    }
    cx.notify();
  }
}
