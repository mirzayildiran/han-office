// The office: floor plan, glass partitions, furniture and the walk graph.
// Plan (metres, y up, camera in front at +z looking towards the window at -z):
//
//   z=-18  ───────────── window wall (Istanbul) ─────────────
//          |  Şef odası        |c|      Yatakhane          |
//   z=-12  ├───────────────────┤o├─────────────────────────┤
//          |  iOS              |r|      Mola odası          |
//   z=-6   ├───────────────────┤r├─────────────────────────┤
//          |  Sunucu           |i|      Firebase / İçerik   |
//   z=0    ───────────── glass front ──[door]────────────────
//         x=-11            x=-1.4  x=1.4                 x=11
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from './varliklar.js';
import {
  cam, metal, ahsap, zeminMalzemesi, kumas, isikli, ekranDokusu, rafLedMalzemesi, hali, tahtaDokusu, zaman, tebesir, waffleDokusu,
} from './malzeme.js';
import { rastgele } from './veri.js';

export const OLCU = { XK: 1.4, XD: 11, ZP: -18, Z1: -12, Z2: -6, Z3: 0, H: 2.7, HP: 3.7, ZS: 2, ZF: 8, XM: 3.9 };
const { XK, XD, ZP, Z1, Z2, Z3, H, HP, ZS, ZF, XM } = OLCU;
const PI = Math.PI;

const kutu = (w, h, d, m, r = 0) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const me = new THREE.Mesh(g, m);
  me.castShadow = true;
  me.receiveShadow = true;
  return me;
};
const koy = (o, x, y, z, ry = 0, s = 1) => {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  if (s !== 1) o.scale.setScalar(s);
  return o;
};

export async function ofisKur(sahne, { mod }) {
  const ofis = new THREE.Group();
  ofis.name = 'ofis';
  sahne.add(ofis);
  const r = rastgele(42);
  const guncelleyiciler = [];
  const isiklar = { masa: [], gece: [] };

  // ---------- materials ----------
  const M = {
    cerceve: metal(0x0e0c0b, 0.42),
    cam: cam(),
    sicak: isikli(0xffb066, 3.2),
    ahsapKoyu: ahsap(0x5a3b28, [1, 0.5], 0.5),
    ahsapMasa: ahsap(0x7a5236, [1.2, 0.6], 0.45),
    siyah: new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.45, metalness: 0.2 }),
    duvar: zeminMalzemesi('grey_plaster', [3, 1.2], 0xcdb7a1),
    beton: new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.9 }),
  };

  // ---------- floors ----------
  const zemin = (x0, x1, z0, z1, mat) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    m.receiveShadow = true;
    ofis.add(m);
    return m;
  };
  const parke = (w, d) => zeminMalzemesi('herringbone_parquet', [w / 2.2, d / 2.2], 0x9a6a48, { roughness: 1, envMapIntensity: 0.45 });
  zemin(-XD, -XK, ZP, Z2, parke(XD - XK, Z2 - ZP));
  zemin(XK, XD, ZP, Z3, parke(XD - XK, Z3 - ZP));
  zemin(-XD, -XK, Z2, Z3, zeminMalzemesi('concrete_floor_painted', [3, 2], 0x8a8078, { roughness: 0.7 }));
  zemin(-XK, XK, ZP, Z3, zeminMalzemesi('laminate_floor_02', [1.2, 9], 0x8a5a3c, { roughness: 0.55 }));
  // street in front of the office (sidewalk) and the three outside venues
  zemin(-XD, XD, Z3, ZS, zeminMalzemesi('concrete_floor_painted', [10, 1], 0x9a8f86, { roughness: 0.85 }));
  zemin(-XD, -XM - 0.3, ZS, ZF, zeminMalzemesi('laminate_floor_02', [3, 3], 0xb08a68, { roughness: 0.6 }));
  zemin(-XM + 0.3, XM - 0.3, ZS, ZF, zeminMalzemesi('laminate_floor_02', [3, 3], 0x5a3a28, { roughness: 0.5 }));
  zemin(XM + 0.3, XD, ZS, ZF, zeminMalzemesi('herringbone_parquet', [3, 2.5], 0xe2cdb6, { roughness: 0.8, envMapIntensity: 0.4 }));
  // slab (cutaway thickness)
  const plaka = kutu(XD * 2 + 0.6, 0.5, ZF - ZP + 0.3, M.beton);
  plaka.position.set(0, -0.252, (ZF + ZP) / 2);
  plaka.castShadow = false;
  ofis.add(plaka);

  // ---------- rugs ----------
  const haliKoy = (tex, w, d, x, z, ry = 0) => {
    const k = kumas(0xffffff, [w * 1.5, d * 1.5]);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 1, normalMap: k.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) }),
    );
    m.rotation.set(-PI / 2, 0, ry);
    m.position.set(x, 0.008, z);
    m.receiveShadow = true;
    ofis.add(m);
  };
  haliKoy(hali({ zemin: '#c4582a', kenar: '#7d2f14', desen: '#f2c9a0', w: 256, h: 2048, runner: true }), 1.25, 15.6, 0, -9.2);
  haliKoy(hali({ zemin: '#c4582a', kenar: '#7d2f14', desen: '#f2c9a0', w: 256, h: 180, runner: true }), 1.5, 0.9, 0, 0.6);
  haliKoy(hali({}), 4.2, 3.0, -6.2, -14.6);
  haliKoy(hali({ zemin: '#d8c6ae', kenar: '#9b7a5c', desen: '#b89878' }), 7.0, 2.6, 5.4, -15.2);
  haliKoy(hali({ zemin: '#cdb89c', kenar: '#8f6d52' }), 4.6, 2.6, 6.2, -9.9);
  haliKoy(hali({ zemin: '#bfa588', kenar: '#7a5a44' }), 8.4, 2.4, 6.2, -2.7);

  // ---------- walls ----------
  for (const sx of [-1, 1]) {
    const d = kutu(0.3, HP, Z3 - ZP + 0.4, M.duvar);
    d.position.set(sx * (XD + 0.15), HP / 2, (Z3 + ZP) / 2);
    ofis.add(d);
    // skirting
    const s = kutu(0.04, 0.1, Z3 - ZP, M.ahsapKoyu);
    s.position.set(sx * (XD - 0.02), 0.05, (Z3 + ZP) / 2);
    ofis.add(s);
  }

  // ---------- glass partitions ----------
  const cubuk = (x0, y0, z0, x1, y1, z1, k = 0.06) => {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), dz = Math.abs(z1 - z0);
    const m = kutu(Math.max(dx, k), Math.max(dy, k), Math.max(dz, k), M.cerceve);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    ofis.add(m);
  };
  const camPanel = (x0, z0, x1, z1, y0, y1) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(L, y1 - y0), M.cam);
    p.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    p.rotation.y = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 0 : PI / 2;
    p.renderOrder = 2;
    ofis.add(p);
  };
  // wall from a to b (axis aligned), with optional door gap [g0,g1] along its length
  const bolme = (x0, z0, x1, z1, { kapi = null, h = H, aralik = 1.5, sutunlar = true } = {}) => {
    const xEks = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const a0 = xEks ? x0 : z0, a1 = xEks ? x1 : z1;
    const nokta = (a) => (xEks ? [a, z0] : [x0, a]);
    const parcalar = kapi ? [[a0, kapi[0]], [kapi[1], a1]] : [[a0, a1]];
    for (const [p0, p1] of parcalar) {
      if (Math.abs(p1 - p0) < 0.05) continue;
      const [ax, az] = nokta(p0), [bx, bz] = nokta(p1);
      camPanel(ax, az, bx, bz, 0.06, h - 0.04);
      cubuk(ax, h, az, bx, h, bz, 0.07); // top rail
      cubuk(ax, 0.03, az, bx, 0.03, bz, 0.07); // bottom rail
      if (sutunlar) {
        const n = Math.max(1, Math.round(Math.abs(p1 - p0) / aralik));
        for (let i = 0; i <= n; i++) {
          const a = p0 + ((p1 - p0) * i) / n;
          const [cx, cz] = nokta(a);
          cubuk(cx, 0, cz, cx, h, cz, 0.06);
        }
      }
    }
    if (kapi) {
      const [ax, az] = nokta(kapi[0]), [bx, bz] = nokta(kapi[1]);
      cubuk(ax, h - 0.3, az, bx, h - 0.3, bz, 0.06); // door header
    }
  };
  // corridor sides (doors near the front of each room)
  const kapiZ = { arka: [-13.4, -12.4], orta: [-7.4, -6.4], on: [-1.4, -0.4] };
  for (const sx of [-1, 1]) {
    const x = sx * XK;
    bolme(x, ZP + 0.3, x, Z1, { kapi: kapiZ.arka });
    bolme(x, Z1, x, Z2, { kapi: kapiZ.orta });
    bolme(x, Z2, x, Z3, { kapi: kapiZ.on });
    // between rows
    bolme(sx * XK, Z1, sx * XD, Z1, { aralik: 1.6 });
    bolme(sx * XK, Z2, sx * XD, Z2, { aralik: 1.6 });
    // front facade
    bolme(sx * XD, Z3, sx * 0.95, Z3, { aralik: 1.6, h: H });
  }
  // front double door
  const kapiKanatlari = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.95, 0, Z3);
    const kanat = new THREE.Group();
    const camK = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.2), M.cam);
    camK.position.set(-sx * 0.475, 1.15, 0);
    kanat.add(camK);
    const ck = (w, h, x, y) => { const m = kutu(w, h, 0.05, M.cerceve); m.position.set(x, y, 0); kanat.add(m); };
    ck(0.95, 0.07, -sx * 0.475, 2.25); ck(0.95, 0.07, -sx * 0.475, 0.05);
    ck(0.06, 2.3, -sx * 0.03, 1.15); ck(0.06, 2.3, -sx * 0.92, 1.15);
    const tut = kutu(0.03, 0.5, 0.06, metal(0xc9a46a, 0.3)); tut.position.set(-sx * 0.85, 1.1, 0.05); kanat.add(tut);
    piv.add(kanat);
    ofis.add(piv);
    kapiKanatlari.push({ piv, sx, aci: 0 });
  }
  cubuk(-0.95, H, Z3, 0.95, H, Z3, 0.08);

  // ---------- window wall ----------
  const pencereMalz = cam({ renk: 0x1a2224, opaklik: 0.02, fresnel: 0.35 });
  const pen = new THREE.Mesh(new THREE.PlaneGeometry(XD * 2, HP), pencereMalz);
  pen.position.set(0, HP / 2, ZP);
  pen.renderOrder = 1;
  ofis.add(pen);
  // stencil mask for the skyline backdrop (see isik.js)
  const maske = new THREE.Mesh(
    new THREE.PlaneGeometry(XD * 2, HP),
    new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1,
      stencilZPass: THREE.ReplaceStencilOp, side: THREE.DoubleSide,
    }),
  );
  maske.position.copy(pen.position);
  maske.renderOrder = -2;
  ofis.add(maske);
  for (let i = 0; i <= 6; i++) {
    const x = -XD + (i * XD * 2) / 6;
    cubuk(x, 0, ZP, x, HP, ZP, 0.12);
  }
  cubuk(-XD, HP, ZP, XD, HP, ZP, 0.16);
  cubuk(-XD, 0.04, ZP, XD, 0.04, ZP, 0.1);
  cubuk(-XD, 0.75, ZP + 0.02, XD, 0.75, ZP + 0.02, 0.04); // thin transom

  // ---------- small helpers for furniture ----------
  const ekle = (o) => (ofis.add(o), o);
  const bitki = async (tur, x, z, s = 1, ry = r() * PI * 2, y = 0) => ekle(koy(await model(tur), x, y, z, ry, s));

  // wall sconce (emissive, bloom does the rest)
  const aplik = (x, y, z, yon) => {
    const g = new THREE.Group();
    const govde = kutu(0.1, 0.26, 0.08, M.cerceve);
    g.add(govde);
    const isik = kutu(0.07, 0.2, 0.05, M.sicak);
    isik.castShadow = false;
    isik.position.z = 0.04;
    g.add(isik);
    g.position.set(x, y, z);
    g.rotation.y = yon;
    ofis.add(g);
  };
  for (const z of [-15.8, -9.8, -3.8]) {
    aplik(-XK + 0.06, 1.85, z, PI / 2);
    aplik(XK - 0.06, 1.85, z, -PI / 2);
  }
  for (const z of [-15, -9, -3]) for (const sx of [-1, 1]) aplik(sx * (XD - 0.03), 2.25, z, -sx * PI / 2);

  // monitor + keyboard + mug, returns screen material for on/off
  const ekranlar = [];
  const monitor = (parent, x, z, ry, i) => {
    const g = new THREE.Group();
    const govde = kutu(0.62, 0.38, 0.035, M.siyah, 0.012);
    govde.position.y = 0.42;
    g.add(govde);
    const ekranM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ekranDokusu(i), emissiveIntensity: 0.9, roughness: 0.25 });
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.34), ekranM);
    ekran.position.set(0, 0.42, 0.0185);
    g.add(ekran);
    const ayak = kutu(0.05, 0.26, 0.03, metal(0x2a2a2c, 0.3));
    ayak.position.set(0, 0.17, -0.03);
    g.add(ayak);
    const taban = kutu(0.2, 0.012, 0.15, metal(0x2a2a2c, 0.3));
    taban.position.set(0, 0.006, -0.02);
    g.add(taban);
    koy(g, x, 0, z, ry);
    parent.add(g);
    ekranlar.push(ekranM);
    ekranM.userData.grup = g;
    return ekranM;
  };
  const kupa = (parent, x, y, z, renk = 0xd0652a) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 16), new THREE.MeshStandardMaterial({ color: renk, roughness: 0.35 }));
    m.position.set(x, y + 0.05, z);
    m.castShadow = true;
    parent.add(m);
    const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 12), m.material);
    kulp.position.set(x + 0.045, y + 0.05, z);
    parent.add(kulp);
  };

  // desk: local frame faces +z (worker sits at -z side facing +z)
  const masaTuru = { ahsap: M.ahsapMasa, govde: M.ahsapKoyu };
  const masa = (w = 1.8, d = 0.85, yonetici = false) => {
    const g = new THREE.Group();
    const ust = kutu(w, 0.05, d, masaTuru.ahsap, 0.012);
    ust.position.y = 0.745;
    g.add(ust);
    const yanK = yonetici ? 0.06 : 0.04;
    for (const sx of [-1, 1]) {
      const yan = kutu(yanK, 0.72, d - 0.04, masaTuru.govde);
      yan.position.set(sx * (w / 2 - yanK / 2 - 0.02), 0.36, 0);
      g.add(yan);
    }
    const on = kutu(w - 0.1, yonetici ? 0.6 : 0.35, 0.03, masaTuru.govde);
    on.position.set(0, yonetici ? 0.4 : 0.52, d / 2 - 0.06);
    g.add(on);
    // drawer pedestal
    const ped = kutu(0.42, 0.66, d - 0.1, masaTuru.govde, 0.01);
    ped.position.set(w / 2 - 0.3, 0.36, 0);
    g.add(ped);
    for (let i = 0; i < 3; i++) {
      const kol = kutu(0.12, 0.015, 0.015, metal(0xb08a58, 0.3));
      kol.position.set(w / 2 - 0.3, 0.6 - i * 0.2, -d / 2 + 0.035);
      g.add(kol);
    }
    return g;
  };
  const sandalyeModel = await model('modern_arm_chair_01');

  // ---------- desks / seats ----------
  const masalar = [];
  const isMasasi = async ({ oda, x, z, yon, i, lamba = false, yonetici = false, laptop = false }) => {
    // yon: yaw that makes local +z (worker's forward) point to world
    const g = new THREE.Group();
    koy(g, x, 0, z, yon);
    ofis.add(g);
    const m = masa(yonetici ? 2.1 : 1.7, yonetici ? 1.0 : 0.85, yonetici);
    m.position.z = 0;
    g.add(m);
    let ekranM = null;
    if (laptop) {
      const lp = await model('classic_laptop');
      koy(lp, -0.1, 0.77, -0.05, PI, 0.95);
      g.add(lp);
      ekranM = null;
    } else {
      ekranM = monitor(g, -0.05, 0.12, PI, i);
      ekranM.userData.grup.position.y = 0.77;
      ekranM.userData.sahne = true;
      const kl = kutu(0.44, 0.02, 0.14, new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.6 }), 0.005);
      kl.position.set(-0.05, 0.78, -0.2);
      g.add(kl);
      const fare = kutu(0.06, 0.02, 0.1, M.siyah, 0.008);
      fare.position.set(0.28, 0.78, -0.2);
      g.add(fare);
      // phone on stand
      const tel = kutu(0.075, 0.15, 0.01, M.siyah, 0.006);
      tel.position.set(0.42, 0.86, 0.02);
      tel.rotation.x = -0.25;
      tel.rotation.y = PI;
      g.add(tel);
    }
    kupa(g, -0.52, 0.77, -0.15);
    if (r() < 0.6) {
      const k = await model('stationery_supplies');
      koy(k, 0.55, 0.77, 0.12, PI + 0.3);
      g.add(k);
    }
    if (yonetici) {
      const kitap = await model('book_encyclopedia_set_01');
      koy(kitap, -0.95, 0.77, 0.25, PI / 2 + 0.1, 0.85);
      g.add(kitap);
      const not = await model('office_notepads');
      koy(not, 0.35, 0.77, -0.05, 0.2, 0.55);
      g.add(not);
    }
    if (lamba) {
      const l = await model('desk_lamp_arm_01');
      koy(l, 0.65, 0.77, 0.2, PI + 0.6, 0.85);
      g.add(l);
      const p = new THREE.PointLight(0xffa64d, 6, 3.6, 2);
      p.position.set(0.45, 1.3, -0.05);
      g.add(p);
      isiklar.masa.push(p);
    }
    // chair behind the worker
    const s = sandalyeModel.clone(true);
    koy(s, 0, 0, -0.84, 0, 0.86);
    g.add(s);
    // seat anchor (hips over the seat, character root on the floor)
    const ileri = new THREE.Vector3(Math.sin(yon), 0, Math.cos(yon));
    const capa = new THREE.Vector3(x, 0, z).addScaledVector(ileri, -0.96);
    masalar.push({ oda, capa, yon, ekran: ekranM, sandalye: s, ayakta: capa.clone().addScaledVector(ileri, 0.45) });
    return g;
  };

  // Şef odası
  await isMasasi({ oda: 'sef', x: -6.2, z: -14.3, yon: 0, i: 0, lamba: true, yonetici: true, laptop: true });
  // iOS: three desks, workers face the corridor (+x)
  for (const [i, x] of [-3.0, -5.8, -8.6].entries()) await isMasasi({ oda: 'ios', x, z: -9.4, yon: PI / 2, i: i + 1, lamba: i < 2 });
  // Sunucu: three desks in front of the racks
  for (const [i, x] of [-3.0, -5.8, -8.6].entries()) await isMasasi({ oda: 'sunucu', x, z: -2.5, yon: PI / 2, i: i + 2, lamba: i === 0 });
  // Firebase / İçerik: four desks facing the corridor (-x)
  for (const [i, x] of [2.55, 5.05, 7.55].entries()) await isMasasi({ oda: 'firebase', x, z: -2.7, yon: -PI / 2, i: i + 3, lamba: i !== 1 });
  // İçerik / inceleme (back right, by the window)
  for (const [i, x] of [2.55, 5.05, 7.55].entries()) await isMasasi({ oda: 'icerik', x, z: -15.2, yon: -PI / 2, i: i + 6, lamba: i !== 1 });

  // ---------- Şef odası dressing ----------
  ekle(koy(await model('wooden_bookshelf_worn'), -10.55, 0, -15.2, PI / 2));
  ekle(koy(await model('wooden_bookshelf_worn'), -10.55, 0, -13.7, PI / 2));
  for (const [z, y] of [[-15.2, 0.47], [-15.2, 1.32], [-13.7, 0.9], [-13.7, 1.73]]) {
    ekle(koy(await model('book_encyclopedia_set_01'), -10.5, y, z + 0.28, PI / 2 + PI, 0.95));
  }
  const tahta = new THREE.Group();
  const tahtaYuz = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), new THREE.MeshStandardMaterial({ map: tahtaDokusu(), roughness: 0.4 }));
  tahtaYuz.position.set(0, 1.45, 0.02);
  tahta.add(tahtaYuz);
  const tc = kutu(1.56, 1.01, 0.03, M.cerceve);
  tc.position.y = 1.45;
  tahta.add(tc);
  for (const sx of [-1, 1]) {
    const ayak = kutu(0.04, 1.95, 0.04, M.cerceve);
    ayak.position.set(sx * 0.72, 0.97, -0.05);
    tahta.add(ayak);
    const tek = kutu(0.04, 0.04, 0.6, M.cerceve);
    tek.position.set(sx * 0.72, 0.03, -0.05);
    tahta.add(tek);
  }
  ekle(koy(tahta, -3.0, 0, -15.9, -0.35));
  ekle(koy(await model('drawer_cabinet'), -9.0, 0, -17.45, 0, 0.8));
  ekle(koy(await model('ceramic_vase_01'), -9.0, 1.5, -17.45, 0));
  await bitki('potted_plant_01', -10.4, -17.3, 1.1);
  await bitki('potted_plant_01', -2.1, -17.3, 1.0);
  await bitki('potted_plant_02', -2.1, -12.6, 0.9);
  ekle(koy(await model('wall_clock'), -10.84, 2.5, -14.45, PI / 2, 1.2));

  // ---------- iOS dressing ----------
  await bitki('potted_plant_01', -10.4, -11.4, 1.0);
  await bitki('potted_plant_02', -10.4, -6.6, 0.85);
  await bitki('potted_plant_02', -2.0, -11.5, 0.8);


  // ---------- Sunucu: racks ----------
  const ledM = rafLedMalzemesi();
  const rafGovde = metal(0x0c0d10, 0.45);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const govde = kutu(0.6, 2.05, 1.0, rafGovde, 0.01);
    govde.position.y = 1.025;
    g.add(govde);
    const on = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 1.9), ledM);
    on.position.set(0, 1.03, 0.505);
    g.add(on);
    const kapak = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.98), cam({ renk: 0x111518, opaklik: 0.18, fresnel: 0.5 }));
    kapak.position.set(0, 1.03, 0.52);
    g.add(kapak);
    koy(g, -10.25 + i * 0.64, 0, -5.0);
    ofis.add(g);
  }
  // floor vents in front of racks
  const izgara = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.6, roughness: 0.5 }));
  izgara.rotation.x = -PI / 2;
  izgara.position.set(-8.65, 0.006, -4.0);
  ofis.add(izgara);
  ekle(koy(await model('steel_frame_shelves_01'), -10.6, 0, -1.4, PI / 2, 0.1));
  const sandik = kutu(0.7, 0.45, 0.45, new THREE.MeshStandardMaterial({ color: 0xc8621f, roughness: 0.5, metalness: 0.2 }), 0.02);
  sandik.position.set(-4.6, 0.225, -4.9);
  ofis.add(sandik);
  await bitki('potted_plant_01', -2.0, -5.5, 0.95);
  await bitki('potted_plant_02', -2.0, -0.5, 0.8);
  const sunucuIsik = new THREE.PointLight(0x5fe3a0, 3, 4, 2);
  sunucuIsik.position.set(-8.6, 1.4, -3.6);
  ofis.add(sunucuIsik);

  // ---------- Firebase dressing ----------
  ekle(koy(await model('drawer_cabinet'), 10.55, 0, -4.6, -PI / 2, 0.8));
  await bitki('potted_plant_04', 10.55, -4.6, 1.4, 0, 1.5);
  await bitki('potted_plant_01', 10.4, -0.6, 1.0);
  await bitki('potted_plant_02', 2.0, -5.5, 0.85);

  // ---------- Mola odası ----------
  const molaYerleri = [];
  const deri = new THREE.MeshStandardMaterial({ color: 0x9a4a22, roughness: 0.48, metalness: 0.0 });
  const kanepe = await model('sofa_02');
  kanepe.traverse((o) => { if (o.isMesh) o.material = deri; });
  ekle(koy(kanepe, 6.2, 0, -11.35, 0, 1.3));
  const yastik = await model('throw_pillows_01');
  // split the pillow pair to the two ends of the sofa so seated people don't clip them
  for (const [ad, x, ry] of [['throw_pillows_01_pillow01', 5.15, 0.5], ['throw_pillows_01_pillow02', 7.25, -0.5]]) {
    const p = yastik.getObjectByName(ad);
    if (!p) continue;
    const g = new THREE.Group();
    p.position.set(0, 0, 0);
    g.add(p);
    ekle(koy(g, x, 0.45, -11.45, ry, 1.1));
  }
  ekle(koy(await model('modern_coffee_table_01'), 6.2, 0, -9.65, PI / 2, 1.2));
  await bitki('potted_plant_04', 6.2, -9.65, 1.6, 0.5, 0.47);
  ekle(koy(await model('mid_century_lounge_chair'), 3.0, 0, -10.6, 0.9));
  ekle(koy(await model('CoffeeCart_01'), 10.35, 0, -9.1, -PI / 2, 1.0));
  ekle(koy(await model('side_table_01'), 2.4, 0, -11.4, 0));
  ekle(koy(await model('television_02'), 2.4, 0.55, -11.4, 0.7));
  ekle(koy(await model('wall_clock'), 10.84, 2.35, -9.0, -PI / 2, 1.3));
  await bitki('potted_plant_01', 10.4, -11.4, 1.0);
  await bitki('potted_plant_01', 4.0, -11.5, 0.9);
  await bitki('potted_plant_02', 2.0, -6.6, 0.8);
  // water cooler
  const sebil = new THREE.Group();
  const sg = kutu(0.36, 1.0, 0.36, new THREE.MeshStandardMaterial({ color: 0xe8e6e2, roughness: 0.4 }), 0.03);
  sg.position.y = 0.5;
  sebil.add(sg);
  const sise = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 20), new THREE.MeshPhysicalMaterial({ color: 0x6fb6e6, roughness: 0.1, transparent: true, opacity: 0.55 }));
  sise.position.y = 1.25;
  sebil.add(sise);
  ekle(koy(sebil, 10.5, 0, -6.6));
  const molaLamba = await model('modern_ceiling_lamp_01');
  ekle(koy(molaLamba, 6.2, 2.1, -9.7, 0, 1.0));
  const ml = new THREE.PointLight(0xffa860, 9, 6, 2);
  ml.position.set(6.2, 2.2, -9.7);
  ofis.add(ml);
  isiklar.masa.push(ml);
  // seats on the sofa (facing +z) + lounge chair; standing spots near coffee
  for (const dx of [-0.55, 0.05, 0.62]) {
    const capa = new THREE.Vector3(6.2 + dx, 0, -11.05);
    molaYerleri.push({ tip: 'otur', klip: 'kahve-oturarak', capa, yon: 0, ayakta: capa.clone().add(new THREE.Vector3(0, 0, 0.45)), yukseklik: 0.0 });
  }
  {
    const yon = 0.9;
    const capa = new THREE.Vector3(3.0, 0, -10.6).add(new THREE.Vector3(Math.sin(yon), 0, Math.cos(yon)).multiplyScalar(-0.05));
    molaYerleri.push({ tip: 'otur', klip: 'oturuyor', capa, yon, ayakta: capa.clone().add(new THREE.Vector3(Math.sin(yon), 0, Math.cos(yon)).multiplyScalar(0.45)), yukseklik: -0.05 });
  }
  molaYerleri.push({ tip: 'ayakta', klip: 'kahve', capa: new THREE.Vector3(9.0, 0, -8.1), yon: -0.7 });
  molaYerleri.push({ tip: 'ayakta', klip: 'kahve', capa: new THREE.Vector3(8.7, 0, -10.4), yon: -1.2 });
  molaYerleri.push({ tip: 'ayakta', klip: 'bekliyor', capa: new THREE.Vector3(9.7, 0, -6.9), yon: -2.4 });
  molaYerleri.push({ tip: 'ayakta', klip: 'kahve', capa: new THREE.Vector3(4.2, 0, -7.4), yon: 0.5 });

  // ---------- İçerik odası dressing ----------
  ekle(koy(await model('wooden_bookshelf_worn'), 10.55, 0, -16.4, -PI / 2));
  ekle(koy(await model('wooden_bookshelf_worn'), 10.55, 0, -14.9, -PI / 2));
  for (const [z, y] of [[-16.4, 0.47], [-16.4, 1.32], [-14.9, 0.9], [-14.9, 1.73]]) {
    ekle(koy(await model('book_encyclopedia_set_01'), 10.5, y, z - 0.28, -PI / 2, 0.95));
  }
  await bitki('potted_plant_01', 10.4, -12.6, 0.95);
  await bitki('potted_plant_02', 2.0, -12.6, 0.8);
  await bitki('potted_plant_01', 9.2, -17.4, 1.05);
  ekle(koy(await model('ceramic_vase_01'), 10.55, 2.06, -16.4, 0));

  // ---------- the street: KYK dorm, coffee shop, waffle café (outside the office) ----------
  const yataklar = [];
  const kafeYerleri = { kahve: [], waffle: [] };
  const battaniye = kumas(0xc8571f, [2, 3], 0.95);
  const carsaf = new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: 0.9 });
  const sokakDuvar = (x, z0, z1, h, mat) => {
    const d = kutu(0.16, h, z1 - z0, mat);
    d.position.set(x, h / 2, (z0 + z1) / 2);
    ofis.add(d);
  };
  const boya = (renk) => zeminMalzemesi('grey_plaster', [2, 1], renk);
  // venue walls (solid between venues, glass towards the street and the camera)
  sokakDuvar(-XD - 0.08, ZS, ZF, 2.4, boya(0xbfb3a2));
  sokakDuvar(XD + 0.08, ZS, ZF, 2.4, boya(0xead2cf));
  sokakDuvar(-XM, ZS, ZF, 2.4, boya(0x2f5a48));
  sokakDuvar(XM, ZS, ZF, 2.4, boya(0xe9c6c8));
  const mekanKapi = { kyk: -7.6, kahve: 0, waffle: 7.6 };
  bolme(-XD, ZS, -XM, ZS, { kapi: [mekanKapi.kyk - 0.55, mekanKapi.kyk + 0.55], h: 2.4 });
  bolme(-XM, ZS, XM, ZS, { kapi: [-0.6, 0.6], h: 2.4 });
  bolme(XM, ZS, XD, ZS, { kapi: [mekanKapi.waffle - 0.55, mekanKapi.waffle + 0.55], h: 2.4 });
  for (const [x0, x1] of [[-XD, -XM], [-XM, XM], [XM, XD]]) bolme(x0, ZF, x1, ZF, { h: 1.0, aralik: 2.2 });

  // street lamps + string lights over the sidewalk
  for (const x of [-9.5, -2.2, 2.2, 9.5]) {
    const direk = kutu(0.07, 2.9, 0.07, M.cerceve);
    direk.position.set(x, 1.45, ZS - 0.25);
    ofis.add(direk);
    const fener = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), isikli(0xffc27a, 4));
    fener.position.set(x, 2.95, ZS - 0.25);
    ofis.add(fener);
  }
  const ampulM = isikli(0xffd29a, 5);
  const ampulG = new THREE.SphereGeometry(0.035, 8, 6);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const x = -9.5 + t * 19;
    const sarkma = Math.abs(Math.sin(t * Math.PI * 3)) * 0.35;
    const m = new THREE.Mesh(ampulG, ampulM);
    m.position.set(x, 2.85 - sarkma, ZS - 0.25);
    ofis.add(m);
  }
  for (const x of [-5.2, 5.2]) await bitki('potted_plant_01', x, 0.55, 0.9);

  // seat helper: chair + table seat facing yaw, returns a spot
  const sandalyeKoy = (capa, yon) => {
    const f = new THREE.Vector3(Math.sin(yon), 0, Math.cos(yon));
    ofis.add(koy(sandalyeModel.clone(true), capa.x + f.x * 0.12, 0, capa.z + f.z * 0.12, yon, 0.8));
    return { tip: 'otur', klip: 'kahve-oturarak', capa, yon, ayakta: capa.clone().addScaledVector(f, 0.45) };
  };
  const yuvarlakMasa = (x, z, ustM, ayakM) => {
    const g = new THREE.Group();
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32), ustM);
    ust.position.y = 0.74;
    ust.castShadow = ust.receiveShadow = true;
    g.add(ust);
    const ayak = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 10), ayakM);
    ayak.position.y = 0.36;
    ayak.castShadow = true;
    g.add(ayak);
    const taban = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 20), ayakM);
    taban.position.y = 0.015;
    g.add(taban);
    ofis.add(koy(g, x, 0, z));
    return g;
  };
  const masaCifti = (x, z, liste, ustM, ayakM, ekstra) => {
    const g = yuvarlakMasa(x, z, ustM, ayakM);
    if (ekstra) ekstra(g);
    liste.push(sandalyeKoy(new THREE.Vector3(x - 0.95, 0, z), PI / 2));
    liste.push(sandalyeKoy(new THREE.Vector3(x + 0.95, 0, z), -PI / 2));
  };
  const tezgah = (x, z, w, d, govdeM, ustM) => {
    const g = new THREE.Group();
    const govde = kutu(w, 1.0, d, govdeM, 0.02);
    govde.position.y = 0.5;
    g.add(govde);
    const ust = kutu(w + 0.06, 0.05, d + 0.06, ustM, 0.01);
    ust.position.y = 1.02;
    g.add(ust);
    ofis.add(koy(g, x, 0, z));
    return g;
  };

  // --- coffee shop (green, warm wood, chalk menu without words) ---
  const yesil = new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.55 });
  const koyuAhsap = M.ahsapKoyu;
  tezgah(2.9, 5.0, 0.8, 4.4, yesil, koyuAhsap);
  ekle(koy(await model('CoffeeCart_01'), 3.15, 1.03, 5.0, -PI / 2, 0.55));
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), new THREE.MeshStandardMaterial({ map: tebesir('#1d3a2e'), roughness: 0.9 }));
  menu.position.set(XM - 0.1, 1.85, 5.0);
  menu.rotation.y = -PI / 2;
  ofis.add(menu);
  for (const [x, z] of [[-2.0, 3.9], [-2.0, 6.5], [0.7, 6.6]]) masaCifti(x, z, kafeYerleri.kahve, koyuAhsap, M.cerceve, (g) => kupa(g, 0.1, 0.76, 0.05, 0xf3efe6));
  kafeYerleri.kahve.push({ tip: 'ayakta', klip: 'kahve', capa: new THREE.Vector3(1.85, 0, 3.4), yon: PI / 2 + 0.3 });
  kafeYerleri.kahve.push({ tip: 'ayakta', klip: 'kahve', capa: new THREE.Vector3(1.7, 0, 4.6), yon: PI / 2 - 0.2 });
  await bitki('potted_plant_01', -3.3, 7.4, 0.95);
  await bitki('potted_plant_02', -3.3, 2.6, 0.75);
  const kp = new THREE.PointLight(0xffb36a, 9, 6, 2);
  kp.position.set(0, 2.4, 5.0);
  ofis.add(kp);
  isiklar.masa.push(kp);

  // --- waffle café (pastel, white-washed wood, flowers) ---
  const pembe = new THREE.MeshStandardMaterial({ color: 0xe8b4b8, roughness: 0.6 });
  const mint = new THREE.MeshStandardMaterial({ color: 0xa8d5c2, roughness: 0.6 });
  const beyaz = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.5 });
  tezgah(10.45, 5.0, 0.8, 4.4, mint, beyaz);
  const waffleM = new THREE.MeshStandardMaterial({ map: waffleDokusu(), roughness: 0.7 });
  for (let i = 0; i < 5; i++) {
    const w = kutu(0.24, 0.025, 0.24, waffleM, 0.01);
    w.position.set(10.45, 1.07, 3.3 + i * 0.42);
    w.rotation.y = 0.3 * i;
    ofis.add(w);
  }
  for (const [x, z] of [[5.6, 3.9], [5.6, 6.5], [8.4, 6.6]]) {
    masaCifti(x, z, kafeYerleri.waffle, beyaz, pembe, (g) => {
      const w = kutu(0.24, 0.025, 0.24, waffleM, 0.01);
      w.position.set(-0.1, 0.775, 0);
      g.add(w);
      kupa(g, 0.15, 0.76, 0.12, 0xe8b4b8);
    });
  }
  kafeYerleri.waffle.push({ tip: 'ayakta', klip: 'kahve', capa: new THREE.Vector3(9.55, 0, 3.4), yon: PI / 2 + 0.3 });
  kafeYerleri.waffle.push({ tip: 'ayakta', klip: 'bekliyor', capa: new THREE.Vector3(9.4, 0, 4.7), yon: PI / 2 - 0.2 });
  for (const [x, z] of [[5.6, 3.9], [5.6, 6.5], [8.4, 6.6]]) ekle(koy(await model('ceramic_vase_01'), x + 0.2, 0.76, z - 0.15, 0, 0.6));
  await bitki('potted_plant_02', 4.5, 7.5, 0.8);
  await bitki('potted_plant_02', 10.6, 7.5, 0.8);
  const wp = new THREE.PointLight(0xffc9a0, 8, 6, 2);
  wp.position.set(7.6, 2.4, 5.0);
  ofis.add(wp);
  isiklar.masa.push(wp);

  // --- KYK dorm: a row of beds, heads to the far wall ---
  const yatakX = [-10.2, -8.9, -7.6, -6.3, -5.0];
  const dondur = (dx, dz, b) => new THREE.Vector3(dx * Math.cos(b) + dz * Math.sin(b), 0, -dx * Math.sin(b) + dz * Math.cos(b));
  for (const [i, x] of yatakX.entries()) {
    const b = PI, z = 6.75;
    const g = new THREE.Group();
    const cerceve = kutu(1.0, 0.3, 2.05, M.ahsapKoyu, 0.02);
    cerceve.position.y = 0.2;
    g.add(cerceve);
    const basucu = kutu(1.04, 0.9, 0.08, M.ahsapKoyu, 0.02);
    basucu.position.set(0, 0.45, -1.02);
    g.add(basucu);
    const yatak = kutu(0.92, 0.18, 1.95, carsaf, 0.06);
    yatak.position.y = 0.44;
    g.add(yatak);
    const bat = kutu(0.98, 0.07, 1.25, battaniye, 0.03);
    bat.position.set(0, 0.55, 0.32);
    g.add(bat);
    // when someone sleeps: a puffier blanket pulled up to the shoulders
    const ortu = kutu(1.0, 0.24, 1.42, battaniye, 0.1);
    ortu.position.set(0, 0.6, 0.27);
    ortu.visible = false;
    g.add(ortu);
    const yast = kutu(0.62, 0.12, 0.34, carsaf, 0.05);
    yast.position.set(0, 0.59, -0.75);
    g.add(yast);
    koy(g, x, 0, z, b);
    ofis.add(g);
    const merkez = new THREE.Vector3(x, 0, z);
    yataklar.push({
      capa: merkez.clone().add(dondur(0.08, -0.25, b)).setY(0.5),
      yon: b - PI / 2, // the sleep clip lies on its side; this puts the head on the pillow
      ayakta: merkez.clone().add(dondur(0, 1.5, b)),
      i,
      ortu: (v) => { ortu.visible = v; bat.visible = !v; },
    });
  }
  for (const x of [-9.55, -6.95]) {
    const lg = new THREE.Group();
    const sapka = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.13, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d8, emissive: 0xffb060, emissiveIntensity: 1.6, side: THREE.DoubleSide }));
    lg.add(sapka);
    ofis.add(koy(lg, x, 1.25, 7.85));
  }
  const yp = new THREE.PointLight(0xffa04a, 5, 5, 2);
  yp.position.set(-7.6, 1.6, 6.8);
  ofis.add(yp);
  isiklar.masa.push(yp);
  ekle(koy(await model('drawer_cabinet'), -4.6, 0, 3.0, -PI / 2, 0.7));
  await bitki('potted_plant_02', -10.5, 2.6, 0.8);
  haliKoy(hali({ zemin: '#c9b8a4', kenar: '#7f6a55' }), 5.8, 1.4, -7.6, 4.6);

  // ---------- corridor plants (both sides, like a promenade) ----------
  for (const z of [-15.0, -8.6, -2.6]) {
    await bitki('potted_plant_02', -1.0, z, 0.75);
    await bitki('potted_plant_02', 1.0, z - 1.1, 0.75);
  }
  await bitki('potted_plant_01', -1.2, 1.4, 0.9);
  await bitki('potted_plant_01', 1.2, 1.4, 0.9);
  await bitki('potted_plant_01', -0.9, -17.4, 1.15);
  await bitki('potted_plant_01', 0.9, -17.4, 1.15);
  // hanging plants on the side walls (on small shelves)
  for (const [x, z] of [[-10.72, -16.5], [-10.72, -10.2], [10.72, -11.2], [-10.72, -3.6]]) {
    const raf = kutu(0.3, 0.035, 0.7, M.ahsapKoyu);
    raf.position.set(x, 2.55, z);
    ofis.add(raf);
    await bitki('potted_plant_02', x, z, 0.5, r() * 6, 2.57);
  }

  // ---------- walk graph ----------
  // corridor spine + one node inside each room door + room-local walkways
  const D = {}; // node id -> Vector3
  const K = []; // edges
  const dugum = (id, x, z) => (D[id] = new THREE.Vector3(x, 0, z), id);
  const kenar = (a, b) => K.push([a, b]);
  dugum('c0', 0, -16.6);
  dugum('c1', 0, -12.9);
  dugum('c2', 0, -6.9);
  dugum('c3', 0, -0.9);
  dugum('giris', 0, 1.0);
  kenar('c0', 'c1'); kenar('c1', 'c2'); kenar('c2', 'c3'); kenar('c3', 'giris');
  // sidewalk: venue doors and the street end where extra workers come and go
  dugum('k_kyk', mekanKapi.kyk, 1.0); dugum('kyk_y', mekanKapi.kyk, 3.4);
  dugum('kahve_y', 0, 3.0);
  dugum('k_waffle', mekanKapi.waffle, 1.0); dugum('waffle_y', mekanKapi.waffle, 3.0);
  dugum('dis', XD + 1.5, 1.0);
  kenar('giris', 'k_kyk'); kenar('k_kyk', 'kyk_y'); kenar('giris', 'kahve_y');
  kenar('giris', 'k_waffle'); kenar('k_waffle', 'waffle_y'); kenar('k_waffle', 'dis');
  const kapilar = { sef: [-1, 'c1', -12.9], icerik: [1, 'c1', -12.9], ios: [-1, 'c2', -6.9], mola: [1, 'c2', -6.9], sunucu: [-1, 'c3', -0.9], firebase: [1, 'c3', -0.9] };
  for (const [oda, [sx, c, z]] of Object.entries(kapilar)) {
    dugum('k_' + oda, sx * 2.1, z);
    kenar(c, 'k_' + oda);
  }
  // room walkways
  dugum('sef_y', -4.3, -15.0); kenar('k_sef', 'sef_y');
  dugum('ios_y', -3.6, -7.2); kenar('k_ios', 'ios_y');
  dugum('sunucu_y', -3.6, -0.9); kenar('k_sunucu', 'sunucu_y');
  dugum('fb_y', 3.6, -0.9); kenar('k_firebase', 'fb_y');
  dugum('mola_y', 4.4, -10.35); kenar('k_mola', 'mola_y');
  dugum('mola_k', 8.2, -7.4); kenar('k_mola', 'mola_k');
  dugum('icerik_y', 3.6, -12.9); kenar('k_icerik', 'icerik_y');

  // attach each spot: standing point + a path node per spot on the walkway
  const yerBagla = (yer, ad, oncekiler) => {
    yer.dugum = dugum(ad, yer.ayakta.x, yer.ayakta.z);
    let once = oncekiler[0];
    for (let i = 1; i < oncekiler.length; i++) once = oncekiler[i];
    kenar(once, ad);
  };
  masalar.forEach((m, i) => {
    const on = 'm' + i + '_on';
    if (m.oda === 'sef') {
      yerBagla(m, 'm' + i, ['sef_y']);
      return;
    }
    const z = { ios: -7.2, icerik: -12.9 }[m.oda] ?? -0.9;
    dugum(on, m.ayakta.x, z);
    const yolu = { ios: 'ios_y', sunucu: 'sunucu_y', icerik: 'icerik_y' }[m.oda] || 'fb_y';
    kenar(yolu, on);
    yerBagla(m, 'm' + i, [on]);
  });
  // chain walkway nodes in each desk room so people walk along the aisle, not through desks
  for (const [yolu, oda] of [['ios_y', 'ios'], ['sunucu_y', 'sunucu'], ['fb_y', 'firebase'], ['icerik_y', 'icerik']]) {
    const onlar = masalar.map((m, i) => ({ m, id: 'm' + i + '_on' })).filter((q) => q.m.oda === oda).sort((a, b) => Math.abs(D[a.id].x) - Math.abs(D[b.id].x));
    let once = yolu;
    for (const q of onlar) { kenar(once, q.id); once = q.id; }
  }
  molaYerleri.forEach((y, i) => {
    if (!y.ayakta) y.ayakta = y.capa.clone();
    // hook each spot to the closest break-room entry node
    const en = ['k_mola', 'mola_y', 'mola_k'].sort((p, q) => D[p].distanceTo(y.ayakta) - D[q].distanceTo(y.ayakta))[0];
    yerBagla(y, 'mola' + i, [en]);
  });
  yataklar.forEach((y, i) => yerBagla(y, 'y' + i, ['kyk_y']));
  for (const [mekan, giris] of [['kahve', 'kahve_y'], ['waffle', 'waffle_y']]) {
    kafeYerleri[mekan].forEach((y, i) => {
      if (!y.ayakta) y.ayakta = y.capa.clone();
      yerBagla(y, mekan + i, [giris]);
    });
  }
  // overflow standing spots in the corridor
  const koridorYerleri = [-14.5, -10.5, -4.5, -2.2].map((z, i) => {
    const y = { tip: 'ayakta', klip: 'bekliyor', capa: new THREE.Vector3(i % 2 ? 0.35 : -0.35, 0, z), yon: i % 2 ? -PI / 2 : PI / 2 };
    y.ayakta = y.capa.clone();
    y.dugum = dugum('kor' + i, y.capa.x, z);
    kenar(z < -12.9 ? 'c0' : z < -6.9 ? 'c1' : 'c2', y.dugum);
    kenar(z < -12.9 ? 'c1' : z < -6.9 ? 'c2' : 'c3', y.dugum);
    return y;
  });

  // ---------- per-frame updates ----------
  guncelleyiciler.push((dt, ajanlar) => {
    // front door opens when someone is near
    let yakin = false;
    for (const a of ajanlar) if (a.gorunur && Math.abs(a.kok.position.x) < 1.6 && Math.abs(a.kok.position.z - Z3) < 1.5) yakin = true;
    for (const k of kapiKanatlari) {
      k.aci += ((yakin ? 1.35 : 0) - k.aci) * Math.min(1, dt * 4);
      k.piv.rotation.y = -k.sx * k.aci;
    }
  });

  return {
    ofis,
    masalar,
    molaYerleri,
    yataklar,
    kafeYerleri,
    koridorYerleri,
    graf: { D, K },
    isiklar,
    ekranlar,
    guncelle: (dt, ajanlar) => {
      zaman.value += dt;
      for (const f of guncelleyiciler) f(dt, ajanlar);
    },
  };
}
