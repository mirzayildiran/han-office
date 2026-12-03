(() => {
  'use strict';

  const sayfalar = [
    ['ofis', 'Ofis'], ['isciler', 'İşçiler'], ['bitenler', 'Bitenler'],
    ['limitler', 'Limitler'], ['karne', 'Karne'], ['yol', 'Yol'], ['komuta', 'Komuta'],
  ];
  const varsayilanDilim = 'Europe/Istanbul';
  let aktifDilim = varsayilanDilim;
  const gunBicimi = new Intl.DateTimeFormat('sv-SE', { timeZone: aktifDilim, dateStyle: 'short' });
  const saatBicimi = new Intl.DateTimeFormat('tr-TR', {
    timeZone: aktifDilim, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const tarihBicimi = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const sayiBicimi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  const metinSirasi = new Intl.Collator('tr');
  const baslik = document.querySelector('[data-gezinme]');

  function oge(tur, metin, sinif) {
    const el = document.createElement(tur);
    if (metin != null) el.textContent = metin;
    if (sinif) el.className = sinif;
    return el;
  }

  function svgIcon(pathD) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', pathD);
    svg.append(p);
    return svg;
  }

  const SAYFA_IKONLARI = {
    ofis: 'M3 9l7-6 7 6v8H3zM8 17v-5h4v5',
    isciler: 'M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 7a6 6 0 0 1 12 0',
    bitenler: 'M4 10.5 8 14.5 16 5.5',
    limitler: 'M3 15h14M5 15V9m5 6V5m5 10v-4',
    karne: 'M4 4h12v12H4zM7 9h6M7 12h4',
    yol: 'M4 15c2-4 4-4 6-7s4-3 6-3M4 15h.01M10 8h.01M16 5h.01',
    komuta: 'M4 6l4 4-4 4m6 0h6',
  };

  function guncelIsciNotu(isci) {
    const yas = Date.now() / 1000 - isci.plainAt;
    return yas >= 0 && yas <= 30 * 60 ? isci.plain : '';
  }

  function isciDurumKodu(isci) {
    if (isci.state === 'yurtta' || isci.state === 'yurt' || /^yurtta\b/.test(duzenle(guncelIsciNotu(isci)))) return 'yurtta';
    if (isci.state === 'test') return 'test';
    if (isci.state === 'calisiyor') return 'calisiyor';
    return 'bekliyor';
  }

  function enDarLimitBul(limit) {
    if (!limit) return null;
    const hesaplar = [['claude', 'Claude'], ['codex', 'Codex'], ['agy', 'AGY'], ['copilot', 'Copilot']];
    let en = null;
    for (const [id, ad] of hesaplar) {
      const h = limit[id];
      if (!h) continue;
      const donemler = id === 'copilot' ? [['premium', 'Premium']] : [['oturum', '5s'], ['hafta', 'Hafta']];
      for (const [k, donem] of donemler) {
        if (h[k] == null) continue;
        const val = Number(h[k]);
        if (Number.isFinite(val) && (!en || val < en.deger)) {
          en = { id, ad, donem, deger: val, yenilenme: h[k + 'Y'] || '' };
        }
      }
    }
    return en;
  }

  const nav = oge('nav', null, 'ray-nav');
  nav.setAttribute('aria-label', 'Ofis sayfaları');
  const sayaclar = {};
  for (const [id, ad] of sayfalar) {
    const bag = oge('a');
    bag.href = id + '.html';
    if (id === baslik.dataset.gezinme) bag.setAttribute('aria-current', 'page');
    bag.title = ad;
    bag.append(svgIcon(SAYFA_IKONLARI[id]), oge('span', ad, 'ray-yazi'));
    if (id === 'isciler' || id === 'bitenler') {
      sayaclar[id] = oge('span', null, 'ray-sayac');
      sayaclar[id].hidden = true;
      bag.append(sayaclar[id]);
    }
    nav.append(bag);
  }
  const nabiz = oge('div', null, 'ray-nabiz');
  const nabizDegerleri = ['Veri saati', 'En dar kota', 'Mac bellek'].map(etiket => {
    const satir = oge('div', null, 'nabiz-satir');
    const deger = oge('span', '—', 'nabiz-deger');
    satir.append(oge('span', etiket), deger);
    nabiz.append(satir);
    return deger;
  });
  // Kenar çubuğu açılır/kapanır: kapalıyken ikon şeridi; durum tarayıcıda hatırlanır (bütün sayfalarda aynı)
  const marka = oge('div', null, 'ray-marka');
  const rayDugme = oge('button', null, 'ray-dugme');
  rayDugme.type = 'button';
  rayDugme.append(svgIcon('M12.5 5l-5 5 5 5'));
  const RAY_ANAHTAR = 'han-ray-dar';
  const kok = document.documentElement;
  function rayDar(dar) {
    kok.classList.toggle('ray-dar', dar);
    rayDugme.setAttribute('aria-expanded', String(!dar));
    rayDugme.title = dar ? 'Kenar çubuğunu aç' : 'Kenar çubuğunu daralt';
    rayDugme.setAttribute('aria-label', rayDugme.title);
  }
  if (kok) { // sayfa dışı (test) ortamında belge kökü yok
    let rayIlk = false;
    try { rayIlk = localStorage.getItem(RAY_ANAHTAR) === '1'; } catch {}
    rayDar(rayIlk);
    rayDugme.addEventListener('click', () => {
      const dar = !kok.classList.contains('ray-dar');
      rayDar(dar);
      try { localStorage.setItem(RAY_ANAHTAR, dar ? '1' : '0'); } catch {}
    });
    requestAnimationFrame(() => requestAnimationFrame(() => kok.classList.add('ray-hazir')));
  }
  marka.append(oge('span', 'HAN · Kontrol Kulesi', 'ray-marka-ad'), rayDugme);
  baslik.append(marka, nav, nabiz);

  function ofisRayGuncelle({ ofis, biten, limit, sistem }) {
    const workers = ofis?.workers ?? [];
    const aktif = workers.filter(w => ['calisiyor', 'test'].includes(isciDurumKodu(w))).length;
    sayaclar.isciler.hidden = !workers.length;
    sayaclar.isciler.textContent = `${aktif}/${workers.length}`;
    sayaclar.bitenler.hidden = !biten?.length;
    sayaclar.bitenler.textContent = biten?.length ?? 0;
    const kota = enDarLimitBul(limit);
    const ram = sistem?.ramToplam
      ? Math.round(sistem.ramKullanilan / sistem.ramToplam * 100) : null;
    nabizDegerleri[0].textContent = ofis?.at || '—';
    nabizDegerleri[1].textContent = kota ? `${kota.ad} %${kota.deger}` : '—';
    nabizDegerleri[2].textContent = ram == null ? '—' : `%${ram}`;
  }

  window.ofisOrtak = { ofisRayGuncelle, isciDurumKodu, enDarLimitBul, guncelIsciNotu };

  const oturumAdi = 'komuta-oturum';
  const giris = new URL(location.href);
  const kod = giris.searchParams.get('kod');
  let hazir = Promise.resolve();
  if (baslik.dataset.gezinme === 'komuta' && kod !== null) {
    giris.pathname = '/komuta.html';
    giris.searchParams.delete('kod');
    history.replaceState(null, '', giris.pathname + giris.search + giris.hash);
    hazir = fetch('/api/giris', {
      method: 'POST', credentials: 'omit', redirect: 'error', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kod }),
    }).then(async r => {
      const veri = await r.json();
      if (!r.ok) throw new Error(veri.hata);
      sessionStorage.setItem(oturumAdi, veri.belirtec);
    });
    void hazir.catch(() => {});
  }

  async function istek(yol, secenekler = {}) {
    const url = new URL(yol, location.href);
    if (url.origin !== location.origin) throw new Error('Bu istek yalnız ofis adresine gider.');
    await hazir;
    const headers = new Headers(secenekler.headers);
    const belirtec = sessionStorage.getItem(oturumAdi);
    if (belirtec) headers.set('X-Komuta-Oturum', belirtec);
    return fetch(url, { ...secenekler, headers, credentials: 'omit', redirect: 'error' });
  }

  // Toplayıcının window.ALAN = <JSON>; biçimini veri olarak ayrıştır.
  function veriAyristir(metin, alanlar) {
    const atama = /\s*window\.([A-Z]+)\s*=\s*/y;
    const veri = new Map();
    let konum = 0;
    while (metin.slice(konum).trim()) {
      atama.lastIndex = konum;
      const [, alan] = atama.exec(metin) ?? [];
      if (!alan || !alanlar.includes(alan) || veri.has(alan)) return [];
      let tirnak = false;
      let son = atama.lastIndex;
      for (; son < metin.length; son++) {
        const harf = metin[son];
        if (harf === '\\' && tirnak) son++;
        else if (harf === '"') tirnak = !tirnak;
        else if (harf === ';' && !tirnak) break;
      }
      veri.set(alan, JSON.parse(metin.slice(atama.lastIndex, son)));
      konum = son + 1;
    }
    return alanlar.map(alan => veri.get(alan));
  }

  let ayarSozu;
  function hanAyarOku() {
    if (!ayarSozu) {
      ayarSozu = fetch('ayar.json', { credentials: 'omit' })
        .then(r => r.ok ? r.json() : null)
        .catch(() => null)
        .then(veri => {
          const a = veri && typeof veri === 'object' ? veri : {};
          if (typeof a.saatDilimi === 'string' && a.saatDilimi) aktifDilim = a.saatDilimi;
          window.HAN_AYAR = a;
          return a;
        });
    }
    return ayarSozu;
  }

  let demoSozu;
  function demoOku() {
    if (!demoSozu) {
      demoSozu = fetch('ornek-durum.json', { credentials: 'omit' })
        .then(r => r.ok ? r.json() : null)
        .catch(() => null);
    }
    return demoSozu;
  }

  const demoModu = new URL(location.href).searchParams.get('demo') === '1';

  async function veriOku(yol, alanlar) {
    try {
      if (!demoModu) {
        const r = await istek(yol);
        if (r.ok) {
          const degerler = veriAyristir(await r.text(), alanlar);
          const ofis = degerler[alanlar.indexOf('OFIS')];
          if (Array.isArray(ofis?.workers)) {
            let neonVar = false;
            ofis.workers = ofis.workers.filter(isci => {
              if (['carbon'].includes(isci.id)) return false;
              if (isci.id !== 'neon') return true;
              if (neonVar) return false;
              neonVar = true;
              isci.oda = 'Sunucu';
              return true;
            });
          }
          return degerler;
        }
      }
      const demo = await demoOku();
      if (!demo) return [];
      window.HAN_DEMO = true;
      return alanlar.map(alan => {
        if (alan === 'OFIS') return demo.OFIS || (demo.workers ? { workers: demo.workers, at: new Date().toTimeString().slice(0, 8) } : undefined);
        return demo[alan];
      });
    } catch { return []; }
  }

  window.komutaIstek = istek;
  window.ofisVeriOku = veriOku;
  window.hanAyarOku = hanAyarOku;

  const ana = document.getElementById('icerik');
  if (!ana) return;

  const sayfa = baslik.dataset.gezinme;
  const veri = document.getElementById('veri');
  const not = document.getElementById('veri-notu');
  const etiket = document.getElementById('veri-etiketi');
  let durum;
  let karne;
  let durumHatasi = false;
  let karneHatasi = false;
  let bitenFiltre = '';
  let sonGorunum = '';
  let sonVeriZamani;
  let sonSaat;

  function zamanDamgasi(ofis) {
    const at = ofis?.at;
    if (!at || at === sonSaat) return;
    sonSaat = at;
    if (/^\d{2}:\d{2}:\d{2}$/.test(at)) {
      const saniye = saat => saat.split(':').reduce((toplam, parca) => toplam * 60 + Number(parca), 0);
      const simdi = saniye(saatBicimi.format(new Date()));
      const fark = simdi - saniye(at);
      // Birkaç saniyelik saat farkını ve gece yarısını hesaba kat.
      const yas = fark < -5 ? fark + 86400 : Math.max(0, fark);
      sonVeriZamani = Date.now() - yas * 1000;
    } else {
      sonVeriZamani = Date.parse(at) || undefined;
    }
  }

  async function durumOku() {
    const [ofis, limit, biten, sistem] = await veriOku(ana.dataset.durum, ['OFIS', 'LIMIT', 'BITEN', 'SISTEM']);
    durumHatasi = !(ofis || limit || Array.isArray(biten));
    if (!durumHatasi) {
      durum = { ofis, limit, biten, sistem };
      zamanDamgasi(ofis);
    }
  }

  async function karneOku() {
    const [guncel] = await veriOku(ana.dataset.karne, ['KARNE']);
    if (guncel?.modeller) {
      karne = guncel;
      karneHatasi = false;
      return;
    }
    karneHatasi = true;
  }

  function uyarilar() {
    const mesajlar = [];
    if (durumHatasi) mesajlar.push(durum
      ? 'durum.js şu anda açılmıyor. Son gelen bilgiler burada.'
      : 'durum.js henüz yok. Veriler geldiğinde bu sayfa güncellenecek.');
    if (karneHatasi && sayfa === 'karne') mesajlar.push(karne
      ? 'karne.js şu anda açılmıyor. Son gelen karne burada.'
      : 'Karne dosyası hazır olduğunda model bilgileri burada görünecek.');
    const mesaj = mesajlar.join(' ');
    if (not.textContent !== mesaj) not.textContent = mesaj;
    not.hidden = !mesaj;
  }

  function duzenle(metin) {
    return String(metin ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i')
      .normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
  }

  function modelAdi(metin) {
    const model = duzenle(metin).match(/\b(sol|luna|astra|opus|sonnet|haiku|glm|argon|copilot|hydrogen)\b/)?.[0];
    if (!model) return metin;
    return model === 'glm' ? 'GLM' : model[0].toUpperCase() + model.slice(1);
  }

  const eskiAdlar = {
    codex: ['Sol', 'Codex Sol'], astra: ['Codex Astra'], luna: ['Codex Luna'],
    glm: ['GLM'], argon: ['Argon'], codex2: ['Sunucu İşçisi 2'],
  };
  const kisiyeBagliEskiAdlar = Object.values(eskiAdlar).flat().map(duzenle);

  function bitenleriSirala(liste = []) {
    return liste.filter(is => is?.ne && typeof is.zaman === 'string').map(is => {
      const tarih = is.zaman.replace(' ', 'T');
      // Saat dilimi yazılmayan eski satırlar İstanbul yerel saatini kullanıyor.
      const zaman = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(tarih) ? tarih : tarih + '+03:00';
      return { ...is, an: new Date(zaman) };
    }).sort((a, b) => (Number(b.an) || 0) - (Number(a.an) || 0));
  }

  function bitisEtiketi(is) {
    return Number.isNaN(is.an.valueOf()) ? is.zaman
      : gunBicimi.format(is.an) + ' ' + saatBicimi.format(is.an).slice(0, 5);
  }

  function dagilim(tamam, toplam) {
    return toplam ? `${tamam}/${toplam}` : '—';
  }

  function isListesi(satirlar, satirYaz, bosMetin, sinif = '') {
    if (!satirlar.length) return oge('p', bosMetin, 'ikincil');
    const liste = oge('ul', null, ('gecmis ' + sinif).trim());
    for (const satir of satirlar) {
      const [ad, meta] = satirYaz(satir);
      const el = oge('li');
      el.append(oge('span', ad, 'gecmis-baslik'));
      if (meta) el.append(oge('span', meta, 'meta'));
      liste.append(el);
    }
    return liste;
  }

  function isciDurumu(isci) {
    if (isci.state === 'yurtta' || isci.state === 'yurt' || /^yurtta\b/.test(duzenle(guncelIsciNotu(isci)))) return 2;
    return ['calisiyor', 'test'].includes(isci.state) ? 0 : 1;
  }

  function iscileriGoster() {
    const isciler = durum?.ofis?.workers;
    if (!Array.isArray(isciler) || !isciler.length) {
      if (etiket) etiket.textContent = '';
      veri.replaceChildren(oge('p', 'İşçi bilgileri geldiğinde burada görünecek.', 'ikincil'));
      return;
    }
    const calisanSayisi = isciler.filter(i => isciDurumu(i) === 0).length;
    if (etiket) etiket.textContent = `${calisanSayisi} çalışıyor · ${isciler.length} işçi`;
    const acik = new Set([...veri.querySelectorAll('details[open]')].map(el => el.dataset.isci));
    const odak = document.activeElement?.closest('details')?.dataset.isci;
    const kartlar = oge('div', null, 'kartlar isci-izgara');
    let odakHedefi;
    for (const isci of [...isciler].sort((a, b) => isciDurumu(a) - isciDurumu(b))) {
      const rozet = isciDurumu(isci);
      const kart = oge('details', null, 'kart isci-kart ' + ['durum-etkin', 'durum-bekliyor', 'durum-yurtta'][rozet]);
      kart.dataset.isci = isci.id;
      kart.open = acik.has(isci.id);
      const ozet = oge('summary');
      if (odak === isci.id) odakHedefi = ozet;

      const ust = oge('div', null, 'isci-ust');
      const kimlik = oge('span', null, 'isci-kimlik');
      const nokta = oge('span', null, 'durum-nokta');
      nokta.setAttribute('aria-hidden', 'true');
      kimlik.append(nokta, oge('span', isci.name, 'isci-ad'));
      if (isci.model) kimlik.append(oge('span', isci.model, 'rozet model-rozet'));

      const sag = oge('span', null, 'isci-sag');
      const since = Number(isci.since);
      if (since > 0) {
        const sure = oge('span', null, 'meta isci-sure');
        sure.dataset.since = since;
        sag.append(sure);
      }
      sag.append(oge('span', ['Çalışıyor', 'Bekliyor', 'Yurtta'][rozet], 'durum-etiket ' + ['etkin', 'bekliyor', 'yurtta'][rozet]));
      ust.append(kimlik, sag);

      const altSatir = oge('div', null, 'isci-alt-satir');
      const dal = isci.dal || isci.branch || /^Dal:\s*(\S+)/i.exec(isci.task ?? '')?.[1];
      if (dal) altSatir.append(oge('span', dal, 'rozet isci-dal'));
      const hamGorev = (rozet === 2 && duzenle(guncelIsciNotu(isci)) === 'yurtta' ? isci.task : isci.plain || isci.task)
        || (rozet === 0 ? 'İşin ayrıntısı gelince burada.' : 'Sırada iş bekliyor.');
      const gorev = oge('span', hamGorev, 'isci-gorev');
      gorev.title = hamGorev;
      altSatir.append(gorev);
      ozet.append(ust, altSatir);

      const icerik = oge('div', null, 'kart-icerik');
      const oda = isci.oda ?? isci.room;
      const baglamBilgisi = [oda && 'Oda · ' + oda, dal && 'Dal · ' + dal].filter(Boolean);
      if (baglamBilgisi.length) {
        const baglam = oge('div', null, 'isci-baglam');
        for (const parca of baglamBilgisi) baglam.append(oge('span', parca));
        icerik.append(baglam);
      }
      const adlar = [isci.id, isci.name, ...(eskiAdlar[isci.id] ?? [])].map(duzenle);
      const son = oge('div');
      const kayitlar = karne?.kayitlar?.filter(k => adlar.includes(duzenle(k.kim ?? k.isci))
        || (!k.kim && !k.isci && k.model === modelAdi(isci.model))) ?? [];
      const modelKaydi = kayitlar.some(k => !k.kim && !k.isci);
      const kayitBaslik = modelKaydi ? 'Son iş kayıtları · model geçmişi' : 'Son iş kayıtları';
      son.append(oge('h3', kayitBaslik), isListesi(kayitlar.slice(0, 5), k => [
        k.dal, [k.tarih, k.dakika == null ? '' : sayiBicimi.format(k.dakika) + ' dk',
          { tamam: 'Tamamlandı', hata: 'Hata kaydedildi' }[k.durum] ?? k.durum,
          k.dosya ? k.dosya + ' dosya' : ''].filter(Boolean).join(' · '),
      ], 'Bu işçi için henüz iş kaydı görünmüyor.'));
      const biten = oge('div');
      const sonBiten = bitenleriSirala(durum.biten ?? []).filter(b => {
        const kim = duzenle(b.kim);
        return adlar.includes(kim) || (kim === duzenle(modelAdi(isci.model)) && !kisiyeBagliEskiAdlar.includes(kim));
      });
      biten.append(oge('h3', 'Biten işler'), isListesi(sonBiten, b => [
        b.ne, bitisEtiketi(b) + (adlar.includes(duzenle(b.kim)) ? '' : ' · ' + b.kim + ' model kaydı'),
      ],
        'Bu işçi için henüz biten iş görünmüyor.'));
      if (location.origin === 'http://127.0.0.1:8766' && /^[a-z0-9][a-z0-9-]{1,40}$/.test(dal ?? '')) {
        const dugmeler = oge('div', null, 'isci-komuta');
        const rapor = oge('a', 'Rapor', 'dugme');
        rapor.href = 'komuta.html?rapor=' + encodeURIComponent(dal);
        const durdur = oge('button', 'Durdur');
        durdur.type = 'button';
        const sonuc = oge('span', '', 'meta');
        sonuc.setAttribute('role', 'status');
        durdur.addEventListener('click', async () => {
          durdur.disabled = true;
          try {
            const yanit = await istek('/api/calistir', { method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ islem: 'isci-durdur', argumanlar: { dal } }) });
            const veri = await yanit.json();
            sonuc.textContent = veri.mesaj || veri.hata || 'İstek tamamlandı.';
          } catch { sonuc.textContent = 'Ofis bağlantısını kontrol edelim.'; }
          finally { durdur.disabled = false; }
        });
        dugmeler.append(durdur, rapor, sonuc);
        icerik.append(dugmeler);
      }
      icerik.append(son, biten);
      kart.append(ozet, icerik);
      kartlar.append(kart);
    }
    veri.replaceChildren(kartlar);
    odakHedefi?.focus({ preventScroll: true });
  }

  function gunBasligi(gun) {
    const bugun = gunBicimi.format(new Date());
    const dun = new Date(Date.parse(bugun + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
    if (gun === bugun) return 'Bugün';
    if (gun === dun) return 'Dün';
    const tarih = new Date(gun + 'T00:00:00Z');
    return Number.isNaN(tarih.valueOf()) ? gun : tarihBicimi.format(tarih);
  }

  function bitenleriGoster() {
    const bitenler = bitenleriSirala(durum?.biten ?? []);
    if (!bitenler.length) {
      if (etiket) etiket.textContent = '';
      veri.replaceChildren(oge('p', 'Biten işler burada birikecek.', 'ikincil'));
      return;
    }
    if (etiket) etiket.textContent = `${bitenler.length} kayıt`;
    const kisiler = [...new Set(bitenler.map(b => b.kim).filter(Boolean))].sort(metinSirasi.compare);
    if (!kisiler.includes(bitenFiltre)) bitenFiltre = '';
    const filtreler = oge('div', null, 'filtreler');
    filtreler.setAttribute('role', 'group');
    filtreler.setAttribute('aria-label', 'Kişiye göre filtrele');
    const liste = oge('div');
    for (const kim of ['', ...kisiler]) {
      const dugme = oge('button', kim || 'Herkes');
      dugme.type = 'button';
      dugme.dataset.kim = kim;
      dugme.setAttribute('aria-pressed', String(kim === bitenFiltre));
      dugme.addEventListener('click', () => {
        bitenFiltre = kim;
        for (const diger of filtreler.children) {
          diger.setAttribute('aria-pressed', String(diger === dugme));
        }
        sonuclariYaz();
      });
      filtreler.append(dugme);
    }

    function sonuclariYaz() {
      liste.replaceChildren();
      let sonGun, satirlar;
      for (const b of bitenler) {
        if (bitenFiltre && b.kim !== bitenFiltre) continue;
        const bitis = bitisEtiketi(b);
        const gun = bitis.slice(0, 10);
        if (sonGun !== gun) {
          const bolum = oge('section', null, 'gun');
          satirlar = oge('ul', null, 'satirlar');
          bolum.append(oge('h2', gunBasligi(gun)), satirlar);
          liste.append(bolum);
          sonGun = gun;
        }
        const satir = oge('li');
        const saat = oge('time', bitis.slice(11, 16) || '—', 'satir-saat meta');
        if (!Number.isNaN(b.an.valueOf())) saat.dateTime = b.an.toISOString();
        satir.append(saat, oge('span', b.ne, 'satir-is'));
        if (b.kim) satir.append(oge('span', b.kim, 'rozet satir-kim'));
        satirlar.append(satir);
      }
    }

    const odak = document.activeElement?.dataset.kim;
    sonuclariYaz();
    veri.replaceChildren(filtreler, liste);
    [...filtreler.children].find(dugme => dugme.dataset.kim === odak)?.focus({ preventScroll: true });
  }

  function limitleriGoster() {
    const liste = oge('div', null, 'limitler');
    const hesaplar = [
      ['claude', 'Claude'], ['codex', 'Codex'], ['agy', 'AGY · Gemini'],
    ];
    for (const [id, ad] of hesaplar) {
      const kart = oge('article', null, 'kart limit-kart');
      kart.append(oge('h2', ad));
      const limit = durum?.limit?.[id] ?? durum?.limit?.[ad] ?? {};
      for (const [anahtar, donem] of [['oturum', '5 saatlik'], ['hafta', 'Haftalık']]) {
        const ham = limit[anahtar];
        const deger = ham == null || ham === '' ? NaN : Number(ham);
        const varMi = Number.isFinite(deger) && deger >= 0 && deger <= 100;
        const renk = !varMi ? 'eksik' : deger < 10 ? 'cok-dusuk' : deger < 20 ? 'dusuk' : '';
        const parca = oge('div', null, ('limit-parca ' + renk).trim());
        const bas = oge('div', null, 'limit-baslik');
        bas.append(oge('span', donem, 'meta'), oge('span', varMi ? '%' + sayiBicimi.format(deger) : '—', 'limit-deger'));
        parca.append(bas);
        if (varMi) {
          const cubuk = oge('progress');
          cubuk.max = 100;
          cubuk.value = deger;
          cubuk.setAttribute('aria-label', `${ad}, ${donem} kalan limit`);
          parca.append(cubuk);
        } else {
          parca.append(oge('span', null, 'bos-cubuk'));
        }
        const yenilenme = limit[anahtar + 'Y'];
        parca.append(oge('p', yenilenme ? 'Yenilenme · ' + yenilenme : 'Yenilenme saati bekleniyor', 'meta'));
        kart.append(parca);
      }
      liste.append(kart);
    }
    const duzen = oge('div', null, 'limit-sayfa-duzen');
    duzen.append(mac(), liste);
    veri.replaceChildren(duzen);
  }

  // Bu Mac: işlemci, bellek, ısı. Eşikler: %70 sarı, %85 kırmızı.
  function mac() {
    const s = durum?.sistem;
    const kart = oge('article', null, 'kart limit-kart mac-kart');
    kart.append(oge('h2', 'Bu Mac'));
    if (!s) {
      kart.append(oge('p', 'Ölçüm bekleniyor', 'meta'));
      return kart;
    }
    const gb = b => sayiBicimi.format(Math.round(b / 1e8) / 10);
    const ram = s.ramToplam ? (s.ramKullanilan / s.ramToplam) * 100 : NaN;
    const parcalar = [
      ['İşlemci', s.cpu, `Yük ${s.yuk} · ${s.cekirdek} çekirdek` + (s.hizSiniri < 100 ? ` · ısıdan yavaşladı (%${s.hizSiniri})` : '')],
      ['Bellek', ram, `${gb(s.ramKullanilan)} / ${gb(s.ramToplam)} GB`],
    ];
    for (const [ad, deger, alt] of parcalar) {
      const varMi = Number.isFinite(deger);
      const renk = !varMi ? 'eksik' : deger >= 85 ? 'cok-dusuk' : deger >= 70 ? 'dusuk' : '';
      const parca = oge('div', null, ('limit-parca ' + renk).trim());
      const bas = oge('div', null, 'limit-baslik');
      bas.append(oge('span', ad, 'meta'), oge('span', varMi ? '%' + sayiBicimi.format(Math.round(deger)) : '—', 'limit-deger'));
      const cubuk = oge('progress');
      cubuk.max = 100;
      cubuk.value = varMi ? deger : 0;
      cubuk.setAttribute('aria-label', `${ad} kullanımı`);
      parca.append(bas, cubuk, oge('p', alt, 'meta'));
      kart.append(parca);
    }
    if (Array.isArray(s.ust) && s.ust.length) {
      const ustMetin = 'En çok çalışan · ' + s.ust.map(u => `${u.ad} %${u.cpu}`).join(' · ');
      const ustEl = oge('p', ustMetin, 'meta mac-ust');
      ustEl.title = ustMetin;
      kart.append(ustEl);
    }
    return kart;
  }

  function turKaniti(t) {
    const sayilar = [`${t.isSayisi} iş`];
    if (t.degerlendirilen) sayilar.push(`${dagilim(t.duzeltmesiz, t.degerlendirilen)} düzeltmesiz`);
    if (t.kayitli) sayilar.push(`${dagilim(t.tamam, t.kayitli)} tamamlandı`);
    return sayilar.join(' · ');
  }

  function karneyiGoster() {
    if (!karne) {
      if (etiket) etiket.textContent = '';
      veri.replaceChildren();
      return;
    }
    if (etiket) etiket.textContent = `${Object.keys(karne.modeller).length} model · ${(karne.kayitlar ?? []).length} kayıt`;
    const ozet = oge('section', null, 'karne-bolum');
    ozet.append(oge('h2', 'İş türüne göre en iyi model'));
    const kapsayici = oge('div', null, 'tablo-kapsayici');
    const tablo = oge('table', null, 'karne-tablo');
    const basliklar = tablo.createTHead().insertRow();
    for (const ad of ['İş türü', 'Model', 'Kayıtlardaki sonuç']) {
      const th = oge('th', ad);
      th.scope = 'col';
      basliklar.append(th);
    }
    const icerik = tablo.createTBody();
    for (const [tur, sonuc] of Object.entries(karne.ozet ?? {})) {
      const satir = icerik.insertRow();
      const th = oge('th', tur);
      th.scope = 'row';
      const modelHucresi = oge('td');
      modelHucresi.append(sonuc?.model ? oge('span', sonuc.model, 'rozet model-vurgu') : document.createTextNode('—'));
      satir.append(th, modelHucresi, oge('td', sonuc ? turKaniti(sonuc.sayim) : 'Yeterli kayıt yok'));
    }
    kapsayici.append(tablo);
    ozet.append(kapsayici, oge('p',
      'Özet, şefin düzeltmesiz işlerine öncelik verir. Şef değerlendirmesi bulunmayan adaylar için iş kayıtlarındaki tamamlanma oranı kullanılır.',
      'meta aciklama'));

    const bolum = oge('section', null, 'karne-bolum');
    bolum.append(oge('h2', 'Model ayrıntıları'), oge('p',
      'Her model ve dal bir iş sayılır. Ortalama, süre bulunan işlerdeki denemelerin toplamından hesaplanır. İlk tur oranına turu belli olan değerlendirmeler girer.',
      'meta aciklama'));
    const kartlar = oge('div', null, 'kartlar karne-izgara');
    for (const [model, m] of Object.entries(karne.modeller)) {
      const kart = oge('article', null, 'kart karne-kart');
      const kartBaslik = oge('div', null, 'karne-kart-baslik');
      kartBaslik.append(oge('h3', model), oge('span', m.degerlendirmeSayisi ? `${m.degerlendirmeSayisi} değerlendirme` : 'Kayıt özeti', 'meta'));
      kart.append(kartBaslik);
      const ozetVeri = oge('dl', null, 'karne-veriler');
      const oran = m.ilkTurOlculen ? '%' + sayiBicimi.format(100 * m.ilkTurKabul / m.ilkTurOlculen) : '—';
      for (const [ad, deger, alt] of [
        ['İş sayısı', m.isSayisi],
        ['Ortalama süre', m.ortalamaDakika == null ? '—' : sayiBicimi.format(m.ortalamaDakika) + ' dk',
          m.sureSayisi < m.isSayisi ? `${m.sureSayisi} işte süre var` : ''],
        ['İlk turda kabul', oran, m.ilkTurOlculen ? dagilim(m.ilkTurKabul, m.ilkTurOlculen) : 'Kayıt yok'],
      ]) {
        const grup = oge('div');
        const dd = oge('dd', deger);
        if (alt) dd.append(oge('small', alt));
        grup.append(oge('dt', ad), dd);
        ozetVeri.append(grup);
      }
      kart.append(ozetVeri);

      const duzeltme = oge('div', null, 'karne-alt-bolum');
      const dagilimMetni = Object.entries(m.duzeltme).map(([etiketAdi, adet]) => `${etiketAdi} ${adet}`).join(' · ');
      duzeltme.append(oge('h4', 'Şef düzeltmesi'), oge('p', dagilimMetni, 'meta'));
      if (!m.degerlendirmeSayisi) duzeltme.append(oge('p', 'Henüz şef değerlendirmesi yok.', 'meta'));

      const turler = oge('div', null, 'karne-alt-bolum');
      const sayimlar = m.turler.filter(t => t.tur !== 'diğer');
      const guclu = sayimlar.filter(t => t.duzeltmesiz > 0 || (!t.degerlendirilen && t.tamam > 0))
        .sort((a, b) => b.duzeltmesiz - a.duzeltmesiz || b.tamam - a.tamam);
      const zorlanan = sayimlar.filter(t => t.degerlendirilen > t.duzeltmesiz || t.kayitli > t.tamam)
        .sort((a, b) => (b.degerlendirilen - b.duzeltmesiz) - (a.degerlendirilen - a.duzeltmesiz));
      turler.append(oge('h4', 'İyi sonuç aldığı iş türleri'), isListesi(guclu, t => [t.tur, turKaniti(t)],
        'Bu iş türleri için henüz olumlu sonuç kaydı yok.', 'gecmis-kompakt'));
      const notlar = oge('div', null, 'karne-alt-bolum');
      notlar.append(oge('h4', 'Zorlandığı iş türleri'), isListesi(zorlanan, t => [t.tur, turKaniti(t)],
        'Zorlandığı bir iş türü henüz kayda geçmemiş.', 'gecmis-kompakt'));
      const sonNotlar = oge('div', null, 'karne-alt-bolum');
      sonNotlar.append(oge('h4', 'Son 5 işin notu'), isListesi(m.sonNotlar,
        d => [d.notMetni, [d.tarih, d.dal, d.sonuc].filter(Boolean).join(' · ')],
        'Henüz iş notu yok.'));
      kart.append(duzeltme, turler, notlar, sonNotlar);
      kartlar.append(kart);
    }
    bolum.append(kartlar);
    veri.replaceChildren(ozet, bolum);
  }

  function sureleriGuncelle() {
    if (sayfa === 'limitler') {
      const yas = sonVeriZamani == null ? 'Veri saati bekleniyor'
        : `veri ${Math.max(0, Math.floor((Date.now() - sonVeriZamani) / 1000))} sn önce`;
      if (etiket.textContent !== yas) etiket.textContent = yas;
    }
    if (sayfa === 'isciler') {
      for (const sure of veri.querySelectorAll('[data-since]')) {
        const dk = Math.max(0, Math.floor((Date.now() / 1000 - Number(sure.dataset.since)) / 60));
        const metin = dk < 1 ? 'Az önce' : dk + ' dk';
        if (sure.textContent !== metin) sure.textContent = metin;
      }
    }
  }

  const gorunumler = {
    isciler: [iscileriGoster, () => [durum?.ofis?.workers, durum?.biten, karne?.kayitlar]],
    bitenler: [bitenleriGoster, () => [durum?.biten, gunBicimi.format(new Date())]],
    limitler: [limitleriGoster, () => durum?.limit],
    karne: [karneyiGoster, () => karne],
  };

  let okunuyor = false;
  async function guncelle() {
    if (document.hidden || okunuyor) return;
    okunuyor = true;
    try {
      await Promise.all([
        ana.dataset.durum && durumOku(),
        ana.dataset.karne && karneOku(),
      ]);
      uyarilar();
      const [goster, girdi] = gorunumler[sayfa];
      const gorunum = JSON.stringify(girdi()) ?? 'boş';
      if (gorunum !== sonGorunum) {
        goster();
        sonGorunum = gorunum;
      }
      sureleriGuncelle();
    } finally {
      okunuyor = false;
    }
  }

  guncelle();
  setInterval(guncelle, 5000);
  setInterval(sureleriGuncelle, 1000);
  document.addEventListener('visibilitychange', guncelle);
})();
