(() => {
  'use strict';
  const K = window.Kule;
  const KK = window.karneKarar;
  const { el } = K;

  const acik = new Set();          // ayrıntısı açık iş türleri
  let sonImza = '';

  const SONUC_AD = { kabul: 'kabul', red: 'red', devredildi: 'devredildi', altyapi: 'kota/limit' };
  const yuzde = o => (o == null ? '—' : `%${Math.round(o * 100)}`);
  const dk = d => (d == null ? '—' : `${Math.round(d)} dk`);
  const gunBicimi = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const gun = t => { const d = new Date(String(t).slice(0, 10) + 'T00:00:00Z'); return isNaN(d) ? String(t) : gunBicimi.format(d); };
  const ondalik = s => (s == null ? '—' : K.sayiBicimi.format(Math.round(s * 10) / 10));

  function rozet(metin, tur) { return el('span', metin, 'rozet' + (tur ? ' ' + tur : '')); }

  function secimHucresi(aday, sinif, bosMetin) {
    const td = el('td');
    td.dataset.baslik = sinif === 'ver' ? 'Ver' : 'Yedek';
    if (!aday) { td.append(el('span', bosMetin, 'secim-yok')); return td; }
    const kutu = el('div', null, 'secim ' + sinif);
    const ad = el('span', aday.model, 'secim-model');
    if (aday.s.azVeri) ad.append(rozet('az veri', 'az'));
    kutu.append(ad, el('span', KK.gerekce(aday.s), 'secim-neden'));
    td.append(kutu);
    return td;
  }

  function kacinHucresi(satir) {
    const td = el('td');
    td.dataset.baslik = 'Kaçın';
    if (!satir.kacin.length) { td.append(el('span', '—', 'secim-yok')); return td; }
    const ul = el('ul', null, 'kacin-liste');
    for (const a of satir.kacin) {
      const li = el('li');
      li.append(el('strong', a.model), `${a.s.kabul}/${a.s.n} kabul` + (a.s.azVeri ? ' · az veri' : ''));
      ul.append(li);
    }
    td.append(ul);
    return td;
  }

  function ayrintiSatiri(satir) {
    const tr = el('tr', null, 'ayrinti-satir');
    tr.id = 'ayrinti-' + satir.tur;
    const td = el('td');
    td.colSpan = 4;
    const kutu = el('div', null, 'ayrinti');

    const sol = el('div');
    sol.append(el('h3', 'Bütün adaylar'));
    const tablo = el('table', null, 'aday-tablo');
    const bas = el('tr');
    for (const b of ['Model', 'Kabul', 'Ek tur', 'Süre', 'Şef temiz', "Main'de"]) {
      const th = el('th', b); th.scope = 'col'; bas.append(th);
    }
    const thead = el('thead'); thead.append(bas);
    const tbody = el('tbody');
    const rol = a => (a === satir.oneri ? 0 : a === satir.yedek ? 1 : satir.kacin.includes(a) ? 3 : 2);
    for (const a of [...satir.adaylar].sort((x, y) => rol(x) - rol(y))) {
      const r = el('tr');
      const ad = el('td', a.model);
      if (a === satir.oneri) ad.append(' ', rozet('ver'));
      else if (a === satir.yedek) ad.append(' ', rozet('yedek'));
      else if (satir.kacin.includes(a)) ad.append(' ', rozet('kaçın', 'yok'));
      r.append(ad, el('td', `${a.s.kabul}/${a.s.n} · ${yuzde(a.s.oran)}`),
        el('td', ondalik(a.s.duzeltmeTuru)), el('td', dk(a.s.dakikaOrt)),
        el('td', a.s.sefOlculen ? `${a.s.sefTemiz}/${a.s.sefOlculen}` : '—'), el('td', String(a.s.birlesen)));
      tbody.append(r);
    }
    tablo.append(thead, tbody);
    sol.append(tablo);

    const sag = el('div');
    const isler = satir.adaylar.flatMap(a => a.isler).sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 8);
    sag.append(el('h3', `Son işler (${isler.length}/${satir.toplam})`));
    const ul = el('ul', null, 'is-liste');
    for (const i of isler) {
      const li = el('li');
      const ust = el('div', null, 'is-ust');
      ust.append(el('strong', i.model), el('span', i.dal, 'mono'), el('span', SONUC_AD[i.sonuc] ?? i.sonuc, 'sonuc ' + i.sonuc));
      li.append(ust, el('span', [gun(i.tarih), `${i.turSayisi} tur`, i.dakika != null ? dk(i.dakika) : '',
        i.sefDuzeltme ? 'şef düzeltmesi: ' + i.sefDuzeltme : '', i.birlesti ? "main'e girdi" : ''].filter(Boolean).join(' · '), 'tur-alt'));
      const alt = i.not || i.hedef;
      if (alt) { const h = el('span', alt, 'is-hedef'); h.title = alt; li.append(h); }
      ul.append(li);
    }
    sag.append(ul);

    kutu.append(sol, sag);
    td.append(kutu);
    tr.append(td);
    return tr;
  }

  function tabloCiz(satirlar) {
    const govde = document.querySelector('#yon-tablo tbody');
    const parcalar = [];
    for (const s of satirlar) {
      const tr = el('tr', null, 'karar-satir');
      const ac = acik.has(s.tur);
      tr.setAttribute('aria-expanded', String(ac));
      const turTd = el('td');
      const dugme = el('button', null, 'tur-dugme');
      dugme.type = 'button';
      dugme.setAttribute('aria-expanded', String(ac));
      dugme.setAttribute('aria-controls', 'ayrinti-' + s.tur);
      dugme.append(el('span', s.ad, 'tur-ad'), el('span', `${s.toplam} iş · ${s.aciklama}`, 'tur-alt'));
      turTd.append(dugme);
      const degistir = () => { if (acik.has(s.tur)) acik.delete(s.tur); else acik.add(s.tur); ciz(true); };
      tr.addEventListener('click', e => { if (!e.target.closest('.ayrinti')) degistir(); });
      dugme.addEventListener('click', e => { e.stopPropagation(); degistir(); });

      tr.append(turTd,
        secimHucresi(s.oneri, 'ver', 'Güvenilir model yok: şef ya da Claude oturumu'),
        secimHucresi(s.yedek, 'yedek', '—'),
        kacinHucresi(s));
      parcalar.push(tr);
      if (ac) parcalar.push(ayrintiSatiri(s));
    }
    govde.replaceChildren(...parcalar);
  }

  function matrisCiz(isler, turler, satirlar) {
    const sira = satirlar.map(s => s.tur);
    const adlar = new Map(turler.map(t => [t.id, t.ad]));
    const modeller = KK.modelMatrisi(isler);
    const tablo = document.getElementById('matris');
    const bas = el('tr');
    const kose = el('th', 'Model'); kose.scope = 'col';
    bas.append(kose);
    for (const t of sira) { const th = el('th', adlar.get(t) ?? t); th.scope = 'col'; bas.append(th); }
    const thead = el('thead'); thead.append(bas);
    const tbody = el('tbody');
    for (const m of modeller) {
      const tr = el('tr');
      const th = el('th', m.model); th.scope = 'row';
      th.append(el('span', `${m.genel.kabul}/${m.genel.n} · ${yuzde(m.genel.oran)}`));
      tr.append(th);
      for (const t of sira) {
        const s = m.turler[t];
        const td = el('td');
        if (!s) { td.append(el('span', '·', 'hucre bos')); tr.append(td); continue; }
        const sinif = s.oran >= KK.ONERI_ESIGI ? 'iyi' : s.oran >= KK.KACIN_ESIGI ? 'orta' : 'kotu';
        const h = el('span', `${s.kabul}/${s.n}`, 'hucre ' + sinif + (s.azVeri ? ' az' : ''));
        h.title = `${m.model} · ${adlar.get(t) ?? t}: ${KK.gerekce(s)}${s.azVeri ? ' (az veri)' : ''}`;
        td.append(h);
        tr.append(td);
      }
      tbody.append(tr);
    }
    tablo.replaceChildren(thead, tbody);
  }

  function ciz(zorla = false) {
    const veri = K.anlikVeri();
    K.rayKur();
    const karne = veri.karne;
    const durum = document.getElementById('karne-durum');
    if (!karne?.isler) {
      durum.textContent = karne ? 'karne.js eski biçimde; toplayıcının bir sonraki turunu bekleyin.' : 'karne.js verisi yüklenemedi.';
      return;
    }
    const imza = (karne.uretildi ?? '') + ':' + karne.isler.length;
    if (!zorla && imza === sonImza) return;
    sonImza = imza;

    const isler = karne.isler;
    const turler = karne.isTurleri ?? [];
    const satirlar = KK.yonlendirmeTablosu(isler, turler);
    const altyapi = isler.filter(i => i.sonuc === 'altyapi').length;
    const modelSay = new Set(isler.map(i => i.model)).size;
    document.getElementById('karne-sayac').textContent =
      `${isler.length} iş · ${modelSay} model` + (karne.uretildi ? ` · ${gun(karne.uretildi)} ${karne.uretildi.slice(11, 16)}` : '');
    const projeAdi = window.HAN_AYAR?.projeAdi || 'Projede';
    document.getElementById('karne-kaynak').textContent =
      `${projeAdi}: ${isler.length} işten çıkarıldı` + (altyapi ? ` (${altyapi} iş kota/limit yüzünden sayılmadı)` : '')
      + '. Brif yazmadan önce iş türünü bulun, önerilen modele verin.';
    document.getElementById('esik-notu').textContent =
      `Önerilen modelin kabul oranı en az ${yuzde(KK.ONERI_ESIGI)}; ${yuzde(KK.KACIN_ESIGI)} altı "kaçın". ${KK.AZ_VERI} işten azı "az veri".`;
    durum.textContent = '';

    tabloCiz(satirlar);
    matrisCiz(isler, turler, satirlar);
  }

  void Promise.all([window.hanAyarOku?.(), K.canliYenile()]).then(() => ciz());
  setInterval(() => K.canliYenile().then(() => ciz()), 15000);
})();
