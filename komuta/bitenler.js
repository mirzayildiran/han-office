(() => {
  'use strict';
  const K = window.Kule;
  const { el } = K;

  let kisiFiltre = '';
  let turFiltre = 'tumu';
  let gunFiltre = '';
  let arama = '';

  const araInput = document.getElementById('biten-ara');
  araInput.addEventListener('input', () => {
    arama = araInput.value.trim();
    ciz();
  });

  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input, textarea, select')) {
      e.preventDefault();
      araInput.focus();
    } else if (e.key === 'Escape' && document.activeElement === araInput) {
      araInput.value = '';
      arama = '';
      araInput.blur();
      ciz();
    }
  });

  function ciz() {
    const veri = K.anlikVeri();
    K.rayKur();
    const tumu = K.bitenleriSirala(veri.biten);
    if (!tumu.length) {
      document.getElementById('akis-alan').replaceChildren(el('p', 'Henüz biten iş kaydı yok.', 'ust-alt-not'));
      return;
    }

    const fazlar = tumu.filter(b => K.bitenTuru(b.ne).kod === 'faz');
    const canlilar = tumu.filter(b => K.bitenTuru(b.ne).kod === 'canli');
    const gunSayilari = new Map();
    const kisiSayilari = new Map();
    for (const b of tumu) {
      gunSayilari.set(b.gun, (gunSayilari.get(b.gun) || 0) + 1);
      if (b.kim) kisiSayilari.set(b.kim, (kisiSayilari.get(b.kim) || 0) + 1);
    }

    // 3 saniyelik karar bandı
    const bant = document.getElementById('ozet-bant');
    const hucre = (etiket, deger, alt) => {
      const d = el('div', null, 'karar-hucre');
      d.append(el('span', etiket, 'karar-etiket'), el('span', deger, 'karar-deger'), el('span', alt, 'karar-alt'));
      return d;
    };
    const son = tumu[0];
    const enUretken = [...kisiSayilari.entries()].sort((a, b) => b[1] - a[1])[0];
    bant.replaceChildren(
      hucre('En son teslim', `${K.kisaGun(son.gun)} · ${son.saat}`, son.ne.length > 52 ? son.ne.slice(0, 52) + '…' : son.ne),
      hucre('Toplam teslim', String(tumu.length), `${gunSayilari.size} farklı çalışma gününde`),
      hucre('Canlı & Faz kapanışı', `${canlilar.length + fazlar.length}`, `${fazlar.length} faz kapanışı · ${canlilar.length} canlı çıkış`),
      hucre('En çok teslim', enUretken ? enUretken[0] : '—', enUretken ? `${enUretken[1]} kayıt` : '')
    );

    // Tür filtreleri
    const turKutusu = document.getElementById('tur-filtre');
    const turler = [
      ['tumu', 'Tümü'],
      ['onemli', 'Yalnız Faz & Canlı'],
      ['test', 'Test & Güvenlik'],
    ];
    turKutusu.replaceChildren(...turler.map(([kod, ad]) => {
      const b = el('button', ad);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(turFiltre === kod));
      b.addEventListener('click', () => { turFiltre = kod; ciz(); });
      return b;
    }));

    // Sol kişi listesi
    const kisiListe = document.getElementById('kisi-liste');
    const siraliKisiler = [...kisiSayilari.entries()].sort((a, b) => b[1] - a[1] || K.trSira.compare(a[0], b[0]));
    const kisiDugmeleri = [['', tumu.length], ...siraliKisiler].map(([kim, adet]) => {
      const b = el('button', null, 'kisi-btn');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(kisiFiltre === kim));
      b.append(el('span', kim || 'Herkes'), el('span', String(adet), 'etiket mono'));
      b.addEventListener('click', () => { kisiFiltre = kim; ciz(); });
      return b;
    });
    kisiListe.replaceChildren(...kisiDugmeleri);

    // Sağ: Günlük yoğunluk grafiği + filtrelenmiş akış
    const akis = document.getElementById('akis-alan');
    const yogunluk = el('section', null, 'yogunluk-serit');
    const yUst = el('div', null, 'bolum-ust');
    yUst.append(el('h2', 'Günlük Teslimat Yoğunluğu'),
      gunFiltre ? (() => {
        const temiz = el('button', `Gün filtresini kaldır (${K.kisaGun(gunFiltre)})`);
        temiz.type = 'button';
        temiz.addEventListener('click', () => { gunFiltre = ''; ciz(); });
        return temiz;
      })() : el('span', 'Filtrelemek için bir güne tıklayın', 'etiket'));
    const cubuklar = el('div', null, 'yogunluk-cubuklar');
    const gunListesi = [...gunSayilari.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const maxAdet = Math.max(1, ...gunListesi.map(g => g[1]));
    for (const [gun, adet] of gunListesi) {
      const btn = el('button', null, 'gun-bar-sarici');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(gunFiltre === gun));
      btn.setAttribute('aria-label', `${K.gunBasligi(gun)}: ${adet} biten iş`);
      const bar = el('span', null, 'gun-bar');
      bar.style.height = Math.max(8, Math.round((adet / maxAdet) * 62)) + 'px';
      btn.append(el('span', String(adet), 'gun-bar-sayi'), bar, el('span', K.kisaGun(gun), 'gun-bar-ad'));
      btn.addEventListener('click', () => { gunFiltre = gunFiltre === gun ? '' : gun; ciz(); });
      cubuklar.append(btn);
    }
    yogunluk.append(yUst, cubuklar);

    const aranan = K.duzenle(arama);
    const suzulen = tumu.filter(b => {
      if (kisiFiltre && b.kim !== kisiFiltre) return false;
      if (gunFiltre && b.gun !== gunFiltre) return false;
      const t = K.bitenTuru(b.ne).kod;
      if (turFiltre === 'onemli' && !['faz', 'canli'].includes(t)) return false;
      if (turFiltre === 'test' && !['test', 'guvenlik'].includes(t)) return false;
      if (aranan && !K.duzenle(b.ne + ' ' + b.kim).includes(aranan)) return false;
      return true;
    });

    const bolumler = [yogunluk];
    if (!suzulen.length) {
      bolumler.push(el('p', 'Bu filtrelerle eşleşen biten iş bulunamadı.', 'ust-alt-not'));
    } else {
      let sonGun = '';
      let ul = null;
      for (const b of suzulen) {
        if (b.gun !== sonGun) {
          sonGun = b.gun;
          const gunAdet = suzulen.filter(x => x.gun === sonGun).length;
          const sec = el('section', null, 'akis-gun');
          const bas = el('div', null, 'akis-gun-baslik');
          bas.append(el('h2', K.gunBasligi(sonGun)), el('span', `${gunAdet} kayıt`, 'etiket mono'));
          ul = el('ul', null, 'akis-satirlar');
          sec.append(bas, ul);
          bolumler.push(sec);
        }
        const tur = K.bitenTuru(b.ne);
        const li = el('li', null, 'akis-satir ' + (tur.kod === 'faz' ? 'kilometre' : tur.kod === 'canli' ? 'canli' : ''));
        const saat = el('time', b.saat || '—', 'akis-saat');
        if (!Number.isNaN(b.an.valueOf())) saat.dateTime = b.an.toISOString();
        const metin = el('span', b.ne, 'akis-metin');
        const sag = el('span', null, 'akis-etiketler');
        if (tur.kod !== 'teslim') sag.append(el('span', tur.etiket, 'etiket ' + tur.sinif));
        if (b.kim) sag.append(el('span', b.kim, 'etiket'));
        li.append(saat, metin, sag);
        ul.append(li);
      }
    }
    akis.replaceChildren(...bolumler);
  }

  void K.canliYenile().then(ciz);
  setInterval(() => K.canliYenile().then(ciz), 5000);
})();
