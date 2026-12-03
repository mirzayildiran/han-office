#!/usr/bin/env bash
# Han kaldırma betiği: LaunchAgent servislerini durdurup plist'leri ve ~/Applications/Han.app'ı kaldırır.
# Kullanıcı verisi (han.config.json ve ofisDizini) bilerek silinmez.
set -euo pipefail

KOK="$(cd "$(dirname "$0")/.." && pwd)"
AYAR_PY="$KOK/toplayici/ayar-oku.py"
ETIKET_ONEK="$(python3 -I "$AYAR_PY" launchd.etiketOnEki 2>/dev/null || echo "com.han-office")"
[ -z "$ETIKET_ONEK" ] && ETIKET_ONEK="com.han-office"
KOMUTA_LABEL="${ETIKET_ONEK}.komuta"
TOPLAYICI_LABEL="${ETIKET_ONEK}.toplayici"
LA_DIR="$HOME/Library/LaunchAgents"
UID_CUR="$(id -u)"

if [ "$(uname -s)" = "Darwin" ]; then
  for label in "$KOMUTA_LABEL" "$TOPLAYICI_LABEL"; do
    launchctl bootout "gui/${UID_CUR}/${label}" 2>/dev/null || true
    rm -f "$LA_DIR/${label}.plist"
  done
  echo "✓ LaunchAgent servisleri kaldırıldı: ${KOMUTA_LABEL}, ${TOPLAYICI_LABEL}"
fi

if [ -d "$HOME/Applications/Han.app" ]; then
  rm -rf "$HOME/Applications/Han.app"
  echo "✓ ~/Applications/Han.app silindi."
fi

OFIS="$(python3 -I "$AYAR_PY" ofisDizini 2>/dev/null || echo "$HOME/.han-office")"
echo "Not: Yerel veriler ($OFIS), han.config.json ve ~/.claude/settings.json içindeki kanca korundu."
