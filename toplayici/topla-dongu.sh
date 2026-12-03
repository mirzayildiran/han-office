#!/bin/bash
# Han canlı toplayıcı döngüsü: 5 sn'de bir durum.js yazar (ofis.html ve Kontrol Kulesi okur).
# Claude kancası (.durt) bırakırsa beklemeden hemen yeniden toplar.
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
TOPLAYICI="$(cd "$(dirname "$0")" && pwd)"
AYAR_PY="$TOPLAYICI/ayar-oku.py"
ayar(){ python3 -I "$AYAR_PY" "$1" 2>/dev/null; }

OFIS=$(ayar ofisDizini); [ -z "$OFIS" ] && OFIS="$HOME/.han-office"
ANA_PROJE=$(ayar projeler.ana)
ISCI_KOK=$(ayar isciDizini); [ -z "$ISCI_KOK" ] && ISCI_KOK="$OFIS/isciler"
DERSLER=$(ayar karne.dersler)
KAYIT=$(ayar karne.kayit)
mkdir -p "$OFIS"

i=0
while true; do
  if [ $((i % 12)) -eq 0 ]; then
    python3 -I "$TOPLAYICI/limit-oku.py" > "$OFIS/limit.tmp" 2>/dev/null && [ -s "$OFIS/limit.tmp" ] && mv "$OFIS/limit.tmp" "$OFIS/limitler.json"
    bash "$TOPLAYICI/yol-topla.sh" 2>/dev/null
    if [ -f "$DERSLER" ] && [ -f "$KAYIT" ]; then
      python3 -I "$TOPLAYICI/karne-topla.py" "$DERSLER" "$KAYIT" "$OFIS/karne.js" --codex "$ISCI_KOK" --repo "$ANA_PROJE" 2>/dev/null
    fi
  fi
  i=$((i+1))
  j=$(bash "$TOPLAYICI/topla.sh" 2>/dev/null)
  j=$(python3 -c '
import json, os, subprocess, sys, time
from pathlib import Path

ham = sys.stdin.read()
if not ham.strip():
    sys.exit(1)

ofis = json.loads(ham)
def komut(*args):
    try:
        return subprocess.run(args, capture_output=True, text=True, errors="replace",
                              timeout=2, check=True).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return ""

ana_proje = Path(sys.argv[1]).resolve() if sys.argv[1] else None
ofis_dizini = Path(sys.argv[2]).resolve()
isci_koku = Path(sys.argv[3]).resolve()

def son_git_kaydi(klasor):
    if not klasor or not klasor.exists():
        return ""
    konu = komut("git", "-C", str(klasor), "log", "-1", "--format=%s")
    return "Son Git kaydı: " + konu[:120] if konu else ""

try:
    with open(ofis_dizini / "isler.json", encoding="utf-8") as dosya:
        not_zamani = os.fstat(dosya.fileno()).st_mtime
        notlar = json.load(dosya)
    if not isinstance(notlar, dict):
        notlar = {}
except (OSError, ValueError):
    notlar, not_zamani = {}, 0

isciler = []
neon_var = False
for isci in ofis["workers"]:
    kimlik = isci["id"]
    if kimlik == "sef" and isci.get("task") == "Planlıyor, kabul ediyor, birleştiriyor":
        isci["task"] = son_git_kaydi(ana_proje) or isci["task"]
    isci.pop("plainAt", None)
    not_metni = notlar.get(kimlik)
    if not_metni and isci.get("plain") == not_metni:
        if 0 <= time.time() - not_zamani <= 30 * 60:
            isci["plainAt"] = not_zamani
        else:
            isci["plain"] = ""
    if kimlik == "neon":
        if neon_var:
            continue
        neon_var = True
        isci["oda"] = "Sunucu"
    isciler.append(isci)

ofis["workers"] = isciler
print(json.dumps(ofis))
' "$ANA_PROJE" "$OFIS" "$ISCI_KOK" <<< "$j" 2>/dev/null)

  [ -n "$j" ] && { k=$(python3 -I "$TOPLAYICI/is-ozet.py" duzenle <<< "$j" 2>/dev/null) && [ -n "$k" ] && j=$k; }
  ( python3 -I "$TOPLAYICI/is-ozet.py" ozetle >/dev/null 2>&1 & )
  if [ -n "$j" ]; then
    limit_json=$(cat "$OFIS/limitler.json" 2>/dev/null || echo null)
    biten_json=$(cat "$OFIS/bitenler-birlesik.json" 2>/dev/null || cat "$OFIS/bitenler.json" 2>/dev/null || echo '[]')
    sistem_json=$(bash "$TOPLAYICI/sistem.sh" 2>/dev/null || echo null)
    echo "window.OFIS = $j; window.LIMIT = $limit_json; window.BITEN = $biten_json; window.SISTEM = $sistem_json;" > "$OFIS/durum.tmp" && mv "$OFIS/durum.tmp" "$OFIS/durum.js"
  fi
  # 5 sn bekle; Claude kancası (komuta/han-olay.sh) .durt bırakırsa hemen yeniden topla
  for _ in 1 2 3 4 5 6 7 8 9 10; do [ -e "$OFIS/.durt" ] && { rm -f "$OFIS/.durt"; break; }; sleep .5; done
done
