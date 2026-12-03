#!/usr/bin/env python3
"""han.config.json okuyucu: kabuk ve Python betikleri için tek yapılandırma kaynağı."""
import json
import os
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
ORNEK = KOK / "han.config.example.json"


def genislet(deger):
    if isinstance(deger, str) and (deger == "~" or deger.startswith("~/")):
        return os.path.expanduser(deger)
    return deger


def birlestir(taban, ust):
    if not isinstance(ust, dict):
        return taban
    sonuc = dict(taban)
    for k, v in ust.items():
        if isinstance(v, dict) and isinstance(taban.get(k), dict):
            sonuc[k] = birlestir(taban[k], v)
        elif v is not None:
            sonuc[k] = v
    return sonuc


def yukle():
    taban = json.loads(ORNEK.read_text(encoding="utf-8"))
    adaylar = [
        os.environ.get("HAN_CONFIG"),
        str(KOK / "han.config.json"),
        os.path.expanduser("~/.config/han-office/han.config.json"),
    ]
    ham = {}
    for yol in adaylar:
        if not yol:
            continue
        p = Path(yol)
        if p.is_file():
            ham = json.loads(p.read_text(encoding="utf-8"))
            break
    a = birlestir(taban, ham)
    for anahtar in ("ofisDizini", "configDizini", "isciDizini", "yolHaritasi"):
        a[anahtar] = genislet(a.get(anahtar, ""))
    projeler = a.setdefault("projeler", {})
    projeler["ana"] = genislet(projeler.get("ana", ""))
    projeler["dagitim"] = genislet(projeler.get("dagitim", ""))
    projeler["ek"] = [genislet(x) for x in (projeler.get("ek") or [])]
    karne = a.setdefault("karne", {})
    karne["dersler"] = genislet(karne.get("dersler", ""))
    karne["kayit"] = genislet(karne.get("kayit", ""))
    limit = a.setdefault("limit", {})
    limit["codexbarYolu"] = genislet(limit.get("codexbarYolu", "/opt/homebrew/bin/codexbar"))
    return a


def al(veri, yol):
    cur = veri
    for parca in yol.split("."):
        if isinstance(cur, dict) and parca in cur:
            cur = cur[parca]
        else:
            return None
    return cur


if __name__ == "__main__":
    ayar = yukle()
    if len(sys.argv) < 2 or sys.argv[1] == "--json":
        print(json.dumps(ayar, ensure_ascii=False))
    else:
        val = al(ayar, sys.argv[1])
        if val is None:
            sys.exit(0)
        if isinstance(val, (dict, list)):
            print(json.dumps(val, ensure_ascii=False))
        elif isinstance(val, bool):
            print("1" if val else "0")
        else:
            print(val)
