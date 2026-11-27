// Asset loading helpers: meshopt GLB models, PBR textures, HDRI. Tracks progress for the loader bar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { AYAR } from './ayar.js';

export const yonetici = new THREE.LoadingManager();
const gltfLoader = new GLTFLoader(yonetici).setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader(yonetici);
const hdrLoader = new HDRLoader(yonetici);

let manifest = { karakterler: [], animasyonlar: [], modeller: [], dokular: [], hdri: [] };
export async function manifestOku() {
  try {
    manifest = await (await fetch(AYAR.varlik + 'manifest.json', { cache: 'no-store' })).json();
  } catch {
    console.warn('[ofis] varlık manifesti yok: önce `npm run varlik:donustur`');
  }
  return manifest;
}
export const varMi = (tur, ad) => (manifest[tur] || []).includes(ad);

// start every download at once; later awaits just pick up the cached promises
export function onYukle() {
  for (const ad of manifest.modeller) gltf(`model/${ad}.glb`);
  for (const ad of manifest.animasyonlar) gltf(`anim/${ad}.glb`);
  for (const ad of manifest.karakterler) gltf(`karakter/${ad}.glb`);
}

const modelOnbellek = new Map();
export function gltf(yol) {
  if (!modelOnbellek.has(yol)) modelOnbellek.set(yol, gltfLoader.loadAsync(AYAR.varlik + yol));
  return modelOnbellek.get(yol);
}

// Poly Haven model as a fresh clone (geometry/material shared). Missing models -> empty group.
export async function model(ad, { golge = true } = {}) {
  if (!varMi('modeller', ad)) return new THREE.Group();
  const g = await gltf(`model/${ad}.glb`);
  const kopya = g.scene.clone(true);
  kopya.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = golge;
      o.receiveShadow = true;
    }
  });
  return kopya;
}

const dokuOnbellek = new Map();
// PBR texture set from doku/<ad>_<map>.webp ; tekrar = repeat in UV space
export function dokuSeti(ad, tekrar = [1, 1]) {
  const al = (harita, renk) => {
    if (!varMi('dokular', `${ad}_${harita}`)) return null;
    const k = `${ad}_${harita}`;
    let t = dokuOnbellek.get(k);
    if (!t) {
      t = texLoader.load(AYAR.varlik + `doku/${k}.webp`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      if (renk) t.colorSpace = THREE.SRGBColorSpace;
      dokuOnbellek.set(k, t);
    }
    const c = t.clone();
    c.repeat.set(tekrar[0], tekrar[1]);
    c.needsUpdate = true;
    return c;
  };
  return { map: al('diff', true), normalMap: al('nor'), roughnessMap: al('rough'), aoMap: al('ao') };
}

export function hdri(ad) {
  return hdrLoader.loadAsync(AYAR.varlik + `hdri/${ad}.hdr`);
}

export async function animasyonlar() {
  const sonuc = {};
  await Promise.all(
    manifest.animasyonlar.map(async (ad) => {
      const g = await gltf(`anim/${ad}.glb`);
      const hips = g.scene.getObjectByName('Hips');
      sonuc[ad] = { klip: g.animations[0], hipsY: hips ? hips.position.y : 1 };
    }),
  );
  return sonuc;
}
