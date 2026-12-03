(() => {
  'use strict';
  const K = window.Kule;
  const { el } = K;

  const HESAPLAR = [
    { id: 'claude', ad: 'Claude', rol: 'Şef, iOS (Opus)' },
    { id: 'codex', ad: 'Codex', rol: 'Sunucu, test, ikinci göz (Sol / Astra / Luna)' },
    { id: 'agy', ad: 'AGY · Gemini', rol: 'Sunucu (Neon)' },
    { id: 'copilot', ad: 'Copilot' },
  ];

  function renkSinifi(deger) {
    if (!Number.isFinite(deger)) return 'muted';
    if (deger < 10) return 'danger';
    if (deger < 25) return 'warn';
    if (deger < 55) return 'info';
    return 'ok';
  }

  function svgYay(deger, renk) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 80 80');
    svg.setAttribute('class', 'yay-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', Number.isFinite(deger) ? `Kalan yüzde ${Math.round(deger)}` : 'Ölçüm yok');

    const r = 32;
    const cevre = 2 * Math.PI * r;
    const dolu = Number.isFinite(deger) ? Math.max(0, Math.min(100, deger)) / 100 : 0;

    const iz = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    iz.setAttribute('cx', '40'); iz.setAttribute('cy', '40'); iz.setAttribute('r', String(r));
    iz.setAttribute('fill', 'none'); iz.setAttribute('stroke', '#1f2b3a'); iz.setAttribute('stroke-width', '8');

    const yay = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    yay.setAttribute('cx', '40'); yay.setAttribute('cy', '40'); yay.setAttribute('r', String(r));
    yay.setAttribute('fill', 'none');
    yay.setAttribute('stroke', { ok: '#22c55e', info: '#38bdf8', warn: '#f59e0b', danger: '#ef4444', muted: '#475569' }[renk]);
    yay.setAttribute('stroke-width', '8');
    yay.setAttribute('stroke-linecap', 'round');
    yay.setAttribute('stroke-dasharray', `${cevre * dolu} ${cevre}`);
    yay.setAttribute('transform', 'rotate(-90 40 40)');

    const yazi = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    yazi.setAttribute('x', '40'); yazi.setAttribute('y', '45');
    yazi.setAttribute('text-anchor', 'middle');
    yazi.setAttribute('fill', '#eef3f8');
    yazi.setAttribute('font-size', '17');
    yazi.setAttribute('font-weight', '700');
    yazi.setAttribute('font-family', 'SF Mono, ui-monospace, monospace');
    yazi.textContent = Number.isFinite(deger) ? `%${Math.round(deger)}` : '—';

    svg.append(iz, yay, yazi);
    return svg;
  }

  function ciz() {
    const veri = K.anlikVeri();
    K.rayKur();
    const limit = veri.limit || {};
    const sis = veri.sistem || null;

    document.getElementById('veri-saati').textContent = `Son ölçüm: ${veri.ofis?.at || '—'}`;

    // Karar bandı hesaplamaları
    const enDar = K.enDarLimitBul(limit);
    const oturumlar = HESAPLAR.map(h => ({ ...h, val: Number(limit[h.id]?.oturum), yen: limit[h.id]?.oturumY }))
      .filter(h => Number.isFinite(h.val));
    const enRahat = [...oturumlar].sort((a, b) => b.val - a.val)[0];
    const ramPct = sis?.ramToplam ? Math.round((sis.ramKullanilan / sis.ramToplam) * 100) : null;
    const gb = b => K.sayiBicimi.format(Math.round(b / 1e8) / 10);

    const hucre = (etiket, deger, alt, vurgu = '') => {
      const d = el('div', null, 'karar-hucre');
      const v = el('span', deger, 'karar-deger');
      if (vurgu) v.style.color = `var(--${vurgu})`;
      d.append(el('span', etiket, 'karar-etiket'), v, el('span', alt, 'karar-alt'));
      return d;
    };

    document.getElementById('ozet-bant').replaceChildren(
      hucre('En dar kota', enDar ? `${enDar.ad} %${enDar.deger}` : '—',
        enDar ? `${enDar.donem} kotası · ${K.yenilenmeKalan(enDar.yenilenme)}` : 'Limit verisi yok',
        enDar && enDar.deger < 20 ? 'danger-text' : enDar && enDar.deger < 50 ? 'warn-text' : 'ok-text'),
      hucre('En rahat 5s kota', enRahat ? `${enRahat.ad} %${enRahat.val}` : '—',
        enRahat ? 'Yeni iş başlatmaya en müsait hesap' : '', 'ok-text'),
      hucre('Bu Mac bellek', ramPct != null ? `%${ramPct}` : '—',
        sis ? `${gb(sis.ramKullanilan)} / ${gb(sis.ramToplam)} GB` : 'Ölçüm bekleniyor',
        ramPct >= 85 ? 'danger-text' : ramPct >= 70 ? 'warn-text' : 'ok-text'),
      hucre('Bu Mac işlemci', sis ? `%${sis.cpu}` : '—',
        sis ? `Yük ${sis.yuk} · ${sis.cekirdek} çekirdek` + (sis.hizSiniri < 100 ? ` · Isı kısma %${sis.hizSiniri}` : ' · Isı normal') : '',
        sis && sis.cpu >= 85 ? 'danger-text' : sis && sis.cpu >= 70 ? 'warn-text' : '')
    );

    // Model kotası panelleri
    const kotaAlan = document.getElementById('kota-alan');
    const paneller = HESAPLAR.map(h => {
      const d = limit[h.id] || {};
      const donemler = h.id === 'copilot'
        ? [['premium', 'Premium Kota']]
        : [['oturum', '5 Saatlik Oturum'], ['hafta', 'Haftalık Kota']];
      const kotalar = donemler.map(([id, ad]) => ({ ad, deger: d[id] == null ? NaN : Number(d[id]), yen: d[id + 'Y'] }));
      const minVal = Math.min(...kotalar.map(k => k.deger).filter(Number.isFinite));

      const panel = el('article', null, 'kota-satir-panel ' + (minVal < 15 ? 'kritik' : minVal < 50 ? 'darbogaz' : ''));

      const kimlik = el('div', null, 'kota-kimlik');
      const durumEtiket = !Number.isFinite(minVal) ? ['Ölçüm yok', ''] : minVal < 15 ? ['Kritik', 'danger'] : minVal < 50 ? ['Dikkatli kullan', 'warn'] : ['Rahat', 'ok'];
      kimlik.append(el('h2', h.ad), el('span', durumEtiket[0], 'etiket ' + durumEtiket[1]));
      if (h.rol) kimlik.append(el('p', h.rol));

      const parca = (donem, val, yen) => {
        const kutu = el('div', null, 'yay-kutu');
        kutu.append(svgYay(val, renkSinifi(val)));
        const bilgi = el('div', null, 'yay-bilgi');
        bilgi.append(
          el('span', donem, 'yay-donem'),
          el('span', yen ? `Yenilenme: ${yen}` : 'Yenilenme bekleniyor', 'yay-yenilenme'),
          el('span', yen ? K.yenilenmeKalan(yen) : '—', 'yay-kalan-sure')
        );
        kutu.append(bilgi);
        return kutu;
      };

      panel.append(kimlik, ...kotalar.map(k => parca(k.ad, k.deger, k.yen)));
      return panel;
    });
    kotaAlan.replaceChildren(...paneller);

    // Bu Mac telemetrisi
    const macAlan = document.getElementById('mac-alan');
    if (!sis) {
      macAlan.replaceChildren(el('h2', 'Bu Mac Donanım'), el('p', 'Sistem ölçümü bekleniyor.', 'ust-alt-not'));
      return;
    }

    const barBlok = (ad, yuzde, alt) => {
      const b = el('div', null, 'olcum-blok');
      const ust = el('div', null, 'olcum-ust');
      const durum = yuzde >= 85 ? 'danger' : yuzde >= 70 ? 'warn' : '';
      ust.append(el('span', ad, 'olcum-ad'), el('span', `%${Math.round(yuzde)}`, 'olcum-sayi'));
      const iz = el('div', null, 'bar-iz');
      const dolu = el('div', null, 'bar-dolu ' + durum);
      dolu.style.width = Math.min(100, Math.max(0, yuzde)) + '%';
      iz.append(dolu);
      b.append(ust, iz, el('span', alt, 'ust-alt-not'));
      return b;
    };

    const baslik = el('div', null, 'bolum-ust');
    baslik.append(el('h2', 'Bu Mac · Donanım'),
      el('span', sis.hizSiniri < 100 ? `Isı kısma %${sis.hizSiniri}` : 'Termal normal', 'etiket ' + (sis.hizSiniri < 100 ? 'warn' : 'ok')));

    const surecBolum = el('div');
    surecBolum.append(el('h3', 'En Çok İşlemci Kullanan Süreçler'));
    if (Array.isArray(sis.ust) && sis.ust.length) {
      const t = el('table', null, 'surec-tablo');
      const trH = t.createTHead().insertRow();
      trH.append(el('th', 'Süreç'), el('th', 'CPU'));
      const tb = t.createTBody();
      for (const u of sis.ust) {
        const r = tb.insertRow();
        r.append(el('td', u.ad), el('td', `%${u.cpu}`, 'num'));
      }
      surecBolum.append(t);
    }

    macAlan.replaceChildren(
      baslik,
      barBlok('Bellek Kullanımı', ramPct, `${gb(sis.ramKullanilan)} / ${gb(sis.ramToplam)} GB · ${ramPct >= 70 ? 'Uyarı eşiğinde' : 'Normal'}`),
      barBlok('İşlemci Kullanımı', sis.cpu, `Ortalama yük: ${sis.yuk} · ${sis.cekirdek} çekirdek`),
      surecBolum
    );
  }

  void K.canliYenile().then(ciz);
  setInterval(() => K.canliYenile().then(ciz), 5000);
})();
