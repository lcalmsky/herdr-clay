# Clay

A Herdr layout that keeps the default `main` arrangement and redraws it in claymorphism. The 268 px
sidebar on the left holds two queue cards, Needs you and Done, above one machine → space → session
tree; the work area is a 46 px tab row over a rounded terminal sheet with a 32 px header. Light and
dark themes ship together. The sidebar folds to 44 px (76 px on macOS) or hides.

![Clay](preview.png)

## What you see

The root is one row with no titlebar, the window buttons at [12, 16], a chrome background, terminal
padding [6, 18]; the sidebar and the work column are both `resizable: false`. The UI font is Pretendard;
the terminal font is JetBrains Mono. The git tail on a space row is the only monospace text in the
live UI; the demo terminal also draws in JetBrains Mono.

| Role | `clay-light` | `clay-dark` |
| --- | --- | --- |
| window chrome (root, sidebar, tab row) | `#EEE9F8` | `#272338` |
| terminal background | `#FCFBFF` | `#1E1A2D` |
| card surface (focused session, keycap) | `#F9F7FE` | `#332E49` |
| raised (active tab, search, buttons) | `#FFFFFF` | `#4A4368` |
| hover | `#FFFFFF` | `#3B3553` |
| selected | `#E9E3F7` | `#443D63` |
| foreground | `#2A2442` | `#F4F1FF` |
| muted | `#625B80` | `#AAA3C7` |
| dim | `#B5AFCB` | `#6A6488` |
| accent | `#7A5CFA` | `#C9B8FF` |
| blocked | `#F0A030` | `#FFC46B` |
| done | `#2DB87A` | `#7EE0B0` |
| working | `#6B7BFF` | `#A9BEFF` |
| idle | `#ABA4C4` | `#7A74A0` |

Queue and state tints: blocked card `#FFEFD6` / `#4A3D3A`, blocked lift `#FFDBA3` / `#6A5440`,
blocked text `#7A4A00` / `#FFD596`, done card `#D9F4E7` / `#2F4645`, done text `#126240` / `#9EEBC6`,
highlight rim `#FFFFFFE6` / `#FFFFFF1A`, machine name `#3E3760` / `#D6D0F0`, blocked glyph ink
`#3A2600`, done glyph ink `#FFFFFF` / `#123527`. Every rounded plate is 12 px unless stated: it is
a card colour with a 1 px bright rim along its top edge, which tapers around the top corners.

- **Sidebar** (268 px wide by default, min 44, max 480). Three stacked parts: a 46 px top bar that
  drags the window, the tree, and a 32 px footer.
  - **Top bar.** On macOS with the hidden titlebar and not fullscreen the row is right-aligned and
    holds one 26 px square button with a 15 px sidebar glyph (top padding 11, right 8); the left
    side stays clear for the traffic lights. Otherwise it holds a 28 px search field (raised,
    radius 9, 9 px side padding, 8 px gap, a 14 px search glyph and "Search or run" in 12.5 px
    dim, plus a right-aligned 11 px shortcut hint when the row is at least 210 px), then the same
    toggle. Below 160 px only the toggle is drawn, centered; on macOS with the hidden titlebar the
    column is empty. Buttons lift to the raised colour on hover.
  - **Queues.** Two 32 px cards, 8 px from each side, 6 px apart, with 6 px above them: Needs you
    filled with the blocked card tint and Done with the done card tint, each with a shadow, a 16 px
    mark, the count in 13 px bold and the label in 13 px semibold in the matching text colour, and
    a 20 px keycap reading `Space` or `⇧Space`. The keycap is a surface plate with the bright rim
    and 12 px semibold muted text. A queue with count 0 is drawn at half opacity.
  - **Tree** (scrolls, 8 px side padding, 2 px gaps; "No spaces yet." in 12 px dim when empty).
    - **Machine row** (28 px, radius 12, 8 px side padding, 7 px gaps): a 12 px chevron pointing
      right when folded, a 13 px server glyph for a named machine or monitor glyph for this
      computer, the name in 12 px semibold in the machine-name tint, and `Reconnecting` in 12 px
      muted when it is down. Later machines get 8 px above.
    - **Space row** (30 px, 18 px left padding to sit under the machine, 7 px gaps, 12 px radius,
      4 px above): an 18 px fold button with a 12 px chevron; an 18 px avatar (radius 5, first
      letter in 10.5 px bold white), or a 13 px branch glyph for a worktree; the name in 13 px
      semibold; then the git tail in 12 px JetBrains Mono muted, at most 96 px wide. The tail is a
      repo name and branch joined by ` · ` — the branch is left out when it equals the name, is
      `main` or `master`, the repo
      when it equals the name or the space is a worktree — then `↑N` and `↓N` when ahead or behind.
    - **Session row** (30 px, 44 px when blocked; 44 px indent, 62 px in a worktree; 8 px gaps,
      2 px above and below): a 16 px status mark, the name in 13 px, and at the right `Done` in
      12 px bold done text for a finished turn, the elapsed time in 12 px muted otherwise. A
      blocked row is two lines: the name in 13 px bold and `Needs you · 2m` in 12 px semibold
      blocked text, and the row grows to 44 px. A working or idle session that is not in front is
      plain; the focused session sits on the surface colour; a disconnected machine's rows are
      drawn at 62%.
    - **Helper row** (24 px, 62 px indent, 6 px gaps): 1 px tree guides 9 × 24 px in the idle
      colour at 50%, a 16 px mark, and the name in 12 px muted.
  - **Footer** (32 px, 8 px side padding): `+ New space` (26 px, radius 8, 12.5 px muted, 13 px plus
    glyph, 7 px gap) and a 26 px settings button, at opposite ends.
- **Tab row** (46 px block: a 30 px row sitting 8 px above the sheet). On macOS with the hidden
  titlebar, a hidden sidebar starts the row 76 px in for the window buttons; otherwise it starts
  at the work area's edge.
  - A tab is 30 px, radius 12, 14 px side padding, 7 px gaps, 12.5 px text. The active tab is
    filled raised, semibold, with a 1 px bright line inset 10 px from each side; the others are
    muted and lift to the hover colour. Each shows a 14 px status mark, a name at most 170 px wide,
    and the active tab a 12 px close glyph. A squeezed active tab (under 145 px) drops to 4 px
    padding and no close glyph.
  - `‹ N` and `N ›` pills (22 px high, radius 11, 11.5 px medium, raised with a shadow) count the
    tabs scrolled out of view; a 36 px gradient fades each edge that hides tabs.
  - `+` opens a new-tab menu. Files and Changes are 28 px buttons (14 px glyph, 9 px padding, 6 px
    gap, radius 7, 12.5 px); their labels drop to icons, then disappear, as the row narrows.
  - When the sidebar is hidden the row starts with a 28 px restore-sidebar button. When Herdr draws
    its own titlebar buttons, a 14–16 px minimize / maximize or restore / close group sits at the
    right.
- **Sheet** (8 px from the window's right and bottom, 8 px from the tab row, 8 px gaps between
  panes; the left 8 px margin appears only when the sidebar is hidden). Each pane is radius 13,
  over the chrome, and unfocused panes get a 15% veil of the terminal background.
  - **Pane header** (32 px): 14 px side padding, 8 px gaps, a 14 px program icon, the name in
    13 px bold (at most 260 px), the folder and ` · branch` in 12.5 px muted, and the status mark.
    The focused header is `#4A4368` dark or `#DFD5FF` light; the others take the terminal
    background. A program that paints its own background paints the header with it and picks black
    or white ink by luminance. Hovering shows four 14 px buttons (3 px padding, radius 4):
    split right, split down, zoom or unzoom, and close. A zoomed pane adds a 20 px badge,
    `Zoomed · N panes`, in the accent colour.
  - **Panel** (hidden by default, 368 px, 280–900, on the surface colour): a stack of Files and
    Changes from Herdr's shipped mods, whichever the tab row last chose.

## How it behaves

**States.** A session's state is the loudest of its own status and its helpers'
(`blocked` > `done` > `working` > `idle`). Helpers map `error` to Needs you, `done` to Idle, and
keep any other status.

| State | Mark | Row |
| --- | --- | --- |
| Needs you (`blocked`) | 16 px filled circle in `blocked` with an alert glyph in `#3A2600`; the circle pulses between 55% and 100% opacity every 1400 ms | 44 px, blocked card tint, bold name and `Needs you · 2m` |
| Done (`done`) | 16 px filled circle in `done` with a check in `#FFFFFF` light / `#123527` dark | 30 px, bold name, the word `Done` at the right |
| Working (`working`) | spinner glyph in `working`, one turn every 900 ms | 30 px, medium name, elapsed at the right |
| Idle (`idle`) | ring glyph in `idle` at 55% opacity | 30 px, muted name, elapsed at the right |

The queues count every session on every machine by this state, folded or not. Sessions sort by
state (Needs you, Done, Working, Idle), then by the newest sequence. Elapsed reads `<1m`, `Nm`,
`Nh`, `Nd`.

**Folders.** When the sessions of one space work in more than one folder (a repo's top, else the
folder itself, read from each terminal's live folder), the space lists them under a 24 px folder
row per folder: 11.5 px JetBrains Mono in `dim`, a branch glyph for a linked worktree, the space's
own folder first and the rest by name. Sessions under a folder row indent 18 px further. A session
whose folder git has not answered for yet stays under the space's own folder. A space whose
sessions share one folder draws no folder row.

**Machines.** One machine draws no machine row; the tree starts at spaces. With more than one, the
rows are grouped under a header per machine: this computer first, then other machines by name,
then reconnecting ones. Folding a machine or a space leaves its counts as up to three 18 px chips
(12 px mark, 12 px bold count, 6 px side padding, bright rim): blocked, done, and one for the rest
of its sessions, marked with the spinner when any of them is working and the dim ring otherwise. A machine that cannot be reached
dims its spaces, sessions and helpers to 62% and reads `Reconnecting`. The machine list is read
every 15 s.

**Keys.** The tree takes the keyboard with `Ctrl-Alt-P`, or gives it back when it already has it.

| Key | Action |
| --- | --- |
| `Ctrl-Alt-P` | Focus the tree, or return the keyboard to the terminal |
| Up / Down | Move the cursor through the visible rows and scroll it into view |
| Left | Fold the cursor's machine or space; from a session or helper, fold that space |
| Right | Unfold the same |
| Enter / Return | Fold or unfold a machine or space; open a session; focus a helper's pane, or peek its terminal |
| Space | Open the next Needs you session, wrapping |
| Shift-Space | Open the next Done session, wrapping |
| Esc | Return the keyboard: the focused terminal, else the last one, else move right |
| `Cmd-[`, `Cmd-]` | Back or forward through the terminals you visited |
| `Cmd-P` | Go to a tab; an unnamed tab with agents reads as their session names, as in the tree |

Opening a session focuses its agent and pane; the terminal takes the keyboard. The cursor
row is a raised plate with a bright rim and a large shadow; while the tree holds the keyboard the
plate turns `#DFD5FF` light or `#5B4F94` dark. The plate fades in over 120 ms. Focus is checked
every 200 ms so the tint follows the keyboard in and out. The tree repaints every 30 s while the
window is visible.

**Mouse.** Clicking a queue card jumps like its key. Clicking a machine folds it; clicking a space
selects it; dragging a space onto another on the same machine reorders it, inserted after the
target, with the dragged row at 50% and a 2 px accent line across the drop target's top, 12 px in
from each side. Right-clicking a space opens a 216 × 260 menu: Rename, New worktree and Open
worktree when the folder is a repo (a linked worktree also gets Remove worktree), Color with six
swatches, and Close. The swatches set the space's mark. Clicking a session opens it; clicking a
helper focuses its pane, or peeks when it is not an agent. The top toggle folds the sidebar to the
rail width or hides it, per the Sidebar button option, and expands it again to the remembered
width. A hidden sidebar leaves the 8 px sheet margin in its place. Search opens the command
palette; `+ New space` makes a space; the gear opens settings. Tree rows carry no hover fill; the
hover fill is on the top-bar buttons, the footer buttons, the fold buttons, tabs and menu rows.

**Space marks.** Each space gets one of six theme ANSI colours — ansi6 Cyan by default, then ansi3
Yellow, ansi4 Blue, ansi5 Magenta, ansi2 Green, ansi1 Red — picking the least used. The 18 px
letter avatar on the space row is filled with that colour. In the letter mode the fill is instead a
fixed strong colour per hue (`#1b8a7e`, `#c8653a`, `#3f74d9`, `#7461e0`, `#2f8f55`, `#c24f84`) with
white text; a custom colour that is not one of these and is pale (luminance above 0.18) gets
`#1b1b1b` text instead.

**Tabs and panel.** Clicking a tab selects it; dragging one onto another moves it; double-click
renames it; right-click opens Herdr's tab menu; the close glyph closes the active one. The wheel
switches tabs, one notch at a time. `‹ N` / `N ›` opens a 220 px popup listing the hidden tabs
(scrolling past nine). Files and Changes show or hide the 368 px panel and remember the choice per
space; the enabled list comes from the workspace. With the sidebar hidden a 28 px button restores
it.

**Pane header.** Clicking it focuses the pane. The hover buttons split right, split down, zoom or
unzoom, and close the pane. The zoom badge names how many panes the tab has and unzooms.

**Visited terminals.** The tab row watches the focused terminal every 200 ms and keeps the last 50
visits, like a browser. `Cmd-[` and `Cmd-]` step over terminals that are gone and over the current
one, then focus the target; a new visit after stepping back drops the forward part. A walk's own
target is ignored for 1000 ms so it is not recorded twice.

**Folds.** Space and machine folds persist for the next launch; the demo does not save changes.

**Git.** Each space shows the git state of its first live pane's folder. A repo is read for its top
level and common dir, its branch, and its ahead/behind counts against the upstream; up to six
places are read at once, and a repo in view is read again after 60 s while the window is in front
or when a command there ends. A local repo's git folder is watched for changes. Places git cannot
answer for keep what they showed. Once a worktree's repo is known, the list moves that space under
its main checkout, retrying after 1 s a move that lost a sync conflict.

## Built from

- `layouts/clay.json`: root `row`, theme `clay-light` / `clay-dark`, `ui_font` Pretendard, `font`
  JetBrains Mono, `titlebar: "none"`, `traffic_lights [12, 16]`, `background: "chrome"`,
  `terminal_padding [6, 18]`, `"preview": "layouts/clay.png"`, and four options:
  - `pane_gaps` (choice `off`/`4`/`8`/`12`, default `8`) writes `pane.gap` on the `main` block;
  - `sidebar_button` (choice `rail`/`hide`, default `rail`);
  - `space_marks` (choice `color`/`letter`, default `color`);
  - `helpers` (choice `show`/`folded`, default `show`).
  - `sidebar` column (px 268, min 44, max 480, `resizable: false`): `sidebar-top` (px 46,
    `window_drag`, `clay-side` `{part: "top"}`), `sidebar-tree` (weight 1, min 90, `{part:
    "tree"}`), `sidebar-footer` (px 32, `{part: "foot"}`).
  - `work` column (`resizable: false`): `tabs` (px 46, `window_drag`, `clay-tabs`), `work-body`
    row with `sheet-left-margin` (px 8, hidden), `sheet` (row, chrome, gap 8) and
    `sheet-right-margin` (px 8), then `work-bottom` (px 8).
  - `sheet` holds `main` (block, chrome, `tab: "active"`) with a pane of gap 8, background
    `background`, veil 0.15, `lone: true`, a `clay-pane` header at height 32 with
    `program_background: false`, and corners radii 13 outside chrome; and a hidden `panel` (column,
    px 368, min 280, max 900) whose `panel-body` stack (`active: "files"`) holds `files` and
    `changes` blocks on the surface colour, `bare: true`.
- `layouts/clay-demo.json`: the same tree with `toast: "clay-demo-toast"`,
  `"preview": "layouts/clay-demo.png"`, `demo: true` on `sidebar-tree` and `tabs`, and a
  `clay-demo-term` block in place of the live `main` block; it has no `pane_gaps` option.
- `layouts/clay.keys.json`: the `layout:clay` zone binds `ctrl-alt-p` → `clay-side.toggle`,
  `cmd-[` → `clay-tabs.history_back`, `cmd-]` → `clay-tabs.history_forward`, `cmd-p` →
  `mod.open:clay-picker`. There is no
  `layout:clay-demo` zone.
- `mods/clay-side/`: `mod.json` is `{ "place": "none", "focusable": true }`. `props.part` selects
  `top`, `tree` (the default) or `foot`; `props.demo: true` swaps the tree for invented data;
  `props.demoExpandOffline` opens the offline machine; `props.menu: "space"` plus `props.space`
  draws the right-click menu in a popup. Files: `main.js` (the three parts, queue rows, row
  drawing, cursor, keys, jumps, space drag), `spaces.js` (`SpaceList`: git reads, machine list,
  reconnecting state, colour assignment, palette, each terminal's folder), `tree.js` (`buildTree`,
  `folderGroups`, `sessionName`, `elapsed`, `helperTree`, `nextSession`, `openFolds`), `menus.js` (`SidebarMenu`, `formatShortcut`),
  `status.js` (`statusMark`, `chip`, `keycap`, `avatar`, `topLine`, `rowColors`),
  `sidebar.js` (toggle, rail width, remembered width), `demo.js` (6 spaces, 10 sessions, 2 helpers;
  `api` and `build-box` start folded), `icons/` (20 SVGs), `fonts/` (Pretendard Regular, Medium,
  SemiBold and Bold with `LICENSE.txt`).
- `mods/clay-tabs/`: `mod.json` is `{ "place": "none", "title": "Clay tabs" }`; `props.demo`
  draws the invented tab row, `props.hidden` the popup list. Files: `main.js` (tab row, wheel,
  hidden-tab pills, panel toggles, history walk, sidebar restore and window buttons), `demo.js`
  (3 invented tabs), `history.js` (visit stack, `HISTORY_MAX` 50), `sidebar.js`, and the tests.
- `mods/clay-pane/`: `mod.json` is `{ "place": "none", "title": "Clay pane header" }`; `main.js`
  reads `panes()` and the `props.pane` Herdr supplies and draws the 32 px header, status marks and
  hover buttons.
- `mods/clay-picker/`: a `mod.clone` of Herdr's `picker` (its `mod.json` keeps `cloned_from`).
  The one change: an unnamed tab's row and filter use `tabLabel` from `name.js`, which joins the
  `sessionName` of its agents (the same naming as `clay-side/tree.js`) and keeps the tab's own name
  when it is named or holds no agent.
- `mods/clay-demo-term/` (`{ "place": "none", "title": "Clay demo terminal", "focusable": true }`):
  a static two-pane fake terminal, 13 px JetBrains Mono on 20 px lines, headers 32 px with radius
  13, unfocused veil `#bg26`; no timers and no state.
- `mods/clay-demo-toast/` (`{ "place": "none", "title": "Clay silent notifications" }`): closes
  `props.overlay` in `init` and draws an empty `div`.
- `herdr` functions used: `agents`, `checking`, `closeOverlay`, `exec`, `focused`, `hc`, `home`,
  `keys`, `layout`, `layoutOptions`, `machines`, `nextCommand`, `openOverlay`, `panes`, `props`,
  `run`, `setShared`, `settings`, `shared`, `spaces`, `terminals`, `theme`, `watchFolder`,
  `window`.
- Shared state: `space.colors` (space ID → palette token), `["sidebar.width", <layout name>]` (the
  width to restore) and `"workspace.panels"` (the enabled panel list). localStorage holds
  `clay.folded.spaces`, `clay.folded.machines` and `panels` (per-space panel choice).
- Commands run: `agent.focus`, `pane.focus`, `pane.go`, `pane.split` (right or down), `pane.zoom`,
  `pane.close`, `terminal.peek`, `space.select`, `space.new`, `space.move`, `space.rename`,
  `space.close`, `tab.select`, `tab.move`, `tab.rename`, `tab.close`, `tab.next`, `tab.prev`,
  `layout.resize`, `layout.hide`, `layout.show`, `layout.select`, `app.palette`, `app.settings`,
  `window.minimize`, `window.maximize`, `window.close`.
- Overlays opened: `clay-side` popup (216 × 260, the space menu), `clay-tabs` popup (220 px, the
  hidden tabs), Herdr's `menu` popup (200 px, a tab's right-click), `new-menu` (250 × 512) and the
  `worktree` dialog (New 560 × 480; Open and Remove 440 × 260).
- Programs: `git rev-parse --path-format=absolute` (twice, top level and common dir),
  `git symbolic-ref -q HEAD`, `git rev-list --left-right --count HEAD...@{upstream}`,
  `hc machine ls --json`, and `hc machine add` / `hc machine rm` in `spaces.js` for a rebuilt
  machine (that path is not drawn by this layout); `watchFolder` on a local repo's git folder. The
  mods run no shell scripts and open no network connections.
- Art and fonts: no raster art inside the mods. `mods/clay-side/icons/` has `alert`, `branch`, `changes`, `check`,
  `chevron-down`, `chevron-right`, `file`, `monitor`, `plus`, `ring`, `search`, `server`,
  `settings`, `sidebar`, `spinner`, `win-close`, `win-max`, `win-min`, `win-restore` and `x`;
  `mods/clay-pane/icons/` has `close`, `split-down`, `split-right`, `unzoom` and `zoom`. Pretendard
  is bundled in `mods/clay-side/fonts/` under the SIL Open Font License 1.1; JetBrains Mono is
  named by the layout but not bundled.
- `themes/clay-light.json` and `themes/clay-dark.json`: background, foreground, cursor, selection,
  the 16 ANSI colours and the named colours in the table above.
- Tools: `tools/install.sh` copies the five mod folders, both themes, and both layouts with their
  640 × 400 PNGs into `${HERDR_APP_HOME:-$HOME/.config/herdr-app}`, merges the keys with
  `python3 tools/merge-keys.py --backup-tag clay`, then runs `herdr-app check` on each mod and
  exits non-zero if one fails. `merge-keys.py` replaces the `layout:` zones and adds missing keys
  in other zones, keeps a conflicting binding and prints it, and backs the old file up as
  `keys.json.bak-clay-<epoch>`. `tools/preview.sh` opens one of the layouts in a second Herdr home;
  `tools/preview/render.sh` starts it with `clay-demo`, takes one dark and one light 1440 × 900
  shot, writes `preview.png` and `docs/preview-light.png` at 2560 × 1600, and writes
  `layouts/clay.png` and `layouts/clay-demo.png` at 640 × 400 from the same dark capture.

## Watch out

- **A second machine is needed for headers.** `buildTree` draws machine rows only when more than
  one machine is known; with one, spaces start the tree. Folds and chips on a machine exist only in
  the grouped shape, and a reconnecting machine's rows dim to 62% but offer no reconnect control —
  the rebuild path in `spaces.js` (`Connect`, `hc machine rm` / `add`) is not drawn by this layout.
- **The rail does not compact.** The toggle resizes the sidebar to 44 px (76 px on macOS), and
  `sidebar_button: hide` removes it instead and shows the 8 px sheet margin. `clay-side` draws the
  same queue cards and tree rows at every width, with no compact variant; only the top bar switches
  to the toggle alone, and the footer drops the `New space` label. `spaces.js` contains a compact
  rail renderer, but this layout never calls it. On macOS with the hidden titlebar the 76 px rail's
  top bar is empty (the traffic lights own that space), and the tab row's restore button appears
  only for a hidden sidebar, not a folded one.
- **The search field is usually absent on macOS.** The top bar shows search only when it is not
  the macOS hidden-titlebar case; there the row is the toggle alone. The shortcut hint inside the
  field appears only at 210 px or wider.
- **Queue jumps are silent.** `Space` and `Shift-Space` do nothing when no session has the target
  state, and clicking a queue card with count 0 does the same; this layout draws no message.
- **Queue jumps unfold.** A jump to a session inside a folded space or machine unfolds both, and
  the unfold is saved like a click on the fold button.
- **Row heights and indents are fixed.** Sessions are 30 px, 44 px when blocked; helpers 24 px;
  spaces 30 px; machines 28 px. The session indent is 44 px, or 62 px inside a worktree; the
  helper indent is 62 px. A tab name is capped at 170 px and the pane name at 260 px; the git tail
  at 96 px.
- **The panel needs its nodes and Herdr's mods.** Files and Changes toggle the `panel` column and
  select `panel-body` children; they also need Herdr's shipped `files` and `changes` mods and the
  ids `panel` / `panel-body` in the layout. The enabled list comes from shared
  `"workspace.panels"`, and the per-space choice lives in `localStorage["panels"]`.
- **History is per window, not saved.** The visit stack is in memory, capped at 50, updated every
  200 ms; it ignores its own navigation for 1000 ms. With no live target, `Cmd-[` and `Cmd-]` do
  nothing.
- **Reorder stays on one machine.** Dragging a space over one on another machine drops nothing;
  a drop sends `space.move` with the target's index + 1. Worktree ordering also runs by itself:
  a known worktree is moved under its checkout with `space.move` passes, retried after 1 s when a
  write lost a sync conflict.
- **Git and machines assume tools.** The tail needs `git` and a readable folder; four `git` runs
  are made per place, at most six places at once, and a failed read keeps the last value. The
  machine list needs `hc machine ls --json`; a rebuilt machine's reconnect control is not drawn
  (see above).
- **Folds persist, demo data does not.** `clay.folded.spaces` and `clay.folded.machines` are
  written in localStorage; demo mode skips every fold save.
- **The demo is picture-only.** `clay-demo` turns the tree and tab row into invented data, replaces
  the terminal with `clay-demo-term`, and routes notifications through a toast mod that closes them
  at once. Demo mode skips every focus, select and move command in the tree, and right-clicking a
  space does nothing; the tab row has no handlers. The top bar's toggle and search and the footer's
  `New space` and settings still run their commands. There is no `layout:clay-demo` key zone, so
  the tree keys need the live layout. `render.sh` writes `layouts/clay.png` and then copies it to
  `layouts/clay-demo.png`, so both picker pictures are the same dark capture.
- **Sizes are decisions.** The sidebar starts at 268 px and is clamped to 44–480; the panel starts
  at 368 and is clamped to 280–900; the tree's minimum is 90 px; the expanded threshold is 160 px.
  The preview pictures are 2560 × 1600 (16:10) and both layout pictures 640 × 400.
- **Install and preview are scripted.** `install.sh` needs `python3` for `merge-keys.py` and
  `herdr-app` for the checks; `merge-keys.py` wholesale replaces the `layout:clay` zone, so a
  dropped shortcut leaves too, while a conflicting binding elsewhere is kept and printed.
  The preview scripts use macOS `sips`, `ioreg` and `osascript`, and `render.sh` refuses while the
  screen is locked or another preview window runs.
- **macOS is the assumed frame.** The traffic-light offsets, the 76 px rail, the 76 px tab-row
  inset for a hidden sidebar and the window buttons are all read from the platform; other
  platforms fall back to the 44 px rail and the full-width tab row.
- **The fonts are not the same everywhere.** Pretendard is bundled with the sidebar mod; JetBrains
  Mono is only named, so a machine without it substitutes, and the git tail and the demo terminal
  change width.
- **`helpers: folded` still shows blockers.** Folding helpers hides them except under a session
  with a blocked helper; the blocked helper stays and its state still rolls up into the session
  (covered by the tests).

## Done when

- `npm test` (which runs `node --test mods/`) passes: 19 tests, 0 failures — 12 for the tree
  model, 1 for the demo tabs, 6 for the history stack — in about 66 ms.
- `./tools/install.sh` exits 0: the five mod folders, `clay-light.json`, `clay-dark.json`, both
  layout JSONs with their PNGs, and the `layout:clay` key zone land in
  `${HERDR_APP_HOME:-$HOME/.config/herdr-app}`, and `herdr-app check` runs on each mod.
- `layout.switch {name: "clay"}` shows the 268 px sidebar with two 32 px queue cards and the tree
  under them; switching to another layout and back shows it again with no errors.
- `layout.switch {name: "clay-demo"}` shows the invented picture: queues at 3 Needs you and
  2 Done, `studio-mac` with `web-app`, `design-kit` and `checkout-fix`, `api` folded with 1 / 1
  chips, and `build-box` folded and reading `Reconnecting` with 1 Done; the tab row has no click
  handlers.
- `Ctrl-Alt-P` shows the cursor plate; Up and Down move it and stop at the ends; Left and Right
  fold and unfold the row's space or machine; `Ctrl-Alt-P` or `Esc` returns the keyboard to the
  focused terminal.
- A blocked session is a 44 px amber card with a pulsing alert and `Needs you · 2m`; clicking it
  focuses its pane. A finished turn is a green check with `Done`, and an idle one is the dim ring
  with an elapsed time.
- `Space` and `Shift-Space` walk the sessions of that state, folded ones included, and wrap; with
  no match nothing moves.
- The sidebar toggle folds to 44 px (76 px on macOS) or hides, per the option; a hidden sidebar
  leaves the 8 px sheet margin and the tab row gains its restore button, and expanding returns to
  the remembered width.
- With two machines the tree shows a header per machine and `Reconnecting` for the unreachable
  one; dragging a space onto one on the same machine moves it, and right-clicking a space offers
  Rename, Color and Close.
- The wheel changes tabs; a `‹ N` / `N ›` pill opens the hidden-tab list; a double-click renames a
  tab; `+` opens the new-tab menu; Files shows the 368 px panel and hides it again, and the choice
  survives a space switch.
- `Cmd-[` and `Cmd-]` move through visited terminals, skip closed ones, and do nothing at the ends.
- The focused pane's header is `#4A4368` dark or `#DFD5FF` light; hovering it shows split right,
  split down, zoom and close, and each acts on that pane; a zoomed pane's badge names the pane
  count.
- `tools/preview/render.sh` writes `preview.png` and `docs/preview-light.png` at 2560 × 1600 and
  `layouts/clay.png` / `layouts/clay-demo.png` at 640 × 400 from the demo layout, and refuses with a
  message while the screen is locked or another preview window is running.
