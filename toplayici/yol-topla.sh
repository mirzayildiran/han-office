#!/usr/bin/env bash
set -euo pipefail

TOPLAYICI="$(cd "$(dirname "$0")" && pwd)"
AYAR_PY="$TOPLAYICI/ayar-oku.py"

kaynak="${1:-$(python3 -I "$AYAR_PY" yolHaritasi 2>/dev/null || true)}"
ofis="$(python3 -I "$AYAR_PY" ofisDizini 2>/dev/null || echo "$HOME/.han-office")"
[ -n "$kaynak" ] && [ -f "$kaynak" ] || exit 0

mkdir -p "$ofis"
hedef="$ofis/yol.js"
gecici="$hedef.tmp"

python3 -I - "$kaynak" > "$gecici" <<'PY'
import json
import pathlib
import sys

kaynak = pathlib.Path(sys.argv[1])
veri = json.loads(kaynak.read_text(encoding="utf-8"))
print("window.YOL = " + json.dumps(veri, ensure_ascii=False, separators=(",", ":")) + ";")
PY

mv "$gecici" "$hedef"
