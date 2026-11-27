#!/usr/bin/env node
// Downloads the CC0 Poly Haven assets this scene uses into VARLIK_DIZINI (default ./varlik).
// usage: npm run varlik:indir
// Mixamo characters/animations cannot be redistributed; see README for the manual list.

import fs from 'node:fs';
import path from 'node:path';

const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HEDEF = path.resolve(KOK, process.env.VARLIK_DIZINI || './varlik');
const API = 'https://api.polyhaven.com/files/';
const UA = { 'User-Agent': 'ofis-3d-asset-script' };

export const MODELLER = [
  'metal_office_desk', 'ceramic_vase_01', 'vintage_day_bed', 'book_encyclopedia_set_01', 'wall_clock',
  'potted_plant_01', 'potted_plant_02', 'potted_plant_04', 'wooden_bookshelf_worn', 'side_table_01', 'sofa_02',
  'steel_frame_shelves_01', 'drawer_cabinet', 'standing_chalkboard_01', 'mid_century_lounge_chair',
  'modern_coffee_table_01', 'throw_pillows_01', 'office_notepads', 'desk_lamp_arm_01', 'CoffeeCart_01',
  'painted_wooden_nightstand', 'classic_laptop', 'modern_arm_chair_01', 'hanging_industrial_lamp',
  'modern_ceiling_lamp_01', 'television_02', 'stationery_supplies',
];
export const DOKULAR = ['herringbone_parquet', 'laminate_floor_02', 'grey_plaster', 'fabric_pattern_05', 'concrete_floor_painted'];
export const HDRILER = ['venice_sunset', 'rooftop_night', 'rooftop_day'];

async function indir(url, dosya) {
  if (fs.existsSync(dosya)) return;
  fs.mkdirSync(path.dirname(dosya), { recursive: true });
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  fs.writeFileSync(dosya, Buffer.from(await r.arrayBuffer()));
  console.log('  ', path.relative(HEDEF, dosya));
}
const bilgi = async (id) => (await fetch(API + id, { headers: UA })).json();

for (const id of MODELLER) {
  const g = (await bilgi(id)).gltf['1k'].gltf;
  const klasor = path.join(HEDEF, 'modeller', id);
  await indir(g.url, path.join(klasor, path.basename(g.url)));
  for (const [rel, f] of Object.entries(g.include || {})) await indir(f.url, path.join(klasor, rel));
}
for (const id of DOKULAR) {
  const b = await bilgi(id);
  for (const harita of ['Diffuse', 'nor_gl', 'Rough', 'AO']) {
    const f = b[harita]?.['1k']?.jpg;
    if (f) await indir(f.url, path.join(HEDEF, 'dokular', id, `${id}_${harita}_1k.jpg`));
  }
}
for (const id of HDRILER) {
  const f = (await bilgi(id)).hdri['2k'].hdr;
  await indir(f.url, path.join(HEDEF, 'hdri', `${id}_2k.hdr`));
}
console.log('done ->', HEDEF);
