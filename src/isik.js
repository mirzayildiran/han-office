// Lighting, environment, skyline backdrop and post-processing (N8AO + bloom + ACES + vignette).
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, ToneMappingEffect, ToneMappingMode,
  VignetteEffect, BrightnessContrastEffect, HueSaturationEffect,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { hdri, varMi } from './varliklar.js';
import { siluetDokusu } from './siluet.js';
import { OLCU } from './oda.js';

const GORUNUM = {
  gunbatimi: {
    hdri: 'venice_sunset_2k', envYogun: 1.0, envDon: -1.1,
    gunes: { renk: 0xffa25a, guc: 7, yer: [9, 7.5, -38] },
    gok: [0xffc49a, 0x5a3020, 0.7],
    arka: 0x120c0a, siluetGuc: 1.35, lambaCarpan: 1.0, sergi: 1.0,
  },
  gece: {
    hdri: 'rooftop_night_2k', envYogun: 0.35, envDon: 0,
    gunes: { renk: 0x8fa6ff, guc: 0.5, yer: [-8, 14, -30] },
    gok: [0x2a3466, 0x1a120c, 0.35],
    arka: 0x07070b, siluetGuc: 1.0, lambaCarpan: 1.9, sergi: 1.12,
  },
};

export async function isikKur({ renderer, sahne, kamera, ofisVerisi }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envOnbellek = {};
  const durum = { mod: null };

  // sun (the only shadow caster)
  const gunes = new THREE.DirectionalLight(0xffffff, 1);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  const sc = gunes.shadow.camera;
  sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -14; sc.near = 5; sc.far = 80;
  gunes.shadow.bias = -0.0003;
  gunes.shadow.normalBias = 0.025;
  gunes.target.position.set(0, 0, -8);
  sahne.add(gunes, gunes.target);

  const gok = new THREE.HemisphereLight(0xffffff, 0x000000, 0.5);
  sahne.add(gok);

  // skyline backdrop: vertical plane behind the window, sized from the default view so the
  // window always frames sky + domes + water (see README: it is a painted matte, not geometry)
  // drawn only where the window mask wrote stencil=1, so it is never seen around the building
  const arkaPlan = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ fog: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }),
  );
  arkaPlan.renderOrder = -1;
  sahne.add(arkaPlan);
  const dokular = {};
  function arkaPlanYerlestir() {
    const zArka = OLCU.ZP - 26;
    const merkez = new THREE.Vector3(0, OLCU.HP * 0.5, OLCU.ZP);
    const yon = merkez.clone().sub(kamera.position).normalize();
    const t = (zArka - kamera.position.z) / yon.z;
    const p = kamera.position.clone().addScaledVector(yon, t);
    const uzak = kamera.position.distanceTo(p) / kamera.position.distanceTo(merkez);
    const genis = OLCU.XD * 2 * uzak * 2.1;
    arkaPlan.position.copy(p);
    arkaPlan.position.y -= genis * 0.035; // horizon a bit lower in the window: more sky
    arkaPlan.scale.set(genis, genis / 4, 1);
  }

  async function env(ad) {
    if (envOnbellek[ad]) return envOnbellek[ad];
    if (!varMi('hdri', ad)) return null;
    const tex = await hdri(ad);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    envOnbellek[ad] = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    return envOnbellek[ad];
  }

  async function ayarla(mod) {
    const g = GORUNUM[mod] || GORUNUM.gunbatimi;
    durum.mod = mod;
    const e = await env(g.hdri);
    sahne.environment = e;
    sahne.environmentIntensity = g.envYogun;
    sahne.environmentRotation.set(0, g.envDon, 0);
    sahne.background = new THREE.Color(g.arka);
    gunes.color.setHex(g.gunes.renk);
    gunes.intensity = g.gunes.guc;
    gunes.position.set(...g.gunes.yer);
    gok.color.setHex(g.gok[0]);
    gok.groundColor.setHex(g.gok[1]);
    gok.intensity = g.gok[2];
    if (!dokular[mod]) dokular[mod] = siluetDokusu(mod);
    arkaPlan.material.map = dokular[mod];
    arkaPlan.material.color.setScalar(g.siluetGuc);
    arkaPlan.material.needsUpdate = true;
    for (const p of ofisVerisi.isiklar.masa) {
      p.userData.taban ??= p.intensity;
      p.intensity = p.userData.taban * g.lambaCarpan;
    }
    renderer.toneMappingExposure = g.sergi;
  }

  // ---------- post ----------
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0, stencilBuffer: true });
  composer.addPass(new RenderPass(sahne, kamera));
  const ao = new N8AOPostPass(sahne, kamera, 1, 1);
  Object.assign(ao.configuration, {
    aoRadius: 1.2, distanceFalloff: 0.6, intensity: 2.2, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 10,
    halfRes: true, depthAwareUpsampling: true, transparencyAware: false, color: new THREE.Color(0x140a05),
  });
  ao.setQualityMode?.('Medium');
  composer.addPass(ao);
  const bloom = new BloomEffect({ intensity: 0.75, luminanceThreshold: 0.92, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7 });
  const ton = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const renk = new HueSaturationEffect({ saturation: 0.08 });
  const kontrast = new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.06 });
  const vinyet = new VignetteEffect({ offset: 0.28, darkness: 0.62 });
  composer.addPass(new EffectPass(kamera, bloom, ton, renk, kontrast, vinyet));
  composer.addPass(new EffectPass(kamera, new SMAAEffect()));

  return {
    gunes,
    composer,
    ao,
    bloom,
    ayarla,
    arkaPlanYerlestir,
    get mod() { return durum.mod; },
    boyut(w, h) {
      composer.setSize(w, h);
    },
  };
}
