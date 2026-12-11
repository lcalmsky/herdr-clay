#!/bin/sh
# Builds preview.png (2560x1600), layouts/clay.png and layouts/clay-demo.png (640x400) from one
# dark capture, and docs/preview-light.png (2560x1600) from one light capture. The preview window
# shows invented demo data only. Refuses while the screen is locked or another preview window is
# running.
set -eu
REPO=$(cd "$(dirname "$0")/../.." && pwd)
LAYOUT_NAME=clay-demo
TMP_DIR=${TMPDIR:-/tmp}
PREVIEW_HOME=${SD_PREVIEW_HOME:-${TMP_DIR%/}/clay}

usage() {
  sed -n '2,5p' "$0" >&2
  exit 2
}

# A layout Herdr refused falls back to Herdr's own, which draws the real spaces and terminals:
# the picture is taken only when the status reports no layout file that was not applied.
layout_applied() {
  if "$REPO/tools/preview.sh" status | grep -q 'was not applied'; then
    echo "render.sh: Herdr refused the demo layout (see tools/preview.sh status errors); nothing written" >&2
    exit 1
  fi
}

# A notification or a dialog over the window would be in the picture, and it could name a real
# session: the picture is taken only when nothing is over the window.
clear_of_overlays() {
  if ! verdict=$("$REPO/tools/preview.sh" status | python3 -I "$REPO/tools/preview/overlay-verdict.py" --expect none); then
    echo "render.sh: cannot read what is over the preview window; nothing written" >&2
    exit 1
  fi
  [ "$verdict" = ok ] || {
    echo "render.sh: something is shown over the preview window (a notification or a dialog); nothing written, run again" >&2
    exit 1
  }
}

# The window reads settings.json while it runs: write the appearance, then give it time to repaint.
set_appearance() {
  python3 -I - "$PREVIEW_HOME/settings.json" "$1" <<'PY'
import json, os, sys
path, mode = sys.argv[1], sys.argv[2]
data = {}
if os.path.exists(path):
    try:
        data = json.load(open(path))
    except ValueError:
        data = {}
if not isinstance(data, dict):
    data = {}
data["appearance"] = mode
json.dump(data, open(path, "w"))
PY
  /bin/sleep 3
}

picture_size() {
  sips -g pixelWidth -g pixelHeight "$1" | awk '/pixelWidth:/ {w=$2} /pixelHeight:/ {h=$2} END {print w " " h}'
}

require_16_10() {
  size=$(picture_size "$1")
  w=${size% *}; h=${size#* }
  case "${w}${h}" in ""|*[!0-9]*) echo "render.sh: cannot read the size of $1" >&2; exit 1 ;; esac
  if ! python3 -c 'import sys
w, h = float(sys.argv[1]), float(sys.argv[2])
sys.exit(0 if abs(w / h - 1.6) <= 0.016 else 1)' "$w" "$h"; then
    echo "render.sh: $1 is ${w}x${h}, not 16:10; nothing written" >&2
    exit 1
  fi
}

[ $# -eq 0 ] || usage

if ! console=$(ioreg -n Root -d1 -a 2>/dev/null) || [ -z "$console" ]; then
  echo "render.sh: cannot read the screen state (ioreg failed); not rendering blind" >&2
  exit 3
fi
case "$console" in
  *CGSSessionScreenIsLocked*) echo "render.sh: the screen is locked; unlock and run again" >&2; exit 3 ;;
esac

if "$REPO/tools/preview.sh" status >/dev/null 2>&1; then
  echo "render.sh: a preview window is already running; stop it with tools/preview.sh stop" >&2
  exit 1
fi

WORK=$(mktemp -d "${TMP_DIR%/}/clay-render.XXXXXX")
STARTED=0
cleanup() {
  if [ "$STARTED" = 1 ]; then "$REPO/tools/preview.sh" stop >/dev/null 2>&1 || true; fi
  rm -rf "$WORK"
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

# Sizes left by earlier preview sessions (a widened sidebar, a moved gap) would leak into the picture.
rm -rf "$PREVIEW_HOME/layouts/.state"
STARTED=1
SD_WINDOW=1440x900 "$REPO/tools/preview.sh" start "$LAYOUT_NAME"
/bin/sleep 6
"$REPO/tools/preview.sh" do overlay.close
/bin/sleep 2

set_appearance dark
layout_applied
clear_of_overlays
"$REPO/tools/preview.sh" shot "$WORK/dark.png"
clear_of_overlays

set_appearance light
layout_applied
clear_of_overlays
"$REPO/tools/preview.sh" shot "$WORK/light.png"
clear_of_overlays

"$REPO/tools/preview.sh" stop >/dev/null 2>&1 || true
STARTED=0
require_16_10 "$WORK/dark.png"
require_16_10 "$WORK/light.png"

mkdir -p "$REPO/layouts" "$REPO/docs"
sips -z 1600 2560 "$WORK/dark.png" --out "$REPO/preview.png" >/dev/null
sips -z 400 640 "$WORK/dark.png" --out "$REPO/layouts/clay.png" >/dev/null
cp "$REPO/layouts/clay.png" "$REPO/layouts/clay-demo.png"
sips -z 1600 2560 "$WORK/light.png" --out "$REPO/docs/preview-light.png" >/dev/null

for png in "$REPO/preview.png" "$REPO/layouts/clay.png" "$REPO/layouts/clay-demo.png" "$REPO/docs/preview-light.png"; do
  echo "$png"
  sips -g pixelWidth -g pixelHeight "$png"
done
