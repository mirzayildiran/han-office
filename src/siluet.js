// Procedural Istanbul skyline painted on a canvas: sky, sun, domes and minarets on the historic
// peninsula, Galata tower, the Bosphorus with ferries and light reflections. No text, no logos.
import * as THREE from 'three';
import { rastgele } from './veri.js';

const W = 4096, H = 1024;
const UFUK = 0.5; // horizon (fraction of height)

function gradyan(ctx, y0, y1, duraklar) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of duraklar) g.addColorStop(t, c);
  return g;
}

function cami(ctx, x, taban, s, minare, renk, isik) {
  ctx.fillStyle = renk;
  // body
  ctx.fillRect(x - 60 * s, taban - 34 * s, 120 * s, 34 * s);
  // semi domes cascade
  const kubbe = (cx, cy, r, yuk) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * yuk, 0, Math.PI, 0);
    ctx.fill();
  };
  kubbe(x - 44 * s, taban - 34 * s, 16 * s, 0.7);
  kubbe(x + 44 * s, taban - 34 * s, 16 * s, 0.7);
  kubbe(x - 24 * s, taban - 46 * s, 20 * s, 0.75);
  kubbe(x + 24 * s, taban - 46 * s, 20 * s, 0.75);
  ctx.fillRect(x - 30 * s, taban - 50 * s, 60 * s, 16 * s);
  kubbe(x, taban - 52 * s, 32 * s, 0.82);
  ctx.fillRect(x - 1.2 * s, taban - 88 * s, 2.4 * s, 10 * s); // finial
  // minarets
  const yerler = minare === 6 ? [-78, -62, 62, 78, -96, 96] : minare === 4 ? [-72, -56, 56, 72] : [-70, 70];
  yerler.forEach((dx, i) => {
    const mh = (i > 3 ? 96 : 118) * s;
    const mx = x + dx * s;
    ctx.fillRect(mx - 2.6 * s, taban - mh, 5.2 * s, mh);
    ctx.beginPath();
    ctx.moveTo(mx - 3.2 * s, taban - mh);
    ctx.lineTo(mx, taban - mh - 22 * s);
    ctx.lineTo(mx + 3.2 * s, taban - mh);
    ctx.fill();
    for (const f of [0.55, 0.75, 0.9]) ctx.fillRect(mx - 4.2 * s, taban - mh * f, 8.4 * s, 2.2 * s);
    if (isik) {
      ctx.fillStyle = isik;
      for (const f of [0.55, 0.75, 0.9]) ctx.fillRect(mx - 4.2 * s, taban - mh * f - 1.2 * s, 8.4 * s, 1.4 * s);
      ctx.fillStyle = renk;
    }
  });
}

function galata(ctx, x, taban, s, renk, isik) {
  ctx.fillStyle = renk;
  ctx.fillRect(x - 18 * s, taban - 150 * s, 36 * s, 150 * s);
  ctx.fillRect(x - 21 * s, taban - 158 * s, 42 * s, 10 * s);
  ctx.fillRect(x - 19 * s, taban - 180 * s, 38 * s, 24 * s);
  ctx.beginPath();
  ctx.moveTo(x - 21 * s, taban - 180 * s);
  ctx.lineTo(x, taban - 236 * s);
  ctx.lineTo(x + 21 * s, taban - 180 * s);
  ctx.fill();
  ctx.fillRect(x - 1 * s, taban - 250 * s, 2 * s, 16 * s);
  if (isik) {
    ctx.fillStyle = isik;
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 7 * s - 2 * s, taban - 176 * s, 3.4 * s, 14 * s);
    for (let k = 0; k < 4; k++) for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 10 * s - 1.5 * s, taban - (130 - k * 30) * s, 3 * s, 7 * s);
    ctx.fillStyle = renk;
  }
}

// a strip of city: hills + small buildings with lit windows
function sehir(ctx, r, y, yukseklik, renk, isikYogun, isikRenk, olcek = 1) {
  ctx.fillStyle = renk;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) {
    const tepe = Math.sin(x * 0.0021 + y) * 0.5 + Math.sin(x * 0.0057 + 1.3) * 0.3 + 0.6;
    ctx.lineTo(x, y - tepe * yukseklik);
  }
  ctx.lineTo(W, H);
  ctx.fill();
  // rooftops
  for (let x = 0; x < W; ) {
    const w = (8 + r() * 26) * olcek, h = (6 + r() * 26) * olcek;
    const tepe = Math.sin(x * 0.0021 + y) * 0.5 + Math.sin(x * 0.0057 + 1.3) * 0.3 + 0.6;
    const yb = y - tepe * yukseklik;
    ctx.fillRect(x, yb - h, w, h + 4);
    x += w + r() * 6 * olcek;
  }
  // windows
  for (let i = 0; i < isikYogun; i++) {
    const x = r() * W;
    const tepe = Math.sin(x * 0.0021 + y) * 0.5 + Math.sin(x * 0.0057 + 1.3) * 0.3 + 0.6;
    const yb = y - tepe * yukseklik;
    const yy = yb - 20 * olcek + r() * (y - yb + 30 * olcek);
    const a = 0.35 + r() * 0.65;
    ctx.fillStyle = isikRenk.replace('A', a.toFixed(2));
    const s = (1.2 + r() * 1.8) * olcek;
    ctx.fillRect(x, yy, s, s);
  }
}

export function siluetDokusu(mod = 'gunbatimi') {
  const gece = mod === 'gece';
  const r = rastgele(11);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const ufuk = H * UFUK;
  const gunesX = W * 0.6;

  // sky
  ctx.fillStyle = gece
    ? gradyan(ctx, 0, ufuk, [[0, '#070a1c'], [0.45, '#131a3a'], [0.8, '#2a2a55'], [1, '#4a3a5e']])
    : gradyan(ctx, 0, ufuk, [[0, '#2b2655'], [0.3, '#5d3d73'], [0.58, '#b0566a'], [0.8, '#ec8a52'], [0.93, '#ffc070'], [1, '#ffd890']]);
  ctx.fillRect(0, 0, W, ufuk + 2);

  if (!gece) {
    // sun glow
    const g = ctx.createRadialGradient(gunesX, ufuk - 46, 6, gunesX, ufuk - 46, 520);
    g.addColorStop(0, 'rgba(255,236,190,0.95)');
    g.addColorStop(0.08, 'rgba(255,196,120,0.6)');
    g.addColorStop(0.4, 'rgba(255,140,80,0.18)');
    g.addColorStop(1, 'rgba(255,120,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, ufuk);
    // clouds: long soft streaks lit from below
    ctx.save();
    ctx.filter = 'blur(10px)';
    for (let i = 0; i < 46; i++) {
      const y = ufuk * (0.08 + r() * 0.62);
      const x = r() * W;
      const w = 120 + r() * 420, h = 4 + r() * 9;
      const yakin = Math.max(0, 1 - Math.abs(x - gunesX) / 1400);
      const sicak = y / ufuk;
      ctx.fillStyle = `rgba(${230 + 25 * yakin | 0},${110 + 90 * sicak * yakin | 0},${120 - 40 * sicak | 0},${0.18 + 0.3 * sicak})`;
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // sun disc
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(gunesX, ufuk - 46, 22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle = `rgba(255,255,255,${(0.2 + r() * 0.6) * (1 - 0)})`;
      const s = r() < 0.08 ? 2.2 : 1.2;
      ctx.fillRect(r() * W, r() * ufuk * 0.8, s, s);
    }
    const g = ctx.createRadialGradient(W * 0.3, ufuk, 10, W * 0.3, ufuk, 900);
    g.addColorStop(0, 'rgba(255,170,110,0.25)');
    g.addColorStop(1, 'rgba(255,170,110,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, ufuk);
  }

  // far hills (Asian side) – faint
  const uzakRenk = gece ? '#0d0f22' : '#5a3f63';
  sehir(ctx, r, ufuk - 2, 12, uzakRenk, gece ? 2600 : 1200, gece ? 'rgba(255,205,140,A)' : 'rgba(255,220,170,A)', 0.6);

  // water
  ctx.fillStyle = gece
    ? gradyan(ctx, ufuk, H, [[0, '#1a1a35'], [0.3, '#0c1024'], [1, '#05070f']])
    : gradyan(ctx, ufuk, H, [[0, '#c27a6a'], [0.18, '#6d4766'], [0.55, '#33284a'], [1, '#191632']]);
  ctx.fillRect(0, ufuk, W, H - ufuk);

  // business district (left), suspension bridge (centre), Asian hill with a large mosque (right)
  const ortaRenk = gece ? '#0a0b18' : '#2a1b35';
  const yarim = ufuk + 26;
  const isikRenk = gece ? 'rgba(255,196,120,A)' : 'rgba(255,206,140,A)';
  // low-rise city under everything
  sehir(ctx, r, yarim, 30, ortaRenk, gece ? 4200 : 2200, isikRenk, 1);
  // Asian hill
  ctx.fillStyle = gece ? '#0c0d1d' : '#3a2645';
  ctx.beginPath();
  ctx.moveTo(W * 0.6, ufuk + 4);
  ctx.bezierCurveTo(W * 0.68, ufuk - 30, W * 0.74, ufuk - 64, W * 0.8, ufuk - 66);
  ctx.bezierCurveTo(W * 0.87, ufuk - 64, W * 0.93, ufuk - 30, W, ufuk - 18);
  ctx.lineTo(W, ufuk + 6);
  ctx.closePath();
  ctx.fill();
  const camiIsik = gece ? 'rgba(255,214,150,0.95)' : null;
  cami(ctx, W * 0.8, ufuk - 92, 0.7, 6, gece ? '#2c2232' : '#2e1d3a', camiIsik);
  if (gece) {
    const g = ctx.createRadialGradient(W * 0.8, ufuk - 140, 5, W * 0.8, ufuk - 140, 120);
    g.addColorStop(0, 'rgba(255,190,110,0.32)');
    g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g;
    ctx.fillRect(W * 0.8 - 130, ufuk - 260, 260, 260);
  }
  // glass towers
  const kule = (x, w, h, tip) => {
    const taban = yarim + 6;
    const ust = taban - h;
    const gv = ctx.createLinearGradient(x, 0, x + w, 0);
    if (gece) { gv.addColorStop(0, '#141a30'); gv.addColorStop(1, '#0b0f20'); }
    else { gv.addColorStop(0, '#5d4a73'); gv.addColorStop(0.55, '#3c2e52'); gv.addColorStop(1, '#2a2040'); }
    ctx.fillStyle = gv;
    ctx.beginPath();
    if (tip === 'egik') { ctx.moveTo(x, taban); ctx.lineTo(x, ust + w * 0.5); ctx.lineTo(x + w, ust); ctx.lineTo(x + w, taban); }
    else if (tip === 'tepe') { ctx.moveTo(x, taban); ctx.lineTo(x, ust); ctx.lineTo(x + w * 0.5, ust - w * 0.6); ctx.lineTo(x + w, ust); ctx.lineTo(x + w, taban); }
    else ctx.rect(x, ust, w, h);
    ctx.fill();
    // sunset reflection on the west-facing edge
    if (!gece) {
      ctx.fillStyle = 'rgba(255,170,110,0.28)';
      ctx.fillRect(x, ust + w * 0.5, w * 0.18, h - w * 0.5);
    }
    // floor lines / lit windows
    for (let y = ust + 10; y < taban - 4; y += 7) {
      for (let xx = x + 3; xx < x + w - 4; xx += 6) {
        const p = r();
        if (gece ? p < 0.42 : p < 0.08) {
          ctx.fillStyle = gece ? `rgba(255,${210 + r() * 40 | 0},${150 + r() * 60 | 0},${0.5 + r() * 0.4})` : 'rgba(255,214,160,0.35)';
          ctx.fillRect(xx, y, 3, 3);
        }
      }
    }
    if (tip === 'anten') {
      ctx.fillStyle = gece ? '#1a2036' : '#2a2040';
      ctx.fillRect(x + w / 2 - 1.5, ust - 60, 3, 60);
      ctx.fillStyle = 'rgba(255,60,60,0.9)';
      ctx.fillRect(x + w / 2 - 2, ust - 62, 4, 4);
    }
  };
  const kuleler = [
    [0.06, 70, 230, 'duz'], [0.1, 55, 300, 'egik'], [0.135, 80, 380, 'anten'], [0.175, 60, 260, 'duz'],
    [0.2, 90, 440, 'tepe'], [0.24, 65, 340, 'egik'], [0.27, 75, 290, 'duz'], [0.3, 58, 210, 'duz'],
    [0.33, 82, 360, 'anten'], [0.37, 60, 250, 'egik'], [0.4, 70, 180, 'duz'],
  ];
  for (const [x, w, h, tip] of kuleler) kule(W * x, w, h, tip);
  // suspension bridge
  const k1 = W * 0.47, k2 = W * 0.71, kh = 150, tabla = ufuk + 14;
  const koprRenk = gece ? '#1b1f33' : '#2b2040';
  ctx.fillStyle = koprRenk;
  for (const x of [k1, k2]) {
    ctx.fillRect(x - 5, tabla - kh, 4, kh + 20);
    ctx.fillRect(x + 3, tabla - kh, 4, kh + 20);
    ctx.fillRect(x - 5, tabla - kh + 10, 12, 3);
    ctx.fillRect(x - 5, tabla - kh / 2, 12, 3);
  }
  ctx.fillRect(W * 0.43, tabla, W * 0.32, 5);
  ctx.strokeStyle = koprRenk;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.43, tabla);
  ctx.quadraticCurveTo((W * 0.43 + k1) / 2, tabla - kh * 0.35, k1, tabla - kh);
  ctx.quadraticCurveTo((k1 + k2) / 2, tabla + kh * 0.55, k2, tabla - kh);
  ctx.quadraticCurveTo((k2 + W * 0.75) / 2, tabla - kh * 0.35, W * 0.75, tabla);
  ctx.stroke();
  // hangers
  ctx.lineWidth = 0.8;
  for (let x = k1 + 8; x < k2 - 6; x += 9) {
    const t = (x - k1) / (k2 - k1);
    const yk = tabla - kh + 4 * kh * 0.75 * t * (1 - t) * 1.0;
    ctx.beginPath();
    ctx.moveTo(x, yk);
    ctx.lineTo(x, tabla);
    ctx.stroke();
  }
  // deck lights + colour wash at night
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let x = W * 0.43; x < W * 0.75; x += 7) {
    ctx.fillStyle = gece ? 'rgba(255,200,130,0.9)' : 'rgba(255,220,170,0.35)';
    ctx.fillRect(x, tabla + 1, 2, 2);
  }
  if (gece) {
    for (const x of [k1, k2]) {
      const g = ctx.createLinearGradient(0, tabla - kh, 0, tabla);
      g.addColorStop(0, 'rgba(120,110,255,0)');
      g.addColorStop(1, 'rgba(120,140,255,0.35)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 10, tabla - kh, 20, kh);
    }
  }
  ctx.restore();

  // reflections: sun glitter + city light streaks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (!gece) {
    for (let i = 0; i < 900; i++) {
      const t = r();
      const y = ufuk + 6 + t * t * (H - ufuk) * 0.9;
      const yay = 30 + t * 200;
      const x = gunesX + (r() - 0.5) * 2 * yay;
      const w = 6 + r() * 40 * (0.5 + t);
      ctx.fillStyle = `rgba(255,${180 + r() * 60 | 0},${110 + r() * 60 | 0},${0.25 + r() * 0.4})`;
      ctx.fillRect(x, y, w, 1.5 + t * 2.5);
    }
  }
  for (let i = 0; i < (gece ? 1400 : 600); i++) {
    const x = r() * W;
    const y = ufuk + 30 + r() * 140;
    ctx.fillStyle = `rgba(255,${170 + r() * 60 | 0},110,${0.05 + r() * (gece ? 0.25 : 0.12)})`;
    ctx.fillRect(x, y, 1.5 + r() * 2, 6 + r() * 30);
  }
  ctx.restore();

  // ferries
  const vapur = (x, y, s) => {
    ctx.fillStyle = gece ? '#1d1d2a' : '#e8dccf';
    ctx.beginPath();
    ctx.moveTo(x - 46 * s, y);
    ctx.lineTo(x + 46 * s, y);
    ctx.lineTo(x + 38 * s, y + 10 * s);
    ctx.lineTo(x - 40 * s, y + 10 * s);
    ctx.fill();
    ctx.fillRect(x - 30 * s, y - 12 * s, 56 * s, 12 * s);
    ctx.fillRect(x - 6 * s, y - 22 * s, 7 * s, 10 * s);
    ctx.fillStyle = 'rgba(255,214,150,0.95)';
    for (let i = 0; i < 9; i++) ctx.fillRect(x - 27 * s + i * 6 * s, y - 8 * s, 3 * s, 3 * s);
    ctx.fillStyle = 'rgba(255,220,180,0.18)';
    ctx.fillRect(x - 46 * s, y + 11 * s, 92 * s, 22 * s);
  };
  vapur(W * 0.5, ufuk + 80, 0.9);
  vapur(W * 0.62, ufuk + 46, 0.5);
  vapur(W * 0.36, ufuk + 140, 1.0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  return t;
}
