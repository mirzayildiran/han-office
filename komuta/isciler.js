(() => {
  'use strict';
  const K = window.Kule;
  const { el } = K;

  let seciliId = null;
  let durumFiltre = 'tumu';
  let odaFiltre = '';

  const DURUM_BILGI = {
    test: { etiket: 'Test koşuyor', led: 'info canli', rozet: 'info' },
    calisiyor: { etiket: 'Çalışıyor', led: 'ok canli', rozet: 'ok' },
    bekliyor: { etiket: 'Bekliyor', led: '', rozet: '' },
    yurtta: { etiket: 'Yurtta', led: 'warn', rozet: 'warn' },
  };

  function anlikGorev(w, kod) {
    const gorev = w.task?.trim();
    const not = window.ofisOrtak.guncelIsciNotu(w)?.trim();
    if (gorev && !/^(?:—|bosta|sirada is bekliyor)[.!]?$/.test(K.duzenle(gorev))) {
      return { metin: gorev, kaynak: gorev.startsWith('Son Git kaydı:') ? 'Son Git kaydı' : 'Süreç / son iş kaydı' };
    }
    if (not && K.duzenle(not) !== 'yurtta') return { metin: not, kaynak: 'Güncel ofis notu' };
    return { metin: DURUM_BILGI[kod].etiket, kaynak: 'İşçi durumu' };
  }

  function isciSatiri(w) {
    const kod = K.isciDurumKodu(w);
    const info = DURUM_BILGI[kod];
    const dal = K.isciDalBul(w);
    const { metin: gorev } = anlikGorev(w, kod);

    const btn = el('button', null, 'isci-bant ' + kod);
    btn.type = 'button';
    btn.dataset.isci = w.id;
    btn.setAttribute('aria-selected', String(w.id === seciliId));

    const led = el('span', null, 'led ' + info.led);
    led.setAttribute('aria-hidden', 'true');

    const kimlik = el('span', null, 'isci-kimlik-col');
    kimlik.append(el('span', w.name, 'isci-ad'), el('span', w.model || '—', 'isci-model'));

    const gorevCol = el('span', null, 'isci-gorev-col');
    gorevCol.append(el('span', gorev, 'isci-gorev-metin'));
    if (dal) {
      const alt = el('span', null, 'filtre-cubugu');
      alt.append(el('span', 'Dal: ' + dal, 'etiket mono accent'));
      gorevCol.append(alt);
    }

    const sag = el('span', null, 'isci-meta-col');
    if (Number(w.since) > 0) {
      const sure = el('span', K.sureMetni(w.since), 'etiket mono');
      sure.dataset.since = w.since;
      sag.append(sure);
    }
    sag.append(el('span', info.etiket, 'etiket ' + info.rozet));

    btn.append(led, kimlik, gorevCol, sag);
    btn.addEventListener('click', () => {
      seciliId = w.id;
      ciz();
    });
    return btn;
  }

  function mufettisCiz(w, veri) {
    const panel = document.getElementById('mufettis');
    if (!w) {
      panel.replaceChildren(el('h2', 'İşçi Müfettişi'), el('p', 'Ayrıntıları görmek için soldan bir işçi seçin.', 'ust-alt-not'));
      return;
    }
    const kod = K.isciDurumKodu(w);
    const info = DURUM_BILGI[kod];
    const dal = K.isciDalBul(w);

    const baslik = el('div');
    const ust = el('div', null, 'bolum-ust');
    ust.append(el('h2', w.name), el('span', info.etiket, 'etiket ' + info.rozet));
    const meta = el('div', null, 'filtre-cubugu');
    if (w.model) meta.append(el('span', w.model, 'etiket mono'));
    if (w.oda) meta.append(el('span', 'Oda: ' + w.oda, 'etiket'));
    if (Number(w.since) > 0) {
      const s = el('span', 'Süre: ' + K.sureMetni(w.since), 'etiket mono');
      s.dataset.sincePrefix = 'Süre: ';
      s.dataset.since = w.since;
      meta.append(s);
    }
    baslik.append(ust, meta);

    const gorevBolum = el('div');
    gorevBolum.append(el('h3', 'Anlık Görev'));
    const kutu = el('ul', null, 'liste-satir');
    const satir = el('li');
    const { metin, kaynak } = anlikGorev(w, kod);
    satir.append(el('span', metin, 'ana-yazi'), el('span', kaynak, 'alt-yazi'));
    kutu.append(satir);
    gorevBolum.append(kutu);

    const adlar = [w.id, w.name, ...(K.ESKI_ADLAR[w.id] ?? [])].map(K.duzenle);
    const kayitlar = (veri.karne?.kayitlar ?? []).filter(k =>
      adlar.includes(K.duzenle(k.kim ?? k.isci)) || (!k.kim && !k.isci && K.duzenle(k.model) === K.duzenle(K.modelAdi(w.model)))
    ).slice(0, 6);

    const kayitBolum = el('div');
    kayitBolum.append(el('h3', `Son İş Kayıtları (${kayitlar.length})`));
    if (kayitlar.length) {
      const ul = el('ul', null, 'liste-satir');
      for (const k of kayitlar) {
        const li = el('li');
        li.append(
          el('span', k.dal, 'ana-yazi'),
          el('span', [k.tarih, k.dakika != null ? K.sayiBicimi.format(k.dakika) + ' dk' : '', k.durum, k.dosya ? k.dosya + ' dosya' : ''].filter(Boolean).join(' · '), 'alt-yazi')
        );
        ul.append(li);
      }
      kayitBolum.append(ul);
    } else {
      kayitBolum.append(el('p', 'Bu işçi veya modeli için henüz karne kaydı yok.', 'ust-alt-not'));
    }

    const bitenler = K.bitenleriSirala(veri.biten).filter(b => {
      const kim = K.duzenle(b.kim);
      return adlar.includes(kim) || (kim === K.duzenle(K.modelAdi(w.model)) && !K.KISIYE_BAGLI.includes(kim));
    }).slice(0, 5);

    const bitenBolum = el('div');
    bitenBolum.append(el('h3', `Son Biten Teslimler (${bitenler.length})`));
    if (bitenler.length) {
      const ul = el('ul', null, 'liste-satir');
      for (const b of bitenler) {
        const li = el('li');
        li.append(el('span', b.ne, 'ana-yazi'), el('span', `${b.gun} ${b.saat} · ${b.kim}`, 'alt-yazi'));
        ul.append(li);
      }
      bitenBolum.append(ul);
    } else {
      bitenBolum.append(el('p', 'Henüz eşleşen biten iş yok.', 'ust-alt-not'));
    }

    const aksiyon = el('div');
    aksiyon.append(el('h3', 'Komuta Bağlantısı'));
    const bar = el('div', null, 'filtre-cubugu');
    const komutaBtn = el('a', dal ? `Komuta’da aç (${dal})` : 'Komuta masasına geç', 'btn birincil');
    komutaBtn.href = dal ? 'komuta.html?rapor=' + encodeURIComponent(dal) : 'komuta.html';
    bar.append(komutaBtn);
    aksiyon.append(bar);

    panel.replaceChildren(baslik, gorevBolum, aksiyon, kayitBolum, bitenBolum);
  }

  function ciz() {
    const veri = K.anlikVeri();
    K.rayKur();
    const workers = [...(veri.ofis?.workers ?? [])].sort((a, b) => K.isciSiraPuani(a) - K.isciSiraPuani(b));
    if (!workers.length) {
      document.getElementById('sahne-alan').replaceChildren(el('p', 'durum.js işçi verisi bulunamadı.', 'ust-alt-not'));
      return;
    }
    if (!seciliId || !workers.some(w => w.id === seciliId)) seciliId = workers[0].id;

    const calisan = workers.filter(w => K.isciDurumKodu(w) === 'calisiyor');
    const testte = workers.filter(w => K.isciDurumKodu(w) === 'test');
    const aktifler = [...testte, ...calisan];
    const bekleyen = workers.filter(w => K.isciDurumKodu(w) === 'bekliyor');
    const odalar = [...new Set(workers.map(w => w.oda || 'Genel'))];

    // 3 saniyelik karar bandı
    const bant = document.getElementById('ozet-bant');
    const hucre = (etiket, deger, alt) => {
      const d = el('div', null, 'karar-hucre');
      d.append(el('span', etiket, 'karar-etiket'), el('span', deger, 'karar-deger'), el('span', alt, 'karar-alt'));
      return d;
    };
    bant.replaceChildren(
      hucre('Şu an sahada', `${aktifler.length} / ${workers.length}`, testte.length ? `${testte.length} simülatör/test, ${calisan.length} geliştirme` : `${calisan.length} aktif işçi`),
      hucre('En uzun aktif vardiya', aktifler.length ? K.sureMetni(Math.min(...aktifler.filter(a => a.since > 0).map(a => a.since))) : '—', aktifler[0] ? `${aktifler[0].name} sahada` : 'Aktif iş yok'),
      hucre('Sırada hazır', String(bekleyen.length), bekleyen.slice(0, 3).map(w => w.name).join(', ') || 'Tümü meşgul'),
      hucre('Aktif odalar', `${new Set(aktifler.map(w => w.oda)).size} / ${odalar.length}`, `Son veri: ${veri.ofis?.at || '—'}`)
    );

    // Filtre düğmeleri
    const filtreKutusu = document.getElementById('durum-filtre');
    const secenekler = [
      ['tumu', `Tümü (${workers.length})`],
      ['aktif', `Sahada (${aktifler.length})`],
      ['bekliyor', `Bekleyen (${bekleyen.length})`],
    ];
    filtreKutusu.replaceChildren(...secenekler.map(([kod, ad]) => {
      const b = el('button', ad);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(durumFiltre === kod));
      b.addEventListener('click', () => { durumFiltre = kod; ciz(); });
      return b;
    }));

    const suzulen = workers.filter(w => {
      const k = K.isciDurumKodu(w);
      if (durumFiltre === 'aktif' && !['calisiyor', 'test'].includes(k)) return false;
      if (durumFiltre === 'bekliyor' && !['bekliyor', 'yurtta'].includes(k)) return false;
      if (odaFiltre && (w.oda || 'Genel') !== odaFiltre) return false;
      return true;
    });

    const sahne = document.getElementById('sahne-alan');
    const parcalar = [];

    // 1. Bölüm: Aktif Sahne (yalnız tümü veya aktif seçiliyken)
    const sahnedekiler = suzulen.filter(w => ['calisiyor', 'test'].includes(K.isciDurumKodu(w)));
    if (sahnedekiler.length && durumFiltre !== 'bekliyor') {
      const blok = el('section');
      const ust = el('div', null, 'bolum-ust');
      ust.append(el('h2', `Şu An Çalışan ve Test Koşanlar (${sahnedekiler.length})`), el('span', '↑ / ↓ tuşlarıyla gezebilirsiniz', 'etiket'));
      const liste = el('div', null, 'sahne-bantlar');
      sahnedekiler.forEach(w => liste.append(isciSatiri(w)));
      blok.append(ust, liste);
      parcalar.push(blok);
    }

    // 2. Bölüm: Odalara Göre Kadro
    const odaBlok = el('section');
    const odaUst = el('div', null, 'bolum-ust');
    odaUst.append(el('h2', 'Oda Dağılımı'));
    const odaBar = el('div', null, 'filtre-cubugu');
    for (const o of ['', ...odalar]) {
      const b = el('button', o || 'Tüm odalar');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(odaFiltre === o));
      b.addEventListener('click', () => { odaFiltre = o; ciz(); });
      odaBar.append(b);
    }
    odaUst.append(odaBar);
    odaBlok.append(odaUst);

    const kalanlar = durumFiltre === 'tumu'
      ? suzulen.filter(w => !['calisiyor', 'test'].includes(K.isciDurumKodu(w)))
      : suzulen;

    const gruplar = new Map();
    for (const w of kalanlar) {
      const o = w.oda || 'Genel';
      if (!gruplar.has(o)) gruplar.set(o, []);
      gruplar.get(o).push(w);
    }

    if (!gruplar.size) {
      odaBlok.append(el('p', 'Seçili filtrede listelenecek başka işçi yok.', 'ust-alt-not'));
    } else {
      const sarici = el('div', null, 'sahne-bantlar');
      for (const [odaAdi, grup] of gruplar) {
        const g = el('div', null, 'oda-grup');
        const ob = el('div', null, 'oda-baslik');
        ob.append(el('span', odaAdi), el('span', `${grup.length} işçi`, 'etiket mono'));
        const satirlar = el('div', null, 'oda-satirlar');
        grup.forEach(w => satirlar.append(isciSatiri(w)));
        g.append(ob, satirlar);
        sarici.append(g);
      }
      odaBlok.append(sarici);
    }
    parcalar.push(odaBlok);
    sahne.replaceChildren(...parcalar);

    mufettisCiz(workers.find(w => w.id === seciliId), veri);
  }

  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select')) return;
    const butonlar = [...document.querySelectorAll('.isci-bant')];
    if (!butonlar.length) return;
    const idx = butonlar.findIndex(b => b.dataset.isci === seciliId);
    if (e.key === 'ArrowDown' || e.key === 'j') {
      e.preventDefault();
      const next = butonlar[(idx + 1) % butonlar.length];
      seciliId = next.dataset.isci;
      ciz();
      document.querySelector(`.isci-bant[data-isci="${seciliId}"]`)?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'k') {
      e.preventDefault();
      const prev = butonlar[(idx - 1 + butonlar.length) % butonlar.length];
      seciliId = prev.dataset.isci;
      ciz();
      document.querySelector(`.isci-bant[data-isci="${seciliId}"]`)?.focus();
    }
  });

  void K.canliYenile().then(ciz);
  setInterval(() => K.canliYenile().then(ciz), 5000);
  setInterval(() => {
    document.querySelectorAll('[data-since]').forEach(n => {
      n.textContent = (n.dataset.sincePrefix || '') + K.sureMetni(n.dataset.since);
    });
  }, 15000);
})();
