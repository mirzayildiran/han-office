(() => {
  'use strict';

  const K = window.Kule;
  let saatDilimi = 'Europe/Istanbul';
  const DURUM_ADI = { bitti: 'Bitti', suruyor: 'Sürüyor', sirada: 'Sırada', sahip: 'Senin elinde', bekliyor: 'Bekliyor' };
  let sonImza = '';

  const gun = t => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: saatDilimi }).format(new Date(t));
  const saat = t => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: saatDilimi }).format(new Date(t));

  function eleman(tag, className, metin) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (metin !== undefined) e.textContent = metin;
    return e;
  }

  function ok() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ok');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');
    const yol = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    yol.setAttribute('d', 'M6 3.5L10.5 8 6 12.5');
    yol.setAttribute('fill', 'none');
    yol.setAttribute('stroke', 'currentColor');
    yol.setAttribute('stroke-width', '1.8');
    yol.setAttribute('stroke-linecap', 'round');
    yol.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(yol);
    return svg;
  }

  function isaret(durum) {
    const span = eleman('span', 'isaret i-' + durum);
    span.setAttribute('aria-hidden', 'true');
    if (durum === 'bitti') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('width', '12');
      svg.setAttribute('height', '12');
      const yol = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      yol.setAttribute('d', 'M3.5 8.5l3 3 6-7');
      yol.setAttribute('fill', 'none');
      yol.setAttribute('stroke', 'currentColor');
      yol.setAttribute('stroke-width', '2.2');
      yol.setAttribute('stroke-linecap', 'round');
      yol.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(yol);
      span.appendChild(svg);
    }
    return span;
  }

  function canliRozet(worker) {
    const rozet = eleman('span', 'canli-rozet');
    rozet.append(eleman('strong', '', worker.name || worker.id || 'İşçi'));
    rozet.append(eleman('span', 'canli-model', K.modelAdi(worker.model) || 'Ekip'));
    rozet.append(eleman('span', 'canli-is', worker.plain || worker.task || 'Çalışıyor'));
    return rozet;
  }

  function fazNumarasi(fazAdi) {
    const eslesme = String(fazAdi || '').match(/faz\s*([0-9]+)/i);
    return eslesme ? 'faz ' + eslesme[1] : '';
  }

  function eslesenler(workers, faz, adim) {
    const metinler = workers.map(w => [w, String(w.plain || '') + ' ' + String(w.task || '')]);
    const fazAdi = String(faz?.ad || '').toLocaleLowerCase('tr');
    const fazNo = fazNumarasi(faz?.ad).toLocaleLowerCase('tr');
    const adimAdi = String(adim?.baslik || '').toLocaleLowerCase('tr');
    return metinler.filter(([, metin]) => {
      const kucuk = metin.toLocaleLowerCase('tr');
      if (adim?.baslik && kucuk.includes(adimAdi)) return true;
      return kucuk.includes(fazAdi) || (fazNo && kucuk.includes(fazNo));
    }).map(([w]) => w);
  }

  function rozetleriEkle(hedef, workers, faz, adim) {
    const eslesen = eslesenler(workers, faz, adim);
    if (!eslesen.length) return;
    const kutu = eleman('div', 'canli-kutu');
    for (const w of eslesen) kutu.append(canliRozet(w));
    hedef.append(kutu);
  }

  function acikDetaylar() {
    return new Set([...document.querySelectorAll('details[data-key][open]')].map(d => d.dataset.key));
  }

  function adimSatiri(a, workers, faz, acik) {
    const li = eleman('li');
    const durum = DURUM_ADI[a.durum] ? a.durum : 'sirada';
    const details = eleman('details', 'adim a-' + durum);
    details.dataset.key = 'adim:' + faz.id + ':' + a.baslik;
    details.open = acik.has(details.dataset.key);
    const summary = eleman('summary');
    summary.append(isaret(durum));
    summary.append(eleman('span', 'baslik', a.baslik));
    if (durum !== 'bitti' && durum !== 'sirada') summary.append(eleman('span', 'rozet r-' + durum, DURUM_ADI[durum]));
    summary.append(ok());
    rozetleriEkle(summary, workers, faz, a);
    details.append(summary);

    const icerik = eleman('div', 'icerik');
    icerik.append(eleman('p', '', a.aciklama || ''));
    if (a.bitis) icerik.append(eleman('p', 'tarih', gun(a.bitis) + ' günü bitti'));
    if (durum === 'sirada') icerik.append(eleman('p', 'tarih', 'Sırada'));
    details.append(icerik);
    li.append(details);
    return li;
  }

  function durak(f, sira, workers, acik) {
    const li = eleman('li', 'durak d-' + f.durum);
    li.style.setProperty('--s', sira);
    const dugum = eleman('span', 'dugum');
    dugum.setAttribute('aria-hidden', 'true');
    if (f.durum === 'bitti') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('width', '14');
      svg.setAttribute('height', '14');
      const yol = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      yol.setAttribute('d', 'M3.5 8.5l3 3 6-7');
      yol.setAttribute('fill', 'none');
      yol.setAttribute('stroke', 'currentColor');
      yol.setAttribute('stroke-width', '2.4');
      yol.setAttribute('stroke-linecap', 'round');
      yol.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(yol);
      dugum.append(svg);
    }
    li.append(dugum);

    const details = eleman('details');
    details.dataset.key = 'faz:' + f.id;
    details.open = f.durum === 'suruyor' || acik.has(details.dataset.key);
    const summary = eleman('summary');
    summary.append(eleman('span', 'fazad', f.ad));
    const ozet = eleman('span', 'fazozet');
    const biten = (f.adimlar || []).filter(a => a.durum === 'bitti').length;
    if (f.durum === 'suruyor') ozet.append(eleman('span', 'rozet r-suruyor', 'Şu an burada'));
    if (f.durum === 'bekliyor') ozet.append(eleman('span', 'rozet r-bekliyor', 'Bekliyor'));
    const toplam = (f.adimlar || []).length;
    const ozetMetni = f.durum === 'bitti'
      ? toplam + ' adımın hepsi bitti'
      : f.durum === 'suruyor'
        ? toplam + ' adımın ' + biten + ' tanesi bitti'
        : toplam + ' adım';
    ozet.append(eleman('span', '', ozetMetni));
    summary.append(ozet);
    summary.append(ok());
    rozetleriEkle(summary, workers, f);
    details.append(summary);
    details.append(eleman('p', 'fazaciklama', f.aciklama || ''));
    const adimlar = eleman('ul', 'adimlar');
    for (const a of f.adimlar || []) adimlar.append(adimSatiri(a, workers, f, acik));
    details.append(adimlar);
    li.append(details);
    return li;
  }

  function baskaIsler(yol, workers) {
    const baska = document.getElementById('baska');
    const liste = document.getElementById('baska-liste');
    liste.textContent = '';
    const eslesenIds = new Set();
    if (yol) {
      for (const f of yol.fazlar || []) {
        for (const w of eslesenler(workers, f)) eslesenIds.add(w.id);
        for (const a of f.adimlar || []) for (const w of eslesenler(workers, f, a)) eslesenIds.add(w.id);
      }
    }
    const kalan = workers.filter(w => !eslesenIds.has(w.id));
    baska.hidden = kalan.length === 0;
    for (const w of kalan) {
      const li = eleman('li');
      li.append(eleman('strong', '', w.name || w.id || 'İşçi'));
      li.append(eleman('span', '', K.modelAdi(w.model) || 'Ekip'));
      li.append(eleman('span', '', w.plain || w.task || 'Çalışıyor'));
      liste.append(li);
    }
  }

  function ciz(y, ofis) {
    const icerik = document.getElementById('yol-icerik');
    const uyari = document.getElementById('uyari');
    if (window.HAN_AYAR?.projeAdi) {
      document.getElementById('yol-proje-baslik').textContent = window.HAN_AYAR.projeAdi + ' · Yol Haritası';
    }
    if (!y || !Array.isArray(y.fazlar) || !y.fazlar.length) {
      icerik.textContent = 'Yol verisi henüz gelmedi. Yapılandırmada yolHaritasi dosyasını belirtebilirsiniz.';
      uyari.textContent = 'yol.js yok ya da okunamadı: toplayici/yol-topla.sh çalıştırıldı mı?';
      return;
    }
    uyari.textContent = window.HAN_DEMO ? 'Demo modu (örnek yol haritası)' : '';
    const workers = (Array.isArray(ofis?.workers) ? ofis.workers : []).filter(w => w.state === 'calisiyor' || w.state === 'test');
    const acik = acikDetaylar();
    const adimlar = y.fazlar.flatMap(f => f.adimlar || []);
    const biten = adimlar.filter(a => a.durum === 'bitti').length;
    const yuzde = adimlar.length ? Math.round((biten / adimlar.length) * 100) : 0;
    const faz = y.fazlar.find(f => f.durum === 'suruyor') || y.fazlar[0];
    const adim = faz ? (faz.adimlar || []).find(a => a.durum === 'suruyor') || (faz.adimlar || []).find(a => a.durum !== 'bitti') || null : null;
    const fazAdimlar = faz?.adimlar || [];
    const fazYuzde = fazAdimlar.length ? Math.round((fazAdimlar.filter(a => a.durum === 'bitti').length / fazAdimlar.length) * 100) : 0;

    icerik.textContent = '';
    const izgara = eleman('div', 'izgara');
    const sol = eleman('aside', 'sol');
    const burada = eleman('section', 'burada');
    burada.setAttribute('aria-labelledby', 'burada-baslik');
    burada.append(eleman('p', 'ustyazi', 'Şu an buradayız, ' + y.fazlar.length + ' duraktan ' + (y.fazlar.indexOf(faz) + 1) + '.'));
    const h1 = eleman('h1', '', faz.ad);
    h1.id = 'burada-baslik';
    burada.append(h1);
    burada.append(eleman('p', 'aciklama', faz.aciklama || ''));
    if (adim) {
      const simdi = eleman('p', 'simdi');
      simdi.append(eleman('span', 'nabiz'));
      const metin = eleman('span', '', 'Şimdi üzerinde çalışılan: ');
      metin.append(eleman('strong', '', adim.baslik));
      simdi.append(metin);
      burada.append(simdi);
    }

    const ilerleme = eleman('div', 'ilerleme');
    const rakam = eleman('div', 'rakam');
    const yuzdeSpan = eleman('span', 'yuzde');
    yuzdeSpan.style.setProperty('--n', yuzde);
    rakam.append(yuzdeSpan, eleman('span', 'sr', 'Yüzde ' + yuzde), eleman('span', 'tamam', 'tamam'));
    const cubuk = eleman('div', 'cubuk');
    cubuk.setAttribute('role', 'progressbar');
    cubuk.setAttribute('aria-label', 'Genel ilerleme');
    cubuk.setAttribute('aria-valuemin', '0');
    cubuk.setAttribute('aria-valuemax', '100');
    cubuk.setAttribute('aria-valuenow', String(yuzde));
    const dolgu = eleman('span');
    dolgu.style.setProperty('--p', yuzde / 100);
    cubuk.append(dolgu);
    ilerleme.append(rakam, cubuk, eleman('p', 'dipnot', adimlar.length + ' adımın ' + biten + ' tanesi bitti. Bu durakta %' + fazYuzde + '.'));
    burada.append(ilerleme);
    sol.append(burada);

    const sahipIsleri = y.sahip || y.yapilacaklar || [];
    if (sahipIsleri.length) {
      const senin = eleman('section', 'senin');
      senin.setAttribute('aria-labelledby', 'senin-baslik');
      const h2 = eleman('h2', '', 'Senin yapacakların');
      h2.id = 'senin-baslik';
      senin.append(h2, eleman('p', 'sakin', 'Acelesi yok; uygun olunca halledilebilir. Bunlar olmadan da iş durmuyor.'));
      const ul = eleman('ul');
      for (const m of sahipIsleri) {
        const li = eleman('li');
        li.append(eleman('span', 'kutu'));
        const kutu = eleman('div');
        kutu.append(eleman('strong', '', m.baslik), eleman('p', '', m.aciklama || ''));
        li.append(kutu);
        ul.append(li);
      }
      senin.append(ul);
      sol.append(senin);
    }

    const sag = eleman('section', 'sag');
    sag.setAttribute('aria-labelledby', 'yol-baslik');
    const yolBaslik = eleman('h2', 'yolbaslik', 'Yol');
    yolBaslik.id = 'yol-baslik';
    sag.append(yolBaslik);
    const duraklar = eleman('ol', 'duraklar');
    y.fazlar.forEach((f, i) => duraklar.append(durak(f, i, workers, acik)));
    sag.append(duraklar);
    if (y.guncellendi) sag.append(eleman('p', 'guncel', 'Son güncelleme: ' + saat(y.guncellendi)));
    izgara.append(sol, sag);
    icerik.append(izgara);
    baskaIsler(y, workers);
  }

  async function yenile() {
    const [, [yol]] = await Promise.all([
      K.canliYenile(),
      window.ofisVeriOku('yol.js', ['YOL']),
    ]);
    K.rayKur();
    const ofis = K.anlikVeri().ofis;
    const imza = JSON.stringify([yol, ofis?.workers]);
    if (imza !== sonImza) {
      sonImza = imza;
      ciz(yol, ofis);
    }
  }

  void Promise.resolve(window.hanAyarOku?.()).then(a => {
    if (a?.saatDilimi) saatDilimi = a.saatDilimi;
    return yenile();
  });
  setInterval(yenile, 10000);
})();
