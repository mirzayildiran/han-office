#!/usr/bin/env python3
"""CodexBar'dan Codex, Claude, AGY ve Copilot limitlerini okur; kalan yüzdeyi JSON basar."""
import importlib.util
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo


def yukle():
    try:
        spec = importlib.util.spec_from_file_location("ayar_oku", Path(__file__).resolve().parent / "ayar-oku.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod.yukle()
    except Exception:
        return {}


ayar = yukle()
CODEXBAR = (ayar.get("limit") or {}).get("codexbarYolu") or "/opt/homebrew/bin/codexbar"
CLAUDE_KAYNAKLARI = (ayar.get("limit") or {}).get("claudeKaynaklari") or ["oauth", "cli"]
OFIS_DIZINI = Path(ayar.get("ofisDizini") or (Path.home() / ".han-office"))
SAAT_DILIMI = ayar.get("saatDilimi") or "Europe/Istanbul"

try:
    TZ = ZoneInfo(SAAT_DILIMI)
except Exception:
    TZ = timezone.utc

try:
    out = subprocess.run([CODEXBAR, "usage", "--json-only", "--no-credits"],
                         capture_output=True, text=True, timeout=60).stdout
except (OSError, subprocess.SubprocessError):
    out = "[]"

r = {}


def yenile(w):
    t = (w or {}).get("resetsAt")
    if not t:
        return None
    d = datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(TZ)
    return d.strftime("%d.%m %H:%M")


def kalan(w):
    p = (w or {}).get("usedPercent")
    if p is None:
        return None
    return max(0, round(100 - p))


def copilot_oku(usage):
    premium = usage.get("primary")
    yuzde = kalan(premium)
    if yuzde is not None:
        r["copilot"] = {"premium": yuzde, "premiumY": yenile(premium)}


# Claude: önce oauth (Claude Code'un güncel kimliği), olmazsa cli
try:
    cl = []
    for kaynak in CLAUDE_KAYNAKLARI:
        cl = json.loads(subprocess.run(
            [CODEXBAR, "usage", "--provider", "claude", "--source", kaynak, "--json-only", "--no-credits"],
            capture_output=True, text=True, timeout=60,
        ).stdout or "[]")
        cl = [x for x in cl if (x.get("usage") or {}).get("secondary")]
        if cl:
            break
    if cl:
        eski = json.loads(out or "[]")
        out = json.dumps([x for x in eski if x.get("provider") != "claude"] + cl)
except Exception:
    pass

for p in json.loads(out or "[]"):
    u = p.get("usage") or {}
    pid = (u.get("identity") or {}).get("providerID") or p.get("provider")
    if pid in ("codex", "claude") and (u.get("primary") or {}).get("usedPercent") is not None:
        r[pid] = {
            "oturum": kalan(u.get("primary")),
            "hafta": kalan(u.get("secondary")),
            "oturumY": yenile(u.get("primary")),
            "haftaY": yenile(u.get("secondary")),
        }
        if pid == "codex":
            r[pid]["sifirlama"] = ((u.get("codexResetCredits") or {}).get("availableCount"))
    if pid == "antigravity":
        w = {x.get("id"): x.get("window") for x in (u.get("extraRateWindows") or [])}
        if w.get("antigravity-quota-summary-gemini-5h") or w.get("antigravity-quota-summary-gemini-weekly"):
            g5, gh = w.get("antigravity-quota-summary-gemini-5h"), w.get("antigravity-quota-summary-gemini-weekly")
            r["agy"] = {"oturum": kalan(g5), "hafta": kalan(gh), "oturumY": yenile(g5), "haftaY": yenile(gh)}
    if pid == "copilot":
        copilot_oku(u)

if "copilot" not in r:
    try:
        copilot = subprocess.run(
            [CODEXBAR, "usage", "--provider", "copilot", "--json-only", "--no-credits"],
            capture_output=True, text=True, timeout=60,
        )
        for p in json.loads(copilot.stdout or "[]"):
            if p.get("provider") == "copilot":
                copilot_oku(p.get("usage") or {})
    except (OSError, subprocess.SubprocessError, ValueError):
        pass

# Eksik gelen sağlayıcıda son bilinen değeri koru
try:
    eski = json.loads((OFIS_DIZINI / "limitler.json").read_text(encoding="utf-8"))
    for k, v in eski.items():
        if k in ("claude", "codex", "agy", "copilot"):
            r.setdefault(k, v)
except Exception:
    pass

print(json.dumps(r))
