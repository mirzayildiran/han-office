#!/usr/bin/env python3
"""Yerel iş kayıtlarından karne.js üretir."""
import argparse
import csv
import json
import re
import subprocess
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from statistics import mean

# Önce dal, sonra seviye. Birden çok ipucu varsa listedeki ilk eşleşme kullanılır.
TUR_KURALLARI = [
    ("iOS", r"\bios\b|swift|swiftui|iphone|ipad|uikit"),
    ("test", r"test|vitest|xctest|smoke"),
    ("belge", r"belge|sss|metin|gizlilik|kvkk|yasal|sozlesme|arsiv|inceleme-notu|magaza"),
    ("oyun motoru", r"motor|\bengine\b"),
    ("görsel", r"gorsel|tasarim|video|animasyon|ofis|ekran-goruntusu"),
    ("sunucu", r"sunucu|rls|sql|api|firebase|cron|storage|rate-limit|yetki|push|temizlik|guvenlik"),
    ("içerik", r"icerik|soru|kelime|havuz|tanitim|audience"),
]
DUZELTMELER = ("yok", "az", "çok", "ret")


def sade(metin):
    return "".join(c for c in unicodedata.normalize("NFKD", metin.lower().replace("ı", "i"))
                   if not unicodedata.combining(c))


def model_adi(metin):
    ad = sade(metin.strip())
    for aile, ad_goster in (("sol", "Sol"), ("luna", "Luna"), ("astra", "Astra"),
                            ("opus", "Opus"), ("sonnet", "Sonnet"), ("haiku", "Haiku"),
                            ("glm", "GLM"), ("argon", "Argon"), ("copilot", "Copilot"),
                            ("hydrogen", "Hydrogen"), ("neon", "Neon"), ("carbon", "Carbon")):
        if re.search(rf"\b{aile}\b", ad):
            return ad_goster
    return metin.strip()


def tur_bul(dal, seviye):
    for ipucu in (dal, seviye):
        for tur, desen in TUR_KURALLARI:
            if re.search(desen, sade(ipucu).replace("_", "-")):
                return tur
    return "diğer"


def sayi(metin):
    if re.fullmatch(r"\d+(?:[.,]\d+)?", metin.strip()):
        return float(metin.replace(",", "."))
    return None


def sure_bul(metin):
    sureler = re.findall(r"(\d+(?:[.,]\d+)?)\s*(dk|dakika|saat)\b", metin)
    return sum(sayi(deger) * (60 if birim == "saat" else 1) for deger, birim in sureler) if sureler else None


def ilk_tur(sonuc, duzeltme):
    sonuc = sade(sonuc)
    if duzeltme == "ret" or re.search(r"\bret\b|\b(?:[2-9]\.\s*tur|ikinci goz duzelt)\b", sonuc):
        return False
    if "kabul" in sonuc and "ilk tur" in sonuc:
        return True
    return None


def kayitlari_oku(dosya):
    with dosya.open(encoding="utf-8-sig", newline="") as kaynak:
        for satir in csv.DictReader(kaynak, delimiter="\t"):
            if not satir.get("dal") or not satir.get("model"):
                continue
            tarih = satir["tarih"]
            try:
                tarih = datetime.strptime(tarih, "%Y-%m-%d-%H%M").strftime("%Y-%m-%d %H:%M")
            except ValueError:
                pass
            yield dict(tarih=tarih, dal=satir["dal"], model=model_adi(satir["model"]),
                       seviye=satir["seviye"], dakika=sayi(satir["dakika"]),
                       durum=satir["durum"], dosya=satir["degisen_dosya"])


def dersleri_oku(dosya, yil):
    bolum = False
    for satir in dosya.read_text(encoding="utf-8-sig").splitlines():
        if re.match(r"^#{1,2}\s", satir):
            if bolum:
                break
            bolum = satir.strip() == "## Model karnesi"
        if not bolum or not satir.strip().startswith("|"):
            continue
        hucreler = re.split(r"(?<!\\)\|", satir.strip())[1:-1]
        if len(hucreler) != 7:
            continue
        tarih, dal, gorev, sure, sonuc, duzeltme, not_metni = [
            h.strip().replace(r"\|", "|") for h in hucreler
        ]
        eslesme = re.match(r"(.+?)\s*→\s*([^,(\s]+)", gorev)
        if not eslesme or not dal or dal == "Dal":
            continue
        seviye, model = eslesme.groups()
        if re.fullmatch(r"\d{1,2}\.\d{1,2}(?:\.\d{2,4})?", tarih):
            gun, ay, *yil_hucresi = map(int, tarih.split("."))
            satir_yili = yil_hucresi[0] if yil_hucresi else int(yil)
            if satir_yili < 100:
                satir_yili += 2000
            try:
                tarih = datetime(satir_yili, ay, gun).date().isoformat()
            except ValueError:
                pass
        yield dict(tarih=tarih, dal=dal, model=model_adi(model), seviye=seviye,
                   dakika=sure_bul(sure), sonuc=sonuc, duzeltme=duzeltme.lower(), notMetni=not_metni,
                   ilkTur=ilk_tur(sonuc, duzeltme.lower()))


def tur_ozeti(tur, isler):
    kayit = [is_["kayit"][-1]["durum"] for is_ in isler if is_["kayit"]]
    ders = [d for is_ in isler for d in is_["ders"] if d["duzeltme"] in DUZELTMELER]
    return dict(tur=tur, isSayisi=len(isler), tamam=kayit.count("tamam"), kayitli=len(kayit),
                duzeltmesiz=sum(d["duzeltme"] == "yok" for d in ders), degerlendirilen=len(ders))


# --- Görev yönlendirici: iş başına kayıt -------------------------------------
IS_TURLERI = [
    ("ios", "Swift / iOS ekranı", "ios/ altındaki Swift ekranları, XCTest"),
    ("gorsel", "Han paneli ve görsel", "Ofis sayfaları, 3B sahne, konsept görsel"),
    ("icerik", "İçerik (metin, veri havuzu)", "data/ altındaki JSON havuzları, yaratıcı metin"),
    ("belge", "Belge ve mağaza metni", "docs/ altındaki API belgesi, SSS, kılavuzlar"),
    ("okuma", "Okuma ve inceleme", "Dosya okuyup rapor; değişiklik yok"),
    ("bakim", "Kod bakımı ve betik", "Yorum, lint, scripts/ altındaki betikler"),
    ("test", "Test yazımı", "Kilitli kırmızı testler, test boşluğu kapatma"),
    ("sql", "SQL göçü ve RLS", "Yalnız supabase/ göç ve SQL testleri"),
    ("sunucu", "Sunucu ucu (API + lib)", "app/api, lib/ ve birlikte gelen göçler"),
]
DAL_TURLERI = [
    ("ios", r"\bios\b|swift"),
    ("gorsel", r"ofis|gorsel|yol-yerel|han-|mola"),
    ("okuma", r"inceleme|kalibrasyon|arastirma|okuma|\boku\b"),
    ("bakim", r"yorum|jsdoc|lint|betik|tasarruf"),
    ("test", r"test"),
    ("icerik", r"icerik|soru|kelime|havuz|tanitim|audience"),
    ("belge", r"belge|sss|metin|gizlilik|kvkk|yasal|arsiv|magaza|buyume|rapor|not"),
    ("sql", r"\bsql\b|rls|indeks|seri"),
    ("sunucu", r"sunucu|api|cron|storage|rate-limit|yetki|push|temizlik|guvenlik|alarm|ozet|silme|perf"),
]
MODEL_DISI = {"surum.sh", "model"}
KABUL_DURUM = ("tamam", "kabul", "canli")
ALTYAPI_DURUM = ("kota-bitti", "limit-bitti")


def kapsam_yollari(brif_metni):
    satir = next((s for s in brif_metni.splitlines() if re.match(r"Kapsam[^:]*:", s)), "")
    satir = re.sub(r"\([^)]*\)", " ", satir.split(":", 1)[-1])
    yollar = re.findall(r"[\w.*-]+(?:/[\w.*/-]*)?\.?\w*/?", satir)
    return [y for y in yollar if "/" in y or "." in y]


def is_turu(dal, yollar=(), seviye=""):
    """İş türü: önce dal adındaki açık ipucu, sonra Kapsam yolları, en son dal adı."""
    d = sade(dal).replace("_", "-")
    yol = [sade(y) for y in yollar]
    belge = [y for y in yol if y.startswith("docs/") or y.endswith(".md")]
    kod = [y for y in yol if y not in belge]
    dal_der = dict(DAL_TURLERI)
    if re.search(dal_der["bakim"], d):
        return "bakim"
    if any(y.startswith("ios/") or y.endswith(".swift") for y in yol) or re.search(dal_der["ios"], d):
        return "ios"
    if any(re.match(r"(ofis|yol-yerel|gorsel-cikti)", y) for y in yol) or re.search(dal_der["gorsel"], d):
        return "gorsel"
    if yol and all(y.startswith("data/") for y in yol):
        return "icerik"
    if yol and len(belge) * 2 > len(yol):
        return "belge"
    if sade(seviye) == "okuma" or re.search(dal_der["okuma"], d):
        return "okuma"
    if re.search(dal_der["test"], d):
        return "test"
    if kod and all(y.startswith("supabase/") for y in kod):
        return "sql"
    if kod and all(re.search(r"\.test\.|/tests?/|tests\.swift$", y) for y in kod):
        return "test"
    if any(re.match(r"(app|lib|supabase|components)/|vercel\.json", y) for y in kod):
        return "sunucu"
    if any(y.startswith("scripts/") for y in kod):
        return "bakim"
    for tur, desen in DAL_TURLERI:
        if re.search(desen, d):
            return tur
    return "diger"


def brif_oku(codex_dizini, dal):
    dosya = Path(codex_dizini) / dal / "brif.md" if codex_dizini else None
    if not dosya or not dosya.is_file():
        return None
    metin = dosya.read_text(encoding="utf-8", errors="replace")
    hedef = next((s[len("Hedef:"):].strip() for s in metin.splitlines() if s.startswith("Hedef:")), "")
    return dict(yollar=kapsam_yollari(metin), hedef=hedef[:160])


def kabul_oku(codex_dizini, dal):
    dosya = Path(codex_dizini) / dal / "kabul.txt" if codex_dizini else None
    if not dosya or not dosya.is_file():
        return None
    ilk = dosya.read_text(encoding="utf-8", errors="replace").lstrip()[:6]
    return "kabul" if ilk.startswith("KABUL") else "red" if ilk.startswith("RED") else None


def birlesme_metni(repo):
    """main'deki commit başlıkları; dal adı geçen iş main'e girmiş sayılır."""
    if not repo or not (Path(repo) / ".git").exists():
        return ""
    try:
        sonuc = subprocess.run(["git", "-C", str(repo), "log", "main", "--format=%s"],
                               capture_output=True, text=True, timeout=20)
    except (OSError, subprocess.SubprocessError):
        return ""
    return sonuc.stdout if sonuc.returncode == 0 else ""


def birlesti_mi(dal, metin):
    return bool(metin) and re.search(rf"(?<![\w-]){re.escape(dal)}(?![\w-])", metin) is not None


def isleri_cikar(kayitlar, dersler, codex_dizini=None, birlesme=""):
    """Her (dal, model) için tek iş kaydı: tür, tur sayısı, süre, sonuç."""
    gruplar = defaultdict(list)
    for k in sorted(kayitlar, key=lambda k: k["tarih"]):
        if k["model"] in MODEL_DISI:
            continue
        gruplar[(k["dal"], k["model"])].append(k)
    son_sahip = {}
    for (dal, model), satirlar in gruplar.items():
        if dal not in son_sahip or satirlar[-1]["tarih"] >= son_sahip[dal][1]:
            son_sahip[dal] = (model, satirlar[-1]["tarih"])
    ders_haritasi = {}
    for d in dersler:
        ders_haritasi.setdefault((d["dal"], d["model"]), d)

    isler = []
    anahtarlar = list(gruplar) + [a for a in ders_haritasi if a not in gruplar]
    for dal, model in anahtarlar:
        satirlar = gruplar.get((dal, model), [])
        ders = ders_haritasi.get((dal, model))
        brif = brif_oku(codex_dizini, dal) or {}
        seviye = (ders or satirlar[-1])["seviye"]
        durumlar = [sade(s["durum"]) for s in satirlar]
        tur_sayisi = sum(not d.startswith(ALTYAPI_DURUM) for d in durumlar)
        red_tur = sum(d.startswith(("hata", "red")) for d in durumlar)

        if durumlar and all(d.startswith(ALTYAPI_DURUM) for d in durumlar):
            sonuc = "altyapi"
        elif durumlar and son_sahip[dal][0] != model:
            sonuc = "devredildi"
        elif durumlar and durumlar[-1].startswith(("hata", "red")):
            sonuc = "red"
        elif durumlar and durumlar[-1].startswith(("kabul", "canli")):
            sonuc = "kabul"
        else:
            sonuc = kabul_oku(codex_dizini, dal) or ("kabul" if durumlar else None)
        sef = ders["duzeltme"] if ders and ders["duzeltme"] in DUZELTMELER else None
        if sef == "ret":
            sonuc = "red"
        elif sef and sonuc != "altyapi":
            sonuc = "kabul"
        if sonuc is None:
            continue
        if not satirlar:
            tur_sayisi = 2 if ders and re.search(r"2\.\s*tur", sade(ders["sonuc"] + " " + str(ders.get("dakika")))) else 1
        dakikalar = [s["dakika"] for s in satirlar if s["dakika"] is not None]
        dakika = sum(dakikalar) if dakikalar else (ders["dakika"] if ders else None)
        isler.append(dict(
            dal=dal, model=model, tur=is_turu(dal, brif.get("yollar", ()), seviye),
            hedef=brif.get("hedef") or None,
            tarih=(satirlar[0]["tarih"] if satirlar else ders["tarih"]),
            turSayisi=tur_sayisi, redTur=red_tur,
            dakika=round(dakika, 1) if dakika is not None else None,
            sonuc=sonuc, sefDuzeltme=sef, birlesti=birlesti_mi(dal, birlesme),
            not_=(ders or {}).get("notMetni") or None,
        ))
    for is_ in isler:
        is_["not"] = is_.pop("not_")
    return sorted(isler, key=lambda i: i["tarih"], reverse=True)


def karne_topla(ders_dosyasi, kayit_dosyasi, codex_dizini=None, repo=None):
    kayitlar = sorted(kayitlari_oku(kayit_dosyasi), key=lambda k: k["tarih"], reverse=True)
    yil = next((k["tarih"][:4] for k in kayitlar if re.match(r"^\d{4}-", k["tarih"])),
               str(datetime.now().year))
    dersler = sorted(reversed(list(dersleri_oku(ders_dosyasi, yil))),
                     key=lambda d: d["tarih"], reverse=True)
    modeller = defaultdict(lambda: defaultdict(lambda: dict(kayit=[], ders=[])))
    for tur, satirlar in (("kayit", reversed(kayitlar)), ("ders", reversed(dersler))):
        for satir in satirlar:
            modeller[satir["model"]][satir["dal"]][tur].append(satir)

    sonuc = {}
    for model, dallar in sorted(modeller.items()):
        sureler, tur_isleri = [], defaultdict(list)
        for dal, is_ in dallar.items():
            kayit, ders = is_["kayit"], is_["ders"]
            kaynak = (ders or kayit)[-1]
            tur_isleri[tur_bul(dal, kaynak["seviye"])].append(is_)
            sure = [k["dakika"] for k in kayit if k["dakika"] is not None]
            if not sure:
                sure = [d["dakika"] for d in ders if d["dakika"] is not None]
            if sure:
                sureler.append(sum(sure))

        model_dersleri = [d for d in dersler if d["model"] == model]
        duzeltme = Counter(d["duzeltme"] for d in model_dersleri)
        ilk_turlar = [d["ilkTur"] for d in model_dersleri if d["ilkTur"] is not None]
        sonuc[model] = dict(
            isSayisi=len(dallar), ortalamaDakika=round(mean(sureler), 1) if sureler else None,
            sureSayisi=len(sureler), ilkTurKabul=sum(ilk_turlar), ilkTurOlculen=len(ilk_turlar),
            duzeltme={d: duzeltme[d] for d in DUZELTMELER},
            degerlendirmeSayisi=len(model_dersleri),
            turler=[tur_ozeti(t, isler) for t, isler in tur_isleri.items()],
            sonNotlar=[d for d in model_dersleri if d["notMetni"]][:5],
        )

    ozet = {}
    for tur in dict(TUR_KURALLARI):
        adaylar = []
        for model, veri in sonuc.items():
            for sayim in veri["turler"]:
                if sayim["tur"] != tur:
                    continue
                temiz, denetim = sayim["duzeltmesiz"], sayim["degerlendirilen"]
                tamam, kayitli = sayim["tamam"], sayim["kayitli"]
                if temiz or (not denetim and tamam):
                    puan = (bool(denetim), (temiz or tamam) / (denetim or kayitli),
                            temiz or tamam, sayim["isSayisi"])
                    adaylar.append((puan, model, sayim))
        ozet[tur] = None
        if adaylar:
            _, model, sayim = max(adaylar, key=lambda aday: aday[0])
            ozet[tur] = dict(model=model, sayim=sayim)

    isler = isleri_cikar(kayitlar, dersler, codex_dizini, birlesme_metni(repo))
    turler = [dict(id=i, ad=a, aciklama=c) for i, a, c in IS_TURLERI]
    return dict(modeller=sonuc, ozet=ozet, kayitlar=kayitlar, isler=isler, isTurleri=turler,
                uretildi=datetime.now().strftime("%Y-%m-%d %H:%M"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dersler", type=Path)
    parser.add_argument("kayit", type=Path)
    parser.add_argument("cikti", type=Path)
    parser.add_argument("--codex", type=Path, default=Path.home() / ".han-office/isciler",
                        help="işçi klasörleri (brif.md, kabul.txt)")
    parser.add_argument("--repo", type=Path, default=None,
                        help="main birleşmeleri için depo; verilmezse kayit.tsv'nin deposu")
    args = parser.parse_args()
    repo = args.repo
    if repo is None:
        ust = args.kayit.resolve().parents
        repo = ust[3] if len(ust) > 3 else None
    veri = karne_topla(args.dersler, args.kayit, args.codex, repo)
    args.cikti.write_text("window.KARNE = " + json.dumps(veri, ensure_ascii=False, indent=2) + ";\n",
                          encoding="utf-8")


if __name__ == "__main__":
    main()
