// Runtime settings. Everything is overridable from the URL so the same build works anywhere:
//   ?durum=../durum.js   live status script (sets window.OFIS / LIMIT / BITEN); none -> demo mode
//   ?demo=1              force demo mode even if a status source exists
//   ?saat=gece|gunbatimi time of day look (default gunbatimi)
//   ?kamera=genel|yakin  start camera preset
//   ?cekim=1             hide UI chrome (for screenshots)
//   ?varlik=URL          asset base (default ./varlik/)
const q = new URLSearchParams(location.search);

/* global __DEV_DURUM__ */
const devDurum = typeof __DEV_DURUM__ === 'string' ? __DEV_DURUM__ : '';

export const AYAR = {
  varlik: (q.get('varlik') || import.meta.env.VITE_VARLIK_URL || './varlik/').replace(/\/?$/, '/'),
  durumUrl: q.get('durum') || import.meta.env.VITE_DURUM_URL || devDurum || '',
  demo: q.has('demo'),
  saat: q.get('saat') || 'gunbatimi',
  kamera: q.get('kamera') || 'genel',
  cekim: q.has('cekim'),
  tohum: Number(q.get('tohum') || 7),
  yenileMs: 5000,
  etiket: q.has('etiket'),
};

// Optional ayar.json next to index.html: { "durumUrl": "../durum.js" } (handy for static installs).
export async function ayarDosyasiOku() {
  if (AYAR.durumUrl || AYAR.demo) return;
  try {
    const r = await fetch('./ayar.json', { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    if (typeof j.durumUrl === 'string') AYAR.durumUrl = j.durumUrl;
  } catch {
    /* no config file: demo mode */
  }
}
