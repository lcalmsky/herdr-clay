#!/bin/sh
# Copies the clay layouts, themes and mods into the Herdr home
# (~/.config/herdr-app, or $HERDR_APP_HOME), merges the layout's keys, then checks every mod there.
set -eu
REPO=$(cd "$(dirname "$0")/.." && pwd)
HOME_DIR=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
MODS="clay-side clay-tabs clay-pane clay-picker clay-demo-term clay-demo-toast"
ARCHIVE=$(mktemp)
trap 'rm -f "$ARCHIVE"' EXIT
for mod in $MODS; do
  mkdir -p "$HOME_DIR/mods/$mod"
  # gpui-kit.d.ts and jsconfig.json are written by Herdr itself; copying stale ones would shadow them.
  (cd "$REPO/mods/$mod" && tar cf "$ARCHIVE" --exclude gpui-kit.d.ts --exclude jsconfig.json .)
  tar xf "$ARCHIVE" -C "$HOME_DIR/mods/$mod"
done
mkdir -p "$HOME_DIR/themes"
for theme in clay-light clay-dark; do
  cp "$REPO/themes/$theme.json" "$HOME_DIR/themes/"
done
mkdir -p "$HOME_DIR/layouts"
for layout in clay clay-demo; do
  cp "$REPO/layouts/$layout.json" "$HOME_DIR/layouts/"
  if [ -f "$REPO/layouts/$layout.png" ]; then cp "$REPO/layouts/$layout.png" "$HOME_DIR/layouts/"; fi
done
if [ -f "$REPO/layouts/clay.keys.json" ]; then
  python3 -I "$REPO/tools/merge-keys.py" "$HOME_DIR/keys.json" "$REPO/layouts/clay.keys.json" --backup-tag clay
fi
failed=0
for mod in $MODS; do
  [ -f "$HOME_DIR/mods/$mod/main.js" ] || continue
  herdr-app check "$HOME_DIR/mods/$mod" || failed=1
done
exit $failed
