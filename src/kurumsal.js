// Procedural furniture for a contemporary corporate tower floor: ergonomic chairs, bench desks with
// dual monitors and acoustic screens, shelving, sofas, kitchenette, wall display, wood slat panels.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ahsap, kumas, metal, ekranDokusu } from './malzeme.js';
import { rastgele } from './veri.js';

const PI = Math.PI;
const parca = (geo, mat, x = 0, y = 0, z = 0, golge = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = golge;
  m.receiveShadow = true;
  return m;
};
const kutuG = (w, h, d, r = 0) => (r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d));

export function kurumsalMalzemeler() {
  return {
    mese: ahsap(0xd8b48a, [0.8, 0.5], 0.5),
    ceviz: ahsap(0x6a4630, [0.8, 0.5], 0.42),
    beyaz: new THREE.MeshStandardMaterial({ color: 0xf1efea, roughness: 0.45 }),
    antrasit: new THREE.MeshStandardMaterial({ color: 0x2c2f34, roughness: 0.5, metalness: 0.3 }),
    celik: metal(0x1c1e22, 0.35),
    krom: metal(0xc9ccd1, 0.18),
    file: new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.85 }),
    lacivert: kumas(0x24395a, [1, 1], 0.95),
    gri: kumas(0x8a8e94, [2, 2], 0.95),
    petrol: kumas(0x2f5d62, [1, 1], 0.95),
    ekranCerceve: new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.35, metalness: 0.4 }),
  };
}

// office chair, faces +z (the sitter looks towards +z)
export function ofisKoltugu(M) {
  const g = new THREE.Group();
  // five star base with casters
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2;
    const kol = parca(kutuG(0.3, 0.035, 0.05), M.celik, Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15);
    kol.rotation.y = a + PI / 2;
    g.add(kol);
    g.add(parca(new THREE.SphereGeometry(0.03, 8, 6), M.celik, Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3, false));
  }
  g.add(parca(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 10), M.krom, 0, 0.25, 0));
  g.add(parca(kutuG(0.5, 0.08, 0.48, 0.03), M.file, 0, 0.45, 0.02));
  // backrest (mesh panel, slight recline)
  const sirt = parca(kutuG(0.46, 0.58, 0.05, 0.02), M.file, 0, 0.82, -0.24);
  sirt.rotation.x = -0.12;
  g.add(sirt);
  g.add(parca(kutuG(0.04, 0.3, 0.04), M.celik, 0, 0.55, -0.24));
  for (const sx of [-1, 1]) {
    g.add(parca(kutuG(0.035, 0.2, 0.035), M.celik, sx * 0.25, 0.56, 0.02));
    g.add(parca(kutuG(0.06, 0.03, 0.24, 0.01), M.file, sx * 0.25, 0.67, 0.04));
  }
  return g;
}

// monitor (screen faces +z), returns { grup, malz }
export function monitor(M, i, w = 0.6) {
  const g = new THREE.Group();
  const h = w * 0.58;
  g.add(parca(kutuG(w, h, 0.025, 0.006), M.ekranCerceve, 0, 0.18 + h / 2, 0));
  const malz = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ekranDokusu(i), emissiveIntensity: 0.9, roughness: 0.25 });
  const ekran = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), malz);
  ekran.position.set(0, 0.18 + h / 2, 0.0135);
  g.add(ekran);
  g.add(parca(kutuG(0.04, 0.2, 0.025), M.krom, 0, 0.1, -0.03));
  g.add(parca(kutuG(0.22, 0.01, 0.16, 0.004), M.krom, 0, 0.005, -0.02));
  return { grup: g, malz };
}

// bench desk: worker side is -z, worker looks to +z. Returns { grup, ekranlar[] }
export function calismaMasasi(M, i, { w = 1.6, d = 0.8, panel = true } = {}) {
  const g = new THREE.Group();
  g.add(parca(kutuG(w, 0.03, d, 0.008), M.mese, 0, 0.735, 0));
  // black steel A-frame legs
  for (const sx of [-1, 1]) {
    g.add(parca(kutuG(0.05, 0.72, 0.05), M.celik, sx * (w / 2 - 0.06), 0.36, -d / 2 + 0.08));
    g.add(parca(kutuG(0.05, 0.72, 0.05), M.celik, sx * (w / 2 - 0.06), 0.36, d / 2 - 0.08));
    g.add(parca(kutuG(0.05, 0.04, d - 0.1), M.celik, sx * (w / 2 - 0.06), 0.7, 0));
  }
  g.add(parca(kutuG(w - 0.14, 0.04, 0.04), M.celik, 0, 0.7, d / 2 - 0.08));
  // acoustic screen along the far edge
  if (panel) g.add(parca(kutuG(w, 0.42, 0.04, 0.015), M.lacivert, 0, 0.96, d / 2 - 0.02));
  // mobile pedestal
  g.add(parca(kutuG(0.4, 0.56, 0.5, 0.01), M.beyaz, w / 2 - 0.3, 0.3, -0.05));
  // dual monitors angled in
  const ekranlar = [];
  for (const [sx, k] of [[-1, 0], [1, 1]]) {
    const m = monitor(M, i * 2 + k, 0.54);
    m.grup.position.set(sx * 0.29, 0.75, 0.18);
    m.grup.rotation.y = -sx * 0.18;
    g.add(m.grup);
    ekranlar.push(m.malz);
  }
  g.add(parca(kutuG(0.42, 0.015, 0.13, 0.004), M.beyaz, 0, 0.758, -0.12));
  g.add(parca(kutuG(0.06, 0.02, 0.1, 0.008), M.beyaz, 0.3, 0.76, -0.12));
  return { grup: g, ekranlar };
}

export function yoneticiMasasi(M) {
  const g = new THREE.Group();
  g.add(parca(kutuG(2.2, 0.05, 0.95, 0.01), M.ceviz, 0, 0.745, 0));
  g.add(parca(kutuG(0.06, 0.72, 0.85), M.celik, -1.0, 0.36, 0));
  g.add(parca(kutuG(0.5, 0.72, 0.85, 0.01), M.ceviz, 0.8, 0.36, 0));
  g.add(parca(kutuG(1.6, 0.4, 0.03), M.ceviz, -0.2, 0.5, 0.42));
  return g;
}

// open shelving with books in muted colours (faces +z)
export function rafUnitesi(M, w = 1.6, h = 2.0, tohum = 3) {
  const r = rastgele(tohum);
  const g = new THREE.Group();
  const d = 0.38, kat = 5;
  for (const sx of [-1, 1]) g.add(parca(kutuG(0.03, h, d), M.celik, sx * w / 2, h / 2, 0));
  const renkler = [0x24395a, 0xd9d4ca, 0x8a6a4f, 0x2f5d62, 0xb7472a, 0x3c3f44, 0xe8e2d6];
  const kitapM = renkler.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  for (let k = 0; k < kat; k++) {
    const y = 0.05 + (k * (h - 0.1)) / (kat - 1);
    g.add(parca(kutuG(w, 0.025, d), M.mese, 0, y, 0));
    if (k === kat - 1) break;
    let x = -w / 2 + 0.06;
    while (x < w / 2 - 0.1) {
      if (r() < 0.18) { x += 0.15 + r() * 0.2; continue; }
      const kw = 0.025 + r() * 0.03, kh = 0.2 + r() * 0.12;
      const b = parca(kutuG(kw, kh, 0.22), kitapM[Math.floor(r() * kitapM.length)], x + kw / 2, y + 0.012 + kh / 2, 0.02, false);
      if (r() < 0.08) b.rotation.z = 0.25;
      g.add(b);
      x += kw + 0.004;
    }
  }
  return g;
}

// modern sofa facing +z; returns group (seat height ~0.44)
export function kanepe(M, w = 2.3, malz = M.gri) {
  const g = new THREE.Group();
  g.add(parca(kutuG(w, 0.22, 0.95, 0.04), malz, 0, 0.2, 0));
  const n = Math.round(w / 0.75);
  for (let i = 0; i < n; i++) {
    const cw = (w - 0.3) / n;
    g.add(parca(kutuG(cw - 0.02, 0.14, 0.62, 0.05), malz, -w / 2 + 0.15 + cw * (i + 0.5), 0.38, 0.1));
  }
  g.add(parca(kutuG(w, 0.45, 0.22, 0.06), malz, 0, 0.55, -0.37));
  for (const sx of [-1, 1]) g.add(parca(kutuG(0.16, 0.42, 0.95, 0.05), malz, sx * (w / 2 - 0.08), 0.42, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(parca(kutuG(0.04, 0.09, 0.04), M.celik, sx * (w / 2 - 0.1), 0.045, sz * 0.38, false));
  return g;
}

// kitchenette counter with sink, coffee machine and a tall fridge (back to -z, opens to +z)
export function mutfak(M, w = 3.2) {
  const g = new THREE.Group();
  g.add(parca(kutuG(w, 0.88, 0.62), M.beyaz, 0, 0.44, 0));
  g.add(parca(kutuG(w + 0.04, 0.04, 0.66), M.antrasit, 0, 0.9, 0));
  g.add(parca(kutuG(0.45, 0.02, 0.35), M.krom, -0.6, 0.915, 0.02));
  g.add(parca(kutuG(0.34, 0.42, 0.36, 0.02), M.celik, 0.5, 1.13, -0.05));
  g.add(parca(kutuG(0.14, 0.04, 0.1), M.krom, 0.5, 1.05, 0.14));
  g.add(parca(kutuG(0.7, 2.0, 0.66, 0.01), M.krom, w / 2 + 0.36, 1.0, 0));
  g.add(parca(kutuG(w, 0.7, 0.34), M.beyaz, 0, 1.95, -0.14)); // upper cabinets
  return g;
}

export function barTaburesi(M) {
  const g = new THREE.Group();
  g.add(parca(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 20), M.mese, 0, 0.72, 0));
  g.add(parca(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), M.celik, 0, 0.36, 0));
  g.add(parca(new THREE.TorusGeometry(0.16, 0.012, 6, 20).rotateX(PI / 2), M.celik, 0, 0.3, 0));
  g.add(parca(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), M.celik, 0, 0.01, 0));
  return g;
}

// wall display with a dashboard (charts, KPIs as shapes only)
export function panoEkrani(genislik = 1.9) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 432;
  const x = c.getContext('2d');
  x.fillStyle = '#0f1724';
  x.fillRect(0, 0, 768, 432);
  const r = rastgele(23);
  const kart = (px, py, w, h) => { x.fillStyle = '#17233a'; x.fillRect(px, py, w, h); };
  kart(20, 20, 470, 250);
  x.strokeStyle = '#4cc4ff';
  x.lineWidth = 4;
  x.beginPath();
  let y = 200;
  for (let i = 0; i <= 20; i++) { y = Math.max(60, Math.min(250, y - 8 + r() * 10 - 2)); x.lineTo(40 + i * 21.5, y); }
  x.stroke();
  x.strokeStyle = 'rgba(126,227,160,0.9)';
  x.beginPath();
  y = 230;
  for (let i = 0; i <= 20; i++) { y = Math.max(80, Math.min(255, y - 5 + r() * 8 - 1)); x.lineTo(40 + i * 21.5, y); }
  x.stroke();
  for (let i = 0; i < 3; i++) {
    kart(510, 20 + i * 86, 238, 74);
    x.fillStyle = ['#7ee3a0', '#ffb547', '#4cc4ff'][i];
    x.fillRect(526, 40 + i * 86, 60 + r() * 120, 12);
    x.fillStyle = 'rgba(200,210,230,0.4)';
    x.fillRect(526, 62 + i * 86, 150, 6);
  }
  kart(20, 290, 728, 122);
  for (let i = 0; i < 24; i++) {
    const h = 20 + r() * 80;
    x.fillStyle = i % 5 === 0 ? '#ffb547' : '#3b6fb6';
    x.fillRect(40 + i * 29, 400 - h, 18, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const h = genislik * 0.5625;
  g.add(parca(kutuG(genislik + 0.04, h + 0.04, 0.05, 0.01), new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.3, metalness: 0.5 }), 0, 0, 0));
  const ekran = new THREE.Mesh(new THREE.PlaneGeometry(genislik, h), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.1 }));
  ekran.position.z = 0.026;
  g.add(ekran);
  return g;
}

// vertical oak slats on a wall (instanced). Runs along z at x, facing +x (sx=1) or -x (sx=-1)
export function cita(M, x, z0, z1, h, sx) {
  const n = Math.floor((z1 - z0) / 0.09);
  const geo = new THREE.BoxGeometry(0.035, h, 0.045);
  const im = new THREE.InstancedMesh(geo, M.mese, n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    m4.makeTranslation(x + sx * 0.03, h / 2 + 0.02, z0 + 0.045 + i * 0.09);
    im.setMatrixAt(i, m4);
  }
  im.castShadow = false;
  im.receiveShadow = true;
  return im;
}

// re-skin Poly Haven planters to matte white / anthracite so plants read as corporate
export function saksiBoya(obj, renk) {
  const m = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.7 });
  obj.traverse((o) => {
    if (o.isMesh && /_pot$|_pot_|planter/i.test(o.material?.name || '')) o.material = m;
  });
  return obj;
}
