// Live data adapter + demo mode.
// Input (unchanged, produced elsewhere every few seconds): a script that sets
//   window.OFIS  = { workers: [{ id, name, model, state, plain, task, oda, since }], at }
//   window.LIMIT = { <pool>: { oturum, hafta, ... } }   (remaining %, optional)
//   window.BITEN = [{ ne, kim, zaman }]                  (finished items, optional)
//   window.MOLA  = { <pool>: true }                      (optional sibling mola.js)
// Output: normalised workers { id, ad, model, durum: 'calis'|'bos'|'uyku'|'kafe', mekan, satir, gorev, oda, karakter }
// plus events { tip: 'bitti', id } when someone finishes a job.

import { AYAR } from './ayar.js';

const CALISAN = new Set(['calisiyor', 'test', 'working', 'busy']);
const UYKU = new Set(['yurtta', 'yurt', 'uyuyor', 'sleeping', 'kapali']);

// usage pool by model family; used only to read LIMIT / MOLA
const havuz = (w) => {
  const m = `${w.model || ''}`.toLowerCase();
  if (/opus|sonnet|haiku|claude|fable/.test(m)) return 'claude';
  if (/gpt|codex/.test(m)) return 'codex';
  if (/gemini|argon/.test(m)) return 'argon';
  return null;
};
const ESIK = { codex: 10, claude: 20 };

export function normalize(ofis, limit = {}, mola = {}) {
  const liste = Array.isArray(ofis?.workers) ? ofis.workers : Array.isArray(ofis) ? ofis : [];
  return liste
    .filter((w) => w && w.id)
    .map((w) => {
      const st = `${w.state || ''}`.toLowerCase();
      const plain = `${w.plain || ''}`.trim();
      let durum = 'bos';
      let mekan = null;
      if (CALISAN.has(st)) durum = 'calis';
      else if (st === 'kafe' || st === 'cafe') {
        durum = 'kafe';
        mekan = w.mekan === 'waffle' ? 'waffle' : 'kahve';
      }
      else if (UYKU.has(st) || /^yurtta\b/i.test(plain)) durum = 'uyku';
      else {
        // weekly limit gone -> dorm; session limit low or a break -> café (Codex: waffle, others: coffee)
        const h = havuz(w), l = (h && limit[h]) || {};
        if (l.hafta != null && l.hafta <= 0) durum = 'uyku';
        else if (h && (mola[h] === true || (l.oturum != null && ESIK[h] != null && l.oturum <= ESIK[h]))) {
          durum = 'kafe';
          mekan = h === 'codex' ? 'waffle' : 'kahve';
        }
      }
      return {
        id: String(w.id),
        ad: w.name || w.ad || String(w.id),
        model: w.model || '',
        durum,
        mekan,
        hamDurum: st,
        satir: plain && !/^yurtta$/i.test(plain) ? plain : '',
        gorev: w.task && w.task !== '—' ? w.task : '',
        oda: w.oda || '',
        karakter: w.karakter || w.character || '',
      };
    });
}

// --- seeded RNG so demo screenshots are reproducible ---
export function rastgele(tohum) {
  let s = tohum >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function scriptYukle(url) {
  return new Promise((ok, red) => {
    const s = document.createElement('script');
    s.src = url + (url.includes('?') ? '&' : '?') + 't=' + Date.now();
    s.async = false;
    s.onload = () => { s.remove(); ok(); };
    s.onerror = () => { s.remove(); red(new Error('yüklenemedi: ' + url)); };
    document.head.appendChild(s);
  });
}

export class VeriKaynagi {
  constructor({ guncelle, olay, durumDegisti }) {
    this.guncelle = guncelle;
    this.olay = olay;
    this.durumDegisti = durumDegisti || (() => {});
    this.onceki = new Map();
    this.bitenGoruldu = null;
    this.mod = 'baslamadi';
    this.sonGuncelleme = 0;
  }

  async baslat() {
    if (AYAR.durumUrl && !AYAR.demo) {
      try {
        await this.canliOku();
        this.mod = 'canli';
        this.durumDegisti(this.mod);
        this.zamanlayici = setInterval(() => this.canliOku().catch(() => this.hata()), AYAR.yenileMs);
        return;
      } catch (e) {
        console.warn('[ofis] canlı veri yok, demo moduna geçiliyor:', e.message);
      }
    }
    await this.demoBaslat();
  }

  hata() {
    this.durumDegisti('canli-hata');
  }

  async canliOku() {
    await scriptYukle(AYAR.durumUrl);
    const molaUrl = AYAR.durumUrl.replace(/[^/]*$/, 'mola.js');
    if (molaUrl !== AYAR.durumUrl) await scriptYukle(molaUrl).catch(() => {});
    if (!window.OFIS) throw new Error('OFIS tanımsız');
    const isciler = normalize(window.OFIS, window.LIMIT || {}, window.MOLA || {});
    this.bitenKontrol(isciler, window.BITEN);
    this.yay(isciler);
    this.durumDegisti('canli', window.OFIS.at || '');
  }

  // a new BITEN entry whose "kim" matches a worker's name/model triggers a celebration
  bitenKontrol(isciler, biten) {
    if (!Array.isArray(biten)) return;
    const anahtar = (b) => `${b.zaman}|${b.kim}|${b.ne}`;
    if (!this.bitenGoruldu) {
      this.bitenGoruldu = new Set(biten.map(anahtar));
      return;
    }
    for (const b of biten) {
      const k = anahtar(b);
      if (this.bitenGoruldu.has(k)) continue;
      this.bitenGoruldu.add(k);
      const kim = `${b.kim || ''}`.toLowerCase();
      const w = isciler.find((x) => {
        const parcalar = `${x.ad} ${x.model}`.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((p) => p.length > 2);
        return parcalar.some((p) => kim.includes(p));
      });
      if (w) this.olay({ tip: 'bitti', id: w.id, ne: b.ne });
    }
  }

  yay(isciler) {
    for (const w of isciler) {
      const eski = this.onceki.get(w.id);
      if (eski === 'calis' && w.durum !== 'calis') this.olay({ tip: 'bitti', id: w.id });
      this.onceki.set(w.id, w.durum);
    }
    this.sonGuncelleme = Date.now();
    this.guncelle(isciler);
  }

  async demoBaslat() {
    this.mod = 'demo';
    this.durumDegisti('demo');
    let ornek;
    try {
      ornek = await (await fetch('./ornek-durum.json', { cache: 'no-store' })).json();
    } catch {
      ornek = { workers: [] };
    }
    const r = rastgele(AYAR.tohum);
    const isciler = normalize(ornek);
    const satirlar = ornek.demoSatirlari || {};
    const sec = (a) => a[Math.floor(r() * a.length)];
    this.demoIsciler = isciler;
    this.yay(isciler.map((w) => ({ ...w })));
    const adim = () => {
      const w = sec(isciler);
      const calisan = isciler.filter((x) => x.durum === 'calis').length;
      const p = r();
      if (w.durum === 'calis') {
        if (calisan > 3 && p < 0.55) w.durum = 'bos';
      } else if (w.durum === 'bos') {
        w.durum = p < 0.6 ? 'calis' : p < 0.8 ? 'uyku' : 'bos';
      } else {
        w.durum = p < 0.55 ? 'bos' : p < 0.8 ? 'kafe' : 'uyku';
      }
      if (w.durum === 'kafe') w.mekan = r() < 0.5 ? 'kahve' : 'waffle';
      if (w.durum === 'calis' && satirlar.calis) w.satir = sec(satirlar.calis);
      if (w.durum !== 'calis') w.satir = '';
      this.yay(isciler.map((x) => ({ ...x })));
      this.zamanlayici = setTimeout(adim, 5000 + r() * 9000);
    };
    if (!AYAR.cekim) this.zamanlayici = setTimeout(adim, 7000);
  }
}
