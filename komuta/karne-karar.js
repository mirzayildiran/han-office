// Karne kararları: iş kayıtlarından "bu tür iş → şu model" yönlendirmesi.
// Tarayıcıda window.karneKarar, testte vm ile yüklenir; DOM'a dokunmaz.
(() => {
  'use strict';

  const AZ_VERI = 3;        // bundan az işi olan hücre "az veri"
  const ONERI_ESIGI = 0.6;  // kabul oranı bunun altındaysa önerilmez
  const KACIN_ESIGI = 0.5;  // kabul oranı bunun altındaysa "kaçın"
  const Z = 1;              // Wilson alt sınırı için güven katsayısı

  const SAYILAN = new Set(['kabul', 'red', 'devredildi']);

  // Az örnekli %100'ü, çok örnekli %90'ın önüne geçirmemek için kabul oranının temkinli alt sınırı.
  function wilsonAlt(basari, n, z = Z) {
    if (!n) return 0;
    const p = basari / n;
    const z2 = z * z;
    return (p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / (1 + z2 / n);
  }

  const ort = d => (d.length ? d.reduce((a, b) => a + b, 0) / d.length : null);

  function hucreOzeti(isler) {
    const sayilan = isler.filter(i => SAYILAN.has(i.sonuc));
    const n = sayilan.length;
    const kabul = sayilan.filter(i => i.sonuc === 'kabul').length;
    const sef = sayilan.filter(i => i.sefDuzeltme);
    const dakika = sayilan.map(i => i.dakika).filter(d => d != null);
    const turOrt = ort(sayilan.map(i => i.turSayisi || 1));
    const agir = sef.filter(i => i.sefDuzeltme === 'çok' || i.sefDuzeltme === 'ret').length;
    const oran = n ? kabul / n : null;
    const puan = n
      ? wilsonAlt(kabul, n) - 0.05 * Math.max(0, turOrt - 1) - (sef.length ? 0.1 * agir / sef.length : 0)
      : -1;
    return {
      n, kabul, red: n - kabul, oran, puan,
      turOrt, duzeltmeTuru: turOrt == null ? null : turOrt - 1,
      dakikaOrt: ort(dakika),
      sefOlculen: sef.length, sefTemiz: sef.filter(i => i.sefDuzeltme === 'yok').length,
      birlesen: sayilan.filter(i => i.birlesti).length,
      altyapi: isler.filter(i => i.sonuc === 'altyapi').length,
      azVeri: n < AZ_VERI,
    };
  }

  function grupla(isler, anahtar) {
    const m = new Map();
    for (const i of isler) {
      const k = anahtar(i);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(i);
    }
    return m;
  }

  const ondalik = s => (Math.round(s * 10) / 10).toLocaleString('tr-TR');

  function gerekce(s) {
    if (!s.n) return 'Sayılan iş yok';
    const p = [`${s.n} işin ${s.kabul}'${ek(s.kabul)} kabul`];
    if (s.turOrt != null) p.push(`ort. ${ondalik(s.turOrt)} tur`);
    if (s.dakikaOrt != null) p.push(`${Math.round(s.dakikaOrt)} dk`);
    if (s.sefOlculen) p.push(`şef ${s.sefTemiz}/${s.sefOlculen} düzeltmesiz`);
    return p.join(' · ');
  }

  // Türkçe iyelik eki: "1'i", "2'si", "3'ü"…, sayının son okunuşuna göre.
  function ek(sayi) {
    const son = sayi % 10;
    const onlar = sayi % 100;
    if (sayi === 0) return 'ı';
    if (son === 0) return ({ 10: 'u', 20: 'si', 30: 'u', 40: 'ı', 50: 'si', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı' })[onlar] ?? 'ü';
    return ({ 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' })[son];
  }

  // Yeterli örneği olan aday, az örnekli adayın önüne geçer; sonra puan, sonra hız.
  const sirala = (a, b) => a.s.azVeri - b.s.azVeri || b.s.puan - a.s.puan
    || (a.s.dakikaOrt ?? 1e9) - (b.s.dakikaOrt ?? 1e9) || b.s.n - a.s.n;

  // Bir iş türü için adayları sırala ve öneri / yedek / kaçın seç.
  function turKarari(isler) {
    const adaylar = [...grupla(isler, i => i.model)]
      .map(([model, liste]) => ({ model, s: hucreOzeti(liste), isler: liste }))
      .filter(a => a.s.n > 0)
      .sort(sirala);
    const uygun = adaylar.filter(a => a.s.oran >= ONERI_ESIGI);
    const oneri = uygun[0] ?? null;
    const yedek = uygun[1] ?? null;
    const kacin = adaylar.filter(a => a.s.oran < KACIN_ESIGI && a !== oneri && a !== yedek)
      .sort((a, b) => a.s.oran - b.s.oran || b.s.n - a.s.n);
    return { adaylar, oneri, yedek, kacin };
  }

  // Ana çıktı: her iş türü için bir satır, en çok işi olan tür üstte.
  function yonlendirmeTablosu(isler, turler = []) {
    const gruplar = grupla(isler, i => i.tur);
    const adlar = new Map(turler.map(t => [t.id, t]));
    const satirlar = [];
    for (const [tur, liste] of gruplar) {
      if (tur === 'diger') continue;
      const k = turKarari(liste);
      const toplam = k.adaylar.reduce((a, x) => a + x.s.n, 0);
      if (!toplam) continue;
      satirlar.push({
        tur, ad: adlar.get(tur)?.ad ?? tur, aciklama: adlar.get(tur)?.aciklama ?? '',
        toplam, ...k,
        guven: !k.oneri ? 'yok' : k.oneri.s.azVeri ? 'az' : k.oneri.s.n >= 6 ? 'yuksek' : 'orta',
      });
    }
    return satirlar.sort((a, b) => b.toplam - a.toplam);
  }

  // Model × tür ızgarası: her model için tür başına özet.
  function modelMatrisi(isler) {
    const modeller = [...grupla(isler.filter(i => SAYILAN.has(i.sonuc)), i => i.model)]
      .map(([model, liste]) => ({
        model, genel: hucreOzeti(liste),
        turler: Object.fromEntries([...grupla(liste, i => i.tur)].map(([t, l]) => [t, hucreOzeti(l)])),
      }));
    return modeller.sort((a, b) => b.genel.n - a.genel.n);
  }

  window.karneKarar = {
    AZ_VERI, ONERI_ESIGI, KACIN_ESIGI,
    wilsonAlt, hucreOzeti, turKarari, yonlendirmeTablosu, modelMatrisi, gerekce, ek,
  };
})();
