#!/bin/bash
# Han canlı toplayıcısı: çalışan Claude Code, Codex CLI, Codex Desktop, GLM, Gemini/AGY ve Copilot işçilerini
# süreçlerden ve oturum kayıtlarından bulur; tek satır JSON basar.
KOK="$(cd "$(dirname "$0")/.." && pwd)"
AYAR_PY="$KOK/toplayici/ayar-oku.py"
ayar(){ python3 -I "$AYAR_PY" "$1" 2>/dev/null; }

R=$(ayar projeler.ana)
OFIS=$(ayar ofisDizini); [ -z "$OFIS" ] && OFIS="$HOME/.han-office"
ISCI_KOK=$(ayar isciDizini); [ -z "$ISCI_KOK" ] && ISCI_KOK="$OFIS/isciler"
WT_ONEK=$(ayar projeler.worktreeOnek); [ -z "$WT_ONEK" ] && WT_ONEK="han-worker-"
GLM_MODEL=$(ayar modeller.glm.model); [ -z "$GLM_MODEL" ] && GLM_MODEL="glm-5.3"
SOL_MODEL=$(ayar modeller.codex.orta); [ -z "$SOL_MODEL" ] && SOL_MODEL="gpt-6.2-sol"
LUNA_MODEL=$(ayar modeller.codex.basit); [ -z "$LUNA_MODEL" ] && LUNA_MODEL="gpt-6-luna"

st(){ if [ "$1" = 1 ]; then echo calisiyor; else echo bekliyor; fi; }

ODA_KURALLARI=(
  "Şef odası|*şef*|*sef*"
  "İnceleme (ikinci göz)|*copilot-oku*|*codex-oku*|*ikinci göz*"
  "iOS|*ios işçisi*|*ios*|*-swift*"
  "Firebase|*argon*|*firebase*"
  "Sunucu|*faz*-sunucu*|*-sunucu*|*glm-temizlik*|*app/*|*lib/*|*supabase*"
  "İçerik ve belge|*glm-metinler*|*-belge*|*magaza*|*mağaza*|*gizlilik*|*kvkk*|*hukuk*|*icerik*|*içerik*|*data/*|*metin*|*tanıtım*|*video*|*ofis*"
)

oda_bul() (
  shopt -s nocasematch
  local id="$1" dal="$2" aciklama_json="$3" gorev="$4"
  local metin kural kalip
  local -a parcalar
  case "$id" in
    sef) printf '%s' "Şef odası"; return ;;
    copilot) printf '%s' "İnceleme (ikinci göz)"; return ;;
  esac
  # Astra'nın sabit rol açıklaması inceleme dışındaki işlerine de eşleşir.
  [[ "$id" == astra ]] && gorev=""
  local aciklama
  aciklama=$(python3 -c 'import json,sys; d=json.loads(sys.argv[1]); print(d if isinstance(d,str) else "")' "$aciklama_json")
  [ "$id" = neon ] && { printf "%s" "Sunucu"; return; }
  for metin in "$dal" "$aciklama" "$gorev"; do
    for kural in "${ODA_KURALLARI[@]}"; do
      IFS='|' read -r -a parcalar <<< "$kural"
      for kalip in "${parcalar[@]:1}"; do
        [[ "$metin" == $kalip ]] && { printf '%s' "${parcalar[0]}"; return; }
      done
    done
  done
  case "$id" in
    ios) printf '%s' "iOS" ;;
    sonnet) printf '%s' "Şef odası" ;;
    argon) printf '%s' "Firebase" ;;
    luna|glm|video|neon|carbon|hydrogen) printf '%s' "İçerik ve belge" ;;
    *) printf '%s' "Sunucu" ;;
  esac
)

# İzinli proje yolları: ana proje, worktree'leri, ek projeler ve ofis klasörü
izinli_yol() {
  local cwd="$1"
  [ -z "$R" ] && return 0
  local ust
  ust=$(dirname "$R")
  case "$cwd" in
    "$R"*|"$ust/$WT_ONEK"*|"$OFIS"*|"$KOK"*) return 0 ;;
  esac
  local ek
  while IFS= read -r ek; do
    [ -n "$ek" ] && case "$cwd" in "$ek"*) return 0 ;; esac
  done < <(python3 -I "$AYAR_PY" projeler.ek 2>/dev/null | python3 -c 'import json,sys; [print(x) for x in json.loads(sys.stdin.read() or "[]")]' 2>/dev/null)
  return 1
}

# Claude işçileri: çalışan Claude Code oturumları süreçten bulunur; şef (ana repo kökü) hariç.
# Oturum kaydı son 300 sn'de yazıldıysa çalışıyor; Han kancası bitişi anında işaretler;
# uzun arka plan komutu koşarken oturum kayda yazmasa bile çalışıyor sayılır.
UID_CUR=$(id -u)
claude_isciler(){
  local p cwd seen=" " dal g du t kayit dur ttl xp xc mdl kodlu
  for p in $(pgrep -f "claude --output-format|MacOS/claude --output-format"); do
    cwd=$(lsof -a -p "$p" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | head -1)
    [ -z "$cwd" ] || [ "$cwd" = "$R" ] && continue
    izinli_yol "$cwd" || continue
    case "$seen" in *" $cwd "*) continue;; esac; seen="$seen$cwd "
    kodlu=$(printf '%s' "$cwd" | sed 's#[/.]#-#g')
    kayit=$(ls -t "$HOME/.claude/projects/$kodlu"/*.jsonl 2>/dev/null | head -1)
    t=0; [ -n "$kayit" ] && t=$(stat -f %m "$kayit" 2>/dev/null || echo 0)
    du=bekliyor; [ $(( $(date +%s) - t )) -lt 300 ] && du=calisiyor
    # Han kancası (komuta/han-olay.sh): oturum turunu bitirdiyse ve sonra yazmadıysa hemen boşta say
    dur="$OFIS/.han-olay/$(basename "${kayit:-yok}" .jsonl).dur"
    [ -n "$kayit" ] && [ -e "$dur" ] && [ $(( $(stat -f %m "$dur" 2>/dev/null || echo 0) + 5 )) -ge "$t" ] && du=bekliyor
    # Uzun arka plan komutu (psql, test, kanıt) koşarken oturum kayda yazmaz; komut sürüyorsa çalışıyor say
    pgrep -f "claude-${UID_CUR}/${kodlu}/" >/dev/null 2>&1 && du=calisiyor
    dal=$(git -C "$cwd" branch --show-current 2>/dev/null); g=$(git -C "$cwd" log -1 --format=%s 2>/dev/null | cut -c1-90)
    ttl=$([ -n "$kayit" ] && grep -o '"customTitle":"[^"]*"' "$kayit" 2>/dev/null | tail -1 | sed 's/^"customTitle":"//; s/"$//' | tr '|' '/'); [ -n "$ttl" ] && g=$ttl
    xp=""
    for _xp in $(pgrep -x xcodebuild 2>/dev/null); do
      xc=$(lsof -a -p "$_xp" -d cwd -Fn 2>/dev/null | sed -n "s/^n//p")
      case "$xc" in "$cwd"*) xp=$_xp; break;; esac
    done
    [ -n "$xp" ] && { du=test; g="Simülatörde test koşuyor · $g"; }
    mdl=$(ps -ww -o args= -p "$p" 2>/dev/null | sed -n 's/.*--model[= ]\([^ ]*\).*/\1/p')
    printf '%s|%s|%s|%s|%s|%s\n' "$du" "${g:-—}" "${dal#claude/}" "$(( t > 0 ? t : 0 ))" "${mdl:-opus}" "$cwd"
  done | sort -t'|' -k1,1 -r
}

_ci=$(claude_isciler)
_opus=$(awk -F"|" 'tolower($5) !~ /sonnet/' <<< "$_ci")
_ios_satir=$(sort -t"|" -k1,1r -k4,4nr <<< "$_opus" | head -1)
IFS='|' read -r ios_state ios_task ios_dal ios_t _ <<< "$_ios_satir"
IFS='|' read -r sonnet_state sonnet_task sonnet_dal sonnet_t _ <<< "$(grep -i "|[^|]*sonnet[^|]*|[^|]*$" <<< "$_ci" | sort -t"|" -k1,1r -k4,4nr | head -1)"
ios_state=${ios_state:-bekliyor}; ios_task=${ios_task:-Sırada iş bekliyor}
sonnet_state=${sonnet_state:-bekliyor}; sonnet_task=${sonnet_task:-Sırada iş bekliyor}

now=$(date +%s)
es(){
  local pid e
  pid=$(pgrep -f "$1" | head -1)
  [ -n "$pid" ] && {
    e=$(ps -o etime= -p "$pid" 2>/dev/null | tr -d ' ' | awk -F'[-:]' '{n=NF; s=$n+$(n-1)*60; if(n>=3)s+=$(n-2)*3600; if(n>=4)s+=$(n-3)*86400; print s}')
    [ -n "$e" ] && echo $((now-e))
  }
}

ios_since=${ios_t:-0}; xs=$(es xcodebuild); [ -n "$xs" ] && ios_since=$xs
codex_since=$(es "codex exec")
copilot_since=$(es copilot)
sef_since=$(stat -f %m "$OFIS/isler.json" 2>/dev/null || echo 0)

# Codex Sol
sol_re=$(printf '%s' "$SOL_MODEL" | sed 's/\./\\./g')
if pgrep -f "codex exec.*${sol_re}|codex exec.*gpt-6\.[0-9]*-sol" >/dev/null; then
  c=1
  ctask=$(ps -o args= -p "$(pgrep -f "codex-isci.sh" | head -1)" 2>/dev/null | awk '{print $4}')
  ctask=${ctask:+Dal: $ctask}
  dc=$(pgrep -fl "codex exec.*${sol_re}" | grep -o -- "-C [^ ]*" | head -1 | sed "s#.*/##")
  ctask=${ctask:-Doğrudan iş${dc:+: $dc}}
else
  c=0; ctask="Boşta"
fi

pgrep -f "^bash (/[^ ]*/)?scripts/copilot-oku.sh" >/dev/null && p=1 || p=0

sade(){
  python3 -c 'import json,sys;d=json.load(open(sys.argv[1]));print(json.dumps(d.get(sys.argv[2],"")))' "$OFIS/isler.json" "$1" 2>/dev/null || echo '""'
}

co=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["claude"]["oturum"])' "$OFIS/limitler.json" 2>/dev/null)
sef_state=calisiyor
[ -n "$co" ] && [ "$co" -le 2 ] && { sef_state=bekliyor; [ "$ios_state" != kapali ] && ios_state=bekliyor; }

as=0; astra_dal=""
astra_since=$(es "^bash (/[^ ]*/)?scripts/codex-oku.sh")
pgrep -f "^bash (/[^ ]*/)?scripts/codex-oku.sh" >/dev/null && { as=1; astra_dal="codex-oku"; }
astra_pid=$(pgrep -f "scripts/codex-isci.sh ust" | head -1)
if [ -n "$astra_pid" ]; then
  as=1; astra_since=$(es "codex-isci.sh ust")
  astra_dal=$(ps -o args= -p "$astra_pid" 2>/dev/null | awk '{print $4}')
fi

glm_re=$(printf '%s' "$GLM_MODEL" | sed 's/\./\\./g')
g=0; glm_since=0
pgrep -f "codex exec.*${glm_re}" >/dev/null && { g=1; glm_since=$(es "codex exec.*${glm_re}"); }

luna_re=$(printf '%s' "$LUNA_MODEL" | sed 's/\./\\./g')
l=0; luna_since=0
pgrep -f "codex exec.*${luna_re}" >/dev/null && { l=1; luna_since=$(es "codex exec.*${luna_re}"); }

solp=(); _gor=" "
for _p in $(pgrep -f "scripts/codex-isci.sh orta"); do
  _d=$(ps -ww -o args= -p "$_p" 2>/dev/null | sed -n 's/.*codex-isci.sh orta \([^ ]*\).*/\1/p')
  case "$_gor" in *" $_d "*) ;; *) _gor="$_gor$_d "; solp+=("$_p");; esac
done
if [ ${#solp[@]} -ge 1 ]; then
  c=1
  e=$(ps -o etime= -p "${solp[0]}" 2>/dev/null | tr -d ' ' | awk -F'[-:]' '{n=NF; s=$n+$(n-1)*60; if(n>=3)s+=$(n-2)*3600; if(n>=4)s+=$(n-3)*86400; print s}')
  codex_since=$((now - ${e:-0}))
  ctask="Dal: $(ps -ww -o args= -p "${solp[0]}" 2>/dev/null | sed -n 's/.*codex-isci.sh orta \([^ ]*\).*/\1/p')"
fi

# Codex masaüstü (ChatGPT uygulaması): alt süreci ya da son 3 dk'da yazılan oturum kaydı varsa çalışıyor
cm=0; codexm_since=0
read -r cm codexm_since < <(ps -axo pid=,ppid=,etime=,comm= | python3 -c '
import sys, time
P={};E={};C={}
for l in sys.stdin:
    a=l.split(None,3)
    if len(a)<4: continue
    P[a[0]]=a[1];E[a[0]]=a[2];C[a[0]]=a[3].strip()
def sn(e):
    d=0
    if "-" in e: d,e=e.split("-"); d=int(d)
    p=[int(x) for x in e.split(":")]
    while len(p)<3: p.insert(0,0)
    return d*86400+p[0]*3600+p[1]*60+p[2]
en=0
for pid,c in C.items():
    if "ChatGPT.app" in c or "crashpad" in c: continue
    q=P.get(pid); n=0
    while q and q!="1" and n<20:
        if "ChatGPT.app/Contents/Resources/codex-cli" in C.get(q,""): en=max(en,sn(E[pid])); break
        q=P.get(q); n+=1
print(1 if en else 0, int(time.time())-en if en else 0)')
if [ "$cm" = 0 ] && [ -d "$HOME/.codex/sessions" ]; then
  for f in $(find "$HOME/.codex/sessions" -name '*.jsonl' -mmin -3 2>/dev/null); do
    if head -c 800 "$f" | grep -q '"originator":"Codex Desktop"'; then cm=1; codexm_since=$(stat -f %B "$f" 2>/dev/null || echo 0); break; fi
  done
fi

# AGY Gemini aileleri: her aile ayrı masada
agy_aile(){
  local f="$1" pid kl d mdl
  pid=$(pgrep -f "agy (-p|--print).*--model gemini-4-$f" | head -1)
  [ -z "$pid" ] && { echo "bekliyor|Sırada iş bekliyor||0"; return; }
  kl=$(ps -ww -o args= -p "$pid" 2>/dev/null | grep -o '/[^ ]*' | head -1 | sed 's/[.]$//')
  d=$(basename "${kl:-iş}")
  d=${d#"$WT_ONEK"}
  mdl=$(ps -ww -o args= -p "$pid" 2>/dev/null | sed -n 's/.*--model \(gemini-[^ ]*\).*/\1/p')
  echo "calisiyor|${mdl:-Gemini} · $d|$d|$(es "agy (-p|--print).*--model gemini-4-$f")"
}
IFS='|' read -r neon_state neon_task neon_dal neon_since <<< "$(agy_aile neon)"
IFS='|' read -r hydrogen_state hydrogen_task hydrogen_dal hydrogen_since <<< "$(agy_aile hydrogen)"

kayit(){
  local id="$1" ad="$2" model="$3" durum="$4" gorev="$5" baslangic="$6" dal="$7"
  local aciklama oda
  aciklama=$(sade "$id")
  if [ "$durum" = calisiyor ] && printf '%s' "$aciklama" | grep -qE 'Boşta|Molada|bitti\)'; then
    aciklama=$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "${gorev}${dal:+ · $dal}")
  fi
  oda=$(oda_bul "$id" "$dal" "$aciklama" "$gorev")
  python3 -c '
import json, sys
id, plain, since, name, model, state, task, oda = sys.argv[1:]
print(json.dumps(dict(id=id, plain=json.loads(plain), since=int(since),
                      name=name, model=model, state=state, task=task, oda=oda)))
' "$id" "$aciklama" "${baslangic:-0}" "$ad" "$model" "$durum" "$gorev" "$oda"
}

codex_dal=""; [[ "$ctask" == "Dal: "* ]] && codex_dal=${ctask#Dal: }
cat <<J
{"workers":[
 $(kayit sef "Şef" "Opus 5.5" "$sef_state" "Planlıyor, kabul ediyor, birleştiriyor" "$sef_since" ""),
 $(kayit ios "Opus" "Opus 5.5" "$ios_state" "$ios_task" "$ios_since" "$ios_dal"),
 $(kayit sonnet "Sonnet" "Sonnet 5.5" "$sonnet_state" "$sonnet_task" "${sonnet_t:-0}" "$sonnet_dal"),
 $(kayit neon "Neon" "Gemini 4 Neon" "$neon_state" "$neon_task" "$neon_since" "$neon_dal"),
 $(kayit hydrogen "Hydrogen" "Gemini 4 Hydrogen" "$hydrogen_state" "$hydrogen_task" "$hydrogen_since" "$hydrogen_dal"),
 $(kayit codex "Sol" "$SOL_MODEL" "$(st "$c")" "$ctask" "$codex_since" "$codex_dal"),
 $(kayit astra "Astra" "GPT-6.2 Astra" "$(st "$as")" "İkinci göz ve zor işler" "$astra_since" "$astra_dal"),
 $(kayit glm "GLM" "$GLM_MODEL" "$(st "$g")" "İçerik ve orta işler" "$glm_since" ""),
 $(kayit copilot "Copilot" "GitHub Copilot" "$(st "$p")" "$( [ "$p" = 1 ] && echo İnceliyor || echo Riskli iş bekliyor)" "$copilot_since" "")
],"at":"$(date +%H:%M:%S)"}
J
