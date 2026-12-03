#!/bin/bash
# Claude Code kancası: oturum işe başlayınca (UserPromptSubmit) ya da turu bitince (Stop) Han'ı hemen günceller.
# Bitişi .han-olay/<oturum>.dur ile işaretler, toplayıcıyı .durt ile dürter. Hiçbir şey yazdırmaz, hep 0 döner.
KOK="$(cd "$(dirname "$0")/.." && pwd)"
d=$(python3 -I "$KOK/toplayici/ayar-oku.py" ofisDizini 2>/dev/null)
[ -z "$d" ] && d="$HOME/.han-office"
j=$(cat 2>/dev/null)
yol=$(printf '%s' "$j" | /usr/bin/sed -n 's/.*"transcript_path" *: *"\([^"]*\)".*/\1/p' | head -1)
ad=$(basename "${yol:-}" .jsonl 2>/dev/null)
if [ -n "$ad" ]; then
  /bin/mkdir -p "$d/.han-olay" 2>/dev/null
  case "$1" in
    dur) : > "$d/.han-olay/$ad.dur" ;;
    basla) /bin/rm -f "$d/.han-olay/$ad.dur" ;;
  esac
fi
: > "$d/.durt" 2>/dev/null
exit 0
