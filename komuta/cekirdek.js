(() => {
  'use strict';

  const { isciDurumKodu, enDarLimitBul, ofisRayGuncelle } = window.ofisOrtak;
  let saatDilimi = 'Europe/Istanbul';
  const gunBicimi = () => new Intl.DateTimeFormat('sv-SE', { timeZone: saatDilimi, dateStyle: 'short' });
  const saatBicimi = () => new Intl.DateTimeFormat('tr-TR', {
    timeZone: saatDilimi, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  window.hanAyarOku?.().then(a => { if (a?.saatDilimi) saatDilimi = a.saatDilimi; });
  const tarihBicimi = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const kisaTarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const sayiBicimi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  const trSira = new Intl.Collator('tr');

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function duzenle(s) {
    return String(s ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i')
      .normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
  }

  function modelAdi(metin) {
    const m = duzenle(metin).match(/\b(sol|luna|astra|opus|sonnet|haiku|glm|argon|copilot|hydrogen|neon|carbon)\b/)?.[0];
    if (!m) return metin || '';
    return m === 'glm' ? 'GLM' : m[0].toUpperCase() + m.slice(1);
  }

  const ESKI_ADLAR = {
    codex: ['Sol', 'Codex Sol'], astra: ['Codex Astra'], luna: ['Codex Luna'],
    glm: ['GLM'], argon: ['Argon'], codex2: ['Sunucu İşçisi 2'],
    neon: ['agy:gemini-4-neon', 'agy:gemini-4-neon-high'],
    carbon: ['agy:gemini-4-carbon', 'agy:gemini-4-carbon-high'],
  };
  const KISIYE_BAGLI = Object.values(ESKI_ADLAR).flat().map(duzenle);

  function isciSiraPuani(isci) {
    return { test: 0, calisiyor: 1, bekliyor: 2, yurtta: 3 }[isciDurumKodu(isci)] ?? 2;
  }

  function isciDalBul(isci) {
    return isci.dal || isci.branch || /^Dal:\s*(\S+)/i.exec(isci.task ?? '')?.[1]
      || /·\s*([a-z0-9][a-z0-9-]{2,40})$/i.exec(isci.task ?? '')?.[1] || '';
  }

  function sureMetni(sinceSec) {
    const s = Number(sinceSec);
    if (!s || s <= 0) return '—';
    const dk = Math.max(0, Math.floor((Date.now() / 1000 - s) / 60));
    if (dk < 1) return 'Az önce';
    if (dk < 60) return dk + ' dk';
    const sa = Math.floor(dk / 60);
    const kalan = dk % 60;
    return kalan ? `${sa} sa ${kalan} dk` : `${sa} sa`;
  }

  function bitenleriSirala(liste = []) {
    return liste.filter(i => i?.ne && typeof i.zaman === 'string').map(i => {
      const t = i.zaman.replace(' ', 'T');
      const iso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(t) ? t : t + '+03:00';
      const an = new Date(iso);
      const gun = Number.isNaN(an.valueOf()) ? i.zaman.slice(0, 10) : gunBicimi().format(an);
      const saat = Number.isNaN(an.valueOf()) ? '' : saatBicimi().format(an).slice(0, 5);
      return { ...i, an, gun, saat };
    }).sort((a, b) => (Number(b.an) || 0) - (Number(a.an) || 0));
  }

  function bitenTuru(metin) {
    const m = duzenle(metin);
    if (/faz\s*\d+.*kapand/.test(m)) return { kod: 'faz', etiket: 'Faz kapanışı', sinif: 'accent' };
    if (/canlida|canliya/.test(m)) return { kod: 'canli', etiket: 'Canlıda', sinif: 'ok' };
    if (/guvenlik/.test(m)) return { kod: 'guvenlik', etiket: 'Güvenlik', sinif: 'warn' };
    if (/test/.test(m)) return { kod: 'test', etiket: 'Test', sinif: 'info' };
    return { kod: 'teslim', etiket: 'Teslim', sinif: '' };
  }

  function gunBasligi(gun) {
    const bugun = gunBicimi().format(new Date());
    const dun = new Date(Date.parse(bugun + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
    if (gun === bugun) return 'Bugün';
    if (gun === dun) return 'Dün';
    const d = new Date(gun + 'T00:00:00Z');
    return Number.isNaN(d.valueOf()) ? gun : tarihBicimi.format(d);
  }

  function kisaGun(gun) {
    const d = new Date(gun + 'T00:00:00Z');
    return Number.isNaN(d.valueOf()) ? gun : kisaTarih.format(d);
  }

  function yenilenmeKalan(str) {
    if (!str) return 'Saat bekleniyor';
    const m = /^(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})$/.exec(str.trim());
    if (!m) return str;
    const now = new Date();
    const yil = Number(gunBicimi().format(now).slice(0, 4));
    let hedef = new Date(`${yil}-${m[2]}-${m[1]}T${m[3]}:${m[4]}:00+03:00`);
    const farkDk = Math.round((hedef.getTime() - now.getTime()) / 60000);
    if (farkDk < -60 * 24 * 30) {
      hedef = new Date(`${yil + 1}-${m[2]}-${m[1]}T${m[3]}:${m[4]}:00+03:00`);
    }
    const dk = Math.round((hedef.getTime() - now.getTime()) / 60000);
    if (dk <= 0) return 'Şimdi yenileniyor';
    if (dk < 60) return `${dk} dk kaldı`;
    const sa = Math.floor(dk / 60);
    if (sa < 24) return `${sa} sa ${dk % 60} dk kaldı`;
    const gun = Math.floor(sa / 24);
    return `${gun} gün ${sa % 24} sa kaldı`;
  }

  let veri = { ofis: null, limit: null, biten: [], sistem: null, karne: null };
  function anlikVeri() {
    return veri;
  }

  const karneGerekli = document.querySelector('[data-gezinme]').hasAttribute('data-karne');

  async function canliYenile() {
    const [[ofis, limit, biten, sistem], [karne]] = await Promise.all([
      window.ofisVeriOku('durum.js', ['OFIS', 'LIMIT', 'BITEN', 'SISTEM']),
      karneGerekli ? window.ofisVeriOku('karne.js', ['KARNE']) : [],
    ]);
    veri = {
      ofis: ofis ?? veri.ofis,
      limit: limit ?? veri.limit,
      biten: Array.isArray(biten) ? biten : veri.biten,
      sistem: sistem ?? veri.sistem,
      karne: karne ?? veri.karne,
    };
    return veri;
  }

  function rayKur() {
    ofisRayGuncelle(veri);
  }

  window.Kule = {
    el, duzenle, modelAdi, ESKI_ADLAR, KISIYE_BAGLI,
    isciDurumKodu, isciSiraPuani, isciDalBul, sureMetni,
    bitenleriSirala, bitenTuru, gunBasligi, kisaGun, yenilenmeKalan,
    sayiBicimi, trSira, anlikVeri, canliYenile, rayKur, enDarLimitBul,
  };
})();
