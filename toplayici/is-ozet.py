#!/usr/bin/env python3
"""Han için sade dil ve doğru iş durumu.

  is-ozet.py duzenle  < ofis.json > ofis.json
      Hızlı ve ağsız. Toplayıcının (topla.sh) işçi listesini düzeltir:
      - Codex/GLM işlerini codex-isci.sh süreçlerinden okur (hangi model, hangi dal, ne iş).
      - Kısa kesintilerde (15 sn) çalışıyor durumunu korur.
      - İşçi adlarını yapılandırmadaki/model adlarına çevirir.
      - Görev metnini önbellekteki sade Türkçe cümleyle değiştirir; yoksa özet ister.
  is-ozet.py ozetle
      Arka planda, tek kopya. İstenen metinleri ve son birleşen işleri Claude Haiku ile
      sade Türkçeye çevirir (.sade-onbellek.json), bitenler-birlesik.json'u yazar.
"""
import fcntl
import hashlib
import importlib.util
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

TOPLAYICI = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("ayar_oku", TOPLAYICI / "ayar-oku.py")
_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_mod)
AYAR = _mod.yukle()

KOK = Path(AYAR["ofisDizini"])
KOK.mkdir(parents=True, exist_ok=True)
ONBELLEK = KOK / ".sade-onbellek.json"
ISTEK = KOK / ".sade-istek.json"
SON_GORULME = KOK / ".son-gorulme.json"
BIRLESIK = KOK / "bitenler-birlesik.json"
EL_BITENLER = KOK / "bitenler.json"
ANA_PROJE = Path(AYAR["projeler"]["ana"]) if AYAR["projeler"].get("ana") else None
KAYIT_TSV = Path(AYAR["karne"]["kayit"]) if AYAR["karne"].get("kayit") else None
CODEX_KOK = Path(AYAR["isciDizini"])
WT_ONEK = AYAR["projeler"].get("worktreeOnek") or "han-worker-"
OZET_AYAR = AYAR.get("ozetleyici") or {}
OZET_ETKIN = bool(OZET_AYAR.get("etkin", True))
OZET_MODEL = OZET_AYAR.get("model") or "haiku"
BITEN_BASLANGIC = OZET_AYAR.get("bitenBaslangic") or ""
TUTMA_SN = 15

ADLAR = {
    "sef": "Şef", "ios": "Opus", "sonnet": "Sonnet", "neon": "Neon", "hydrogen": "Hydrogen",
    "codex": "Sol", "astra": "Astra", "glm": "GLM", "copilot": "Copilot", "luna": "Luna",
}
for isci in AYAR.get("isciler") or []:
    if isinstance(isci, dict) and isci.get("id") and isci.get("ad"):
        ADLAR[isci["id"]] = isci["ad"]

ESKI_ADLAR = {
    "Codex Sol": "Sol", "Sunucu İşçisi": "Sol", "Codex Astra": "Astra", "Codex Luna": "Luna",
    "GLM İşçisi": "GLM", "iOS işçisi": "Opus",
}
SEVIYE_MODEL = dict((AYAR.get("modeller") or {}).get("codex") or {
    "basit": "gpt-6-luna", "orta": "gpt-6.2-sol", "ust": "gpt-6.2-astra",
})


def anahtar(kip, metin):
    return hashlib.sha1((kip + "\0" + metin).encode()).hexdigest()[:16]


def oku_json(yol, varsayilan):
    try:
        return json.loads(Path(yol).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return varsayilan


def yaz_json(yol, veri):
    gecici = Path(str(yol) + ".tmp")
    gecici.write_text(json.dumps(veri, ensure_ascii=False), encoding="utf-8")
    os.replace(gecici, yol)


def model_isci(model):
    m = model.lower()
    for parca, kimlik in (("sol", "codex"), ("astra", "astra"), ("glm", "glm"), ("luna", "luna")):
        if parca in m:
            return kimlik
    return None


def etime_sn(e):
    gun = 0
    if "-" in e:
        g, e = e.split("-", 1)
        gun = int(g)
    p = [int(x) for x in e.split(":")]
    while len(p) < 3:
        p.insert(0, 0)
    return gun * 86400 + p[0] * 3600 + p[1] * 60 + p[2]


def brif_gorevi(yol):
    try:
        satirlar = Path(yol).read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return ""
    for s in satirlar:
        if s.lower().startswith("görev:") or s.lower().startswith("hedef:"):
            return s.split(":", 1)[1].strip()
    for s in satirlar:
        s = s.strip()
        if s and not s.startswith("#"):
            return s
    return ""


def surecler():
    try:
        cikti = subprocess.run(["ps", "-axww", "-o", "pid=,etime=,args="], capture_output=True,
                               text=True, errors="replace", timeout=3).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    satirlar = []
    for satir in cikti.splitlines():
        parca = satir.split(None, 2)
        if len(parca) == 3:
            satirlar.append((parca[0], parca[1], parca[2]))
    return satirlar


def isleri_bul(satirlar, simdi):
    """Çalışan işler: {isci_id: {ham, dal, since}}."""
    isler, gorulen = {}, set()
    dal_model = {}
    wt_re = re.escape(WT_ONEK)
    for _, _, args in satirlar:
        m = re.search(rf"codex exec .*?-m (\S+) .*?-C \S*/{wt_re}(\S+)", args)
        if m:
            dal_model[m.group(2)] = m.group(1)
        m = re.search(r"CODEX_MODEL=(\S+) .*codex-isci\.sh \S+ (\S+)", args)
        if m:
            dal_model.setdefault(m.group(2), m.group(1))
    for _, etime, args in satirlar:
        m = re.match(r"(?:/bin/)?bash (?:\S*/)?scripts/codex-isci\.sh (basit|orta|ust) (\S+) (\S+)", args)
        if not m or m.group(2) in gorulen:
            continue
        seviye, dal, brif = m.groups()
        gorulen.add(dal)
        kimlik = model_isci(dal_model.get(dal, SEVIYE_MODEL.get(seviye, "")))
        if kimlik == "codex" and "codex" in isler:
            kimlik = "codex2"
        if kimlik and kimlik not in isler:
            isler[kimlik] = {"ham": brif_gorevi(brif) or dal, "dal": dal,
                             "since": simdi - etime_sn(etime)}
    for _, etime, args in satirlar:
        m = re.match(r"(?:/bin/)?bash (?:\S*/)?scripts/(codex|copilot)-oku\.sh\s*(.*)", args)
        if not m:
            continue
        kimlik = "astra" if m.group(1) == "codex" else "copilot"
        if kimlik not in isler:
            isler[kimlik] = {"ham": "Bir değişikliği inceliyor: " + m.group(2)[:300], "dal": "",
                             "since": simdi - etime_sn(etime)}
    return isler


def temiz(metin):
    metin = re.sub(r"^(Son Git kaydı|Dal):\s*", "", metin or "").strip()
    return metin[:110]


def duzenle():
    ham = sys.stdin.read()
    ofis = json.loads(ham)
    simdi = int(time.time())
    onbellek = oku_json(ONBELLEK, {})
    son = oku_json(SON_GORULME, {})
    isler = isleri_bul(surecler(), simdi)
    istek = []
    for isci in ofis.get("workers", []):
        kimlik = isci.get("id")
        if kimlik in ADLAR:
            isci["name"] = ADLAR[kimlik]
        is_ = isler.get(kimlik)
        if is_:
            isci["state"] = "calisiyor"
            isci["since"] = is_["since"]
            isci["dal"] = is_["dal"]
            isci["task"] = is_["ham"]
        elif kimlik in ("codex", "astra", "glm", "copilot", "luna"):
            gorev = isci.get("task") or ""
            if re.fullmatch(r"Dal: (basit|orta|ust)", gorev):
                isci["task"] = "Doğrudan iş"
            onceki = son.get(kimlik)
            if isci.get("state") != "calisiyor" and onceki and simdi - onceki["t"] < TUTMA_SN:
                isci.update(state="calisiyor", task=onceki["task"], dal=onceki.get("dal", ""),
                            since=onceki.get("since", 0))
        else:
            m = re.match(r"Dal: (\S+)$", isci.get("task") or "")
            if m:
                isci["dal"] = m.group(1)
        if isci.get("state") in ("calisiyor", "test"):
            son[kimlik] = {"t": simdi, "task": isci.get("task", ""), "dal": isci.get("dal", ""),
                           "since": isci.get("since", 0)}
            gorev = isci.get("task") or ""
            if gorev and gorev not in ("Doğrudan iş", "—", "Boşta", "Sırada iş bekliyor"):
                sade = onbellek.get(anahtar("simdi", gorev))
                if sade:
                    isci["task"] = sade
                else:
                    istek.append(gorev)
                    isci["task"] = temiz(gorev)
    try:
        yaz_json(SON_GORULME, son)
        if istek and OZET_ETKIN:
            yaz_json(ISTEK, istek)
    except OSError:
        pass
    print(json.dumps(ofis, ensure_ascii=False))


# ---------- arka plan: özetleme ve bitenler ----------

ISTEM = {
    "simdi": ("Aşağıdaki iş tanımları, bir yazılım projesinde yapay zekâ işçilerinin ŞU AN yaptığı işler. "
              "Her birini yazılımcı olmayan proje sahibinin anlayacağı sade Türkçeyle, şimdiki zamanda, "
              "tek kısa cümleyle yaz (en çok 70 karakter; örnek: \"Uygulama metinlerindeki yazım hatalarını listeliyor\")."),
    "bitti": ("Aşağıdakiler bir yazılım projesinde TAMAMLANAN işlerin kayıtları. Her birini yazılımcı olmayan "
              "proje sahibinin anlayacağı sade Türkçeyle, geçmiş zamanda, tek kısa cümleyle yaz "
              "(en çok 80 karakter; örnek: \"Hesap silme ekranı tamamlandı\"). Kayıtta canlıya çıkış, faz bitişi "
              "ya da test geçişi varsa bunu cümlede koru (\"canlıya çıktı\", \"Faz 9 bitti\", \"testler geçti\")."),
}
ORTAK = ("Dosya yolu, dal adı, komut, kod terimi ve İngilizce kısaltma kullanma; uydurma, anlamı değiştirme. "
         "Yalnızca JSON dizisi döndür: girişle aynı sırada ve aynı sayıda metin.\n\nGiriş:\n")


def haiku(kip, metinler):
    if not OZET_ETKIN:
        return None
    istem = ISTEM[kip] + " " + ORTAK + json.dumps(metinler, ensure_ascii=False)
    calisma = Path.home() / ".cache/han-ozet"
    calisma.mkdir(parents=True, exist_ok=True)
    try:
        cikti = subprocess.run(["claude", "-p", "--model", OZET_MODEL, istem], capture_output=True,
                               text=True, timeout=120, cwd=calisma).stdout
        bas, son = cikti.index("["), cikti.rindex("]")
        sonuc = json.loads(cikti[bas:son + 1])
    except (OSError, ValueError, subprocess.SubprocessError):
        return None
    if not isinstance(sonuc, list) or len(sonuc) != len(metinler):
        return None
    return [str(s).strip()[:120] for s in sonuc]


def ozetle_hepsi(onbellek, kip, metinler, parti=20):
    eksik = [m for m in dict.fromkeys(metinler) if m and anahtar(kip, m) not in onbellek]
    for i in range(0, len(eksik), parti):
        dilim = eksik[i:i + parti]
        sonuc = haiku(kip, dilim)
        if not sonuc:
            break
        for ham, sade in zip(dilim, sonuc):
            if sade:
                onbellek[anahtar(kip, ham)] = sade
        yaz_json(ONBELLEK, onbellek)


def git_kayitlari(depo):
    if not depo or not (depo / ".git").exists():
        return []
    args = ["git", "-C", str(depo), "log", "main", "--first-parent", "-n", "40",
            "--format=%ad\t%s", "--date=format:%Y-%m-%d %H:%M"]
    if BITEN_BASLANGIC:
        args.insert(6, "--since=" + BITEN_BASLANGIC.replace(" ", "T"))
    try:
        cikti = subprocess.run(args, capture_output=True, text=True, timeout=10).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    return [s.split("\t", 1) for s in cikti.splitlines() if "\t" in s]


def dal_modelleri():
    modeller = {}
    if not KAYIT_TSV:
        return modeller
    try:
        for satir in KAYIT_TSV.read_text(encoding="utf-8").splitlines()[1:]:
            parca = satir.split("\t")
            if len(parca) >= 4:
                modeller[parca[1]] = parca[3]
    except OSError:
        pass
    return modeller


def kisa_model(model):
    kimlik = model_isci(model)
    return ADLAR.get(kimlik, model) if kimlik else "Şef"


def biten_adaylari():
    modeller = dal_modelleri()
    adaylar = []
    for zaman, konu in git_kayitlari(ANA_PROJE):
        m = re.match(r"(\S+) birleşti", konu)
        if m:
            dal = m.group(1)
            gorev = brif_gorevi(CODEX_KOK / dal / "brif.md")
            ham = konu + (" · " + gorev if gorev else "")
            kim = kisa_model(modeller.get(dal, "")) or "Şef"
        else:
            ham, kim = konu, "Şef"
        adaylar.append({"ham": ham, "kim": kim, "zaman": zaman})
    return adaylar


def ozetle():
    kilit = open(KOK / ".is-ozet.kilit", "w")
    try:
        fcntl.flock(kilit, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        return
    onbellek = oku_json(ONBELLEK, {})
    istek = oku_json(ISTEK, [])
    if istek:
        ozetle_hepsi(onbellek, "simdi", istek)
        try:
            ISTEK.unlink()
        except OSError:
            pass
    adaylar = biten_adaylari()
    if OZET_ETKIN:
        ozetle_hepsi(onbellek, "bitti", [a["ham"] for a in adaylar])
    oto = []
    for a in adaylar:
        sade = onbellek.get(anahtar("bitti", a["ham"])) or temiz(a["ham"])
        if sade:
            oto.append({"ne": sade, "kim": a["kim"], "zaman": a["zaman"]})
    el = oku_json(EL_BITENLER, [])
    el = [dict(b, kim=ESKI_ADLAR.get(b.get("kim"), b.get("kim"))) for b in el if isinstance(b, dict)] if isinstance(el, list) else []
    birlesik = sorted(oto + el, key=lambda b: b.get("zaman", ""), reverse=True)
    yaz_json(BIRLESIK, birlesik)


if __name__ == "__main__":
    if sys.argv[1:] == ["duzenle"]:
        duzenle()
    elif sys.argv[1:] == ["ozetle"]:
        ozetle()
    else:
        sys.exit(__doc__)
