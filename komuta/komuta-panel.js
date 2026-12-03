(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const els = {
    sohbet: $('gecmis'), mesaj: $('mesaj'), ekler: $('ekler'), bildirim: $('bildirim'),
    cikti: $('cikti'), ciktiPanel: $('cikti-panel'), onay: $('onay'), rapor: $('rapor'),
  };
  const adlar = { 'isci-baslat': 'İşçi başlat', 'isci-durdur': 'İşçi durdur', 'glm-ekle': 'GLM kuyruğuna ekle',
    'glm-sirala': 'GLM sırası', 'glm-sil': 'GLM kuyruğundan çıkar', 'glm-daemon-baslat': 'GLM kuyruğunu çalıştır',
    'glm-daemon-durdur': 'GLM kuyruğunu durdur', 'claude-is': 'Claude işi', 'sefe-not': 'Şefe not',
    'kabul-et': 'Kabul', birlestir: 'Birleştir', push: 'Push', 'sql-kanit': 'SQL kanıtı', 'sql-kanit-canli': 'Canlı SQL kanıtı',
    'migration-canli': 'Migration yedek ve test', deploy: 'Deploy', 'limit-tazele': 'Limitleri tazele',
    'sohbet-mesaj': 'Claude sohbeti' };
  let saatDilimi = 'Europe/Istanbul';
  let tarih = new Intl.DateTimeFormat('tr-TR', { timeZone: saatDilimi, dateStyle: 'short', timeStyle: 'medium' });
  window.hanAyarOku?.().then(a => {
    if (a?.saatDilimi) {
      saatDilimi = a.saatDilimi;
      tarih = new Intl.DateTimeFormat('tr-TR', { timeZone: saatDilimi, dateStyle: 'short', timeStyle: 'medium' });
    }
  });

  function oge(tur, metin, sinif) {
    const el = document.createElement(tur);
    if (metin != null) el.textContent = metin;
    if (sinif) el.className = sinif;
    return el;
  }

  function duyur(metin, hata = false) {
    els.bildirim.textContent = metin;
    els.bildirim.classList.toggle('hata', hata);
    els.bildirim.hidden = !metin;
  }

  async function api(yol, girdi) {
    let r;
    try {
      r = await window.komutaIstek(yol, girdi === undefined ? undefined : {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(girdi),
      });
    } catch (err) {
      if (err instanceof TypeError) throw new Error('Ofise şu an ulaşılamıyor. Bağlantıyı tekrar deneyelim.');
      throw err;
    }
    const veri = await r.json();
    if (!r.ok) throw Object.assign(new Error(veri.hata || 'İstek tamamlanamadı.'), { id: veri.id });
    return veri;
  }

  function dugme(metin, islev, etiket) {
    const b = oge('button', metin);
    b.type = 'button';
    if (etiket) b.setAttribute('aria-label', etiket);
    b.addEventListener('click', async () => {
      b.disabled = true;
      try { await islev(); } catch (err) { duyur(err.message, true); }
      finally { b.disabled = false; }
    });
    return b;
  }

  function formBagla(id, islev) {
    const form = $(id);
    form.addEventListener('submit', async olay => {
      olay.preventDefault();
      const b = form.querySelector('[type=submit]');
      b.disabled = true;
      form.querySelector('.form-hatasi')?.remove();
      try { await islev(Object.fromEntries(new FormData(form)), form); }
      catch (err) {
        if (form.closest('dialog')?.open) {
          const durum = oge('p', err.message, 'form-hatasi');
          durum.setAttribute('role', 'alert');
          form.prepend(durum);
        } else duyur(err.message, true);
      }
      finally { b.disabled = false; }
    });
  }

  for (const b of document.querySelectorAll('[data-kapat]')) {
    b.addEventListener('click', () => $(b.dataset.kapat).close());
  }

  const sekmeler = [...document.querySelectorAll('[data-sekme]')];
  function sekmeAc(secili) {
    for (const sekme of sekmeler) {
      const aktif = sekme === secili;
      sekme.setAttribute('aria-selected', String(aktif));
      sekme.tabIndex = aktif ? 0 : -1;
      $(sekme.getAttribute('aria-controls')).hidden = !aktif;
    }
  }
  sekmeler.forEach((sekme, i) => {
    sekme.addEventListener('click', () => sekmeAc(sekme));
    sekme.addEventListener('keydown', e => {
      const konum = { ArrowLeft: (i + sekmeler.length - 1) % sekmeler.length,
        ArrowRight: (i + 1) % sekmeler.length, Home: 0, End: sekmeler.length - 1 }[e.key];
      if (konum === undefined) return;
      e.preventDefault();
      sekmeAc(sekmeler[konum]);
      sekmeler[konum].focus();
    });
  });

  let onizleniyor = false;
  async function calistir(islem, argumanlar = {}, { onay = false, cikti = false } = {}) {
    const girdi = { islem, argumanlar };
    if (onay) {
      if (onizleniyor) return;
      onizleniyor = true;
      try {
        const sonuc = await api('/api/onizle', girdi);
        const satirlar = [...sonuc.dokum, ...Object.entries(sonuc.sha ?? {}).map(([ad, sha]) => ad + ' · ' + sha)];
        if (sonuc.dosyalar) {
          satirlar.push(sonuc.dosyalar.length ? 'Değişen test ve paket dosyaları' : 'Değişen test ve paket dosyası yok.');
          satirlar.push(...sonuc.dosyalar);
        }
        $('onay-dokum').replaceChildren(...satirlar.map(s => oge('li', s)));
        els.onay.returnValue = '';
        els.onay.showModal();
        await new Promise(resolve => els.onay.addEventListener('close', resolve, { once: true }));
        if (els.onay.returnValue !== 'onayla') return;
        girdi.onayKodu = sonuc.onayKodu;
      } finally { onizleniyor = false; }
    }
    duyur(adlar[islem] + ' isteği işleniyor…');
    try {
      const sonuc = await api('/api/calistir', girdi);
      duyur(sonuc.mesaj || (['isci-baslat', 'claude-is'].includes(islem) ? 'İş arka planda başlatılıyor.' : 'İşlem tamamlandı.'));
      if (cikti && sonuc.id) ciktiAc({ id: sonuc.id }, adlar[islem]);
      void durumYenile();
      return sonuc;
    } catch (err) {
      if (err.id && cikti) ciktiAc({ id: err.id }, adlar[islem]);
      duyur(err.message, true);
      void durumYenile();
    }
  }

  let ciktiYolu;
  function ciktiAc(girdi, baslik) {
    ciktiYolu = '/api/cikti?' + new URLSearchParams(girdi);
    $('cikti-baslik').textContent = baslik + ' · Son 200 satır';
    els.cikti.textContent = 'Çıktı açılıyor…';
    sekmeAc($('sekme-cikti'));
    els.ciktiPanel.hidden = false;
    els.ciktiPanel.open = true;
    els.ciktiPanel.scrollIntoView({ block: 'nearest' });
    void ciktiYenile();
  }

  let ciktiOkunuyor = false;
  async function ciktiYenile() {
    if (!ciktiYolu || !els.ciktiPanel.open || $('panel-cikti').hidden || ciktiOkunuyor) return;
    ciktiOkunuyor = true;
    const yol = ciktiYolu;
    try {
      const sonuc = await api(yol);
      if (yol !== ciktiYolu) return;
      const metin = [sonuc.durum, sonuc.cikti || 'Çıktı geldiğinde burada görünecek.'].filter(Boolean).join('\n\n');
      if (els.cikti.textContent !== metin) {
        const dipte = els.cikti.scrollHeight - els.cikti.scrollTop - els.cikti.clientHeight < 48;
        els.cikti.textContent = metin;
        if (dipte) els.cikti.scrollTop = els.cikti.scrollHeight;
      }
    } catch (err) { if (yol === ciktiYolu) els.cikti.textContent = err.message; }
    finally { ciktiOkunuyor = false; }
  }

  let raporDali;
  async function raporAc(dal, farkOdak = false) {
    const r = await api('/api/isci-rapor?' + new URLSearchParams({ dal }));
    raporDali = dal;
    $('rapor-baslik').textContent = dal + ' · İşçi raporu';
    $('rapor-metin').textContent = [
      r.kabul || 'Kabul raporu henüz hazır değil.', r.son && 'Son not\n' + r.son,
      r.durum && 'Çalışma durumu\n' + r.durum, r.fark && 'Fark özeti\n' + r.fark,
    ].filter(Boolean).join('\n\n');
    $('diff-form').reset();
    const dosyalar = r.kabul.split('\nDeğişen dosyalar:\n').at(-1);
    const secenekler = r.kabul.includes('\nDeğişen dosyalar:\n') ? dosyalar.split('\n').filter(Boolean) : [];
    $('rapor-dosyalar').replaceChildren(...secenekler.map(dosya => {
      const el = oge('option'); el.value = dosya; return el;
    }));
    $('diff-cikti').hidden = true;
    if (!els.rapor.open) els.rapor.showModal();
    if (farkOdak) $('diff-form').elements.dosya.focus();
  }

  formBagla('diff-form', async ({ dosya }) => {
    const hedef = $('diff-cikti');
    hedef.hidden = false;
    try {
      const r = await api('/api/isci-diff?' + new URLSearchParams({ dal: raporDali, dosya }));
      hedef.textContent = (r.cikti || 'Bu dosyada bekleyen fark görünmüyor.') + (r.kesik ? '\n[Daha uzun çıktı kesildi.]' : '');
    } catch (err) { hedef.textContent = err.message; }
  });

  let kabulDali;
  function kabulAc(dal) {
    kabulDali = dal;
    $('kabul-baslik').textContent = dal + ' · Kabul et';
    $('kabul-form').reset();
    $('kabul').showModal();
  }

  function satir(ad, ...eylemler) {
    const el = oge('div', null, 'satir-eylem');
    el.append(oge('strong', ad), ...eylemler);
    return el;
  }

  function liste(id, veriler, bos, yaz) {
    const hedef = $(id);
    const imza = JSON.stringify(veriler);
    if (hedef.dataset.imza === imza) return;
    hedef.dataset.imza = imza;
    hedef.replaceChildren(...(veriler.length ? veriler.map(yaz) : [oge('p', bos, 'meta')]));
  }

  let glmListe = [];
  let suruklenen;
  let siralaniyor = false;
  async function glmTasi(kaynak, hedef) {
    if (siralaniyor || kaynak === hedef || !glmListe.includes(kaynak) || !glmListe.includes(hedef)) return;
    siralaniyor = true;
    const sira = glmListe.slice();
    const indis = sira.indexOf(hedef);
    sira.splice(sira.indexOf(kaynak), 1);
    sira.splice(indis, 0, kaynak);
    try { await calistir('glm-sirala', { liste: sira }); }
    finally { siralaniyor = false; void durumYenile(); }
  }

  function glmGoster(veriler) {
    const liste = $('glm-liste');
    if (suruklenen || siralaniyor || JSON.stringify(glmListe) === JSON.stringify(veriler)) return;
    glmListe = veriler;
    liste.replaceChildren(...veriler.map((dosya, i) => {
      const ad = dosya.slice(3, -3);
      const li = oge('li');
      li.draggable = true;
      const yukari = dugme('Yukarı', () => glmTasi(dosya, veriler[i - 1]), ad + ' işini yukarı al');
      const asagi = dugme('Aşağı', () => glmTasi(dosya, veriler[i + 1]), ad + ' işini aşağı al');
      yukari.disabled = i === 0;
      asagi.disabled = i === veriler.length - 1;
      li.append(satir(ad, yukari, asagi, dugme('Çıkar', () => calistir('glm-sil', { dosya }), ad + ' işini kuyruktan çıkar')));
      li.addEventListener('dragstart', e => { suruklenen = dosya; e.dataTransfer.setData('text/plain', dosya); });
      li.addEventListener('dragover', e => { if (suruklenen) { e.preventDefault(); li.classList.add('hedef'); } });
      li.addEventListener('dragleave', () => li.classList.remove('hedef'));
      li.addEventListener('dragend', () => { suruklenen = null; li.classList.remove('hedef'); });
      li.addEventListener('drop', e => {
        if (!suruklenen) return;
        e.preventDefault(); li.classList.remove('hedef');
        const kaynak = suruklenen;
        suruklenen = null;
        void glmTasi(kaynak, dosya);
      });
      return li;
    }));
  }

  const tarihYaz = s => Number.isNaN(Date.parse(s)) ? '' : tarih.format(new Date(s));
  let durumOkunuyor = false;
  async function durumYenile() {
    if (durumOkunuyor) return;
    durumOkunuyor = true;
    try {
      const sonuc = await api('/api/durum');
      $('kopru-durum').textContent = 'Köprü bağlı';
      $('kopru-durum').className = 'etiket ok';
      $('kokpit-aktif').textContent = sonuc.isciler.length;
      $('kokpit-kabul').textContent = sonuc.kabul.filter(is => !is.kayitli).length;
      $('kokpit-glm').textContent = sonuc.kuyruk.length;
      liste('calisan-liste', sonuc.isciler, 'Şu anda çalışan işçi görünmüyor.', ({ dal, id }) =>
        satir(dal, dugme('Durdur', () => calistir('isci-durdur', { dal })),
          dugme('Rapor', () => raporAc(dal)), dugme('Canlı çıktı', () => ciktiAc(id ? { id } : { dal }, dal))));
      liste('kabul-liste', sonuc.kabul, 'KABUL raporu gelen dallar burada görünür.', ({ dal, kayitli }) =>
        satir(dal, dugme('Rapor', () => raporAc(dal)), dugme('Fark', () => raporAc(dal, true)),
          kayitli ? oge('span', 'Kabul kaydedildi', 'meta') : dugme('Kabul et', () => kabulAc(dal)),
          ...(kayitli ? [dugme('Birleştir', () => calistir('birlestir', { dal }, { onay: true, cikti: true }))] : [])));
      glmGoster(sonuc.kuyruk);
      $('glm-bos').textContent = (sonuc.glm ? 'Kuyruk çalışıyor.' : 'Kuyruk duraklatıldı.') + (sonuc.kuyruk.length ? '' : ' Sırada iş yok.');
      const log = sonuc.gunluk.map(s => {
        try {
          const g = JSON.parse(s);
          return [tarihYaz(g.zaman), adlar[g.islem] || g.islem, g.argumanlar?.dal, 'Çıkış ' + g.cikis].filter(Boolean).join(' · ');
        } catch { return s; }
      }).join('\n');
      if ($('gunluk').textContent !== log) $('gunluk').textContent = log || 'İlk işlem burada görünecek.';
      liste('is-listesi', sonuc.isler, 'Bu köprü oturumu henüz iş çalıştırmadı.', is => {
        const ad = [adlar[is.islem] || is.islem, is.dal, is.durum].filter(Boolean).join(' · ');
        return satir(ad, dugme('Çıktı', () => ciktiAc({ id: is.id }, ad)));
      });
    } catch (err) {
      $('kopru-durum').textContent = 'Köprüye erişilemiyor';
      $('kopru-durum').className = 'etiket warn';
      for (const id of ['kokpit-aktif', 'kokpit-kabul', 'kokpit-glm']) $(id).textContent = '—';
      if (!$('calisan-liste').hasChildNodes()) $('calisan-liste').append(oge('p', err.message, 'meta'));
    } finally { durumOkunuyor = false; }
  }

  function eylemBagla(id, islem, secenek) {
    $(id).addEventListener('click', async e => {
      const b = e.currentTarget;
      b.disabled = true;
      try { await calistir(islem, {}, secenek); } catch (err) { duyur(err.message, true); }
      finally { b.disabled = false; }
    });
  }

  eylemBagla('limit-tazele', 'limit-tazele', { cikti: true });
  eylemBagla('glm-baslat', 'glm-daemon-baslat');
  eylemBagla('glm-durdur', 'glm-daemon-durdur');
  eylemBagla('push', 'push', { onay: true, cikti: true });
  eylemBagla('deploy', 'deploy', { onay: true, cikti: true });
  formBagla('isci-form', ({ dal, seviye, model, hedef, kapsam, testler, bitti, ayrinti }) => {
    const tekSatir = s => s.trim().replace(/\s*\n\s*/g, ' ');
    const brif = [
      'Hedef: ' + tekSatir(hedef), 'Kapsam: ' + tekSatir(kapsam),
      'Testler: ' + tekSatir(testler), '"Bitti" ölçütü: ' + tekSatir(bitti),
      'Dokunma: .env*, GOREVLER.md, CLAUDE.md, plan dosyaları, graphify-out/ ve canlı',
      'Belirsizlikte: Daha güvenli yolu seç ve son mesajda yaz.', ayrinti.trim(),
    ].filter(Boolean).join('\n');
    return calistir('isci-baslat', { dal, seviye, brif, saglayici: model === 'glm-5.3' ? 'glm' : 'codex',
      model: model && model !== 'glm-5.3' ? model : undefined }, { cikti: true });
  });
  formBagla('glm-form', (a, form) => calistir('glm-ekle', a).then(sonuc => { if (sonuc) form.reset(); }));
  formBagla('claude-form', ({ model, istem, yazabilir }) => calistir('claude-is', { model, istem, yazabilir: yazabilir === 'on' }, { cikti: true }));
  formBagla('not-form', (a, form) => calistir('sefe-not', a).then(sonuc => { if (sonuc) form.reset(); }));
  formBagla('sql-form', ({ hedef, ...a }) => calistir(hedef === 'canli' ? 'sql-kanit-canli' : 'sql-kanit', a, { onay: true, cikti: true }));
  formBagla('migration-form', a => calistir('migration-canli', a, { onay: true, cikti: true }));
  formBagla('kabul-form', ({ mesaj, model }) => {
    $('kabul').close();
    return calistir('kabul-et', { dal: kabulDali, mesaj, model: model || undefined }, { onay: true, cikti: true });
  });

  // Markdown öğelerini metin düğümleriyle çiz. Ham HTML ve dış kaynak yüklenmez.
  function satirIci(hedef, metin) {
    const desen = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
    let konum = 0;
    for (const es of metin.matchAll(desen)) {
      hedef.append(document.createTextNode(metin.slice(konum, es.index)));
      const el = oge(es[1] ? 'code' : es[2] ? 'strong' : es[3] ? 'em' : 'a', es[1] ?? es[2] ?? es[3] ?? es[4]);
      if (es[5]) { el.href = es[5]; el.rel = 'noreferrer noopener'; el.target = '_blank'; }
      hedef.append(el);
      konum = es.index + es[0].length;
    }
    hedef.append(document.createTextNode(metin.slice(konum)));
  }

  function markdown(hedef, metin) {
    const belge = document.createDocumentFragment();
    for (const [i, parca] of metin.split('```').entries()) {
      if (i % 2) { belge.append(oge('pre', parca.replace(/^[a-zA-Z0-9_+-]+\n/, '').replace(/\n$/, ''))); continue; }
      let liste;
      for (const satir of parca.split('\n')) {
        if (!satir.trim()) { liste = null; continue; }
        const m = /^(#{1,6} |[-*] |\d+\. )(.+)$/.exec(satir);
        const tur = m?.[1].startsWith('#') ? 'h4' : m?.[1].match(/^[-*]/) ? 'ul' : m ? 'ol' : 'p';
        if (tur === 'p' || tur === 'h4') {
          liste = null;
          const el = oge(tur); satirIci(el, m?.[2] || satir); belge.append(el);
        } else {
          if (liste?.localName !== tur) { liste = oge(tur); belge.append(liste); }
          const el = oge('li'); satirIci(el, m[2]); liste.append(el);
        }
      }
    }
    hedef.replaceChildren(belge);
  }

  const htmlBaslik = document.title;
  const ekBekleyen = new Map();
  let oturumlar = [];
  let aktif;
  let akis;
  let gecici;
  let geciciMetin = '';
  let cizim;
  let dinleniyor = false;

  function altaKal(yaz, zorla = false) {
    const alan = els.sohbet;
    const dip = alan.scrollHeight - alan.scrollTop - alan.clientHeight < 80;
    yaz();
    if (dip || zorla) alan.scrollTop = alan.scrollHeight;
  }

  function sohbetKaydi(g) {
    const el = oge('div', null, 'mesaj-kutu ' + g.tur);
    if (g.tur === 'kullanici') {
      el.dataset.mesaj = g.id;
      el.append(oge('strong', 'Sen', 'mesaj-kim'), oge('p', g.metin), oge('span', '', 'meta mesaj-durum'));
    } else if (g.tur === 'asistan') {
      if (gecici?.dataset.mesaj === g.id) { gecici.remove(); gecici = null; }
      const yazi = oge('div'); markdown(yazi, g.metin);
      el.append(oge('strong', aktif?.ad || 'Claude', 'mesaj-kim'), yazi);
    } else if (g.tur === 'arac') {
      el.append(oge('p', g.metin, 'meta'));
    } else if (g.tur === 'arac-sonuc') {
      const d = oge('details');
      d.append(oge('summary', g.hata ? 'Araç aksadı' : 'Araç tamamlandı'), oge('pre', g.metin || 'Özet yok.'));
      el.append(d);
    } else if (g.tur === 'bitis') {
      const bilgiler = [g.metin, Number.isFinite(g.sure) && (g.sure / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' sn',
        Number.isFinite(g.maliyet) && g.maliyet.toLocaleString('tr-TR', { style: 'currency', currency: 'USD', maximumFractionDigits: 5 }) ,
        (Number.isFinite(g.girdiJeton) || Number.isFinite(g.ciktiJeton)) && (g.girdiJeton ?? 0) + ' giriş / ' + (g.ciktiJeton ?? 0) + ' çıkış jetonu'];
      const özet = bilgiler.filter(Boolean).join(' · ');
      if (özet) el.append(oge('p', özet, 'meta'));
    }
    if (el.hasChildNodes()) els.sohbet.append(el);
  }

  function parcayiCiz(id, metin, ekle = true) {
    if (!gecici || id !== gecici.dataset.mesaj) {
      gecici?.remove();
      gecici = oge('div', null, 'mesaj-kutu asistan');
      gecici.dataset.mesaj = id;
      gecici.append(oge('strong', aktif.ad, 'mesaj-kim'), oge('div'));
      els.sohbet.append(gecici);
      geciciMetin = '';
    }
    geciciMetin = ekle ? geciciMetin + metin : metin;
    if (cizim) return;
    cizim = requestAnimationFrame(() => {
      cizim = undefined;
      if (gecici) altaKal(() => markdown(gecici.lastElementChild, geciciMetin));
    });
  }

  function sohbetDurumu(veri) {
    const kuyruk = new Set(veri.sirada);
    const calisanId = veri.akis?.id;
    for (const el of els.sohbet.querySelectorAll('.kullanici')) {
      el.querySelector('.mesaj-durum').textContent = kuyruk.has(el.dataset.mesaj) ? 'Sırada' : calisanId === el.dataset.mesaj ? 'Yanıt hazırlanıyor…' : '';
    }
    $('sohbet-durdur').disabled = !veri.calisiyor || veri.duruyor;
    $('sohbet-durdur').textContent = veri.duruyor ? 'Durduruluyor…' : 'Durdur';
  }

  function bildirimGoster(ad) {
    const baslik = ad === 'Şef' ? 'Şef cevap verdi' : ad + ' cevap verdi';
    document.title = baslik + ' · Han';
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(baslik); } catch { /* Sekme başlığı açık kalır. */ }
    }
  }

  function sohbetAkisi(yol) {
    const akis = new EventTarget();
    const denetim = new AbortController();
    let tekrar;
    akis.close = () => { denetim.abort(); clearTimeout(tekrar); };
    async function baglan() {
      let kaliciHata = false;
      try {
        const r = await window.komutaIstek(yol, { signal: denetim.signal });
        if (!r.ok) {
          kaliciHata = r.status === 401;
          throw new Error(kaliciHata ? 'Sohbet oturumu için yeni bir giriş bağlantısı açalım.' : 'Sohbet bağlantısı yeniden açılıyor…');
        }
        const okuyucu = r.body.pipeThrough(new TextDecoderStream()).getReader();
        let bekleyen = '';
        try {
          while (!denetim.signal.aborted) {
            const { done, value } = await okuyucu.read();
            if (done) break;
            const olaylar = (bekleyen + value).split('\n\n');
            bekleyen = olaylar.pop();
            for (const olay of olaylar) {
              const m = /^event: (\w+)\ndata: (.*)$/s.exec(olay);
              if (m) akis.dispatchEvent(new MessageEvent(m[1], { data: m[2] }));
            }
          }
        } finally { await okuyucu.cancel(); }
      } catch (err) {
        if (denetim.signal.aborted) return;
        if (kaliciHata) { akis.onerror?.(err.message); return; }
      }
      if (denetim.signal.aborted) return;
      akis.onerror?.('Sohbet bağlantısı yeniden açılıyor…');
      tekrar = setTimeout(baglan, 1500);
    }
    void baglan();
    return akis;
  }

  function oturumSec(s) {
    akis?.close();
    aktif = s;
    dinleniyor = false;
    gecici = null;
    if (cizim) cancelAnimationFrame(cizim);
    cizim = undefined;
    els.sohbet.replaceChildren(oge('p', 'Sohbet açılıyor…', 'meta'));
    $('oturum-ad').textContent = s.ad;
    $('oturum-bilgi').textContent = s.model + ' · ' + ({ auto: 'Otomatik', acceptEdits: 'Düzenlemeleri kabul et', plan: 'Plan' })[s.izin];
    $('sohbet-durdur').disabled = true;
    document.title = htmlBaslik;
    oturumlariCiz();
    ekleriCiz();
    akis = sohbetAkisi('/api/akis/' + encodeURIComponent(s.sessionId));
    akis.addEventListener('gecmis', e => {
      const veri = JSON.parse(e.data);
      dinleniyor = true;
      altaKal(() => {
        els.sohbet.replaceChildren();
        gecici = null;
        if (!veri.gecmis.length) els.sohbet.append(oge('p', 'İlk mesajını yazınca sohbet burada başlayacak.', 'meta bos-sohbet'));
        veri.gecmis.forEach(sohbetKaydi);
        if (veri.akis?.metin) parcayiCiz(veri.akis.id, veri.akis.metin, false);
        sohbetDurumu(veri);
      }, true);
    });
    akis.addEventListener('parca', e => {
      const veri = JSON.parse(e.data);
      altaKal(() => parcayiCiz(veri.id, veri.metin));
    });
    akis.addEventListener('kayit', e => altaKal(() => {
      els.sohbet.querySelector('.bos-sohbet')?.remove();
      sohbetKaydi(JSON.parse(e.data));
    }));
    akis.addEventListener('durum', e => sohbetDurumu(JSON.parse(e.data)));
    akis.addEventListener('bitis', e => {
      const veri = JSON.parse(e.data);
      if (veri.hata) duyur(veri.hata, true);
    });
    akis.addEventListener('bildirim', e => bildirimGoster(JSON.parse(e.data).ad));
    akis.onerror = mesaj => {
      dinleniyor = false;
      $('sohbet-durdur').disabled = true;
      duyur(mesaj, true);
    };
  }

  function oturumlariCiz() {
    $('oturumlar').replaceChildren(...oturumlar.map(o => {
      const el = oge('button', o.ad);
      el.type = 'button';
      el.setAttribute('aria-current', String(o.sessionId === aktif?.sessionId));
      el.addEventListener('click', () => { if (aktif !== o) oturumSec(o); });
      return el;
    }));
  }

  $('oturum-yeni').addEventListener('click', () => { $('oturum-form').reset(); $('yeni').showModal(); });
  formBagla('oturum-form', async a => {
    const o = await api('/api/oturum', a);
    oturumlar.push(o);
    $('yeni').close();
    oturumSec(o);
  });

  function ekleriCiz() {
    const liste = ekBekleyen.get(aktif?.sessionId) ?? [];
    els.ekler.replaceChildren();
    for (const ek of liste) {
      const ad = ek.dosya + (ek.hata ? ' · ' + ek.hata : ek.id ? '' : ' · Ekleniyor…');
      els.ekler.append(oge('span', ad + ' '), dugme('Kaldır', () => {
        liste.splice(liste.indexOf(ek), 1);
        ekleriCiz();
      }, ek.dosya + ' ekini kaldır'), document.createTextNode(' '));
    }
    els.ekler.hidden = !liste.length;
  }

  async function ekleriAl(dosyalar) {
    const id = aktif?.sessionId;
    if (!id) return;
    const liste = ekBekleyen.get(id) ?? [];
    ekBekleyen.set(id, liste);
    for (const dosya of [...dosyalar].slice(0, 6 - liste.length)) {
      const ek = { dosya: dosya.name };
      liste.push(ek);
      ekleriCiz();
      try {
        if (!dosya.size || dosya.size > 20 * 1024 * 1024) throw new Error('Ek için 20 MB sınırı var.');
        let yukleme;
        const boyut = 45 * 1024;
        for (let konum = 0, sira = 0; konum < dosya.size && liste.includes(ek); konum += boyut, sira++) {
          const veri = new Uint8Array(await dosya.slice(konum, konum + boyut).arrayBuffer());
          const sonuc = await api('/api/ek', { oturum: id, sira, parca: btoa(String.fromCharCode(...veri)),
            ...(!sira ? { dosya: dosya.name, boyut: dosya.size } : { yukleme }) });
          yukleme = sonuc.yukleme;
          ek.id = sonuc.ek;
        }
      } catch (err) { ek.hata = err.message; }
      finally { if (aktif?.sessionId === id) ekleriCiz(); }
    }
  }

  $('ek-sec').addEventListener('change', e => {
    const dosyalar = [...e.target.files];
    e.target.value = '';
    void ekleriAl(dosyalar);
  });
  const mesajForm = $('mesaj-form');
  mesajForm.addEventListener('dragover', e => {
    if (Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); mesajForm.classList.add('surukle'); }
  });
  mesajForm.addEventListener('dragleave', e => { if (!mesajForm.contains(e.relatedTarget)) mesajForm.classList.remove('surukle'); });
  mesajForm.addEventListener('drop', e => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault(); mesajForm.classList.remove('surukle');
    void ekleriAl(e.dataTransfer.files);
  });
  formBagla('mesaj-form', async ({ metin }) => {
    if (!aktif || !dinleniyor) throw new Error('Sohbet bağlantısı açılınca mesajı gönderebiliriz.');
    const id = aktif.sessionId;
    const ekler = ekBekleyen.get(id) ?? [];
    if (ekler.some(ek => !ek.id)) throw new Error('Eklerin hazırlanmasını bekleyelim veya sorunlu eki kaldıralım.');
    await api('/api/mesaj', { oturum: id, metin, ekler: ekler.map(ek => ek.id) });
    ekBekleyen.delete(id);
    if (aktif.sessionId === id) {
      if (els.mesaj.value === metin) els.mesaj.value = '';
      ekleriCiz();
      els.mesaj.focus();
    }
  });
  $('sohbet-durdur').addEventListener('click', async () => {
    if (!aktif) return;
    try { await api('/api/durdur', { oturum: aktif.sessionId }); }
    catch (err) { duyur(err.message, true); }
  });
  if ('Notification' in window && Notification.permission === 'default') {
    $('izin').hidden = false;
    $('izin').addEventListener('click', async () => {
      try { await Notification.requestPermission(); $('izin').hidden = true; }
      catch { duyur('Bildirim iznini tarayıcıdan kontrol edelim.', true); }
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = htmlBaslik; });

  void api('/api/oturumlar').then(liste => {
    oturumlar = liste;
    if (liste.length) oturumSec(liste[0]);
  }).catch(err => duyur(err.message, true));
  void durumYenile();
  const rapor = new URLSearchParams(location.search).get('rapor');
  if (rapor) void raporAc(rapor).catch(err => duyur(err.message, true));
  setInterval(durumYenile, 5000);
  setInterval(ciktiYenile, 2000);
  function rayYenile() {
    void window.Kule.canliYenile().then(window.Kule.rayKur);
  }
  rayYenile();
  setInterval(rayYenile, 5000);
})();
