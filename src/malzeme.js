// Shared materials and procedural textures (glass with fresnel, wood, metal, screens, rugs, rack LEDs).
import * as THREE from 'three';
import { dokuSeti } from './varliklar.js';
import { rastgele } from './veri.js';

export const zaman = { value: 0 };

export function cam({ renk = 0x2a3436, opaklik = 0.05, fresnel = 0.55 } = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: renk,
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: opaklik,
    depthWrite: false,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
  });
  // reflections stay at full strength while the body is see-through; edges get more opaque (fresnel)
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <premultiplied_alpha_fragment>',
      `float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
       gl_FragColor.a = clamp(opacity + fr * ${fresnel.toFixed(2)}, 0.0, 0.85);`,
    );
  };
  m.customProgramCacheKey = () => 'cam' + fresnel;
  return m;
}

export const metal = (renk = 0x15120f, puruz = 0.38) =>
  new THREE.MeshStandardMaterial({ color: renk, metalness: 0.75, roughness: puruz });

export function ahsap(renk = 0x6b4a33, tekrar = [1, 1], puruz = 0.55) {
  const d = dokuSeti('laminate_floor_02', tekrar);
  return new THREE.MeshStandardMaterial({
    color: renk,
    map: d.map,
    normalMap: d.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: d.roughnessMap,
    roughness: puruz,
  });
}

export function zeminMalzemesi(ad, tekrar, renk = 0xffffff, ekstra = {}) {
  const d = dokuSeti(ad, tekrar);
  return new THREE.MeshStandardMaterial({
    color: renk,
    map: d.map,
    normalMap: d.normalMap,
    roughnessMap: d.roughnessMap,
    aoMap: d.aoMap,
    aoMapIntensity: 0.8,
    roughness: 1,
    ...ekstra,
  });
}

export function kumas(renk, tekrar = [2, 2], puruz = 0.9) {
  const d = dokuSeti('fabric_pattern_05', tekrar);
  return new THREE.MeshStandardMaterial({
    color: renk,
    normalMap: d.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: d.roughnessMap,
    roughness: puruz,
    aoMap: d.aoMap,
  });
}

export const isikli = (renk, guc = 2) =>
  new THREE.MeshStandardMaterial({ color: 0x000000, emissive: renk, emissiveIntensity: guc, roughness: 0.5 });

// --- canvas helpers ---
function tuval(w, h, ciz) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// code editor screen, a few variants
const ekranOnbellek = [];
export function ekranDokusu(i) {
  const k = i % 4;
  if (ekranOnbellek[k]) return ekranOnbellek[k];
  const r = rastgele(31 + k * 17);
  const t = tuval(512, 320, (ctx, w, h) => {
    ctx.fillStyle = k === 3 ? '#1b1f27' : '#14161c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e222b';
    ctx.fillRect(0, 0, 92, h);
    ctx.fillStyle = '#262a35';
    ctx.fillRect(0, 0, w, 18);
    for (let j = 0; j < 14; j++) {
      ctx.fillStyle = `rgba(200,210,230,${0.15 + r() * 0.2})`;
      ctx.fillRect(10, 30 + j * 19, 30 + r() * 46, 5);
    }
    const renkler = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#89ddff', '#ffcb6b', '#d0d6e2'];
    let y = 30;
    let girinti = 0;
    while (y < h - 10) {
      let x = 106 + girinti * 16;
      const n = 1 + Math.floor(r() * 5);
      for (let q = 0; q < n && x < w - 20; q++) {
        const uz = 14 + r() * 70;
        ctx.fillStyle = renkler[Math.floor(r() * renkler.length)];
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y, uz, 6);
        x += uz + 7;
      }
      ctx.globalAlpha = 1;
      y += 13;
      girinti = Math.max(0, Math.min(4, girinti + (r() < 0.3 ? 1 : r() < 0.3 ? -1 : 0)));
      if (r() < 0.1) y += 10;
    }
    if (k === 2) {
      ctx.fillStyle = '#0d0f13';
      ctx.fillRect(92, h - 90, w - 92, 90);
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = j === 5 ? '#7ee3a0' : 'rgba(200,210,230,0.5)';
        ctx.fillRect(104, h - 80 + j * 13, 60 + r() * 220, 5);
      }
    }
  });
  ekranOnbellek[k] = t;
  return t;
}

export function rafLedDokusu() {
  const r = rastgele(5);
  const t = tuval(128, 512, (ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    for (let u = 0; u < 32; u++) {
      const y = u * 16;
      // unit faceplate edge (faint)
      ctx.fillStyle = 'rgba(60,64,70,0.35)';
      ctx.fillRect(4, y + 14, w - 8, 1);
      const n = 2 + Math.floor(r() * 6);
      for (let i = 0; i < n; i++) {
        const p = r();
        ctx.fillStyle = p < 0.45 ? '#3dff7a' : p < 0.8 ? '#ffae2b' : p < 0.92 ? '#4cc4ff' : '#ff4a3a';
        ctx.fillRect(10 + i * 9 + r() * 3, y + 5, 3, 3);
      }
      if (r() < 0.25) {
        ctx.fillStyle = 'rgba(120,200,255,0.5)';
        ctx.fillRect(80, y + 6, 30, 2);
      }
    }
  });
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// emissive LEDs that blink per cell: cell id hashed with time
export function rafLedMalzemesi() {
  const m = new THREE.MeshStandardMaterial({
    color: 0x0b0c0e,
    roughness: 0.35,
    metalness: 0.6,
    emissive: 0xffffff,
    emissiveMap: rafLedDokusu(),
    emissiveIntensity: 3.2,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uZaman = zaman;
    s.fragmentShader = 'uniform float uZaman;\n' + s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       vec2 hucre = floor(vEmissiveMapUv * vec2(14.0, 32.0));
       float h = fract(sin(dot(hucre, vec2(12.9898, 78.233))) * 43758.5453);
       float hiz = 0.6 + h * 5.0;
       float yanip = step(0.35, fract(sin(floor(uZaman * hiz + h * 10.0) * 91.17 + h * 13.0) * 4375.5));
       totalEmissiveRadiance *= mix(1.0, yanip, step(0.4, h));`,
    );
  };
  return m;
}

// patterned rugs
export function hali({ zemin = '#c9b49a', kenar = '#8a6a4f', desen = '#a88d72', w = 512, h = 512, runner = false } = {}) {
  const r = rastgele(runner ? 3 : 9);
  return tuval(w, h, (ctx) => {
    ctx.fillStyle = zemin;
    ctx.fillRect(0, 0, w, h);
    // fibre noise
    for (let i = 0; i < w * h * 0.06; i++) {
      ctx.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`;
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
    const b = Math.min(w, h) * (runner ? 0.08 : 0.06);
    ctx.strokeStyle = kenar;
    ctx.lineWidth = b * 0.55;
    ctx.strokeRect(b * 0.6, b * 0.6, w - b * 1.2, h - b * 1.2);
    ctx.strokeStyle = desen;
    ctx.lineWidth = b * 0.18;
    ctx.strokeRect(b * 1.4, b * 1.4, w - b * 2.8, h - b * 2.8);
    if (!runner) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = desen;
      ctx.lineWidth = 3;
      const cx = w / 2, cy = h / 2;
      for (let k = 1; k < 5; k++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, (w / 2 - b * 2) * k / 5, (h / 2 - b * 2) * k / 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let k = 0; k < 40; k++) {
        const x = b * 2 + r() * (w - b * 4), y = b * 2 + r() * (h - b * 4);
        ctx.beginPath();
        ctx.arc(x, y, 6 + r() * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = desen;
      for (let y = b * 2; y < h - b * 2; y += w * 0.6) {
        ctx.save();
        ctx.translate(w / 2, y + w * 0.3);
        ctx.rotate(Math.PI / 4);
        ctx.globalAlpha = 0.18;
        ctx.fillRect(-w * 0.12, -w * 0.12, w * 0.24, w * 0.24);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  });
}

export function tahtaDokusu() {
  return tuval(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f3f1ec';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 3;
    const kutu = (x, y, a, b) => ctx.strokeRect(x, y, a, b);
    kutu(40, 50, 110, 60);
    kutu(210, 50, 110, 60);
    kutu(125, 170, 110, 60);
    ctx.beginPath();
    ctx.moveTo(150, 80); ctx.lineTo(210, 80);
    ctx.moveTo(95, 110); ctx.lineTo(160, 170);
    ctx.moveTo(265, 110); ctx.lineTo(205, 170);
    ctx.stroke();
    ctx.fillStyle = '#f39a3a';
    ctx.fillRect(380, 40, 60, 60);
    ctx.fillRect(400, 130, 60, 60);
    ctx.fillStyle = '#f6c34a';
    ctx.fillRect(360, 220, 56, 56);
  });
}

// chalk menu board: squiggles and frames, deliberately no words
export function tebesir(zemin = '#1d3a2e') {
  const r = rastgele(17);
  return tuval(512, 210, (ctx, w, h) => {
    ctx.fillStyle = zemin;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(240,236,225,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < 5; j++) {
        const x0 = 30 + k * 250, y = 40 + j * 32;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        for (let x = 0; x < 140; x += 6) ctx.lineTo(x0 + x, y + Math.sin(x * 0.3 + r() * 2) * 2.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x0 + 190, y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(243,154,58,0.8)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
    ctx.stroke();
  });
}

export function waffleDokusu() {
  return tuval(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d99a4a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b5742c';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) ctx.fillRect(4 + i * 15, 4 + j * 15, 11, 11);
  });
}

// raised access floor tiles (60 cm grid, a few perforated)
export function karoDokusu(w = 9.6, d = 6) {
  const t = tuval(512, 512, (ctx, w) => {
    ctx.fillStyle = '#d6d8db';
    ctx.fillRect(0, 0, w, w);
    const n = 4, k = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i + j * 3) % 5 === 0) {
        ctx.fillStyle = '#b9bcc0';
        for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) ctx.fillRect(i * k + 12 + a * 10.5, j * k + 12 + b * 10.5, 4, 4);
      }
      ctx.strokeStyle = '#9fa3a8';
      ctx.lineWidth = 3;
      ctx.strokeRect(i * k + 1.5, j * k + 1.5, k - 3, k - 3);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 2.4, d / 2.4);
  return t;
}
