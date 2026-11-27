import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AYAR, ayarDosyasiOku } from './ayar.js';
import { manifestOku, yonetici, onYukle } from './varliklar.js';
import { ofisKur } from './oda.js';
import { isikKur } from './isik.js';
import { Kutuphane, Yerlesim, Ajan, karakterAta, odaKodu } from './karakter.js';
import { YolAgi } from './yol.js';
import { VeriKaynagi, rastgele } from './veri.js';

const t0 = performance.now();
const olcum = (window.__olcum = { fps: 0, ilkGoruntu: 0, kareler: 0 });
if (AYAR.cekim) document.body.classList.add('cekim');

// ---------- renderer ----------
const tuval = document.getElementById('sahne');
const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; // ACES is applied in post

const sahne = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.3, 300);

// ---------- camera presets + limited orbit ----------
const ON_AYAR = {
  genel: { hedef: [0, 0.2, -5.6], uzaklik: 35, kutup: 0.8, aci: 0 },
  yakin: { hedef: [-5.6, 0.9, -9.2], uzaklik: 10.5, kutup: 0.95, aci: 0.42 },
  yakin2: { hedef: [5.6, 0.7, -9.6], uzaklik: 11, kutup: 0.92, aci: -0.4 },
};
const kontrol = new OrbitControls(kamera, tuval);
kontrol.enableDamping = true;
kontrol.dampingFactor = 0.07;
kontrol.minDistance = 6;
kontrol.maxDistance = 46;
kontrol.minPolarAngle = 0.45;
kontrol.maxPolarAngle = 1.2;
kontrol.minAzimuthAngle = -0.62;
kontrol.maxAzimuthAngle = 0.62;
kontrol.screenSpacePanning = false;
kontrol.zoomSpeed = 0.8;
kontrol.rotateSpeed = 0.5;

function onAyarKonum(ad) {
  const p = ON_AYAR[ad] || ON_AYAR.genel;
  const hedef = new THREE.Vector3(...p.hedef);
  const konum = new THREE.Vector3().setFromSphericalCoords(p.uzaklik, p.kutup, p.aci).add(hedef);
  return { hedef, konum };
}
{
  // fit the whole floor horizontally on narrow screens
  const { hedef, konum } = onAyarKonum(AYAR.kamera);
  const oran = innerWidth > 0 && innerHeight > 0 ? innerWidth / innerHeight : 1.6;
  const dar = Math.min(1.8, Math.max(1, 1.62 / oran));
  konum.sub(hedef).multiplyScalar(AYAR.kamera === 'genel' ? dar : 1).add(hedef);
  kamera.position.copy(konum);
  kontrol.target.copy(hedef);
  kontrol.update();
}

// ---------- loading bar ----------
const bar = document.querySelector('#yukleniyor .cubuk i');
yonetici.onProgress = (_u, n, toplam) => { bar.style.width = `${Math.round((n / Math.max(1, toplam)) * 100)}%`; };

// ---------- build ----------
await ayarDosyasiOku();
await manifestOku();
onYukle();
const ofis = await ofisKur(sahne, { mod: AYAR.saat });
const isik = await isikKur({ renderer, sahne, kamera, ofisVerisi: ofis });
await isik.ayarla(AYAR.saat === 'gece' ? 'gece' : 'gunbatimi');
const yol = new YolAgi(ofis.graf);
const yerlesim = new Yerlesim(ofis);
const kutuphane = new Kutuphane();
await kutuphane.hazirla();
const r = rastgele(AYAR.tohum + 3);

// ---------- workers ----------
const ajanlar = new Map(); // worker id -> Ajan
let atamalar = new Map();
const etiketKatmani = document.getElementById('etiketler');
const { varMi } = await import('./varliklar.js');
const karakterListesi = (await manifestOku()).karakterler || [];
const boyHash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

async function ajanYap(w, kar) {
  const model = await kutuphane.karakter(kar.ad);
  const a = new Ajan({
    id: w.id, model, temel: kutuphane.klipler, yol,
    yerlesim, r, boyCarpan: 0.97 + (boyHash(w.id) % 7) / 100,
  });
  a.tekil = kar.tekil;
  a.karakterAdi = kar.ad;
  sahne.add(a.kok);
  const et = document.createElement('div');
  et.className = 'etiket';
  et.innerHTML = '<i></i><span></span>';
  etiketKatmani.appendChild(et);
  a.etiket = et;
  return a;
}

let ilkVeri = true;
let secili = null;
let kuyrukVeri = Promise.resolve();
function veriGeldi(isciler) {
  kuyrukVeri = kuyrukVeri.then(async () => {
    if (!karakterListesi.length) return;
    atamalar = karakterAta(isciler, karakterListesi, atamalar);
    for (const w of isciler) {
      w.odaKodu = odaKodu(w.oda) || odaKodu(w.ad);
      const kar = atamalar.get(w.id);
      if (!kar || !varMi('karakterler', kar.ad)) continue;
      let a = ajanlar.get(w.id);
      const yeni = !a;
      if (!a) {
        a = await ajanYap(w, kar);
        ajanlar.set(w.id, a);
      }
      const hedef = { ...w, durum: !a.tekil && w.durum !== 'calis' ? 'cik' : w.durum };
      if (yeni && !ilkVeri && !a.tekil) {
        // late arrival: walk in through the front door
        a.kok.position.copy(yol.D.dis);
        a.faz = 'ayakta';
        a.veri = hedef;
        a.hedefDurum = null;
        a.hedefDurumAnahtar = null;
        a.durumAyarla(hedef);
      } else if (yeni && !ilkVeri && a.tekil) {
        a.durumAyarla(hedef, { ilk: true });
      } else if (yeni) {
        a.durumAyarla(hedef, { ilk: true });
      } else {
        if (!a.tekil && hedef.durum === 'calis' && !a.gorunur && a.faz !== 'yuruyor') a.kok.position.copy(yol.D.dis);
        a.durumAyarla(hedef);
      }
      a.veri = hedef;
      a.etiket.className = 'etiket ' + (hedef.durum === 'calis' ? 'calis' : hedef.durum === 'uyku' ? 'uyku' : '');
      a.etiket.querySelector('span').textContent = w.ad;
    }
    ilkVeri = false;
    if (secili) kartDoldur(secili);
  });
}

function olay(e) {
  if (e.tip === 'bitti') {
    kuyrukVeri.then(() => ajanlar.get(e.id)?.kutla());
  }
}

const kaynakEt = document.getElementById('kaynak');
const veri = new VeriKaynagi({
  guncelle: veriGeldi,
  olay,
  durumDegisti: (mod, at) => {
    kaynakEt.textContent = mod === 'demo' ? 'demo modu' : mod === 'canli' ? `canlı · ${at || ''}` : 'canlı veri alınamıyor';
  },
});
await veri.baslat();
await kuyrukVeri;

// ---------- interaction: hover label, click -> focus + card ----------
const kart = document.getElementById('kart');
let odak = null; // camera tween
const DURUM_YAZI = { calis: 'Çalışıyor', bos: 'Molada', uyku: 'Yurtta uyuyor (limit bitti)', cik: 'Ofiste değil' };
const MEKAN_YAZI = { kahve: 'Kahvecide (limit dolunca mola)', waffle: "Waffle'cıda (limit dolunca mola)" };

function kartDoldur(a) {
  const w = a.veri || {};
  kart.className = w.durum || '';
  document.getElementById('kart-ad').textContent = w.ad || a.id;
  document.getElementById('kart-model').textContent = w.model || '';
  let ne = w.durum === 'kafe' ? MEKAN_YAZI[w.mekan] || 'Kafede' : DURUM_YAZI[w.durum] || '';
  if (a.faz === 'yuruyor') ne += ' · yürüyor';
  document.getElementById('kart-durum').textContent = ne;
  document.getElementById('kart-satir').textContent = w.satir || w.gorev || '';
}

const ekranKonumu = (a, v = new THREE.Vector3()) => {
  a.kafa.getWorldPosition(v);
  v.y += 0.32;
  return v.project(kamera);
};
function enYakinAjan(x, y, esik = 46) {
  let en = null, d = esik * esik;
  const v = new THREE.Vector3();
  for (const a of ajanlar.values()) {
    if (!a.gorunur) continue;
    a.kafa.getWorldPosition(v);
    v.y -= 0.6;
    v.project(kamera);
    const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight;
    const q = (sx - x) ** 2 + (sy - y) ** 2;
    if (q < d) { d = q; en = a; }
  }
  return en;
}

let ustunde = null;
tuval.addEventListener('pointermove', (e) => {
  const a = enYakinAjan(e.clientX, e.clientY);
  ustunde = a;
  tuval.style.cursor = a ? 'pointer' : '';
});
let basla = null;
tuval.addEventListener('pointerdown', (e) => { basla = [e.clientX, e.clientY]; });
tuval.addEventListener('pointerup', (e) => {
  if (!basla || Math.hypot(e.clientX - basla[0], e.clientY - basla[1]) > 5) return;
  const a = enYakinAjan(e.clientX, e.clientY);
  if (a) sec(a);
  else if (secili) birak();
});
tuval.addEventListener('dblclick', () => birak(true));
document.getElementById('kart-kapat').addEventListener('click', () => birak(true));
addEventListener('keydown', (e) => { if (e.key === 'Escape') birak(true); });

function tweenBasla(hedef, konum, sure = 1.2) {
  odak = { h0: kontrol.target.clone(), k0: kamera.position.clone(), h1: hedef, k1: konum, t: 0, sure };
}
function sec(a) {
  secili = a;
  kart.hidden = false;
  kartDoldur(a);
  const h = a.kok.position.clone().add(new THREE.Vector3(0, 0.9, 0));
  const yon = kamera.position.clone().sub(kontrol.target).normalize();
  tweenBasla(h, h.clone().addScaledVector(yon, 8.5));
}
function birak(geriDon = false) {
  secili = null;
  kart.hidden = true;
  if (geriDon) {
    const { hedef, konum } = onAyarKonum('genel');
    tweenBasla(hedef, konum, 1.4);
  }
}

// ---------- day / night ----------
const saatDugme = document.getElementById('saat-dugme');
saatDugme.textContent = isik.mod === 'gece' ? '☀' : '☾';
saatDugme.addEventListener('click', async () => {
  await isik.ayarla(isik.mod === 'gece' ? 'gunbatimi' : 'gece');
  saatDugme.textContent = isik.mod === 'gece' ? '☀' : '☾';
});

// ---------- resize ----------
function boyutla() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
  isik.boyut(innerWidth, innerHeight);
}
addEventListener('resize', boyutla);
boyutla();
isik.arkaPlanYerlestir();

// ---------- loop: pause when hidden, 30 fps when unfocused ----------
const saat = new THREE.Timer();
let sonCizim = 0;
let fpsSay = 0, fpsZaman = performance.now();
const kolay = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const v = new THREE.Vector3();

function kare(simdi) {
  requestAnimationFrame(kare);
  if (document.hidden) return;
  if (!document.hasFocus() && simdi - sonCizim < 32) return;
  sonCizim = simdi;
  saat.update(simdi);
  const dt = Math.min(Math.max(saat.getDelta(), 0), 0.1);

  for (const a of ajanlar.values()) a.guncelle(dt);
  ofis.guncelle(dt, ajanlar.values());
  // screens on only while someone types at them
  for (const m of ofis.masalar) for (const e of m.ekran || []) e.emissiveIntensity = 0.1;
  for (const a of ajanlar.values()) {
    if (a.yer?.tur === 'masa' && a.faz === 'oturuyor' && a.veri?.durum === 'calis') {
      const m = ofis.masalar[a.yer.i];
      for (const e of m?.ekran || []) e.emissiveIntensity = 1.0;
    }
  }

  if (odak) {
    odak.t = Math.min(1, odak.t + dt / odak.sure);
    const k = kolay(odak.t);
    kontrol.target.lerpVectors(odak.h0, odak.h1, k);
    kamera.position.lerpVectors(odak.k0, odak.k1, k);
    if (odak.t >= 1) odak = null;
  } else if (secili && secili.gorunur) {
    // follow the selected worker gently
    v.copy(secili.kok.position).add(new THREE.Vector3(0, 0.9, 0));
    const d = v.sub(kontrol.target).multiplyScalar(Math.min(1, dt * 2));
    kontrol.target.add(d);
    kamera.position.add(d);
  }
  // keep the orbit target inside the building
  kontrol.target.x = THREE.MathUtils.clamp(kontrol.target.x, -9.5, 9.5);
  kontrol.target.z = THREE.MathUtils.clamp(kontrol.target.z, -16.5, 7);
  kontrol.target.y = THREE.MathUtils.clamp(kontrol.target.y, 0, 2.5);
  kontrol.update();

  // labels (hover + selected)
  for (const a of ajanlar.values()) {
    const goster = a.gorunur && (a === ustunde || a === secili || AYAR.etiket);
    a.etiket.classList.toggle('gorunur', goster);
    if (goster) {
      ekranKonumu(a, v);
      a.etiket.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
    }
  }
  if (secili && Math.floor(simdi / 500) !== Math.floor((simdi - dt * 1000) / 500)) kartDoldur(secili);

  isik.composer.render(dt);

  if (!olcum.ilkGoruntu) {
    olcum.ilkGoruntu = Math.round(performance.now() - t0);
    document.getElementById('yukleniyor').classList.add('bitti');
    console.info(`[ofis] ilk görüntü ${olcum.ilkGoruntu} ms`);
  }
  olcum.kareler++;
  fpsSay++;
  if (simdi - fpsZaman > 1000) {
    olcum.fps = Math.round((fpsSay * 1000) / (simdi - fpsZaman));
    fpsSay = 0;
    fpsZaman = simdi;
  }
}
requestAnimationFrame(kare);

// debug handle for screenshots / measurements
async function cek(ad) {
  isik.composer.render(0);
  const blob = await new Promise((ok) => tuval.toBlob(ok, 'image/png'));
  await fetch('/__ekran?ad=' + encodeURIComponent(ad), { method: 'POST', body: blob });
  return blob.size;
}
function durumVer(id, durum) {
  const w = veri.demoIsciler?.find((x) => x.id === id);
  if (!w) return false;
  w.durum = durum;
  veri.yay(veri.demoIsciler.map((x) => ({ ...x })));
  return true;
}
window.__ofis = { cek, durumVer, veri, sahne, kamera, kontrol, ajanlar, isik, ofis, sec, birak, onAyarKonum, tweenBasla, renderer };
