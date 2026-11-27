#!/usr/bin/env node
// Converts the raw assets in VARLIK_DIZINI (default ./varlik) into small, browser-ready files
// in public/varlik/ (gitignored). Run once after downloading assets:  npm run varlik:donustur
//
//   mixamo/*.fbx      -> karakter/<name>.glb  (skinned characters, webp textures, meshopt)
//                     -> anim/<name>.glb      (skinless animation clips)
//   modeller/<name>/  -> model/<name>.glb     (Poly Haven glTF, webp textures, meshopt)
//   dokular/<name>/   -> doku/<name>_<map>.webp
//   hdri/*.hdr        -> hdri/*.hdr           (copied as-is)
//
// Mixamo FBX is converted with FBX2glTF (npm "fbx2gltf"; on Apple Silicon it runs under Rosetta).
// Bone names are normalised ("mixamorig6:Hips" -> "Hips") so every clip fits every character.
// The script is idempotent: outputs newer than their source are skipped (use --force to redo).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, textureCompress, meshopt, weld, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const GIRIS = path.resolve(KOK, process.env.VARLIK_DIZINI || './varlik');
const CIKIS = path.resolve(KOK, process.env.CIKIS_DIZINI || './public/varlik');
const ZORLA = process.argv.includes('--force');
const SADECE = process.argv.slice(2).filter((a) => !a.startsWith('--'));

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'ofis3d-'));
const yaz = (...a) => console.log(...a);
const guncel = (kaynak, hedef) => !ZORLA && fs.existsSync(hedef) && fs.statSync(hedef).mtimeMs >= fs.statSync(kaynak).mtimeMs;
const istendi = (ad) => SADECE.length === 0 || SADECE.includes(ad);
fs.mkdirSync(CIKIS, { recursive: true });

function fbx2gltfYolu() {
  const plat = { darwin: 'Darwin', linux: 'Linux', win32: 'Windows_NT' }[process.platform];
  const kok = path.dirname(require.resolve('fbx2gltf/package.json'));
  return path.join(kok, 'bin', plat, process.platform === 'win32' ? 'FBX2glTF.exe' : 'FBX2glTF');
}

// "mixamorig6:LeftArm" -> "LeftArm"
const kemikAdi = (ad) => ad.replace(/^mixamorig\d*[:_]/, '');

async function opaklikVarMi(tex) {
  if (!tex || tex.getMimeType() !== 'image/png') return false;
  const img = sharp(Buffer.from(tex.getImage()));
  const meta = await img.metadata();
  if (!meta.hasAlpha) return false;
  const st = await img.stats();
  return st.channels[3] && st.channels[3].min < 250;
}

async function fbxDonustur(dosya) {
  const ad = path.basename(dosya, '.fbx');
  const ara = path.join(gecici, ad);
  execFileSync(fbx2gltfYolu(), ['--binary', '--input', dosya, '--output', ara], { stdio: 'pipe' });
  const doc = await io.read(ara + '.glb');
  const root = doc.getRoot();
  for (const n of root.listNodes()) n.setName(kemikAdi(n.getName()));
  const karakter = root.listMeshes().length > 0;

  // drop empty "Take 001" style animations, name the clip after the file
  for (const a of root.listAnimations()) {
    if (a.listChannels().length === 0) a.dispose();
  }
  const anims = root.listAnimations();
  anims.forEach((a, i) => a.setName(i === 0 ? ad : `${ad}-${i}`));

  if (karakter) {
    // characters carry no clips; animations come from separate files
    for (const a of root.listAnimations()) a.dispose();
    for (const m of root.listMaterials()) {
      const tex = m.getBaseColorTexture();
      if (/lash|brow/i.test(m.getName()) || (await opaklikVarMi(tex))) {
        m.setAlphaMode('MASK').setAlphaCutoff(0.4);
        m.setDoubleSided(true);
      }
    }
    await doc.transform(
      dedup(),
      prune(),
      weld(),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], slots: /normal|occlusion|metallicRoughness/, quality: 85 }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );
    const hedef = path.join(CIKIS, 'karakter', ad + '.glb');
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    await io.write(hedef, doc);
    return { tur: 'karakter', hedef };
  }
  await doc.transform(resample({ tolerance: 1e-4 }), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const hedef = path.join(CIKIS, 'anim', ad + '.glb');
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  await io.write(hedef, doc);
  return { tur: 'anim', hedef };
}

async function modelDonustur(klasor) {
  const ad = path.basename(klasor);
  const gltf = fs.readdirSync(klasor).find((f) => f.endsWith('.gltf') || f.endsWith('.glb'));
  if (!gltf) return null;
  const kaynak = path.join(klasor, gltf);
  const hedef = path.join(CIKIS, 'model', ad + '.glb');
  if (guncel(kaynak, hedef)) return { tur: 'model', hedef, atlandi: true };
  const doc = await io.read(kaynak);
  await doc.transform(
    dedup(),
    prune(),
    unpartition(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 80 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], slots: /normal|occlusion|metallicRoughness/, quality: 85 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  await io.write(hedef, doc);
  return { tur: 'model', hedef };
}

async function dokuDonustur(klasor) {
  const ad = path.basename(klasor);
  const cikti = [];
  for (const f of fs.readdirSync(klasor)) {
    const m = f.match(/_(Diffuse|diff|nor_gl|Rough|rough|AO|ao|arm)_\dk\.(jpg|png)$/);
    if (!m) continue;
    const harita = { Diffuse: 'diff', diff: 'diff', nor_gl: 'nor', Rough: 'rough', rough: 'rough', AO: 'ao', ao: 'ao', arm: 'arm' }[m[1]];
    const kaynak = path.join(klasor, f);
    const hedef = path.join(CIKIS, 'doku', `${ad}_${harita}.webp`);
    if (guncel(kaynak, hedef)) continue;
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    await sharp(kaynak).resize(1024, 1024, { fit: 'inside' }).webp({ quality: harita === 'nor' ? 88 : 80 }).toFile(hedef);
    cikti.push(hedef);
  }
  return cikti;
}

const boyut = (p) => (fs.statSync(p).size / 1048576).toFixed(2) + ' MB';
const liste = { karakter: [], anim: [], model: [], doku: [], hdri: [] };

// 1) Mixamo
const mixDir = path.join(GIRIS, 'mixamo');
if (fs.existsSync(mixDir)) {
  for (const f of fs.readdirSync(mixDir).filter((x) => x.toLowerCase().endsWith('.fbx')).sort()) {
    const ad = path.basename(f, '.fbx');
    if (!istendi(ad)) continue;
    const kaynak = path.join(mixDir, f);
    const eski = ['karakter', 'anim'].map((t) => path.join(CIKIS, t, ad + '.glb')).find((p) => fs.existsSync(p));
    if (eski && guncel(kaynak, eski)) {
      liste[eski.includes('/karakter/') ? 'karakter' : 'anim'].push(ad);
      continue;
    }
    const t0 = Date.now();
    const r = await fbxDonustur(kaynak);
    liste[r.tur].push(ad);
    yaz(`${r.tur.padEnd(8)} ${ad.padEnd(16)} ${boyut(r.hedef).padStart(9)}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
}

// 2) Poly Haven models
const modDir = path.join(GIRIS, 'modeller');
if (fs.existsSync(modDir)) {
  for (const d of fs.readdirSync(modDir).sort()) {
    const k = path.join(modDir, d);
    if (!fs.statSync(k).isDirectory() || !istendi(d)) continue;
    const r = await modelDonustur(k);
    if (!r) continue;
    liste.model.push(d);
    if (!r.atlandi) yaz(`model    ${d.padEnd(28)} ${boyut(r.hedef).padStart(9)}`);
  }
}

// 3) PBR textures
const dokDir = path.join(GIRIS, 'dokular');
if (fs.existsSync(dokDir)) {
  for (const d of fs.readdirSync(dokDir).sort()) {
    const k = path.join(dokDir, d);
    if (!fs.statSync(k).isDirectory()) continue;
    await dokuDonustur(k);
    liste.doku.push(d);
  }
}

// 4) HDRI
const hdrDir = path.join(GIRIS, 'hdri');
if (fs.existsSync(hdrDir)) {
  fs.mkdirSync(path.join(CIKIS, 'hdri'), { recursive: true });
  for (const f of fs.readdirSync(hdrDir).filter((x) => x.endsWith('.hdr'))) {
    const hedef = path.join(CIKIS, 'hdri', f);
    if (!guncel(path.join(hdrDir, f), hedef)) fs.copyFileSync(path.join(hdrDir, f), hedef);
    liste.hdri.push(path.basename(f, '.hdr'));
  }
}

// manifest the app reads at runtime (only what actually exists on disk)
const mevcut = (alt, uzanti) =>
  fs.existsSync(path.join(CIKIS, alt))
    ? fs.readdirSync(path.join(CIKIS, alt)).filter((f) => f.endsWith(uzanti)).map((f) => f.slice(0, -uzanti.length)).sort()
    : [];
const manifest = {
  karakterler: mevcut('karakter', '.glb'),
  animasyonlar: mevcut('anim', '.glb'),
  modeller: mevcut('model', '.glb'),
  dokular: mevcut('doku', '.webp'),
  hdri: mevcut('hdri', '.hdr'),
};
fs.writeFileSync(path.join(CIKIS, 'manifest.json'), JSON.stringify(manifest, null, 2));
fs.rmSync(gecici, { recursive: true, force: true });

let toplam = 0;
const gez = (d) => fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); fs.statSync(p).isDirectory() ? gez(p) : (toplam += fs.statSync(p).size); });
gez(CIKIS);
yaz(`\n${manifest.karakterler.length} characters, ${manifest.animasyonlar.length} clips, ${manifest.modeller.length} models, ${manifest.dokular.length} textures, ${manifest.hdri.length} HDRIs`);
yaz(`output: ${path.relative(KOK, CIKIS)}  total ${(toplam / 1048576).toFixed(1)} MB`);
