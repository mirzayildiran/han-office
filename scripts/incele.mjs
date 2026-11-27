// Prints a quick summary of a glTF/GLB file: meshes, textures, skins, animations.
// usage: node scripts/incele.mjs file.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(process.argv[2]);
const r = doc.getRoot();
console.log('meshes', r.listMeshes().map(m => m.getName()+':'+m.listPrimitives().map(p=>p.getAttribute('POSITION').getCount()).join('+')));
console.log('textures', r.listTextures().map(t => t.getName()+' '+t.getMimeType()+' '+t.getImage().byteLength+' '+JSON.stringify(t.getSize())));
console.log('materials', r.listMaterials().map(m=>m.getName()+' a='+m.getAlphaMode()));
console.log('skins', r.listSkins().map(s=>s.listJoints().length));
const n = r.listNodes(); console.log('nodes', n.length, n.slice(0,6).map(x=>x.getName()+' s='+x.getScale()+' t='+x.getTranslation()));
for (const a of r.listAnimations()) console.log('anim', a.getName(), a.listChannels().length, a.listChannels().slice(0,3).map(c=>c.getTargetNode()?.getName()+'.'+c.getTargetPath()), a.listSamplers()[0]?.getInput().getMax([])) ;
const p = r.listMeshes()[0]?.listPrimitives()[0]?.getAttribute('POSITION'); if (p) console.log('bbox', p.getMin([]), p.getMax([]));
