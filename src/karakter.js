// Characters: load skinned GLBs, retarget the shared Mixamo clips, and drive each worker with a small
// step queue (walk -> turn -> sit -> type ...). Worker state decides the goal:
//   calis -> own desk (otur -> yazmaya-basla -> yaziyor)
//   bos   -> break room (sofa: otur -> kahve-oturarak, standing: kahve / bekliyor)
//   uyku  -> dormitory bed (uyuyor)
//   'bitti' event while seated -> sevinc once, then whatever the state says
import * as THREE from 'three';
import { clone as iskeletKlonla } from 'three/addons/utils/SkeletonUtils.js';
import { gltf, animasyonlar, varMi } from './varliklar.js';

const PI = Math.PI;
const GECIS = 0.35;
const HIZ = 1.3; // m/s

// ---------- clip preparation (once, in animation-skeleton units) ----------
function klipHazirla(ad, { klip, hipsY }) {
  let k = klip.clone();
  if (ad === 'kahve-oturarak') {
    // the source clip walks 2.7 m and then sits; keep only the seated drinking part as a loop
    k = THREE.AnimationUtils.subclip(k, ad, 135, Math.floor(k.duration * 30) - 2, 30);
  }
  k.name = ad;
  // keep rotations for every bone, position only for the hips, drop scale
  k.tracks = k.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'Hips.position');
  const kalca = k.tracks.find((t) => t.name === 'Hips.position');
  let son = new THREE.Vector3();
  if (kalca) {
    const v = kalca.values, n = v.length / 3;
    const ref = ad === 'otur' ? n - 1 : 0;
    const ox = v[ref * 3], oz = v[ref * 3 + 2];
    for (let i = 0; i < n; i++) { v[i * 3] -= ox; v[i * 3 + 2] -= oz; }
    son = new THREE.Vector3(v[(n - 1) * 3], 0, v[(n - 1) * 3 + 2]);
    if (ad === 'yuruyor' || ad === 'bekliyor' || ad === 'kahve') {
      // in-place loops: kill residual drift
      for (let i = 0; i < n; i++) { v[i * 3] = 0; v[i * 3 + 2] = 0; }
    }
  }
  return { klip: k, hipsY, son };
}

// rotate a whole clip about Y so its first-frame hips heading matches a reference clip
function hipsYaw(klip) {
  const t = klip.tracks.find((x) => x.name === 'Hips.quaternion');
  if (!t) return 0;
  const q = new THREE.Quaternion().fromArray(t.values, 0);
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  return Math.atan2(f.x, f.z);
}
function yonHizala(hedef, referans) {
  const fark = hipsYaw(referans.klip) - hipsYaw(hedef.klip);
  if (Math.abs(fark) < 0.2) return;
  const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), fark);
  const q = new THREE.Quaternion();
  for (const t of hedef.klip.tracks) {
    if (t.name === 'Hips.quaternion') {
      for (let i = 0; i < t.values.length; i += 4) {
        q.fromArray(t.values, i).premultiply(r).toArray(t.values, i);
      }
    } else if (t.name === 'Hips.position') {
      const v = new THREE.Vector3();
      for (let i = 0; i < t.values.length; i += 3) {
        v.fromArray(t.values, i).applyAxisAngle(new THREE.Vector3(0, 1, 0), fark).toArray(t.values, i);
      }
    }
  }
}

function karakterKlibi(temel, oran) {
  const k = temel.klip.clone();
  const kalca = k.tracks.find((t) => t.name === 'Hips.position');
  if (kalca) {
    kalca.values = kalca.values.slice();
    for (let i = 0; i < kalca.values.length; i++) kalca.values[i] *= oran;
  }
  return k;
}

export class Kutuphane {
  async hazirla() {
    const ham = await animasyonlar();
    this.klipler = {};
    for (const [ad, v] of Object.entries(ham)) this.klipler[ad] = klipHazirla(ad, v);
    const ref = this.klipler.oturuyor;
    if (ref) for (const ad of ['kahve-oturarak', 'yaziyor', 'sevinc']) if (this.klipler[ad]) yonHizala(this.klipler[ad], ref);
  }

  async karakter(ad) {
    const g = await gltf(`karakter/${ad}.glb`);
    const sahne = iskeletKlonla(g.scene);
    sahne.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        const m = o.material;
        if (m) {
          m.envMapIntensity = 0.9;
          if (/eye/i.test(m.name) && !/lash|brow/i.test(m.name)) m.roughness = 0.15;
        }
      }
    });
    const hips = sahne.getObjectByName('Hips');
    const kutu = new THREE.Box3().setFromObject(sahne, true);
    return { sahne, hipsY: hips.position.y, boy: kutu.max.y - kutu.min.y, taban: kutu.min.y };
  }
}

// ---------- spot allocation ----------
export class Yerlesim {
  constructor(ofis) {
    this.masalar = ofis.masalar.map((m, i) => ({ ...m, tur: 'masa', i, sahip: null, dolu: null }));
    this.mola = ofis.molaYerleri.map((m, i) => ({ ...m, tur: 'mola', i, dolu: null }));
    this.yataklar = ofis.yataklar.map((m, i) => ({ ...m, tur: 'yatak', i, dolu: null, tip: 'yatak', klip: 'uyuyor' }));
    this.koridor = ofis.koridorYerleri.map((m, i) => ({ ...m, tur: 'koridor', i, dolu: null }));
    this.kafeler = {};
    for (const [k, l] of Object.entries(ofis.kafeYerleri || {})) this.kafeler[k] = l.map((m, i) => ({ ...m, tur: 'kafe', i, dolu: null }));
  }

  birak(yer, id) {
    if (yer && yer.dolu === id) yer.dolu = null;
  }

  masa(id, oda) {
    const bos = (m) => !m.dolu || m.dolu === id;
    let m = this.masalar.find((x) => x.sahip === id && bos(x));
    m ??= this.masalar.find((x) => !x.sahip && x.oda === oda && bos(x));
    m ??= this.masalar.find((x) => !x.sahip && bos(x));
    m ??= this.masalar.find((x) => bos(x));
    if (m) { m.dolu = id; m.sahip ??= id; }
    return m || this.koridurYer(id);
  }

  molaYeri(id, r) {
    const bos = this.mola.filter((x) => !x.dolu || x.dolu === id);
    const oturak = bos.filter((x) => x.tip === 'otur');
    const havuz = oturak.length && r() < 0.6 ? oturak : bos;
    const y = havuz[Math.floor(r() * havuz.length)];
    if (y) { y.dolu = id; return y; }
    return this.koridurYer(id);
  }

  yatak(id) {
    const y = this.yataklar.find((x) => x.dolu === id) || this.yataklar.find((x) => !x.dolu);
    if (y) { y.dolu = id; return y; }
    return this.molaYeri(id, Math.random);
  }

  kafe(id, mekan, r) {
    const liste = this.kafeler[mekan] || [];
    const eski = liste.find((x) => x.dolu === id);
    if (eski) return eski;
    const bos = liste.filter((x) => !x.dolu);
    const oturak = bos.filter((x) => x.tip === 'otur');
    const havuz = oturak.length && r() < 0.75 ? oturak : bos;
    const y = havuz[Math.floor(r() * havuz.length)];
    if (y) { y.dolu = id; return y; }
    return this.molaYeri(id, r);
  }

  koridurYer(id) {
    const y = this.koridor.find((x) => !x.dolu) || this.koridor[0];
    y.dolu = id;
    return y;
  }
}

// ---------- one worker ----------
const KUPA_MALZ = new THREE.MeshStandardMaterial({ color: 0xd0652a, roughness: 0.35 });
let zDoku = null;
function zSpritelari() {
  if (!zDoku) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.font = 'bold 52px ui-sans-serif, system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('z', 32, 34);
    zDoku = new THREE.CanvasTexture(c);
    zDoku.colorSpace = THREE.SRGBColorSpace;
  }
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zDoku, color: 0xfff1dc, transparent: true, depthWrite: false }));
    g.add(s);
  }
  g.visible = false;
  return g;
}
const yonVektor = (yaw) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const acıFark = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Ajan {
  constructor({ id, model, klipler, yol, yerlesim, temel, r, boyCarpan = 1 }) {
    this.id = id;
    this.yol = yol;
    this.yerlesim = yerlesim;
    this.r = r;
    this.kok = new THREE.Group();
    this.kok.name = 'ajan:' + id;
    const olcek = (1.76 * boyCarpan) / model.boy;
    model.sahne.scale.setScalar(olcek);
    model.sahne.position.y = -model.taban * olcek;
    this.kok.add(model.sahne);
    this.kafa = model.sahne.getObjectByName('Head') || model.sahne;
    this.mixer = new THREE.AnimationMixer(model.sahne);
    this.eylem = {};
    this.temel = temel;
    const oran = model.hipsY / (temel.yuruyor?.hipsY || 1);
    this.oran = oran * olcek;
    for (const [ad, t] of Object.entries(temel)) {
      const a = this.mixer.clipAction(karakterKlibi(t, oran));
      const tek = ['otur', 'kalk', 'yazmaya-basla', 'sevinc'].includes(ad);
      a.setLoop(tek ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      a.clampWhenFinished = tek;
      this.eylem[ad] = a;
    }
    // a mug in the right hand while drinking, and floating z's while asleep
    // the drinking clips use different hands: standing -> left, seated -> right
    model.sahne.updateMatrixWorld(true);
    this.kupalar = [];
    for (const [kemik, klip, sx] of [['LeftHand', 'kahve', -1], ['RightHand', 'kahve-oturarak', 1]]) {
      const el = model.sahne.getObjectByName(kemik);
      if (!el) continue;
      const s = 1 / el.getWorldScale(new THREE.Vector3()).x;
      const kupa = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.1, 14), KUPA_MALZ);
      kupa.scale.setScalar(s);
      kupa.position.set(sx * 0.02 * s, 0.09 * s, 0.05 * s);
      kupa.castShadow = true;
      kupa.visible = false;
      kupa.userData.klip = klip;
      el.add(kupa);
      this.kupalar.push(kupa);
    }
    this.zler = zSpritelari();
    this.kok.add(this.zler);
    this.mixer.addEventListener('finished', (e) => {
      if (this.adim && this.adim.eylem === e.action) this.adimBitti();
    });
    this.simdiki = null;
    this.kuyruk = [];
    this.adim = null;
    this.yer = null; // spot currently reserved
    this.faz = 'ayakta'; // ayakta | oturuyor | yatiyor | yuruyor
    this.hedefDurum = null;
    this.gorunur = true;
    this.veri = null;
  }

  oyna(ad, gecis = GECIS) {
    const a = this.eylem[ad] || this.eylem.bekliyor;
    if (!a) return null;
    if (this.simdiki === a) return a;
    a.reset();
    a.enabled = true;
    a.setEffectiveWeight(1);
    a.setEffectiveTimeScale(1);
    if (this.simdiki) a.crossFadeFrom(this.simdiki, gecis, false);
    a.play();
    if (a.loop === THREE.LoopRepeat && ad !== 'yuruyor') a.time = this.r() * a.getClip().duration;
    this.simdiki = a;
    return a;
  }

  // world displacement of the hips at the end of a clip (root-relative, scaled)
  sonOfset(ad) {
    const s = this.temel[ad]?.son || new THREE.Vector3();
    return s.clone().multiplyScalar(this.oran);
  }

  // ---------- planning ----------
  durumAyarla(veri, { ilk = false } = {}) {
    this.veri = veri;
    const durum = veri.durum === 'kafe' ? 'kafe:' + (veri.mekan || 'kahve') : veri.durum;
    if (durum === this.hedefDurumAnahtar && !ilk) return;
    this.hedefDurumAnahtar = durum;
    this.hedefDurum = veri.durum;
    if (this.adim && this.adim.tek) { this.bekleyen = true; return; } // finish a one-shot first
    this.planla(ilk);
  }

  hedefYerSec() {
    const eski = this.yer;
    let y;
    if (this.hedefDurum === 'calis') y = this.yerlesim.masa(this.id, this.veri?.odaKodu);
    else if (this.hedefDurum === 'uyku') y = this.yerlesim.yatak(this.id);
    else if (this.hedefDurum === 'kafe') y = this.yerlesim.kafe(this.id, this.veri?.mekan || 'kahve', this.r);
    else if (this.hedefDurum === 'cik') y = { tur: 'dis', tip: 'dis', dugum: 'dis', ayakta: this.yol.D.dis.clone(), capa: this.yol.D.dis.clone(), yon: 0 };
    else y = eski && eski.tur === 'mola' ? eski : this.yerlesim.molaYeri(this.id, this.r);
    if (eski && eski !== y) this.yerlesim.birak(eski, this.id);
    return y;
  }

  planla(ilk = false) {
    const yer = this.hedefYerSec();
    const ayni = yer === this.yer && this.faz !== 'yuruyor' && this.kuyruk.length === 0 && !this.adim;
    if (ayni && !ilk) return;
    const eskiYer = this.yer;
    this.yer = yer;
    this.kuyruk = [];
    this.adim = null;
    if (ilk) {
      this.yerdeBasla(yer);
      return;
    }
    // leave current pose
    if (this.faz === 'oturuyor') this.kuyruk.push({ tip: 'kalk' });
    if (this.faz === 'yatiyor') this.kuyruk.push({ tip: 'yataktanKalk', yer: eskiYer });
    this.kuyruk.push({ tip: 'yuru', hedef: yer });
    this.girisAdimlari(yer);
    this.sonraki();
  }

  girisAdimlari(yer) {
    if (yer.tur === 'dis') { this.kuyruk.push({ tip: 'gizle' }); return; }
    this.kuyruk.push({ tip: 'don', yaw: yer.yon });
    if (yer.tur === 'masa') {
      this.kuyruk.push({ tip: 'otur', yer }, { tip: 'tek', ad: 'yazmaya-basla' }, { tip: 'dongu', ad: 'yaziyor' });
    } else if (yer.tip === 'otur') {
      this.kuyruk.push({ tip: 'otur', yer }, { tip: 'dongu', ad: yer.klip });
    } else if (yer.tur === 'yatak') {
      this.kuyruk.push({ tip: 'yat', yer });
    } else {
      this.kuyruk.push({ tip: 'dongu', ad: yer.klip || 'bekliyor' });
    }
  }

  // teleport straight into the final pose (first frame / initial placement)
  yerdeBasla(yer) {
    this.gorunur = yer.tur !== 'dis';
    this.kok.visible = this.gorunur;
    if (yer.tur === 'masa' || yer.tip === 'otur') {
      this.kok.position.copy(yer.capa).setY((yer.yukseklik || 0));
      this.kok.rotation.y = yer.yon;
      this.faz = 'oturuyor';
      this.oyna(yer.tur === 'masa' ? 'yaziyor' : yer.klip, 0);
    } else if (yer.tur === 'yatak') {
      this.yatir(yer, 0);
    } else {
      this.kok.position.copy(yer.capa);
      this.kok.rotation.y = yer.yon;
      this.faz = 'ayakta';
      this.oyna(yer.klip || 'bekliyor', 0);
    }
  }

  yatir(yer, gecis = 0.6) {
    this.kok.position.copy(yer.capa);
    this.kok.rotation.y = yer.yon; // the clip lies on its side; yon puts the head on the pillow
    this.faz = 'yatiyor';
    yer.ortu?.(true);
    this.oyna('uyuyor', gecis);
  }

  kutla() {
    if (this.faz !== 'oturuyor' || !this.yer || this.yer.tur !== 'masa' || !this.eylem.sevinc) return;
    if (this.adim && this.adim.tek) return;
    this.kuyruk = [{ tip: 'tek', ad: 'sevinc' }, { tip: 'dongu', ad: 'yaziyor' }];
    this.adim = null;
    this.bekleyen = true;
    this.sonraki();
  }

  // ---------- step execution ----------
  sonraki() {
    this.adim = null;
    if (this.bekleyen && !(this.kuyruk[0] && this.kuyruk[0].tip === 'tek')) {
      this.bekleyen = false;
      this.planla();
      return;
    }
    const a = this.kuyruk.shift();
    if (!a) return;
    this.adim = a;
    const ileri = yonVektor(this.kok.rotation.y);
    switch (a.tip) {
      case 'kalk': {
        a.tek = true;
        a.eylem = this.oyna('kalk', 0.25);
        a.bitince = () => {
          this.kok.position.addScaledVector(ileri, this.sonOfset('kalk').z).setY(0);
          this.faz = 'ayakta';
          this.oyna('bekliyor', 0.15);
        };
        break;
      }
      case 'yataktanKalk': {
        const p = a.yer?.ayakta || this.kok.position.clone().add(new THREE.Vector3(0, 0, 1.6));
        a.yer?.ortu?.(false);
        this.kok.position.set(p.x, 0, p.z);
        this.kok.rotation.y = 0;
        this.faz = 'ayakta';
        this.oyna('bekliyor', 0.5);
        this.adimBitti();
        return;
      }
      case 'yuru': {
        this.gorunur = true;
        this.kok.visible = true;
        a.noktalar = this.yol.noktalar(this.kok.position, a.hedef.dugum);
        a.noktalar.push(a.hedef.ayakta.clone());
        // skip the first node if it is behind us
        if (a.noktalar.length > 1) {
          const [p0, p1] = a.noktalar;
          const d01 = p0.distanceTo(p1), d1 = this.kok.position.distanceTo(p1);
          if (d1 < d01) a.noktalar.shift();
        }
        this.faz = 'yuruyor';
        this.oyna('yuruyor', 0.3);
        break;
      }
      case 'don': {
        a.sure = 0;
        if (Math.abs(acıFark(this.kok.rotation.y, a.yaw)) < 0.05) { this.kok.rotation.y = a.yaw; this.adimBitti(); return; }
        if (this.faz === 'yuruyor') this.oyna('bekliyor', 0.25);
        this.faz = 'ayakta';
        break;
      }
      case 'otur': {
        a.tek = true;
        this.kok.position.copy(a.yer.capa).setY(a.yer.yukseklik || 0);
        this.kok.rotation.y = a.yer.yon;
        a.eylem = this.oyna('otur', 0.2);
        a.bitince = () => { this.faz = 'oturuyor'; };
        if (!a.eylem) this.adimBitti();
        break;
      }
      case 'tek': {
        a.tek = true;
        a.eylem = this.eylem[a.ad] ? this.oyna(a.ad, 0.3) : null;
        if (!a.eylem) { this.adimBitti(); return; }
        break;
      }
      case 'dongu': {
        this.oyna(a.ad, 0.4);
        this.adim = null;
        this.sonraki();
        return;
      }
      case 'yat': {
        this.yatir(a.yer);
        this.adimBitti();
        return;
      }
      case 'gizle': {
        this.gorunur = false;
        this.kok.visible = false;
        this.faz = 'ayakta';
        this.adimBitti();
        return;
      }
    }
  }

  adimBitti() {
    const a = this.adim;
    if (a && a.bitince) a.bitince();
    this.sonraki();
  }

  guncelle(dt) {
    this.mixer.update(dt);
    const klip = this.simdiki?.getClip().name;
    for (const k of this.kupalar) k.visible = klip === k.userData.klip;
    this.zler.visible = this.faz === 'yatiyor' && this.gorunur;
    if (this.zler.visible) {
      this.zSaat = (this.zSaat || 0) + dt;
      const bas = this.kok.worldToLocal(this.kafa.getWorldPosition(new THREE.Vector3()));
      this.zler.children.forEach((z, i) => {
        const t = (this.zSaat * 0.35 + i / 3) % 1;
        z.position.set(bas.x + t * 0.2, bas.y + 0.25 + t * 0.6, bas.z + t * 0.1);
        z.material.opacity = Math.sin(t * Math.PI) * 0.9;
        z.scale.setScalar(0.09 + t * 0.1);
      });
    }
    const a = this.adim;
    if (!a) return;
    if (a.tip === 'yuru') {
      let kalan = HIZ * dt;
      while (kalan > 0 && a.noktalar.length) {
        const h = a.noktalar[0];
        const fark = new THREE.Vector3(h.x - this.kok.position.x, 0, h.z - this.kok.position.z);
        const d = fark.length();
        if (d <= kalan) {
          this.kok.position.set(h.x, 0, h.z);
          a.noktalar.shift();
          kalan -= d;
        } else {
          this.kok.position.addScaledVector(fark, kalan / d);
          const hedefYaw = Math.atan2(fark.x, fark.z);
          this.kok.rotation.y += acıFark(this.kok.rotation.y, hedefYaw) * Math.min(1, dt * 9);
          kalan = 0;
        }
      }
      if (!a.noktalar.length) this.adimBitti();
    } else if (a.tip === 'don') {
      a.sure += dt;
      const f = acıFark(this.kok.rotation.y, a.yaw);
      this.kok.rotation.y += f * Math.min(1, dt * 10);
      if (Math.abs(f) < 0.03 || a.sure > 0.8) { this.kok.rotation.y = a.yaw; this.adimBitti(); }
    }
  }
}

// ---------- worker -> character assignment ----------
const kelimeler = (s) => `${s || ''}`.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(Boolean);

export function karakterAta(isciler, karakterler, onceki = new Map()) {
  const sonuc = new Map();
  const kullanilan = new Set();
  // keep previous assignments stable
  for (const w of isciler) {
    const k = onceki.get(w.id);
    if (k && !kullanilan.has(k.ad)) { sonuc.set(w.id, k); kullanilan.add(k.ad); }
  }
  const al = (w, ad) => { sonuc.set(w.id, { ad, tekil: true }); kullanilan.add(ad); };
  for (const w of isciler) {
    if (sonuc.has(w.id)) continue;
    const adaylar = [w.karakter, w.id, ...kelimeler(w.model), ...kelimeler(w.ad), ...kelimeler(w.id)].map((x) => `${x || ''}`.toLowerCase());
    const k = adaylar.find((a) => a && karakterler.includes(a) && !kullanilan.has(a));
    if (k) al(w, k);
  }
  for (const w of isciler) {
    if (sonuc.has(w.id)) continue;
    const k = karakterler.find((a) => !kullanilan.has(a));
    if (k) al(w, k);
  }
  // more workers than characters: reuse, but these only appear while working
  let i = 0;
  for (const w of isciler) {
    if (sonuc.has(w.id) || !karakterler.length) continue;
    sonuc.set(w.id, { ad: karakterler[i++ % karakterler.length], tekil: false });
  }
  return sonuc;
}

export const odaKodu = (s) => {
  const t = `${s || ''}`.toLocaleLowerCase('tr');
  if (/şef|sef|chef|lead/.test(t)) return 'sef';
  if (/ios|mobil|iphone/.test(t)) return 'ios';
  if (/sunucu|server|backend|api/.test(t)) return 'sunucu';
  if (/firebase/.test(t)) return 'firebase';
  if (/içerik|icerik|belge|inceleme|review|content|docs/.test(t)) return 'icerik';
  return null;
};

export { varMi };
