![Clay preview](preview.png)

# herdr-clay

A Herdr layout that keeps the default `main` arrangement and restyles it in claymorphism. The
sidebar's spaces and agents become one machine → space → session tree, with a Needs you / Done
queue above it. Light and dark themes are included.

## Install

```sh
HERDR_APP_HOME=~/.config/herdr-app tools/install.sh
```

The script copies `mods/clay-side`, `mods/clay-tabs`, `mods/clay-pane`, `mods/clay-picker`,
`mods/clay-demo-term`, `mods/clay-demo-toast`, the two themes, and `layouts/clay.json` and `layouts/clay-demo.json`
(with their PNGs) into the Herdr home, merges the layout's key into `keys.json`, and runs
`herdr-app check` on each mod. Then switch to the layout from Settings > Look or with
`herdr-app do layout.switch --name clay`.

`layouts/clay-demo.json` is the same arrangement with invented demo data only: a fake terminal
(`mods/clay-demo-term`) and demo tabs. It is the layout the preview pictures are shot from.

## Keys

| Key | Action |
| --- | --- |
| Ctrl-Alt-P | Focus the tree, or return the keyboard to the terminal |
| Up / Down | Move the cursor through the tree |
| Left / Right | Fold or unfold the cursor row (or its space) |
| Enter | Select the row; a session opens and the keyboard returns |
| Space | Go to the next session that needs you |
| Shift-Space | Go to the next completed session |
| Esc | Return the keyboard to the terminal |
| Cmd-[ / Cmd-] | Go back or forward through the sessions you visited, like a browser |
| Cmd-P | Go to a tab; an unnamed tab reads as the session in it instead of its number |

Needs you and Done also jump on click. Clicking a space selects it; clicking a session focuses
its terminal.

## Test

```sh
npm test
```

## Preview

`tools/preview.sh start` opens a second Herdr window with its own home and this layout. It was
not run for this build.

## Font

The Pretendard font in `mods/clay-side/fonts/` is licensed under the SIL Open Font License 1.1;
see `mods/clay-side/fonts/LICENSE.txt`.
