if (!globalThis.THREE?.OrbitControls) {
  const uyari = document.getElementById('uyari');
  uyari.textContent = '3B sahne dosyaları hazır olduğunda burada açılır. İşçiler ve Komuta sayfaları hazır.';
  uyari.style.display = 'block';
} else {

const DURUM = { calisiyor:'çalışıyor', test:'test koşuyor', bekliyor:'bekliyor', kapali:'kapalı' };
const ODALAR = [
  { ad:'Şef odası', x:-23.5, z:-11.3, w:13, d:12, renk:0xa9784c, tabela:'#ff7a1a', kapasite:1 },
  { ad:'iOS', x:-3, z:-11.8, w:18, d:13, renk:0x9c6f47, tabela:'#3b82f6', kapasite:2 },
  { ad:'Sunucu', x:43, z:-12.3, w:28, d:14, renk:0x2b2a33, tabela:'#22d3ee', kapasite:4 },
  { ad:'İçerik ve belge', x:52.5, z:10.2, w:19, d:13, renk:0x3b3326, tabela:'#facc15', kapasite:3 },
  { ad:'İnceleme (ikinci göz)', x:-3, z:9.2, w:12, d:11, renk:0x34323d, tabela:'#a3e635', kapasite:1 },
  { ad:'Firebase', x:-22, z:9.7, w:16, d:12, renk:0x20392b, tabela:'#22c55e', kapasite:2 }
];
const DINLENME = { ad:'Mola odası', x:23, z:12.2, w:30, d:17, renk:0x655344, tabela:'#fcdba7' };
const molaSol = DINLENME.x - DINLENME.w / 2;
const molaSag = DINLENME.x + DINLENME.w / 2;
const molaArka = DINLENME.z - DINLENME.d / 2;
const molaOn = DINLENME.z + DINLENME.d / 2;
// Copilot boştayken KPSS çalışır: iOS ile Sunucu arasındaki boşlukta küçük çalışma odası.
const KPSS = { ad:'KPSS çalışma odası', x:17.5, z:-10.8, w:13, d:11, renk:0x4a3f35, tabela:'#f87171' };
let KPSS_TARIHI = '2027-09-05T10:15:00+03:00';
let SAAT_DILIMI = 'Europe/Istanbul';
let HAVA_KONUM = { sehir: 'Istanbul', enlem: 41.01, boylam: 28.97 };
const KAT_PLANI = [...ODALAR, DINLENME, KPSS];
const BINA = {
  sol: Math.min(...KAT_PLANI.map(o => o.x-o.w/2)),
  sag: Math.max(...KAT_PLANI.map(o => o.x+o.w/2)),
  arka: Math.min(...KAT_PLANI.map(o => o.z-o.d/2)),
  on: Math.max(...KAT_PLANI.map(o => o.z+o.d/2))
};
const KORIDOR_Z = -.8;
const GIRIS_X = BINA.sag + 1.5;
const CEPHE = {
  sol:BINA.sol-.5, sag:GIRIS_X+1.45, arka:BINA.arka-.5, on:BINA.on+.5
};
const SOKAK_Z = CEPHE.on + 1.9;
const MEKAN_DERINLIK = 11;
const MEKAN_Z = SOKAK_Z + 1.6 + MEKAN_DERINLIK / 2;
const MEKAN_ONU_Z = MEKAN_Z + MEKAN_DERINLIK / 2 + 1.3;
const KAPI_GENISLIGI = 1.6;
for (const o of ODALAR) {
  const yon = o.z < KORIDOR_Z ? 1 : -1;
  o.kapi = { x:o.x+o.w/2-1.1, z:o.z+yon*o.d/2, yon };
}
DINLENME.kapi = { x:molaSag, z:molaOn-1.15, yon:1 };
KPSS.kapi = { x:KPSS.x+KPSS.w/2-1.1, z:KPSS.z+KPSS.d/2, yon:1 };

const VARSAYILAN_ODA = {
  sef:'Şef odası', sonnet:'iOS', ios:'iOS', argon:'Firebase', agyopus:'Firebase', codex:'Sunucu', codex2:'Sunucu',
  astra:'Sunucu', copilot:'İnceleme (ikinci göz)', glm:'İçerik ve belge', codexm:'iOS', luna:'İçerik ve belge', video:'İçerik ve belge', neon:'Sunucu', hydrogen:'İçerik ve belge'
};
const MODEL_ADLARI = [
  [/argon/i, 'Argon'], [/copilot/i, 'Copilot'], [/glm/i, 'GLM'], [/luna/i, 'Luna'],
  [/astra/i, 'Astra'], [/sol/i, 'Sol'], [/opus/i, 'Opus'], [/sonnet/i, 'Sonnet'],
  [/neon/i, 'Neon'], [/hydrogen/i, 'Hydrogen'], [/gemini/i, 'Gemini']
];
const kisaModel = model => MODEL_ADLARI.find(([kalip]) => kalip.test(model))?.[1] || model;
const GOMLEK = { neon:0x4285f4, hydrogen:0x34a853, agyopus:0xd97757, glm:0x14b8a6, codex2:0xc084fc, luna:0xfacc15, astra:0x0ea5e9, video:0xec4899, sef:0xff7a1a, sonnet:0xd97757, ios:0x3b82f6, argon:0x22c55e, codex:0xa855f7, copilot:0x64748b };
const TEN = { neon:0xe8b48a, hydrogen:0xd9a066, agyopus:0xe8b48a, glm:0xd4a373, codex2:0xe0ac69, luna:0xf1c27d, astra:0xe8b48a, video:0xd9a066, sef:0xf2c9a0, sonnet:0xe8b48a, ios:0xe0ac69, argon:0xc68642, codex:0xf1c27d, copilot:0x8d5524 };
const SAC = { sef:0x2b1d14, hydrogen:0x1f2937, sonnet:0x6b3e26, ios:0x111827, neon:0xfde68a, glm:0x3f2a1d, codex:0x4b5563, astra:0xb45309, copilot:0x1f2937, codex2:0x92400e, luna:0xfacc15, argon:0x111827, agyopus:0x9a3412, video:0x7f1d1d };
const MODEL_RENK = { claude:0xd97757, codex:0x10a37f, agy:0x4285f4, glm:0x14b8a6 };
const EKRAN = { calisiyor:0x4ade80, test:0xfbbf24, bekliyor:0x1e293b, kapali:0x0f172a };

const sahneAlani = document.getElementById('sahne-alani');
const sahne = new THREE.Scene();
const en = sahneAlani.clientWidth, boy = sahneAlani.clientHeight, olcek = 22;
const kamera = new THREE.OrthographicCamera(-en/olcek, en/olcek, boy/olcek, -boy/olcek, -200, 400);
const gorunumMerkezi = new THREE.Vector3((CEPHE.sol+CEPHE.sag)/2, 1, (CEPHE.arka+MEKAN_ONU_Z+.5)/2);
kamera.position.copy(gorunumMerkezi).add(new THREE.Vector3(40, 38, 40));
kamera.lookAt(gorunumMerkezi);
window.hanKamera = kamera; // hata ayıklama: görünür dünya sınırı
const cizer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
cizer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); cizer.setSize(en, boy); cizer.shadowMap.enabled = true; cizer.shadowMap.type = THREE.PCFSoftShadowMap;
sahneAlani.appendChild(cizer.domElement); window.hanCizer = cizer; window.hanSahne = sahne; // hata ayıklama: çizim çağrısı sayısı (renderer.info)
const kontrol = new THREE.OrbitControls(kamera, cizer.domElement);
kontrol.enabled = true; kontrol.enableRotate = false; kontrol.screenSpacePanning = true; kontrol.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }; kontrol.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }; kontrol.zoomSpeed = .8; kontrol.enableDamping = true; kontrol.maxPolarAngle = Math.PI/2.3; kontrol.minZoom = .15; kontrol.maxZoom = 8;
kontrol.target.copy(gorunumMerkezi);
kontrol.update();
kontrol.saveState();
const kameraTersi = kamera.quaternion.clone().invert();
let gorunumX = 0, gorunumY = 0;
for (const x of [CEPHE.sol-2, CEPHE.sag+2]) for (const z of [CEPHE.arka, MEKAN_ONU_Z+.5]) for (const y of [0, 4]) {
  const p = new THREE.Vector3(x,y,z).sub(gorunumMerkezi).applyQuaternion(kameraTersi);
  gorunumX = Math.max(gorunumX, Math.abs(p.x));
  gorunumY = Math.max(gorunumY, Math.abs(p.y));
}
const sigdir = () => {
  const yatayBosluk = Math.min(sahneAlani.clientWidth * .15, sahneAlani.clientWidth >= 900 ? 120 : 32);
  kamera.zoom = Math.min((sahneAlani.clientWidth-yatayBosluk)/olcek/gorunumX, sahneAlani.clientHeight*.84/olcek/gorunumY);
  kamera.updateProjectionMatrix();
};
sigdir();

const gokIsik = new THREE.HemisphereLight(0xffffff, 0x444455, .55); sahne.add(gokIsik);
const gunes = new THREE.DirectionalLight(0xffffff, .7); gunes.position.set(20,40,10); gunes.castShadow = true;
gunes.target.position.copy(gorunumMerkezi); sahne.add(gunes.target);
const binaCam = new THREE.MeshStandardMaterial({ color:0x88aebc, roughness:.25, metalness:.1, emissive:0xffe2b0, emissiveIntensity:0 });
gunes.shadow.mapSize.set(2048,2048); gunes.shadow.bias = -.0005; gunes.shadow.normalBias = .02; Object.assign(gunes.shadow.camera,{left:-56,right:56,top:48,bottom:-48}); sahne.add(gunes);

const kutu = (w,h,d,renk,x,y,z,opts={}) => {
  const { roughness, metalness, ...geri } = opts;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshLambertMaterial({ color:renk, ...geri }));
  m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; sahne.add(m); return m;
};

// ---- Yol 1 altyapısı: piksel dokular + birleştirilmiş statik eşya (yüzlerce kutu tek çizim çağrısı) ----
const PIKSEL = {};
function pikselDoku(ad, w, h, ciz) {
  if (PIKSEL[ad]) return PIKSEL[ad];
  const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return PIKSEL[ad] = t;
}
const tekrarli = (t, rx, ry) => { const k = t.clone(); k.needsUpdate = true; k.repeat.set(rx, ry); return k; };
const yeniParti = () => ({ p:[], n:[], c:[] });
const PARTI = yeniParti();
const KUTU_G = new THREE.BoxGeometry(1,1,1).toNonIndexed(), TAC_G = new THREE.IcosahedronGeometry(1,0), SIL_G = new THREE.CylinderGeometry(1,1,1,10).toNonIndexed();
const _pv = new THREE.Vector3(), _pn = new THREE.Vector3(), _pm = new THREE.Matrix4(), _pnm = new THREE.Matrix3(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(), _ps = new THREE.Vector3(), _pr = new THREE.Color();
function partiEkle(parti, geo, renk, x, y, z, sx, sy, sz, ry=0, titre=0) {
  _pm.compose(_pv.set(x,y,z), _pq.setFromEuler(_pe.set(0,ry,0)), _ps.set(sx,sy,sz)); partiEkleM(parti, geo, renk, _pm, titre);
}
function partiEkleM(parti, geo, renk, matris, titre=0) {
  if (geo.index) geo = geo.toNonIndexed();
  if (matris !== _pm) _pm.copy(matris); _pnm.getNormalMatrix(_pm); _pr.set(renk);
  const P = geo.attributes.position, N = geo.attributes.normal;
  for (let i=0;i<P.count;i++) {
    _pv.fromBufferAttribute(P,i).applyMatrix4(_pm); parti.p.push(_pv.x,_pv.y,_pv.z);
    _pn.fromBufferAttribute(N,i).applyMatrix3(_pnm).normalize(); parti.n.push(_pn.x,_pn.y,_pn.z);
    const f = titre ? 1 + (((Math.floor(i/3)*7919) % 13)/13 - .5) * titre : 1; parti.c.push(_pr.r*f, _pr.g*f, _pr.b*f);
  }
}
// Bir kabın doğrudan çocukları arasındaki düz renkli (dokusuz, parlamayan, saydam olmayan) kutuları tek mesh'e indirir.
function birlestir(kap, uygun=() => true) {
  const parti = yeniParti(), sil = [];
  kap.updateMatrixWorld(true); const tersi = new THREE.Matrix4().copy(kap.matrixWorld).invert(), m4 = new THREE.Matrix4();
  for (const m of kap.children) {
    const mt = m.material;
    if (!m.isMesh || m.isInstancedMesh || !m.visible || !mt?.isMeshLambertMaterial || mt.map || mt.transparent || mt.vertexColors || (mt.emissive && mt.emissive.getHex()) || !uygun(m)) continue;
    partiEkleM(parti, m.geometry, mt.color, m4.multiplyMatrices(tersi, m.matrixWorld)); sil.push(m);
  }
  if (sil.length < 2) return null;
  for (const m of sil) { kap.remove(m); m.geometry.dispose(); m.material.dispose(); }
  const mesh = partiMesh(parti); kap.add(mesh); return mesh;
}
// Aynı malzemeyi paylaşan (dokulu/parlayan olabilir) kök mesh'leri malzeme başına tek geometriye indirir.
function malzemeyeGoreBirlestir(kap, uygun=() => true) {
  const gruplar = new Map(); kap.updateMatrixWorld(true);
  for (const m of kap.children) if (m.isMesh && !m.isInstancedMesh && m.visible && uygun(m) && m.geometry.attributes.uv) { const l = gruplar.get(m.material) || []; l.push(m); gruplar.set(m.material, l); }
  for (const [malz, liste] of gruplar) { if (liste.length < 2) continue;
    const p = [], n = [], u = [], nm = new THREE.Matrix3(), v = new THREE.Vector3(); let golge = false;
    for (const m of liste) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; nm.getNormalMatrix(m.matrixWorld);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i=0;i<P.count;i++) { v.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld); p.push(v.x,v.y,v.z); v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize(); n.push(v.x,v.y,v.z); u.push(U.getX(i),U.getY(i)); }
      golge ||= m.castShadow; kap.remove(m); m.geometry.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u,2));
    const mesh = new THREE.Mesh(g, malz); mesh.castShadow = golge; mesh.receiveShadow = true; kap.add(mesh); }
}
function partiMesh(parti, golge=true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(parti.p,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(parti.n,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(parti.c,3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors:true })); m.castShadow = golge; m.receiveShadow = true; return m;
}
function partiBitir(parti, golge=true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(parti.p,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(parti.n,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(parti.c,3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors:true })); m.castShadow = golge; m.receiveShadow = true; m.matrixAutoUpdate = false; sahne.add(m); return m;
}
// Yerel çerçeve: (x,z) noktasında ry yönüne bakan eşya; ön yüz +z. y = alt kenar.
const yerel = (x, z, ry=0) => { const c = Math.cos(ry), s = Math.sin(ry);
  return (w,h,d,renk,lx,y0,lz,geo=KUTU_G,titre=0) => partiEkle(PARTI, geo, renk, x+lx*c+lz*s, y0+h/2, z-lx*s+lz*c, w, h, d, ry, titre); };
// Dokulu düz yüzey (halı, tablo resmi, pano): ayrı mesh, malzeme dokuya göre önbellekte
const DOKU_MALZ = new Map();
function dokuluYuzey(t, w, h, x, y, z, ry=0, yatay=false, rx=1, rz=1, isik=0) {
  const anahtar = t.uuid + rx + 'x' + rz + isik; let m = DOKU_MALZ.get(anahtar);
  if (!m) { m = new THREE.MeshLambertMaterial({ map: rx===1 && rz===1 ? t : tekrarli(t, rx, rz), ...(isik ? { emissive:0xffffff, emissiveMap:t, emissiveIntensity:isik } : {}) }); DOKU_MALZ.set(anahtar, m); }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  if (yatay) mesh.rotation.x = -Math.PI/2; else mesh.rotation.y = ry;
  mesh.position.set(x, y, z); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); sahne.add(mesh); return mesh;
}
// Piksel dokular
const DOKU = {
  parke: pikselDoku('parke', 32, 32, (k) => { const r = ['#b77b46','#ad7240','#c0854f','#a96d3b']; for (let y=0;y<4;y++) { k.fillStyle = r[y%4]; k.fillRect(0,y*8,32,8); k.fillStyle = '#8a5530'; k.fillRect(0,y*8+7,32,1); k.fillRect((y*13)%32,y*8,1,8); for (let i=0;i<5;i++) { k.fillStyle = 'rgba(90,50,20,.25)'; k.fillRect((i*7+y*5)%30, y*8+2+(i%3)*2, 3, 1); } } }),
  karoHali: pikselDoku('karoHali', 16, 16, (k) => { k.fillStyle = '#d8d8d8'; k.fillRect(0,0,16,16); for (let i=0;i<40;i++) { k.fillStyle = ['#c8c8c8','#e4e4e4','#bdbdbd'][i%3]; k.fillRect((i*7)%16, (i*11)%16, 1, 1); } k.fillStyle = '#b0b0b0'; k.fillRect(0,15,16,1); k.fillRect(15,0,1,16); }),
  yukseltilmis: pikselDoku('yukseltilmis', 16, 16, (k) => { k.fillStyle = '#9aa1a8'; k.fillRect(0,0,16,16); k.fillStyle = '#868d94'; k.fillRect(0,0,16,1); k.fillRect(0,0,1,16); k.fillStyle = '#b4bac0'; k.fillRect(1,1,14,1); for (const [x,y] of [[4,4],[11,4],[4,11],[11,11]]) { k.fillStyle = '#6f767d'; k.fillRect(x,y,1,1); } }),
  duvar: pikselDoku('duvar', 16, 16, (k) => { k.fillStyle = '#ffffff'; k.fillRect(0,0,16,16); k.fillStyle = '#ececec'; for (let x=0;x<16;x+=4) k.fillRect(x,0,2,16); k.fillStyle = '#e0e0e0'; k.fillRect(1,4,1,1); k.fillRect(9,11,1,1); }),
  kitap: pikselDoku('kitap', 32, 16, (k) => { const r = ['#c0392b','#2e6fb7','#e0a526','#2f8a4c','#7c4dbe','#e7e1d2','#d35f2a']; let x = 0, i = 0; k.fillStyle = '#4e3019'; k.fillRect(0,0,32,16); while (x < 32) { const w = 3 + (i*5)%3; k.fillStyle = r[i%7]; k.fillRect(x, 16-(11+(i*3)%5), w-1, 16); k.fillStyle = 'rgba(255,255,255,.35)'; k.fillRect(x+1, 7, w-3, 1); x += w; i++; } }),
};
const haliDesen = (ad, a, b, kenar) => pikselDoku('hali-'+ad, 48, 32, (k) => { k.fillStyle = a; k.fillRect(0,0,48,32); k.fillStyle = kenar; k.fillRect(2,2,44,1); k.fillRect(2,29,44,1); k.fillRect(2,2,1,28); k.fillRect(45,2,1,28);
  k.fillStyle = b; k.fillRect(4,4,40,24); k.fillStyle = kenar; for (let i=0;i<4;i++) { k.fillRect(9+i*10,14,4,4); k.fillRect(11+i*10,12,1,8); k.fillRect(7+i*10,16,8,1); } k.fillStyle = a; for (let i=0;i<48;i+=4) { k.fillRect(i,0,2,1); k.fillRect(i+2,31,2,1); } });
const resimDoku = (ad, ciz) => pikselDoku('resim-'+ad, 32, 24, ciz);
const RESIM = {
  manzara: resimDoku('manzara', (k) => { k.fillStyle = '#3d6b8a'; k.fillRect(0,0,32,24); k.fillStyle = '#f5d36b'; k.fillRect(24,4,3,3); k.fillStyle = '#5f8f5a'; for (let x=0;x<32;x++) { const h = 8 + Math.abs(((x*3)%20)-10)/2; k.fillRect(x,24-h,1,h); } k.fillStyle = '#78a66f'; for (let x=10;x<26;x++) k.fillRect(x, 17-Math.abs(x-18)/2, 1, 8); }),
  bogaz: resimDoku('bogaz', (k) => { k.fillStyle = '#f2a65a'; k.fillRect(0,0,32,12); k.fillStyle = '#e8875a'; k.fillRect(0,8,32,4); k.fillStyle = '#2d5d7b'; k.fillRect(0,12,32,12); k.fillStyle = '#5c3d2e'; k.fillRect(4,6,3,6); k.fillRect(3,5,5,1); k.fillRect(22,4,2,8); k.fillRect(25,7,4,5); k.fillStyle = '#c9d6df'; k.fillRect(6,15,6,1); k.fillRect(18,19,7,1); }),
  soyut: resimDoku('soyut', (k) => { k.fillStyle = '#f4efe2'; k.fillRect(0,0,32,24); k.fillStyle = '#e85d2a'; k.fillRect(3,3,12,10); k.fillStyle = '#2e6fb7'; k.fillRect(17,8,12,13); k.fillStyle = '#f2c14e'; k.fillRect(8,15,8,6); k.fillStyle = '#222'; k.fillRect(15,0,1,24); k.fillRect(0,13,32,1); }),
  uygulama: resimDoku('uygulama', (k) => { k.fillStyle = '#1e2230'; k.fillRect(0,0,32,24); for (let i=0;i<3;i++) { const x = 3+i*10; k.fillStyle = '#f4f4f4'; k.fillRect(x,2,7,20); k.fillStyle = ['#ff7a1a','#3b82f6','#16a34a'][i]; k.fillRect(x+1,4,5,3); k.fillStyle = '#cbd5e1'; for (let j=0;j<4;j++) k.fillRect(x+1,9+j*3,5-(j%2),1); } }),
  ates: resimDoku('ates', (k) => { k.fillStyle = '#20392b'; k.fillRect(0,0,32,24); k.fillStyle = '#ffca28'; k.fillRect(13,6,6,14); k.fillStyle = '#ffa000'; k.fillRect(11,10,10,10); k.fillStyle = '#f57c00'; k.fillRect(12,14,8,6); k.fillStyle = '#ffe082'; k.fillRect(15,12,2,6); k.fillStyle = '#e8f5e9'; k.fillRect(6,21,20,1); }),
  uyari: resimDoku('uyari', (k) => { k.fillStyle = '#facc15'; k.fillRect(0,0,32,24); k.fillStyle = '#111'; k.fillRect(0,0,32,2); k.fillRect(0,22,32,2); k.beginPath(); k.moveTo(16,4); k.lineTo(26,19); k.lineTo(6,19); k.closePath(); k.fill(); k.fillStyle = '#facc15'; k.fillRect(15,8,2,6); k.fillRect(15,16,2,2); }),
  hata: resimDoku('hata', (k) => { k.fillStyle = '#c69c6d'; k.fillRect(0,0,32,24); for (const [x,y,c] of [[2,2,'#f87171'],[10,3,'#facc15'],[19,2,'#f87171'],[25,4,'#4ade80'],[3,12,'#4ade80'],[12,13,'#facc15'],[21,12,'#f87171'],[26,15,'#4ade80']]) { k.fillStyle = c; k.fillRect(x,y,6,6); k.fillStyle = 'rgba(0,0,0,.35)'; k.fillRect(x+1,y+2,4,1); k.fillRect(x+1,y+4,3,1); k.fillStyle = '#b91c1c'; k.fillRect(x+2,y,2,1); } }),
  plan: resimDoku('plan', (k) => { k.fillStyle = '#f7f7f2'; k.fillRect(0,0,32,24); const r = ['#e85d2a','#3b82f6','#16a34a','#555']; for (let i=0;i<4;i++) { k.fillStyle = r[i]; k.fillRect(3,3+i*5,9+(i*7)%13,2); } k.fillStyle = '#9ca3af'; k.fillRect(19,3,1,18); for (let i=0;i<3;i++) { k.fillStyle = ['#fde047','#a5f3fc','#fbcfe8'][i]; k.fillRect(22,3+i*6,7,5); } }),
  menuShabby: resimDoku('menuShabby', (k) => { k.fillStyle = '#2b1a10'; k.fillRect(0,0,32,24); k.fillStyle = '#fde68a'; k.fillRect(3,2,26,2); for (let i=0;i<5;i++) { k.fillStyle = '#f5deb3'; k.fillRect(3,7+i*3,14,1); k.fillStyle = '#fbbf24'; k.fillRect(24,7+i*3,5,1); } }),
  menuKahve: resimDoku('menuKahve', (k) => { k.fillStyle = '#123f2c'; k.fillRect(0,0,32,24); k.fillStyle = '#ffffff'; k.fillRect(3,2,26,2); for (let i=0;i<5;i++) { k.fillStyle = '#d1fae5'; k.fillRect(3,7+i*3,13,1); k.fillStyle = '#a7f3d0'; k.fillRect(24,7+i*3,5,1); } k.fillStyle = '#e7d3b0'; k.fillRect(19,7,3,4); }),
  kpss: resimDoku('kpss', (k) => { k.fillStyle = '#fef2f2'; k.fillRect(0,0,32,24); k.fillStyle = '#dc2626'; k.fillRect(0,0,32,6); k.fillStyle = '#fff'; k.fillRect(4,2,24,2); for (let i=0;i<5;i++) { k.fillStyle = i%2 ? '#1f2937' : '#6b7280'; k.fillRect(4,9+i*3,18+(i*5)%8,1); } }),
  pencere: resimDoku('pencere', (k) => { k.fillStyle = '#9fd0e8'; k.fillRect(0,0,32,24); k.fillStyle = '#bfe3f2'; k.fillRect(0,0,32,10); k.fillStyle = '#e6f4fa'; k.fillRect(3,3,8,1); k.fillRect(20,6,6,1); k.fillStyle = '#7fb5cf'; k.fillRect(0,18,32,6); }),
};

// ---- Eşya kütüphanesi (alt kenar y=0; ön yüz +z yönüne bakar) ----
const CEVIZ = 0x5a331b, CEVIZ_ACIK = 0x7a4a28, MESE = 0xb98049, DEMIR = 0x2b2f33;
function kitaplik(x, z, ry=0, gen=1.8, yuk=2.2, renk=0x6b4426) {
  const L = yerel(x, z, ry); L(gen, yuk, .08, ton(renk,.8), 0, 0, -.22); for (const dx of [-gen/2+.04, gen/2-.04]) L(.08, yuk, .5, renk, dx, 0, 0);
  L(gen, .08, .5, renk, 0, yuk-.08, 0); const raf = Math.max(3, Math.round(yuk/.55));
  const renkler = [0xc0392b,0x2e6fb7,0xe0a526,0x2f8a4c,0x7c4dbe,0xe7e1d2,0xd35f2a,0x1f6f78];
  for (let r=0;r<raf;r++) { const y = .06 + r*(yuk-.14)/raf; L(gen-.1, .05, .46, ton(renk,.9), 0, y, 0);
    let bx = -gen/2 + .12, i = r*3; while (bx < gen/2 - .2) { const w = .07 + ((i*5)%3)*.025, h = .26 + ((i*7)%4)*.04; if ((i*11)%9 !== 0) L(w, h, .3, renkler[i%8], bx+w/2, y+.05, .02); bx += w + .01; i++; } }
}
function ton(renk, f) { return new THREE.Color(renk).multiplyScalar(f).getHex(); }
function saksi(x, z, b=1, cicek=null) { const L = yerel(x, z);
  L(.46*b, .46*b, .46*b, 0xb5653a, 0, 0, 0, SIL_G); L(.5*b, .07*b, .5*b, 0x9a5230, 0, .42*b, 0, SIL_G); L(.4*b, .03, .4*b, 0x4a3220, 0, .46*b, 0, SIL_G);
  for (const [dx,y,dz,r] of [[0,.85,0,.4],[.17,1.22,.1,.32],[-.16,1.18,-.1,.3],[0,1.55,.02,.27],[.08,1.85,-.05,.18]]) L(r*b*2, r*b*2, r*b*2, [0x2f7d3a,0x3d9446,0x2a6f34][Math.abs(Math.round(dx*20))%3], dx*b, (y-r)*b, dz*b, TAC_G, .35);
  if (cicek) for (const [dx,y,dz] of [[.2,1.3,.25],[-.25,1.1,.2],[.05,1.75,.22]]) L(.09*b, .09*b, .09*b, cicek, dx*b, y*b, dz*b);
}
function kanepe(x, z, ry, w, renk, yastik=[0xf2c14e,0xe85d2a]) { const L = yerel(x, z, ry);
  L(w, .42, .9, renk, 0, 0, 0); L(w, .62, .26, ton(renk,.92), 0, .4, -.32); for (const dx of [-w/2+.13, w/2-.13]) L(.26, .34, .9, ton(renk,.88), dx, .4, 0);
  const n = Math.max(2, Math.round((w-.6)/.8)); for (let i=0;i<n;i++) L((w-.6)/n-.04, .1, .62, ton(renk,1.12), -(w-.6)/2+(i+.5)*(w-.6)/n, .42, .08);
  L(.36, .32, .12, yastik[0], -w/2+.55, .5, -.14); L(.36, .32, .12, yastik[1], w/2-.55, .5, -.14);
  for (const dx of [-w/2+.1, w/2-.1]) for (const dz of [-.35,.35]) L(.06, .08, .06, 0x2b1d14, dx, -.0, dz);
}
function koltuk(x, z, ry, renk) { const L = yerel(x, z, ry); L(.85, .42, .8, renk, 0, 0, 0); L(.85, .62, .2, ton(renk,.9), 0, .4, -.3); for (const dx of [-.38,.38]) L(.14, .3, .8, ton(renk,.85), dx, .4, 0); L(.6, .1, .55, ton(renk,1.12), 0, .42, .06); }
function sehpa(x, z, ry=0, w=1.3, d=.75) { const L = yerel(x, z, ry); L(w, .06, d, CEVIZ_ACIK, 0, .42, 0); for (const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]) L(.06, .42, .06, CEVIZ, dx*(w/2-.08), 0, dz*(d/2-.08));
  L(.14, .13, .14, 0xf4efe6, -w/4, .48, 0, SIL_G); L(.38, .05, .28, 0xe85d2a, w/5, .48, .05); L(.3, .04, .22, 0x2e6fb7, w/5, .53, .03); }
function ayakliLamba(x, z) { const L = yerel(x, z); L(.32, .04, .32, DEMIR, 0, 0, 0, SIL_G); L(.05, 1.85, .05, DEMIR, 0, .04, 0); L(.44, .36, .44, 0xf6dfa4, 0, 1.85, 0, SIL_G); }
function masaLambasi(L, lx, y, lz) { L(.18, .03, .18, DEMIR, lx, y, lz, SIL_G); L(.04, .36, .04, 0xc9a24a, lx, y, lz); L(.4, .11, .18, 0x2e7d4f, lx, y+.34, lz+.04); }
function dosyaDolabi(x, z, ry=0, kat=3) { const L = yerel(x, z, ry); L(.75, kat*.42+.06, .65, 0x7d8690, 0, 0, 0); for (let i=0;i<kat;i++) { L(.68, .015, .02, 0x4b535b, 0, .05+i*.42, .33); L(.2, .04, .03, 0xd7dde3, 0, .3+i*.42, .34); L(.12, .06, .01, 0xf8fafc, 0, .38+i*.42, .335); } }
function tablo(t, x, y, z, ry, w, h, cerceve=0xc9a24a) { const L = yerel(x, z, ry); L(w+.12, h+.12, .05, cerceve, 0, y-(h+.12)/2, 0); const c = Math.cos(ry), s = Math.sin(ry); dokuluYuzey(t, w, h, x+.03*s, y, z+.03*c, ry); }
function duvarPencere(x, y, z, ry, w=2.2, h=1.25, perde=0xb8453a) { const L = yerel(x, z, ry); L(w+.16, h+.16, .06, 0x4c3a2a, 0, y-(h+.16)/2, 0);
  const c = Math.cos(ry), s = Math.sin(ry); dokuluYuzey(RESIM.pencere, w, h, x+.035*s, y, z+.035*c, ry, false, 1, 1, .25);
  L(.05, h, .08, 0x4c3a2a, 0, y-h/2, .04); L(w, .05, .08, 0x4c3a2a, 0, y+h*.15, .04);
  for (const dx of [-w/2-.22, w/2+.22]) { L(.46, h+.5, .1, perde, dx, y-h/2-.35, .08); for (let i=0;i<3;i++) L(.04, h+.5, .12, ton(perde,.78), dx-.16+i*.16, y-h/2-.35, .08); }
  L(w+1.1, .05, .05, 0x3d2717, 0, y+h/2+.18, .16); L(w+.3, .06, .2, 0xe9dcc4, 0, y-h/2-.12, .1); }
function beyazTahta(t, x, y, z, ry, w=2, h=1.1) { const L = yerel(x, z, ry); L(w+.1, h+.1, .05, 0x9ca3af, 0, y-(h+.1)/2, 0); L(w*.8, .04, .1, 0x9ca3af, 0, y-h/2-.08, .05); L(.12, .03, .04, 0xe85d2a, -.3, y-h/2-.04, .07); L(.12, .03, .04, 0x2563eb, -.1, y-h/2-.04, .07);
  const c = Math.cos(ry), s = Math.sin(ry); dokuluYuzey(t, w, h, x+.03*s, y, z+.03*c, ry); }
function duvarSaati(x, y, z, ry) { const L = yerel(x, z, ry); L(.48, .48, .05, 0x3d2717, 0, y-.24, 0, SIL_G); }
function suSebili(x, z, ry=0) { const L = yerel(x, z, ry); L(.45, 1.0, .45, 0xe5e7eb, 0, 0, 0); L(.36, .46, .36, 0x7dc9de, 0, 1.0, 0, SIL_G); L(.1, .06, .06, 0x2563eb, -.08, .72, .24); L(.1, .06, .06, 0xdc2626, .08, .72, .24); }
function yanginTupu(x, z) { const L = yerel(x, z); L(.2, .55, .2, 0xdc2626, 0, 0, 0, SIL_G); L(.12, .08, .12, DEMIR, 0, .55, 0); L(.04, .04, .2, DEMIR, .05, .6, .08); }
function kahveKosesi(x, z, ry=0, w=2.2) { const L = yerel(x, z, ry); L(w, .9, .6, 0x3b6258, 0, 0, 0); L(w+.08, .06, .66, 0xd6a678, 0, .9, 0);
  L(.45, .5, .38, 0x263438, -w/2+.4, .96, -.05); L(.18, .1, .14, 0xf4efe6, -w/2+.4, .98, .12); L(.32, .38, .3, 0xb91c1c, -w/2+1.0, .96, -.05); for (let i=0;i<4;i++) L(.1, .12, .1, [0xf4efe6,0xfde68a,0x93c5fd,0xfca5a5][i], .1+i*.16, .96, .1, SIL_G); L(.36, .3, .3, 0xe5e7eb, w/2-.3, .96, -.05); }
function yazici(x, z, ry=0) { const L = yerel(x, z, ry); L(.9, .7, .6, MESE, 0, 0, 0); L(.7, .3, .5, 0xe5e7eb, 0, .7, 0); L(.5, .04, .25, 0xf8fafc, 0, 1.0, .1); L(.08, .04, .02, 0x22c55e, .25, .85, .26); }
function kagitYigini(x, z, n=4) { const L = yerel(x, z); for (let i=0;i<n;i++) L(.42, .05, .32, i%2 ? 0xf8fafc : 0xefe8d6, (i%2)*.03, i*.05, 0); }
function kitapYigini(x, z, n=6, ry=0) { const L = yerel(x, z, ry); const r = [0xc0392b,0x2e6fb7,0xe0a526,0x2f8a4c,0x7c4dbe,0xf8fafc]; for (let i=0;i<n;i++) L(.46-(i%3)*.05, .09, .34, r[i%6], (i%2)*.04-.02, i*.09, ((i*3)%2)*.03); }
function pufKoltuk(x, z, renk) { const L = yerel(x, z); L(.7, .42, .7, renk, 0, 0, 0, SIL_G, .1); L(.6, .1, .6, ton(renk,1.15), 0, .4, 0, SIL_G); }
function televizyon(x, y, z, ry) { const L = yerel(x, z, ry); L(2.0, 1.15, .08, 0x111418, 0, y-.58, 0); const c = Math.cos(ry), s = Math.sin(ry); dokuluYuzey(RESIM.bogaz, 1.86, 1.02, x+.05*s, y, z+.05*c, ry, false, 1, 1, .5); }
function pinpon(x, z, ry=0) { const L = yerel(x, z, ry); L(2.7, .06, 1.5, 0x1f6f4a, 0, .74, 0); L(2.7, .012, .03, 0xf8fafc, 0, .8, 0); L(.03, .012, 1.5, 0xf8fafc, 0, .8, 0); L(.04, .16, 1.6, 0xe5e7eb, 0, .8, 0); for (const [dx,dz] of [[-1.2,-.6],[1.2,-.6],[-1.2,.6],[1.2,.6]]) L(.07, .74, .07, DEMIR, dx, 0, dz); L(.16, .02, .1, 0xdc2626, -.6, .8, .3); L(.06, .06, .06, 0xfff7ed, .3, .8, -.2, SIL_G); }
function oyunMakinesi(x, z, ry) { const L = yerel(x, z, ry); L(.75, 1.7, .7, 0x7c3aed, 0, 0, 0); L(.62, .45, .05, 0x111827, 0, 1.05, .36); L(.62, .12, .3, 0x4c1d95, 0, .82, .45); L(.06, .1, .06, 0xef4444, -.15, .94, .48); L(.06, .06, .06, 0xfacc15, .1, .94, .48, SIL_G); L(.75, .2, .72, 0xf472b6, 0, 1.7, 0); }
function kablo(x1, z1, x2, z2, renk=0x111111, y=.02) { const dx = x2-x1, dz = z2-z1, uz = Math.hypot(dx,dz); partiEkle(PARTI, KUTU_G, renk, (x1+x2)/2, y, (z1+z2)/2, .07, .04, uz, Math.atan2(dx, dz)); }
function sandalye(x, z, ry, renk=0x334155) { const L = yerel(x, z, ry); L(.5, .06, .5, renk, 0, .45, 0); L(.5, .5, .06, renk, 0, .5, -.22); for (const [dx,dz] of [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]]) L(.04, .45, .04, DEMIR, dx, 0, dz); }
function bank(x, z, ry, w=2) { const L = yerel(x, z, ry); L(w, .08, .5, 0x9f7254, 0, .42, 0); L(w, .4, .06, 0x9f7254, 0, .5, -.22); for (const dx of [-w/2+.15, w/2-.15]) L(.08, .42, .45, 0x475558, dx, 0, 0); }
function sarkitLamba(x, z, y=2.4, renk=0xfde68a) { const L = yerel(x, z); L(.02, .7, .02, DEMIR, 0, y-.7, 0); L(.4, .22, .4, 0x1f2937, 0, y-.92, 0, SIL_G); L(.24, .06, .24, renk, 0, y-.96, 0, SIL_G); }
function halı(t, x, z, w, d) { return dokuluYuzey(t, w, d, x, .022, z, 0, true); }

const odaEtiket = [];
const binaEni = CEPHE.sag-CEPHE.sol, binaBoyu = CEPHE.on-CEPHE.arka;
const binaX = (CEPHE.sol+CEPHE.sag)/2, binaZ = (CEPHE.arka+CEPHE.on)/2;
// Gökyüzü + ufukta sis: zemin uzakta havaya karışır, bina yere oturur.
const GOK = new THREE.Color(0xb9d3e4);
sahne.background = GOK.clone();
sahne.fog = new THREE.Fog(GOK.clone(), 120, 260);
const DIS_MALZEME = []; // gece kararan dış yüzeyler (ofis içi aydınlık kalır)
const tuvalDoku = (boyut, ciz, tekrar=1) => {
  const c = document.createElement('canvas'); c.width = c.height = boyut; ciz(c.getContext('2d'), boyut);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tekrar, tekrar); t.anisotropy = 4; return t;
};
const gurultu = (k, n, renkler, boyut, adet) => { for (let i=0;i<adet;i++) { k.fillStyle = renkler[i % renkler.length]; k.fillRect(Math.random()*n, Math.random()*n, boyut, boyut); } };
const betonDoku = tuvalDoku(128, (k,n) => { k.fillStyle = '#b8b3a9'; k.fillRect(0,0,n,n); gurultu(k,n,['#aca79d','#c3beb4','#a39e95'],2,1500); k.strokeStyle = '#9c978e'; k.lineWidth = 2; k.strokeRect(0,0,n,n); });
const cimDoku = tuvalDoku(256, (k,n) => { k.fillStyle = '#6f8a55'; k.fillRect(0,0,n,n); gurultu(k,n,['#64804c','#7b965f','#5d7845','#83a066'],3,5000); }, 160);
const cim = new THREE.Mesh(new THREE.PlaneGeometry(800,800), new THREE.MeshStandardMaterial({ color:0xffffff, map:cimDoku, roughness:1 }));
cim.rotation.x = -Math.PI/2; DIS_MALZEME.push(cim.material);
cim.position.y = -.4;
cim.receiveShadow = true;
sahne.add(cim);
// Dokular: parke (sıcak odalar), halı (koyu odalar), beton (koridor, kaldırım)
const parkeDoku = tuvalDoku(256, (k,n) => { for (let y=0;y<n;y+=32) for (let x=-(y%64);x<n;x+=128) { const v = 200 + Math.random()*40;
  k.fillStyle = `rgb(${v},${v*.82|0},${v*.62|0})`; k.fillRect(x,y,128,32); k.strokeStyle = 'rgba(60,35,15,.45)'; k.strokeRect(x+.5,y+.5,128,32);
  for (let i=0;i<6;i++) { k.fillStyle = 'rgba(90,55,25,.12)'; k.fillRect(x, y+4+Math.random()*24, 128, 1); } } });
const haliDoku = tuvalDoku(128, (k,n) => { k.fillStyle = '#cfcfcf'; k.fillRect(0,0,n,n); gurultu(k,n,['#bdbdbd','#dedede','#c6c6c6','#ababab'],1.5,6000); });
const dokuKopya = (d, rx, rz) => { const t = d.clone(); t.needsUpdate = true; t.repeat.set(rx, rz); return t; };
const zemin = kutu(binaEni+.24,.3,binaBoyu+.24,0x42464a,binaX,-.23,binaZ);
// Açık renkli zemin yan koridorları ana koridora bağlar.
const koridor = kutu(binaEni,.06,binaBoyu,0x6a625a,binaX,-.05,binaZ); // koyu sıcak koridor
koridor.material.map = dokuKopya(betonDoku, binaEni/4, binaBoyu/4); zemin.material.map = koridor.material.map;

function duvarParcasi(bas, son, dik, eksen, alt, ust, renk, kalinlik=.2) {
  const orta = (bas+son)/2, uzunluk = son-bas;
  return kutu(dik ? kalinlik : uzunluk,ust-alt,dik ? uzunluk : kalinlik,renk,
    dik ? eksen : orta,(alt+ust)/2,dik ? orta : eksen);
}
function duvar(bas, son, dik, eksen, yukseklik, renk=0xeee5d5, lambri=null) {
  const m = duvarParcasi(bas,son,dik,eksen,0,yukseklik-.045,renk);
  duvarParcasi(bas,son,dik,eksen,yukseklik-.045,yukseklik,0x514841);
  if (yukseklik > 1) m.material.map = tekrarli(DOKU.duvar, (son-bas)/1.2, yukseklik/1.2);
  if (lambri !== null && son - bas > .05) { const orta = (bas+son)/2, u = son-bas;
    partiEkle(PARTI, KUTU_G, lambri, dik ? eksen+.12 : orta, .5, dik ? orta : eksen+.12, dik ? .05 : u, 1, dik ? u : .05);
    partiEkle(PARTI, KUTU_G, ton(lambri,.75), dik ? eksen+.15 : orta, 1.02, dik ? orta : eksen+.15, dik ? .07 : u, .06, dik ? u : .07);
    partiEkle(PARTI, KUTU_G, ton(lambri,.7), dik ? eksen+.13 : orta, .06, dik ? orta : eksen+.13, dik ? .06 : u, .12, dik ? u : .06); }
  return m;
}
// Oda stilleri: zemin dokusu, duvar kâğıdı rengi, lambri (alt ahşap kaplama)
const DUVAR_Y = 2.5;
const ODA_STIL = {
  'Şef odası':{ zemin:'parke', renk:0xffffff, duvar:0xead7b8, lambri:0x6b4426 },
  'iOS':{ zemin:'parke', renk:0xf2e6da, duvar:0xd5e3f0, lambri:0x7f95ad },
  'Sunucu':{ zemin:'yukseltilmis', renk:0xffffff, duvar:0x5b6470, lambri:0x3a414b },
  'İçerik ve belge':{ zemin:'parke', renk:0xffeccc, duvar:0xf0e0b2, lambri:0x8b6a3e },
  'İnceleme (ikinci göz)':{ zemin:'karoHali', renk:0x9fb093, duvar:0xdde7cf, lambri:0x5f7350 },
  'Firebase':{ zemin:'karoHali', renk:0xc9b08f, duvar:0xfbe3c6, lambri:0xb45309 },
  'Mola odası':{ zemin:'parke', renk:0xffffff, duvar:0xf1e2cc, lambri:0x3b6258 },
  'KPSS çalışma odası':{ zemin:'parke', renk:0xf4dccf, duvar:0xf3dcd2, lambri:0x7f1d1d },
};
function kapiYap(k, dik) {
  const kasa = 0x485457, kanat = 0xa66f47;
  for (const kenar of [-KAPI_GENISLIGI/2,KAPI_GENISLIGI/2]) {
    kutu(.12,2.35,.12,kasa,k.x+(dik ? 0 : kenar),1.175,k.z+(dik ? kenar : 0));
  }
  kutu(dik ? .14 : KAPI_GENISLIGI+.12,.12,dik ? KAPI_GENISLIGI+.12 : .14,kasa,k.x,2.35,k.z);
  const mentese = -KAPI_GENISLIGI/2;
  const kanatBoyu = KAPI_GENISLIGI-.12;
  const kanatX = k.x+(dik ? k.yon*kanatBoyu/2 : mentese);
  const kanatZ = k.z+(dik ? mentese : k.yon*kanatBoyu/2);
  kutu(dik ? kanatBoyu : .09,2.18,dik ? .09 : kanatBoyu,kanat,kanatX,1.12,kanatZ);
  kutu(.14,.08,.14,0xe6c293,
    kanatX+(dik ? k.yon*.51 : 0),1.07,kanatZ+(dik ? 0 : k.yon*.51));
}
for (const o of KAT_PLANI) {
  const stil = ODA_STIL[o.ad];
  const odaZemin = kutu(o.w,.02,o.d,stil.renk,o.x,-.01,o.z);
  odaZemin.material.map = tekrarli(DOKU[stil.zemin], o.w/2, o.d/2);
  const k = o.kapi;
  const dik = o === DINLENME;
  for (const [duvarDik, eksen, bas, son, yukseklik] of [
    [false,o.z-o.d/2,o.x-o.w/2,o.x+o.w/2,DUVAR_Y],
    [false,o.z+o.d/2,o.x-o.w/2,o.x+o.w/2,.4],
    [true,o.x-o.w/2,o.z-o.d/2+.1,o.z+o.d/2-.1,DUVAR_Y],
    [true,o.x+o.w/2,o.z-o.d/2+.1,o.z+o.d/2-.1,.4]
  ]) {
    if (duvarDik !== dik || Math.abs(eksen - (dik ? k.x : k.z)) > 1e-6) {
      duvar(bas,son,duvarDik,eksen,yukseklik,yukseklik>1 ? stil.duvar : 0xeee5d5,yukseklik>1 ? stil.lambri : null);
      continue;
    }
    const aciklik = dik ? k.z : k.x;
    duvar(bas,aciklik-KAPI_GENISLIGI/2,dik,eksen,yukseklik,yukseklik>1 ? stil.duvar : 0xeee5d5,yukseklik>1 ? stil.lambri : null);
    duvar(aciklik+KAPI_GENISLIGI/2,son,dik,eksen,yukseklik,yukseklik>1 ? stil.duvar : 0xeee5d5,yukseklik>1 ? stil.lambri : null);
    if (yukseklik > 1) duvarParcasi(aciklik-KAPI_GENISLIGI/2,aciklik+KAPI_GENISLIGI/2,dik,eksen,2.41,yukseklik,stil.duvar);
  }
  kapiYap(k,dik);
}

function pencereliCephe(bas, son, dik, eksen) {
  const boya = 0xd9cbb6, cerceve = 0x475558;
  duvarParcasi(bas,son,dik,eksen,0,1.22,boya);
  duvarParcasi(bas,son,dik,eksen,2.02,2.155,boya);
  duvarParcasi(bas,son,dik,eksen,2.155,2.2,0x514841);
  const adet = Math.round((son-bas)/7), aralik = (son-bas)/adet;
  let onceki = bas;
  for (let i=0; i<adet; i++) {
    const orta = bas+(i+.5)*aralik;
    const sol = orta-1.55, sag = orta+1.55;
    duvarParcasi(onceki,sol,dik,eksen,1.22,2.02,boya);
    duvarParcasi(sol,sag,dik,eksen,1.22,1.29,cerceve,.24);
    duvarParcasi(sol,sag,dik,eksen,1.95,2.02,cerceve);
    for (const dikme of [sol+.04,orta,sag-.04]) {
      duvarParcasi(dikme-.04,dikme+.04,dik,eksen,1.29,1.95,cerceve,.16);
    }
    for (const [camBas,camSon] of [[sol+.08,orta-.04],[orta+.04,sag-.08]]) {
      duvarParcasi(camBas,camSon,dik,eksen,1.29,1.95,0x88aebc,.06).material = binaCam;
    }
    onceki = sag;
  }
  duvarParcasi(onceki,son,dik,eksen,1.22,2.02,boya);
}
pencereliCephe(CEPHE.sol-.1,CEPHE.sag+.1,false,CEPHE.arka);
pencereliCephe(CEPHE.arka+.1,CEPHE.on-.1,true,CEPHE.sol);
duvar(CEPHE.arka+.1,CEPHE.on-.1,true,CEPHE.sag,.4,0xd9cbb6);
duvar(CEPHE.sol-.1,GIRIS_X-KAPI_GENISLIGI/2,false,CEPHE.on,.4,0xd9cbb6);
duvar(GIRIS_X+KAPI_GENISLIGI/2,CEPHE.sag+.1,false,CEPHE.on,.4,0xd9cbb6);
kapiYap({ x:GIRIS_X, z:CEPHE.on, yon:1 },false);
kutu(2.55,.16,1.25,0x475558,GIRIS_X,2.49,CEPHE.on+.5);
kutu(2.55,.06,.08,0x9f7254,GIRIS_X,2.4,CEPHE.on+1.09);

const icerikOda = ODALAR.find(o => o.ad === 'İçerik ve belge');
for (const [x,z] of [[-14.5,-3.1],[8.5,-3.1],[icerikOda.x-icerikOda.w/2+.7,1.55],[GIRIS_X-.85,1.55]]) {
  saksi(x, z, 1.2);
}

// Hazır oda eşyalarını oda merkezlerine yerleştir.
function odaEsyalariTasi(ad, eskiX, eskiZ, ilk) {
  const oda = ODALAR.find(o => o.ad === ad);
  const grup = new THREE.Group();
  grup.add(...sahne.children.slice(ilk));
  grup.position.set(oda.x-eskiX,0,oda.z-eskiZ);
  sahne.add(grup);
}
let esyaBaslangici;
// ODA_DEKOR
esyaBaslangici = sahne.children.length;
// Sunucu odası: dolaplar (yanıp sönen ışık), kablo kanalı, büyük grafik ekranı, su sebili
const sunucuOda = ODALAR.find(o => o.ad === 'Sunucu');
const sunucuYariEn = sunucuOda.w / 2;
const sunucuSagIc = sunucuYariEn - 1.3;
kutu(.12,2.6,.12,0x9ca3af,sunucuSagIc,1.3,-5.5);
kutu(.6,.3,.6,0xfef3c7,sunucuSagIc,2.7,-5.5,{emissive:0xfde68a,emissiveIntensity:.9});
kutu(.7,1.1,.6,0x111827,sunucuSagIc-.1,.55,2.2); kutu(.5,.25,.05,0xef4444,sunucuSagIc-.1,.9,2.52,{emissive:0xef4444,emissiveIntensity:.6});
const LEDLER = [];
const dolapSayisi = Math.floor((sunucuOda.w - 6) / 3);
for (let i=0;i<dolapSayisi;i++) { const rx = (i - (dolapSayisi - 1) / 2) * 3; kutu(1.3,2.4,.8,0x18181b,rx,1.2,-5.8);
  for (let j=0;j<7;j++) { kutu(1.1,.04,.02,0x3f3f46,rx,.4+j*.3,-5.39); LEDLER.push({ x:rx-.4+((j*3+i)%4)*.1, y:.45+j*.3, z:-5.38, ph:Math.random()*6, yanik:null }); } }
// LED'ler tek InstancedMesh: yanıp sönme yalnız renk değişimi (tek çizim çağrısı)
const ledMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.08,.06,.03), new THREE.MeshBasicMaterial({ color:0xffffff }), LEDLER.length);
{ const mt = new THREE.Matrix4(); LEDLER.forEach((l, i) => { mt.makeTranslation(l.x, l.y, l.z); ledMesh.setMatrixAt(i, mt); ledMesh.setColorAt(i, new THREE.Color(0x22c55e)); }); sahne.add(ledMesh); }
const LED_ACIK = new THREE.Color(0x4ade80), LED_KAPALI = new THREE.Color(0x14532d);
kutu(sunucuOda.w-6.5,.12,.3,0x52525b,0,2.55,-5.6);
const grafikDoku = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; return { c, t:new THREE.CanvasTexture(c) }; })();
const grafik = new THREE.Mesh(new THREE.BoxGeometry(.08,1.4,3.2), new THREE.MeshStandardMaterial({ map:grafikDoku.t, emissive:0xffffff, emissiveMap:grafikDoku.t, emissiveIntensity:.8 })); grafik.position.set(-sunucuYariEn+.18,1.6,-.5); sahne.add(grafik);
const grafikCiz = t => { const k = grafikDoku.c.getContext('2d'); k.fillStyle = '#0b1220'; k.fillRect(0,0,256,128); k.strokeStyle = '#1e293b'; for (let x=0;x<256;x+=32) { k.beginPath(); k.moveTo(x,0); k.lineTo(x,128); k.stroke(); }
  k.strokeStyle = '#22d3ee'; k.lineWidth = 3; k.beginPath(); for (let x=0;x<=256;x+=8) { const y = 70 + Math.sin(x*.05 + t*1.5)*22 + Math.sin(x*.13 + t*.7)*10; x ? k.lineTo(x,y) : k.moveTo(x,y); } k.stroke();
  k.fillStyle = '#4ade80'; k.font = '700 18px -apple-system, Helvetica, sans-serif'; k.fillText('API 200 · %99.9', 10, 22); grafikDoku.t.needsUpdate = true; };
kutu(.5,1.2,.5,0xe5e7eb,sunucuSagIc-.1,.6,-.3); kutu(.4,.5,.4,0x7dd3fc,sunucuSagIc-.1,1.45,-.3,{transparent:true,opacity:.8});
for (const [x,z] of [[-sunucuYariEn+1.3,5.1],[sunucuSagIc,-3]]) { kutu(.6,.6,.6,0x92400e,x,.3,z); kutu(.7,1.2,.7,0x166534,x,1.2,z); }
odaEsyalariTasi('Sunucu',0,0,esyaBaslangici);

// Ahşap tezgâh, espresso makinesi, buzdolabı ve su sebili
const KAHVE = { x:molaSol+2.5, z:molaArka+1.0 };
kutu(4.35,1,1.05,0x3b6258,molaSol+2.65,.5,molaArka+.78);
kutu(4.48,.13,1.16,0xd6a678,molaSol+2.65,1.05,molaArka+.78);
for (const dx of [1.57,2.65,3.73]) {
  kutu(1.01,.77,.06,0x52796a,molaSol+dx,.52,molaArka+1.33);
  kutu(.32,.04,.07,0xe5c39a,molaSol+dx,.78,molaArka+1.38);
}
kutu(1.23,.78,.23,0x263438,KAHVE.x,1.51,molaArka+.64);
kutu(1.23,.10,.78,0x263438,KAHVE.x,1.16,molaArka+.84);
kutu(1.23,.22,.78,0x3b484e,KAHVE.x,1.86,molaArka+.84);
kutu(.44,.1,.02,0x94d5ce,KAHVE.x,1.88,molaArka+1.24,{emissive:0x2f827d,emissiveIntensity:.45});
kutu(.12,.12,.16,0xaebbc1,KAHVE.x,1.69,KAHVE.z);
kutu(.31,.05,.33,0x8f9ca2,KAHVE.x,1.23,KAHVE.z);
kutu(.21,.22,.20,0xffeee0,KAHVE.x,1.36,KAHVE.z);
kutu(.17,.02,.16,0x734830,KAHVE.x,1.48,KAHVE.z);
const buhar = Array.from({ length:5 }, () => {
  const puf = new THREE.Mesh(new THREE.BoxGeometry(.11,.11,.11),
    new THREE.MeshBasicMaterial({ color:0xfff4dc, transparent:true, depthWrite:false }));
  sahne.add(puf);
  return puf;
});
kutu(1.1,2.05,1.08,0xcbd5da,molaSol+5.65,1.025,molaArka+.78,{metalness:.3});
for (const [y,h] of [[.63,1.18],[1.67,.79]]) {
  kutu(1.1,h,.1,0xe6e8e3,molaSol+5.65,y,molaArka+1.35);
  kutu(.07,.42,.09,0x59686f,molaSol+5.27,y+.1,molaArka+1.42);
}
kutu(.62,1.24,.59,0xefeee5,molaSol+6.92,.62,molaArka+.8);
kutu(.39,.45,.39,0x7dc9de,molaSol+6.92,1.47,molaArka+.8,{transparent:true,opacity:.82});
kutu(.44,.44,.04,0x344750,molaSol+6.92,.91,molaArka+1.11);
for (const [dx,renk] of [[6.82,0x609ec4],[7.02,0xd89272]]) kutu(.08,.09,.09,renk,molaSol+dx,1.03,molaArka+1.15);
kutu(.47,.05,.16,0xa6b3b3,molaSol+6.92,.68,molaArka+1.14);

// Pencereler, bitkiler, bar masaları ve kanepe oturma alanı (DINLENME ölçülerine bağlı)
const pencereSayisi = Math.max(1, Math.floor((DINLENME.w - 8) / 5.5));
const pencereAralik = (DINLENME.w - 9.4) / pencereSayisi;
for (let i = 0; i < pencereSayisi; i++) {
  const px = molaSol + 8.2 + (i + .5) * pencereAralik;
  for (const dx of [-1.68,-.56,.56,1.68]) kutu(.08,1.24,.10,0x5b6865,px+dx,1.39,molaArka+.12);
  for (const y of [.81,1.97]) kutu(3.44,.08,.10,0x5b6865,px,y,molaArka+.12);
  for (const dx of [-1.12,0,1.12]) {
    kutu(1.04,1.08,.03,0x9dd4de,px+dx,1.39,molaArka+.12,{transparent:true,opacity:.60});
    kutu(1.04,.035,.03,0xd7e8e5,px+dx,1.39,molaArka+.19);
  }
  kutu(3.55,.12,.27,0xc59261,px,.76,molaArka+.23);
}
const molaBitkileri = [[molaSag-1.08, molaArka+1.35]];
if (DINLENME.w >= 18) molaBitkileri.push([molaSol+14.5, molaArka+1.35]);
for (const [bx, bz] of molaBitkileri) {
  kutu(.63,.57,.63,0xb97050,bx,.285,bz);
  kutu(.56,.05,.56,0x493a2b,bx,.58,bz);
  kutu(.09,.86,.09,0x4c7144,bx,.97,bz);
  for (const [dx,y,dz,aci,renk] of [[-.24,1.01,0,-.5,0x477b50],[.25,1.19,.08,.5,0x5b995b],[.04,1.39,-.11,.18,0x74a667]]) {
    kutu(.4,.19,.4,renk,bx+dx,y,bz+dz).rotation.z = aci;
  }
}
const barZ = molaArka + Math.min(5.35, DINLENME.d * .5);
const barSayisi = Math.max(1, Math.floor((DINLENME.w - 6) / 7));
const barlar = Array.from({ length: barSayisi }, (_, i) => ({ x: molaSol + 3.8 + i * 5.0, z: barZ }));
for (const bar of barlar) {
  kutu(1.46,.14,1.05,0xd6a678,bar.x,1.25,bar.z);
  for (const dx of [-.53,.53]) {
    kutu(.12,1.18,.12,0x293f3c,bar.x+dx,.59,bar.z);
    kutu(.17,.09,.83,0x293f3c,bar.x+dx,.045,bar.z);
  }
  kutu(.97,.07,.08,0x293f3c,bar.x,.37,bar.z);
  for (const [dx,renk] of [[-.42,0xf7d7a1],[.42,0x9fd9ca]]) kutu(.19,.18,.19,renk,bar.x+dx,1.41,bar.z);
}
const kanepeAlani = DINLENME.w >= 16 && DINLENME.d >= 9 ? {
  x: molaSag - 6.0, z: DINLENME.z + .4,
  sol: molaSag - 9.1, sag: molaSag - 2.9,
  arka: DINLENME.z - 2.0, on: DINLENME.z + 2.8
} : null;
const kanepeNoktalari = [];
if (kanepeAlani) {
  kutu(6.2,.03,4.8,0x4e4036,kanepeAlani.x,.015,kanepeAlani.z);
  kutu(1.0,.44,2.4,0x8b5e34,kanepeAlani.x,.22,kanepeAlani.z);
  kutu(1.1,.08,2.5,0xd6a678,kanepeAlani.x,.44,kanepeAlani.z);
  kutu(.38,.05,.52,0xfef3c7,kanepeAlani.x,.505,kanepeAlani.z-.45);
  kutu(.28,.04,.38,0x9fd9ca,kanepeAlani.x,.50,kanepeAlani.z+.4);
  for (const yon of [-1, 1]) {
    const kx = kanepeAlani.x + yon * 2.3;
    const kz = kanepeAlani.z;
    kutu(1.04,.14,3.7,0x5b3a1f,kx,.23,kz);
    for (const dx of [-.42,.42]) for (const dz of [-1.72,1.72]) kutu(.1,.16,.1,0x4a3121,kx+dx,.08,kz+dz);
    for (const dz of [-.9,.9]) kutu(.80,.24,1.72,0x3b6258,kx-yon*.10,.48,kz+dz);
    kutu(.22,.56,3.8,0x52796a,kx+yon*.41,.68,kz);
    for (const dz of [-1.8,1.8]) kutu(.96,.44,.22,0x52796a,kx,.54,kz+dz);
    for (const dz of [-.95,.95]) {
      kutu(.14,.28,.46,0xfcdba7,kx+yon*.20,.72,kz+dz);
      kanepeNoktalari.push({
        x: kx + yon * .02, z: kz + dz,
        yuz: yon < 0 ? -Math.PI/2 : Math.PI/2,
        otur: true, komsular: []
      });
    }
  }
}

// Sokak ve ofis girişine uzanan kaldırım
const sokakSol = CEPHE.sol-3, sokakSag = CEPHE.sag+3;
const sokakEni = sokakSag-sokakSol, sokakX = (sokakSol+sokakSag)/2;
const yolArka = SOKAK_Z-1, yolOn = SOKAK_Z+1;
const kaldirimArka = CEPHE.on+.12, kaldirimOn = MEKAN_ONU_Z+.5;
kutu(sokakEni,.25,yolOn-yolArka,0x555761,sokakX,-.255,SOKAK_Z);
kutu(sokakEni,.3,yolArka-kaldirimArka,0xb6b1a7,sokakX,-.23,(kaldirimArka+yolArka)/2);
kutu(sokakEni,.3,kaldirimOn-yolOn,0xb6b1a7,sokakX,-.23,(yolOn+kaldirimOn)/2);
kutu(1.8,.08,yolArka-CEPHE.on,0xb6b1a7,GIRIS_X,-.065,(CEPHE.on+yolArka)/2);
for (const [x,z] of [[CEPHE.sol-1.7,MEKAN_Z],[GIRIS_X+2.8,MEKAN_Z]]) { kutu(.35,1.4,.35,0x5b3a1f,x,.7,z); kutu(1.5,1.6,1.5,0x15803d,x,2.1,z); }

// Çevre: ana cadde, kaldırımlar, otopark, ağaçlar, sokak lambaları, karşıda alçak binalar.
const asfaltDoku = tuvalDoku(128, (k,n) => { k.fillStyle = '#4b4d55'; k.fillRect(0,0,n,n); gurultu(k,n,['#44464e','#55575f','#3f4148'],2,2200); });
const duzlem = (w, d, doku, tekrarX, tekrarZ, x, y, z, renk=0xffffff) => {
  const t = doku.clone(); t.needsUpdate = true; t.repeat.set(tekrarX, tekrarZ);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color:renk, map:t, roughness:.95 }));
  m.rotation.x = -Math.PI/2; m.position.set(x, y, z); m.receiveShadow = true; sahne.add(m); DIS_MALZEME.push(m.material); return m;
};
const CADDE_Z = kaldirimOn + 4.2, CADDE_EN = 7;
const CEVRE_SOL = CEPHE.sol - 40, CEVRE_SAG = CEPHE.sag + 40, CEVRE_EN = CEVRE_SAG - CEVRE_SOL, CEVRE_X = (CEVRE_SOL + CEVRE_SAG) / 2;
duzlem(CEVRE_EN, CADDE_EN, asfaltDoku, CEVRE_EN/6, 1, CEVRE_X, -.37, CADDE_Z);
duzlem(CEVRE_EN, CADDE_Z - CADDE_EN/2 - kaldirimOn, betonDoku, CEVRE_EN/2, 2, CEVRE_X, -.36, (kaldirimOn + CADDE_Z - CADDE_EN/2)/2);
duzlem(CEVRE_EN, 3, betonDoku, CEVRE_EN/2, 2, CEVRE_X, -.36, CADDE_Z + CADDE_EN/2 + 1.5);
// Şerit çizgileri tek çizimde
const seritler = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2,.02,.16), new THREE.MeshBasicMaterial({ color:0xf1efe6 }), Math.floor(CEVRE_EN/5));
{ const mt = new THREE.Matrix4(); for (let i=0;i<seritler.count;i++) { mt.makeTranslation(CEVRE_SOL + 2.5 + i*5, -.35, CADDE_Z); seritler.setMatrixAt(i, mt); } sahne.add(seritler); }
// Binanın arkasında ve yanlarında kaldırım şeridi (bina çimde yüzmesin)
duzlem(CEPHE.sag - CEPHE.sol + 6, 3, betonDoku, 25, 1, binaX, -.37, CEPHE.arka - 1.5);
duzlem(3, CEPHE.on - CEPHE.arka + 3, betonDoku, 1, 12, CEPHE.sol - 1.5, -.37, binaZ - 1.5);
// Doğuda otopark
const OTOPARK = { x: CEPHE.sag + 3 + 8, z: binaZ, w: 14, d: CEPHE.on - CEPHE.arka };
duzlem(OTOPARK.w, OTOPARK.d, asfaltDoku, 3, 5, OTOPARK.x, -.37, OTOPARK.z);
const parkCizgi = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2,.02,.12), new THREE.MeshBasicMaterial({ color:0xf1efe6 }), 2 * Math.floor(OTOPARK.d/2.8));
const ARABA_RENK = [0xb91c1c,0xe5e7eb,0x1f2937,0x2563eb,0x9ca3af,0xf59e0b,0x0f766e];
{ const mt = new THREE.Matrix4(); let i = 0, a = 0;
  for (const yon of [-1, 1]) for (let j=0; j<Math.floor(OTOPARK.d/2.8); j++) {
    const z = OTOPARK.z - OTOPARK.d/2 + 1 + j*2.8, x = OTOPARK.x + yon*(OTOPARK.w/2 - 2.3);
    mt.makeTranslation(x, -.35, z); parkCizgi.setMatrixAt(i++, mt);
    if ((j*3 + (yon>0?1:0)) % 4 !== 2 && j < Math.floor(OTOPARK.d/2.8) - 1) { // birkaç boş yer kalsın
      const r = ARABA_RENK[a++ % ARABA_RENK.length], cz = z + 1.4;
      kutu(3.6,.7,1.6,r,x,.0,cz); kutu(2.0,.55,1.45,r,x - yon*.2,.6,cz);
      kutu(2.02,.4,1.47,0x1e293b,x - yon*.2,.62,cz,{ roughness:.2, metalness:.4 });
    }
  }
  sahne.add(parkCizgi);
}
// Ağaçlar (gövde + taç) ve sokak lambaları: InstancedMesh ile az çizim çağrısı
const AGAC_NOKTA = [];
for (let x = CEVRE_SOL + 4; x < CEVRE_SAG - 2; x += 9) { AGAC_NOKTA.push([x + (x*7 % 3), CADDE_Z + CADDE_EN/2 + 1.5]); }
for (let x = CEPHE.sol - 2; x < CEPHE.sag + 2; x += 8) AGAC_NOKTA.push([x, CEPHE.arka - 4.5]);
for (let z = CEPHE.arka; z < CEPHE.on; z += 6) { AGAC_NOKTA.push([CEPHE.sol - 5, z]); AGAC_NOKTA.push([OTOPARK.x + OTOPARK.w/2 + 2.5, z]); }
for (let i=0;i<26;i++) { const a = i*2.399, r = 20 + (i*37 % 23); AGAC_NOKTA.push([CEPHE.sol - 14 - Math.cos(a)*r*.6, binaZ + Math.sin(a)*r*.7]); }
const agacGovde = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.22,1.6,6), new THREE.MeshStandardMaterial({ color:0x5b3a1f, roughness:1 }), AGAC_NOKTA.length);
const agacTac = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.25,0), new THREE.MeshStandardMaterial({ color:0x3f7a3a, roughness:1, flatShading:true }), AGAC_NOKTA.length);
{ const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), r = new THREE.Color();
  AGAC_NOKTA.forEach(([x,z], i) => { const b = .8 + (i*13 % 7)/10;
    mt.compose(p.set(x,.4*b,z), q.identity(), s.set(b,b,b)); agacGovde.setMatrixAt(i, mt);
    q.setFromAxisAngle(new THREE.Vector3(0,1,0), i); mt.compose(p.set(x,1.9*b,z), q, s.set(b,b*1.15,b)); agacTac.setMatrixAt(i, mt);
    agacTac.setColorAt(i, r.setHSL(.27 + (i%5)*.015, .38, .3 + (i%4)*.03)); });
  DIS_MALZEME.push(agacGovde.material, agacTac.material);
  for (const m of [agacGovde, agacTac]) { m.castShadow = true; m.receiveShadow = true; sahne.add(m); }
}
const LAMBA_NOKTA = [];
for (let x = CEVRE_SOL + 8; x < CEVRE_SAG; x += 12) LAMBA_NOKTA.push([x, CADDE_Z - CADDE_EN/2 - .7]);
for (let x = CEPHE.sol; x < CEPHE.sag; x += 13) LAMBA_NOKTA.push([x + 6, SOKAK_Z - 1.4]);
const lambaDirek = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.09,3.4,6), new THREE.MeshStandardMaterial({ color:0x2f3438, metalness:.5, roughness:.5 }), LAMBA_NOKTA.length);
const lambaBasMalzeme = new THREE.MeshStandardMaterial({ color:0xfff4d6, emissive:0xffd58a, emissiveIntensity:0 });
const lambaBas = new THREE.InstancedMesh(new THREE.BoxGeometry(.45,.18,.3), lambaBasMalzeme, LAMBA_NOKTA.length);
const lambaHavuz = new THREE.InstancedMesh(new THREE.CircleGeometry(1.6,16), new THREE.MeshBasicMaterial({ color:0xffd58a, transparent:true, opacity:0, depthWrite:false }), LAMBA_NOKTA.length);
{ const mt = new THREE.Matrix4(), rx = new THREE.Matrix4().makeRotationX(-Math.PI/2);
  LAMBA_NOKTA.forEach(([x,z], i) => { mt.makeTranslation(x,1.3,z); lambaDirek.setMatrixAt(i, mt); mt.makeTranslation(x,3.0,z); lambaBas.setMatrixAt(i, mt);
    mt.makeTranslation(x,-.34,z).multiply(rx); lambaHavuz.setMatrixAt(i, mt); });
  lambaDirek.castShadow = true; sahne.add(lambaDirek, lambaBas, lambaHavuz);
}
// Karşıda ve arkada alçak binalar (gece pencereleri ayrı malzeme: ışık döngüsü yakar/söndürür)
const karsiPencere = new THREE.MeshStandardMaterial({ color:0x6f8796, emissive:0xffd9a0, emissiveIntensity:0, roughness:.3 });
const KARSI_BINA = [];
{ const renkler = [0xd6c7b0,0xc9b8a0,0xb7a690,0xe0d4c0,0xa89a8a,0xcfc2ae];
  const ekle = (x, z, w, d, h, i) => {
    const b = kutu(w,h,d,renkler[i % renkler.length],x,h/2-.38,z); b.material.map = betonDoku; KARSI_BINA.push(b); DIS_MALZEME.push(b.material);
    kutu(w+.2,.18,d+.2,0x5f5650,x,h-.38+.09,z);
    const yuzZ = z < binaZ ? z + d/2 + .02 : z - d/2 - .02; const kat = Math.max(1, Math.floor((h - .6) / 1.6));
    for (let k=0;k<kat;k++) for (let px = x - w/2 + 1.2; px < x + w/2 - .6; px += 2) kutu(.9,.8,.05,0x6f8796,px,.6+k*1.6,yuzZ).material = karsiPencere;
  };
  let i = 0;
  for (let x = CEVRE_SOL + 6; x < CEVRE_SAG - 4; x += 13) ekle(x, CADDE_Z + CADDE_EN/2 + 3 + 4.5, 10 + (i%3)*1.2, 8, 2.6 + (i*5 % 3)*.9, i++);
  for (let x = CEPHE.sol - 4; x < CEPHE.sag + 4; x += 14) ekle(x, CEPHE.arka - 11, 11, 7, 3.4 + (i*7 % 4)*1.1, i++);
}

// Dışarıdaki mekânlar (limit bitince işçiler buraya gider)
const tabela = (yazi, renk, zemin, x, y, z, gen) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d');
  k.fillStyle = zemin; k.fillRect(0,0,512,96); k.fillStyle = renk; let fs = 46; do { k.font = `800 ${fs}px -apple-system, Helvetica, sans-serif`; fs -= 2; } while (k.measureText(yazi).width > 480 && fs > 14); k.textAlign='center'; k.textBaseline='middle'; k.fillText(yazi, 256, 50);
  const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.BoxGeometry(gen, gen*96/512, .12), new THREE.MeshStandardMaterial({ map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:.35 }));
  m.position.set(x,y,z); sahne.add(m); return m;
};
const emoji = (t, x, y, z, b=1) => { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.font = '96px -apple-system, "Apple Color Emoji", sans-serif'; k.textAlign='center'; k.textBaseline='middle'; k.fillText(t, 64, 70);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), transparent:true, depthTest:false })); sp.scale.set(b,b,1); sp.position.set(x,y,z); sp.visible = false; sahne.add(sp); return sp; };
const waffleDoku = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'); k.fillStyle = '#e0a03a'; k.fillRect(0,0,64,64); k.fillStyle = '#a8661c'; for (let i=0;i<64;i+=13) { k.fillRect(i,0,4,64); k.fillRect(0,i,64,4); } return new THREE.CanvasTexture(c); })();
const silindir = (r,h,renk,x,y,z,opts={}) => { const { roughness, metalness, ...geri } = opts; const m = new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12), new THREE.MeshLambertMaterial({ color:renk, ...geri })); m.position.set(x,y,z); m.castShadow = true; sahne.add(m); return m; };
for (const o of KAT_PLANI) {
  const kuzeyKapi = o !== DINLENME && o.kapi.yon === -1;
  const tabelaX = kuzeyKapi ? o.x - .95 : o.x;
  const tabelaGen = Math.min(o.w - 3, 5.5);
  tabela(o.ad, o.tabela, '#16151b', tabelaX, DUVAR_Y + .62, o.z - o.d/2 + .06, tabelaGen);
}
tabela('Ana koridor', '#fff5df', '#46565a', -14, 2, -3.1, 3.1);
tabela('Mola odası →', '#fff5df', '#46565a', (molaSag + icerikOda.x - icerikOda.w/2) / 2, 2, 1.6, 3.1);
tabela('Ofis girişi', '#fff5df', '#46565a', GIRIS_X, 2, 1.6, 2.65);

const MEKAN = {
  shabby:   { x:-18, z:MEKAN_Z, w:17, d:MEKAN_DERINLIK, zemin:0x7c4a1e, duvar:0xf5deb3, ad:'SHABBY', alt:'waffle', tz:0xfde68a, tr:'#4a2511', tb:'#fde68a' },
  starbucks:{ x:1, z:MEKAN_Z, w:17, d:MEKAN_DERINLIK, zemin:0x14532d, duvar:0xe7e5e4, ad:'STARBUCKS', alt:'kahve', tz:0x00704a, tr:'#ffffff', tb:'#00704a' },
  yurt:     { x:21, z:MEKAN_Z, w:19, d:MEKAN_DERINLIK, zemin:0xa47148, duvar:0xf3e8d8, ad:'HAYDARPAŞA YURDU', alt:'uyku', tz:0x1e3a5f, tr:'#fef3c7', tb:'#1e3a5f' },
};
for (const [ad, m] of Object.entries(MEKAN)) {
  const mz = { shabby:['parke',0xd9a77a], starbucks:['karoHali',0x6f9c7e], yurt:['parke',0xf4dccf] }[ad];
  kutu(m.w,.08,m.d,mz[1],m.x,-.04,m.z).material.map = tekrarli(DOKU[mz[0]], m.w/2, m.d/2);
  for (const d of [kutu(m.w,2.4,.2,m.duvar,m.x,1.2,m.z-m.d/2), kutu(.2,2.4,m.d,m.duvar,m.x-m.w/2,1.2,m.z), kutu(.2,2.4,m.d,m.duvar,m.x+m.w/2,1.2,m.z)]) d.material.map = tekrarli(DOKU.duvar, m.w/1.2, 2);
  for (const [x0,z0,u,dik] of [[m.x,m.z-m.d/2+.12,m.w,false],[m.x-m.w/2+.12,m.z,m.d,true],[m.x+m.w/2-.12,m.z,m.d,true]]) partiEkle(PARTI, KUTU_G, ton(m.tz,.8), x0, .5, z0, dik ? .05 : u, 1, dik ? u : .05);
  tabela(m.ad, m.tr, m.tb, m.x, 3.35, m.z-m.d/2+.15, Math.min(m.w-1, 8));
  m.koltuk = [];
  if (ad === 'yurt') {
    // Yurt: iki sıra tek kişilik yatak, komodin + lamba, pencere, halı.
    for (let i=0;i<4;i++) { const wx = m.x - 6.3 + i*4.2; kutu(1.6,.9,.06,0xbfdbfe,wx,1.6,m.z-m.d/2+.12); kutu(1.7,.08,.1,0xffffff,wx,1.12,m.z-m.d/2+.14); }
    kutu(m.w-3.2,.02,1.9,0xd9c6a5,m.x,.03,m.z-.53); // koridor halısı
    const renkler = [0x6b8fb3,0xc2847a,0x7c9a72,0xd4a95a];
    for (const bz of [m.z-3.35, m.z+2.25]) for (let i=0;i<4;i++) {
      const bx = m.x - 6.3 + i*4.2;
      kutu(1.25,.3,2.3,0x8b5e3c,bx,.3,bz); kutu(1.25,.7,.12,0x8b5e3c,bx,.6,bz-1.12); // karyola + başlık
      kutu(1.15,.16,2.2,0xf8fafc,bx,.53,bz); kutu(.9,.16,.45,0xffffff,bx,.68,bz-.82); // şilte + yastık
      const yorgan = kutu(1.19,.12,1.4,renkler[(i + (bz>m.z?2:0))%4],bx,.7,bz+.35);
      m.koltuk.push({x:bx, z:bz-1.05, h:0, yat:true, yorgan, zz:emoji('💤', bx+.45, 2.2, bz-.8, 1)});
      if (i<3) { const nx = bx+2.1; kutu(.45,.5,.45,0x6b4423,nx,.25,bz-.85); silindir(.08,.3,0xfef3c7,nx,.65,bz-.85); silindir(.16,.18,0xfde68a,nx,.88,bz-.85); }
    }
  } else {
    for (const tz of [m.z-.9, m.z+2.5]) for (const tx of [m.x-3.9, m.x+3.9]) {
      kutu(1.8,.08,1.2,0x3f2a1d,tx,.78,tz); kutu(.14,.78,.14,0x3f2a1d,tx,.39,tz);
      for (const dx of [-1,1]) { const sx = tx + dx*1.2; silindir(.28,.5,0x292524,sx,.25,tz); // tabure
        const px = tx + dx*.48; silindir(.3,.03,0xffffff,px,.84,tz);
        if (ad==='shabby') { const w = new THREE.Mesh(new THREE.BoxGeometry(.42,.06,.42), new THREE.MeshStandardMaterial({ map:waffleDoku })); w.position.set(px,.88,tz); sahne.add(w); kutu(.1,.05,.1,0xfef3c7,px,.93,tz); }
        else { silindir(.13,.3,0xffffff,px,.99,tz); silindir(.135,.08,0x00704a,px,1.0,tz); silindir(.12,.03,0x3b2416,px,1.15,tz); }
        m.koltuk.push({x:sx, z:tz, yanX:dx*.6, yuz: dx<0 ? -Math.PI/2 : Math.PI/2, ikon: emoji(ad==='shabby'?'🧇':'☕', sx, 2.9, tz, .9)}); }
    }
    kutu(5,1.1,1,0x292524,m.x,.55,m.z-m.d/2+.95);
  }
  const div = document.createElement('div'); div.className='oda'; div.textContent=m.ad + ' · ' + m.alt; document.getElementById('etiketler').appendChild(div); m.div = div;
  odaEtiket.push({ div, p:new THREE.Vector3(m.x, 0, m.z + m.d/2 + 1) });
}
const HAVUZ = { codexm:'codex', glm:'glm', sef:'claude', sonnet:'claude', ios:'claude', video:'claude', codex:'codex', codex2:'codex', astra:'codex', luna:'codex', argon:'agy', agyopus:'agy', neon:'agy', hydrogen:'agy' };
const NEREDE = { shabby:'Shabby\'de waffle yiyor', starbucks:'Starbucks\'ta kahve içiyor', yurt:'Haydarpaşa yurdunda uyuyor' };
const yer = id => {
  const Y = (window.MOLA||{}).yurt || {};
  if (id !== 'sef' && Y[id]) return { mekan:'yurt', don:Y[id] };
  const L = window.LIMIT || {}, h = HAVUZ[id]; if (!h) return null; const l = L[h] || {};
  if (id !== 'sef' && Y[h]) return { mekan:'yurt', don:Y[h] };
  // Claude sonuna kadar çalışır: haftalık kalan 0 olunca şef dışı Claude işçileri yurtta
  if (id !== 'sef' && h === 'claude' && l.hafta != null && l.hafta <= 0) return { mekan:'yurt', don:l.haftaY };
  // Codex haftalık kalan ≤%20 → Codex işçileri yurtta
  if (h === 'codex' && l.hafta != null && l.hafta <= 20) return { mekan:'yurt', don:l.haftaY };
  if (l.hafta != null && l.hafta <= 0) return { mekan:'yurt', don:l.haftaY };
  // 5 saatlik limit: Codex kalan ≤%10 → Shabby; Claude sonuna kadar, kalan 0 → Starbucks; şef molası (mola.js) da kafeye. Şef hariç.
  const esik = h==='codex' ? 10 : 0, mola = (window.MOLA||{})[h];
  if (id !== 'sef' && (mola || (l.oturum != null && l.oturum <= esik))) return { mekan: h==='codex' ? 'shabby' : 'starbucks', don:l.oturumY };
  return null;
};

const masaEkranlari = Object.fromEntries(['calisiyor', 'test'].map(durum => {
  const tuval = document.createElement('canvas'); tuval.width = 256; tuval.height = 160;
  const baglam = tuval.getContext('2d');
  baglam.fillStyle = '#111827'; baglam.fillRect(0,0,256,160);
  const doku = new THREE.CanvasTexture(tuval);
  doku.encoding = THREE.sRGBEncoding;
  const malzeme = new THREE.MeshStandardMaterial({ map:doku, emissive:0xffffff, emissiveMap:doku, emissiveIntensity:.55 });
  return [durum, { baglam, doku, malzeme }];
}));
const kapaliEkran = new THREE.MeshStandardMaterial({ color:EKRAN.kapali, emissive:EKRAN.kapali });
const tusGeometrisi = new THREE.BoxGeometry(.057,.015,.042);
const tusMalzemesi = new THREE.MeshStandardMaterial({ color:0xaab8cb });

// Çalışanın ekranında kod, test koşanın ekranında terminal akışı kayar.
const KOD_SATIRLARI = [
  ['#c084fc','struct'],['#60a5fa',' IsciKarti: View {'],['#94a3b8','  @State var durum = .hazir'],['#c084fc','  var body:'],['#60a5fa',' some View {'],
  ['#94a3b8','    VStack(spacing: 12) {'],['#4ade80','      Text("Han")'],['#94a3b8','        .font(.headline)'],['#fbbf24','      if'],['#94a3b8',' durum == .calisiyor {'],
  ['#60a5fa','        ProgressView()'],['#94a3b8','      }'],['#c084fc','      Button'],['#4ade80','("Gönder")'],['#94a3b8',' { gonder() }'],['#94a3b8','    }'],['#94a3b8','  }'],
  ['#c084fc','  func'],['#60a5fa',' gonder() async {'],['#94a3b8','    let yanit = try await api'],['#94a3b8','      .post("/is", govde)'],['#fbbf24','    guard'],['#94a3b8',' yanit.ok else { return }'],['#94a3b8','  }'],['#94a3b8','}'],['#64748b','// MARK: - Önizleme'],
];
const TERMINAL = ['$ swift test','Building for debugging...','[3/41] Compiling HanApp','Test Suite started','✓ testGiris (0.02s)','✓ testGorev (0.11s)','✓ testBildirim (0.05s)','✓ testLimit (0.03s)','✓ testKarne (0.08s)','✓ testOturum (0.02s)','Executed 6 tests, 0 failures'];
function masaEkraniCiz(durum, t) {
  const { baglam:k, doku } = masaEkranlari[durum];
  const test = durum === 'test', W = 256, H = 160, satirH = 13;
  k.fillStyle = test ? '#0b0f14' : '#111827'; k.fillRect(0,0,W,H);
  k.font = '11px Menlo, monospace'; k.textBaseline = 'top';
  const kayma = t * 14, ilk = Math.floor(kayma / satirH), ofset = kayma % satirH;
  for (let i = 0; i < 12; i++) {
    const n = ilk + i, y = 16 + i*satirH - ofset;
    if (test) { const sat = TERMINAL[n % TERMINAL.length]; k.fillStyle = sat.startsWith('✓') ? '#4ade80' : sat.startsWith('$') ? '#fbbf24' : '#cbd5e1'; k.fillText(sat, 8, y); }
    else { k.fillStyle = '#475569'; k.fillText(String(n % 99 + 1).padStart(2), 4, y); let x = 24; const [renk, yazi] = KOD_SATIRLARI[n % KOD_SATIRLARI.length];
      k.fillStyle = renk; k.fillText(yazi, x, y); }
  }
  k.fillStyle = '#1e293b'; k.fillRect(0,0,W,14);
  for (const [x,c] of [[8,'#f87171'],[18,'#fbbf24'],[28,'#4ade80']]) { k.fillStyle = c; k.fillRect(x,5,5,5); }
  k.fillStyle = '#94a3b8'; k.font = '10px Menlo, monospace'; k.fillText(test ? 'zsh — swift test' : 'IsciKarti.swift', 44, 2);
  if (Math.floor(t*2) % 2 && !test) { k.fillStyle = '#e2e8f0'; k.fillRect(24 + (t*40 % 120), H-20, 6, 11); }
  doku.needsUpdate = true;
}

function masaKur() {
  const ilk = sahne.children.length;
  kutu(2.6,.15,1.3,0x8b5e34,0,1,0);
  for (const [x,z] of [[-1.15,-.5],[1.15,-.5],[-1.15,.5],[1.15,.5]]) kutu(.12,1,.12,0x5b3a1f,x,.5,z);
  kutu(1.3,.85,.08,0x111827,0,1.6,-.4);
  const ekran = kutu(1.15,.7,.02,EKRAN.kapali,0,1.6,-.35,{ emissive:EKRAN.kapali, emissiveIntensity:1 });
  ekran.material.dispose(); ekran.material = kapaliEkran;
  kutu(.15,.35,.15,0x374151,0,1.25,-.4);
  kutu(.58,.05,.32,0x374151,0,1.1,-.4);
  kutu(.79,.035,.28,0x222b33,0,1.093,.36);
  const tuslar = new THREE.InstancedMesh(tusGeometrisi, tusMalzemesi, 40);
  const matris = new THREE.Matrix4();
  for (let satir = 0; satir < 4; satir++) for (let sutun = 0; sutun < 10; sutun++) {
    matris.makeTranslation((sutun-4.5)*.072,1.118,.36+(satir-1.5)*.058);
    tuslar.setMatrixAt(satir*10+sutun,matris);
  }
  sahne.add(tuslar);
  kutu(.42,.018,.38,0x334155,.67,1.084,.36);
  kutu(.17,.075,.24,0xcbd5e1,.67,1.13,.36);
  kutu(.017,.018,.07,0x334155,.67,1.17,.32);
  const kahve = kutu(.18,.22,.18,0xffffff,.9,1.2,.2);
  kutu(.9,.08,.8,0x334155,0,.6,1.1);
  kutu(.9,.57,.12,0x334155,0,1.07,1.48);
  for (const x of [-.34,.34]) {
    kutu(.08,.58,.08,0x1f2937,x,.29,.8);
    kutu(.08,.92,.08,0x1f2937,x,.46,1.44);
  }
  const grup = new THREE.Group();
  grup.add(...sahne.children.slice(ilk));
  sahne.add(grup);
  birlestir(grup, m => m !== ekran && m !== kahve);
  return { grup, ekran, kahve };
}

function masalariYerlestir(oda, isciSayisi) {
  const sayi = Math.max(oda.kapasite || 3, isciSayisi);
  oda.masalar ||= [];
  while (oda.masalar.length < sayi) oda.masalar.push({ ...masaKur(), oda });
  const sutun = sayi === 4 && oda.kapasite === 4 ? 2 : Math.min(sayi, 3);
  const satir = Math.ceil(sayi / sutun);
  const genislik = Math.min(6.5, (oda.w - 2.5) / sutun);
  const derinlik = Math.min(5.2, (oda.d - 3.2) / satir);
  const olcek = Math.min(1, genislik / 3.8, derinlik / 3.6);
  oda.masalar.forEach(({ grup, ekran, kahve }, i) => {
    grup.visible = i < sayi;
    grup.scale.setScalar(olcek);
    grup.position.set(
      oda.x + (i % sutun - (sutun - 1) / 2) * genislik,
      0,
      oda.z + (Math.floor(i / sutun) - (satir - 1) / 2) * derinlik - .35
    );
    ekran.material = kapaliEkran;
    kahve.visible = false;
  });
}

const isciler = {}; window.hanIsciler = isciler; // hata ayıklama
const hareketiAzalt = matchMedia('(prefers-reduced-motion: reduce)');
// Sekmeler arası dönüşte (aynı oturumda) herkes kapıdan yeniden yürümesin: ilk veride yerlerine doğrudan otururlar.
let anindaYerlestir = false;
try { anindaYerlestir = sessionStorage.getItem('han-ofis-goruldu') === '1'; sessionStorage.setItem('han-ofis-goruldu', '1'); } catch {}
let sahneZamani = 0;
// Her modelin masasında kendi eşyası: gömlek renginde kupa + bitki / fotoğraf / oyuncak (id'ye göre sabit)
function kisiselEsya(id) {
  const ilk = sahne.children.length, renk = GOMLEK[id] ?? GOMLEK.glm;
  const h = [...id].reduce((a,c) => a*31 + c.charCodeAt(0) >>> 0, 7);
  kutu(.16,.2,.16,renk,-.95,1.17,.25); kutu(.05,.1,.03,renk,-.86,1.18,.25); // kupa + kulp
  const tur = h % 3;
  if (tur === 0) { kutu(.22,.2,.22,0xb45309,-1.05,1.17,-.3); kutu(.3,.28,.3,[0x15803d,0x4d7c0f,0x047857][h%3*1],-1.05,1.4,-.3); } // saksı bitki
  else if (tur === 1) { const f = kutu(.34,.26,.04,0xe5e7eb,-1.0,1.23,-.35); f.rotation.x = -.2; kutu(.27,.19,.02,[0x60a5fa,0xf472b6,0xfbbf24,0x34d399][h%4],-1.0,1.23,-.33).rotation.x = -.2; } // fotoğraf
  else { kutu(.18,.18,.18,[0xf97316,0xa855f7,0x22c55e][h%3],-1.02,1.17,-.3); kutu(.12,.12,.12,0xfde68a,-1.02,1.32,-.3); } // masa oyuncağı
  const g = new THREE.Group(); g.add(...sahne.children.slice(ilk)); sahne.remove(g); birlestir(g); return g;
}
function isciKur(id) {
  const g = {};
  const kisi = new THREE.Group(); sahne.add(kisi); g.kisi = kisi;
  const parca = (w,h,d,renk,px,py,pz) => { const m = kutu(w,h,d,renk,0,0,0); sahne.remove(m); m.position.set(px,py,pz); kisi.add(m); return m; };
  g.govde = parca(.7,.8,.45,GOMLEK[id] ?? GOMLEK.glm,0,1.1,0);
  g.bas = parca(.5,.5,.5,TEN[id] ?? TEN.glm,0,1.8,0);
  const sacRenk = SAC[id] ?? 0x3f2a1d;
  const basa = (w,h,d,renk,px,py,pz) => { const m = parca(w,h,d,renk,0,0,0); kisi.remove(m); m.position.set(px,py-1.8,pz); g.bas.add(m); return m; };
  g.sac = parca(.52,.14,.52,sacRenk,0,2.08,0); basa(.52,.34,.12,sacRenk,0,1.92,.21); // saç + ense
  for (const x of [-.11,.11]) { basa(.08,.08,.02,0x1f2937,x,1.84,-.255); basa(.04,.04,.01,0xffffff,x+.015,1.855,-.267); } // gözler
  basa(.16,.03,.02,0xa0522d,0,1.69,-.255); // ağız
  parca(.16,.16,.03,MODEL_RENK[HAVUZ[id]] ?? 0x94a3b8,.17,1.32,-.235); // modele göre yaka rozeti
  parca(.3,.1,.03,ton(GOMLEK[id] ?? GOMLEK.glm,.75),0,1.47,-.235); // yaka
  g.kolL = parca(.18,.18,.6,TEN[id] ?? TEN.glm,-.35,1.15,-.4);
  g.kolR = parca(.18,.18,.6,TEN[id] ?? TEN.glm,.35,1.15,-.4);
  g.bacaklar = [-.19,.19].map(x => {
    const bacak = new THREE.Group();
    bacak.position.set(x,.75,0);
    bacak.add(parca(.26,.64,.26,0x344251,0,-.32,0), parca(.29,.14,.38,0x222b33,0,-.68,-.06));
    bacak.visible = false;
    kisi.add(bacak);
    return bacak;
  });
  g.oturus = new THREE.Group();
  for (const x of [-.19,.19]) {
    g.oturus.add(parca(.27,.18,.56,0x344251,x,.83,-.20), parca(.26,.54,.24,0x344251,x,.45,-.38), parca(.29,.14,.39,0x222b33,x,.18,-.45));
  }
  for (const x of [-.36,.36]) {
    const ustKol = parca(.19,.33,.19,GOMLEK[id] ?? GOMLEK.glm,x,1.37,-.22);
    ustKol.rotation.x = .56;
    g.oturus.add(ustKol);
  }
  g.oturus.visible = false;
  kisi.add(g.oturus);
  g.bardak = parca(.17,.22,.17,0xffeee0,.36,1.24,-.66);
  g.bardak.add(parca(.14,.02,.14,0x734830,0,.11,0));
  g.bardak.visible = false;
  g.isik = { position:new THREE.Vector3(), color:new THREE.Color(), intensity:0 }; // ekran parıltısı ekranın kendisinde
  const div = document.createElement('div'); div.className='et'; div.innerHTML = '<i></i><span class="ad"></span><span class="sade"></span><span class="sure"></span><span class="is"></span>';
  document.getElementById('etiketler').appendChild(div);
  g.div = div; g.p = new THREE.Vector3(); g.durum = 'bekliyor';
  const kart = document.createElement('div'); kart.className = 'kart bos';
  kart.innerHTML = '<div class="ust"><i></i><span class="kad"></span><span class="mdl"></span></div><div class="ne"></div><div class="zm"></div>';
  document.getElementById('liste')?.appendChild(kart); g.kart = kart;
  g.esya = kisiselEsya(id);
  isciler[id] = g;
  return g;
}
for (const oda of ODALAR) masalariYerlestir(oda, 0);

// KPSS odası: tek masa, kitap yığınları, masa lambası, kitaplık, duvarda geri sayım
const kpssMasa = { ...masaKur(), oda:KPSS };
kpssMasa.grup.position.set(KPSS.x - 1.2, 0, KPSS.z - .6);
{ const ilk = sahne.children.length;
  const kitapRenk = [0xdc2626,0x2563eb,0xf59e0b,0x16a34a,0x7c3aed,0xf8fafc];
  for (const [bx,bz,adet] of [[-1.0,-.25,5],[-.62,.05,3]]) for (let i=0;i<adet;i++) kutu(.42-(i%2)*.05,.07,.3,kitapRenk[(i+adet)%kitapRenk.length],bx,1.12+i*.07,bz).rotation.y = (i%3-1)*.12;
  kutu(.5,.02,.36,0xf8fafc,.35,1.09,.2); kutu(.02,.02,.3,0x1d4ed8,.5,1.11,.2).rotation.y = .4; // açık defter + kalem
  kutu(.22,.04,.22,0x1f2937,.95,1.1,-.35); kutu(.04,.5,.04,0x1f2937,.95,1.35,-.35); // masa lambası
  const lamba = kutu(.3,.16,.22,0xfef3c7,.95,1.62,-.25,{ emissive:0xfde68a, emissiveIntensity:.9 });
  kpssMasa.lamba = lamba;
  const g = new THREE.Group(); g.add(...sahne.children.slice(ilk)); kpssMasa.grup.add(g);
}
let kpssSayacCiz = () => {};
const kpssSayac = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.7,1.06,.05), new THREE.MeshStandardMaterial({ map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:.35 }));
  m.position.set(KPSS.x+2.6, 1.75, KPSS.z-KPSS.d/2+.14); sahne.add(m);
  const ciz = () => { const k = c.getContext('2d'); const hedef = KPSS_TARIHI ? new Date(KPSS_TARIHI) : null;
    const gun = hedef && !isNaN(hedef) ? Math.max(0, Math.ceil((hedef - Date.now())/864e5)) : 0;
    k.fillStyle = '#fef2f2'; k.fillRect(0,0,256,160); k.fillStyle = '#dc2626'; k.fillRect(0,0,256,44);
    k.fillStyle = '#fff'; k.font = '900 30px -apple-system, Helvetica, sans-serif'; k.textAlign = 'center'; k.fillText('KPSS', 128, 33);
    k.fillStyle = '#111827'; k.font = '900 64px -apple-system, Helvetica, sans-serif'; k.fillText(String(gun), 128, 112);
    k.font = '700 20px -apple-system, Helvetica, sans-serif'; k.fillStyle = '#6b7280'; k.fillText('gün kaldı', 128, 145); t.needsUpdate = true; };
  kpssSayacCiz = ciz; ciz(); setInterval(ciz, 3600e3); return m; })();

const odaCer = ad => { const o = KAT_PLANI.find(o => o.ad === ad); return { o, X:l => o.x+l, Z:l => o.z+l, hw:o.w/2, hd:o.d/2 }; };
const SAG = Math.PI/2, SOL = -Math.PI/2;
// Şef odası: makam masası (L dönüş + banker lambası), kitaplıklar, pencere + perde, deri kanepe takımı, halılar, saat, dosya dolabı
{ const { X, Z, hw, hd } = odaCer('Şef odası'); const arka = -hd+.45, duvarZ = -hd+.14;
  halı(haliDesen('sef','#6e2318','#9c3a26','#e2b86a'), X(0), Z(.25), 5, 4.4);
  halı(haliDesen('sefk','#2f4858','#3e6176','#d9c08a'), X(-4.4), Z(2.3), 3.4, 3.4);
  const L = yerel(X(2.05), Z(-.55)); L(1.2,.92,.66,CEVIZ,0,0,0); L(1.3,.07,.74,CEVIZ_ACIK,0,.92,0); L(1.1,.03,.02,0xc9a24a,0,.6,.34); masaLambasi(L,.25,.99,-.05); L(.36,.05,.26,0xe7e1d2,-.3,.99,.1);
  kitaplik(X(-4.6), Z(arka)); kitaplik(X(-2.7), Z(arka));
  duvarPencere(X(.7), 1.55, Z(duvarZ), 0, 2.4, 1.3, 0x8f2d22);
  { const K = yerel(X(.7), Z(arka-.05)); K(2.5,.78,.48,CEVIZ,0,0,0); K(2.6,.05,.54,CEVIZ_ACIK,0,.78,0); for (const dx of [-.62,.62]) K(.03,.5,.02,0xc9a24a,dx,.14,.25); K(.3,.3,.3,0x2e6fb7,-.8,.83,0,TAC_G); K(.06,.18,.06,0x3d2717,-.8,.83,0); }
  tablo(RESIM.bogaz, X(3.6), 1.65, Z(duvarZ), 0, 1.6, 1.15);
  duvarSaati(X(5.5), 2.05, Z(duvarZ), 0); dosyaDolabi(X(5.55), Z(arka-.05), 0, 3);
  kanepe(X(-hw+.62), Z(2.3), SAG, 2.6, 0x6e2a1e, [0xe2b86a,0x2f4858]);
  tablo(RESIM.manzara, X(-hw+.14), 1.7, Z(2.3), SAG, 1.8, 1.2);
  sehpa(X(-4.45), Z(2.3), SAG, 1.3, .75);
  koltuk(X(-3.15), Z(1.55), SOL, 0x6e2a1e); koltuk(X(-3.15), Z(3.05), SOL, 0x6e2a1e);
  ayakliLamba(X(-hw+.5), Z(.55)); saksi(X(-hw+.55), Z(-hd+.6)); saksi(X(-hw+.55), Z(hd-.6), 1, 0xf472b6); saksi(X(hw-.55), Z(1.5), .9);
}
// iOS: mavi halı, uygulama ekranları panosu, pencere, plan tahtası, test cihazı masası, armut koltuklar, yazıcı
{ const { X, Z, hw, hd } = odaCer('iOS'); const arka = -hd+.45, duvarZ = -hd+.14;
  halı(haliDesen('ios','#1e3a6e','#2c5590','#9cc3ef'), X(0), Z(.15), 11.5, 4.6);
  beyazTahta(RESIM.uygulama, X(-5.4), 1.55, Z(duvarZ), 0, 2.6, 1.4);
  duvarPencere(X(-.6), 1.55, Z(duvarZ), 0, 2.6, 1.3, 0x2c5590);
  beyazTahta(RESIM.plan, X(3.9), 1.55, Z(duvarZ), 0, 2.2, 1.2);
  kitaplik(X(7.4), Z(arka), 0, 1.8, 2.2, 0x56677a);
  { const T = yerel(X(-hw+.5), Z(-1.6), SAG); T(2.6,.06,.72,MESE,0,.88,0); for (const dx of [-1.2,1.2]) for (const dz of [-.3,.3]) T(.06,.88,.06,DEMIR,dx,0,dz);
    for (let i=0;i<6;i++) { T(.16,.3,.03,0x111827,-1.0+i*.4,.94,-.15); T(.13,.25,.01,[0x3b82f6,0xf8fafc,0x22c55e,0xff7a1a,0xa855f7,0x0ea5e9][i],-1.0+i*.4,.96,-.13); T(.14,.04,.12,0x9ca3af,-1.0+i*.4,.94,-.08); }
    T(.5,.04,.36,0xd1d5db,.7,.94,.18); T(.48,.3,.02,0x1f2937,.7,.98,.02); }
  pufKoltuk(X(-7.6), Z(4.3), 0xf59e0b); pufKoltuk(X(-6.3), Z(5.2), 0x3b82f6); pufKoltuk(X(-7.9), Z(5.7), 0x22c55e);
  sehpa(X(-6.2), Z(3.9), 0, .9, .6);
  ayakliLamba(X(hw-.5), Z(-1.6)); yazici(X(hw-.55), Z(2.1), SOL); kagitYigini(X(hw-.55), Z(3.2), 3);
  saksi(X(-hw+.55), Z(-hd+.6), 1.1); saksi(X(-hw+.55), Z(1.6)); saksi(X(hw-.55), Z(-hd+.6), .9, 0xfbbf24);
}
// Sunucu: zemindeki kablo demetleri, uyarı levhaları, klima, UPS, yangın tüpleri, koli yığını, el kitapları rafı
{ const { X, Z, hw, hd } = odaCer('Sunucu'); const duvarZ = -hd+.14;
  const renkler = [0xfacc15,0x3b82f6,0xef4444,0x22c55e];
  [[-3.25,-2.95],[3.25,-2.95],[-3.25,2.25],[3.25,2.25]].forEach(([dx,dz],i) => { for (let j=0;j<2;j++) { const ox = dx + (j-.5)*.18; kablo(X(ox), Z(-5.3), X(ox), Z(dz-.6), renkler[(i+j)%4], .03+j*.01); } });
  for (let i=0;i<7;i++) { const rx = (i-3)*3; kablo(X(rx-.4), Z(-5.35), X(rx+.4), Z(-5.35), 0x111111, .03); }
  tablo(RESIM.uyari, X(-11.3), 1.95, Z(duvarZ), 0, .9, .68, 0x111111);
  { const U = yerel(X(-11.3), Z(-hd+.5)); U(.9,1.15,.62,0x1f2937,0,0,0); U(.7,.12,.02,0x22c55e,0,.95,.32); U(.9,.9,.62,0x111827,1.05,0,0); }
  { const A = yerel(X(-hw+.5), Z(3.6), SAG); A(1.7,2.0,.62,0xe5e7eb,0,0,0); for (let i=0;i<8;i++) A(1.5,.04,.02,0x9ca3af,0,.3+i*.2,.32); A(.4,.12,.02,0x0ea5e9,.5,1.85,.32); }
  kitaplik(X(11.1), Z(-hd+.45), 0, 1.8, 2.1, 0x3a414b);
  yanginTupu(X(-hw+.4), Z(-hd+.4)); yanginTupu(X(hw-.45), Z(5.2));
  { const K = yerel(X(-hw+.6), Z(hd-.7)); K(.8,.55,.65,0xc69c6d,0,0,0); K(.7,.5,.6,0xb58a5a,.05,.55,0); K(.6,.42,.5,0xc69c6d,-.04,1.05,.02); K(.8,.5,.6,0xb58a5a,.95,0,.05); for (const y of [.27,.8]) K(.82,.04,.05,0xe8d5b0,0,y,.31); }
  for (let i=0;i<7;i++) { const rx = (i-3)*3; partiEkle(PARTI, KUTU_G, renkler[i%4], X(rx-.3), 2.5, Z(-5.6), .06, .2, .06); partiEkle(PARTI, KUTU_G, 0x111111, X(rx+.25), 2.5, Z(-5.6), .06, .2, .06); }
}
// İçerik ve belge: kitaplık duvarı, pencere, post-it tahtası, tablo, dosya dolapları, yazıcı, okuma köşesi
{ const { X, Z, hw, hd } = odaCer('İçerik ve belge'); const arka = -hd+.45, duvarZ = -hd+.14;
  halı(haliDesen('icerik','#6b4a1e','#8c6a2e','#f0d58a'), X(0), Z(.1), 15.5, 4.4);
  halı(haliDesen('icerikk','#30503f','#3f6b54','#e6d39a'), X(-2.3), Z(4.7), 4.2, 2.8);
  for (const dx of [-8.3,-6.45,-4.6]) kitaplik(X(dx), Z(arka));
  kitapYigini(X(-3.4), Z(-hd+.6), 7);
  duvarPencere(X(-1.1), 1.55, Z(duvarZ), 0, 2.4, 1.3, 0x8c6a2e);
  beyazTahta(RESIM.plan, X(2.6), 1.55, Z(duvarZ), 0, 2.6, 1.35);
  tablo(RESIM.soyut, X(5.6), 1.6, Z(duvarZ), 0, 1.4, 1.05, 0x222222);
  dosyaDolabi(X(-hw+.45), Z(1.3), SAG, 3); dosyaDolabi(X(-hw+.45), Z(2.15), SAG, 3);
  yazici(X(-hw+.55), Z(3.5), SAG); kagitYigini(X(-hw+.55), Z(4.5), 5);
  tablo(RESIM.manzara, X(-hw+.14), 1.7, Z(-2.6), SAG, 1.6, 1.1);
  kanepe(X(-2.3), Z(hd-.62), Math.PI, 3.0, 0x9c6b30, [0x3f6b54,0xf0d58a]);
  sehpa(X(-2.3), Z(4.3), 0, 1.3, .7);
  koltuk(X(.7), Z(4.6), SOL, 0x3f6b54); ayakliLamba(X(-4.4), Z(hd-.55));
  saksi(X(hw-.55), Z(hd-.6), 1.1); saksi(X(-hw+.55), Z(hd-.6), 1, 0xfbbf24); saksi(X(6.8), Z(-hd+.6), .9);
}
// İnceleme (ikinci göz): hata panosu, pencere, kontrol listesi tahtası, dosya dolapları, kitaplık, okuma koltuğu
{ const { X, Z, hw, hd } = odaCer('İnceleme (ikinci göz)'); const duvarZ = -hd+.14;
  halı(haliDesen('inc','#3f5a36','#56784a','#d8e8b0'), X(0), Z(.2), 5, 4);
  tablo(RESIM.hata, X(-2.6), 1.55, Z(duvarZ), 0, 2.6, 1.6, 0x8a6a40);
  duvarPencere(X(1.4), 1.55, Z(duvarZ), 0, 1.8, 1.2, 0x56784a);
  beyazTahta(RESIM.plan, X(-hw+.14), 1.55, Z(.2), SAG, 2.2, 1.2);
  kitaplik(X(-hw+.45), Z(-3.4), SAG, 1.8, 2.2, 0x5f4a33);
  dosyaDolabi(X(-hw+.45), Z(2.6), SAG, 3); dosyaDolabi(X(-hw+.45), Z(3.45), SAG, 3);
  koltuk(X(3.9), Z(3.3), SOL, 0x5f7350); sehpa(X(2.7), Z(3.3), SAG, .8, .6); ayakliLamba(X(hw-.5), Z(4.3));
  saksi(X(hw-.55), Z(2.0)); saksi(X(-hw+.55), Z(hd-.6), 1, 0xf87171);
}
// Firebase: turuncu halı, ateş posteri, pencere, plan tahtası, mini sunucu dolabı, kitaplık, armut koltuklar
{ const { X, Z, hw, hd } = odaCer('Firebase'); const duvarZ = -hd+.14;
  halı(haliDesen('fb','#7c2d12','#b45309','#fcd34d'), X(0), Z(.1), 10.5, 4.4);
  tablo(RESIM.ates, X(-4.9), 1.6, Z(duvarZ), 0, 1.6, 1.2, 0x1f2937);
  duvarPencere(X(-1.2), 1.55, Z(duvarZ), 0, 2.4, 1.3, 0xd97706);
  beyazTahta(RESIM.plan, X(2.7), 1.55, Z(duvarZ), 0, 2.2, 1.2);
  kitaplik(X(-hw+.45), Z(-2.6), SAG, 1.8, 2.2, 0x7c4a20);
  { const R = yerel(X(-hw+.5), Z(1.0), SAG); R(.8,1.9,.8,0x1f2937,0,0,0); for (let i=0;i<6;i++) { R(.66,.04,.02,0x3f3f46,0,.3+i*.25,.41); R(.06,.05,.02,[0xfbbf24,0xf97316,0x22c55e][i%3],-.25+(i%3)*.08,.36+i*.25,.42); } }
  pufKoltuk(X(-6.2), Z(4.4), 0xf59e0b); pufKoltuk(X(-5.0), Z(5.1), 0xef4444);
  ayakliLamba(X(hw-.5), Z(2.4)); saksi(X(hw-.55), Z(hd-.6), 1.1); saksi(X(-hw+.55), Z(-hd+.6)); saksi(X(hw-.55), Z(-hd+.6), .9, 0xfbbf24);
}
// KPSS: kitap duvarı, ders programı panosu, yerde kitap yığınları, okuma köşesi
{ const { X, Z, hw, hd } = odaCer('KPSS çalışma odası'); const arka = -hd+.45, duvarZ = -hd+.14;
  halı(haliDesen('kpss','#7f1d1d','#a83232','#f3d27a'), X(-1.2), Z(.1), 5, 3.8);
  kitaplik(X(-5.3), Z(arka)); kitaplik(X(-3.45), Z(arka));
  beyazTahta(RESIM.kpss, X(-.6), 1.6, Z(duvarZ), 0, 1.8, 1.25);
  duvarSaati(X(4.8), 2.05, Z(duvarZ), 0);
  kitaplik(X(-hw+.45), Z(1.5), SAG); kitaplik(X(-hw+.45), Z(3.35), SAG);
  kitapYigini(X(-4.4), Z(-3.4), 8); kitapYigini(X(.9), Z(-hd+.6), 6, .3); kitapYigini(X(-5.3), Z(hd-.6), 9, .5); kitapYigini(X(1.6), Z(2.6), 5, -.4); kitapYigini(X(2.1), Z(2.9), 4, .7);
  halı(haliDesen('kpssk','#3e2c23','#5a4031','#e9c58a'), X(3.7), Z(2.6), 2.8, 2.6);
  koltuk(X(4.1), Z(2.6), SOL, 0x9a3412); sehpa(X(2.9), Z(1.6), 0, .8, .55); ayakliLamba(X(hw-.5), Z(3.6));
  saksi(X(hw-.6), Z(-hd+.7), 1.1);
}
// Mola: batı duvarında televizyon ve tablolar, sarkıt lambalar, pinpon + halı, oyun makineleri, saksılar
{ const duvarX = molaSol+.14;
  televizyon(duvarX+.02, 1.75, molaArka+9.2, SAG);
  tablo(RESIM.soyut, duvarX, 1.65, molaArka+5.6, SAG, 1.5, 1.1, 0x222222); tablo(RESIM.manzara, duvarX, 1.65, molaArka+12.8, SAG, 1.6, 1.1);
  for (const bar of barlar) sarkitLamba(bar.x, bar.z, 2.5);
  halı(haliDesen('mola','#2f5d50','#3b6258','#f2c14e'), molaSol+16.3, molaArka+8, 5.2, 3.6);
  pinpon(molaSol+16.3, molaArka+8);
  oyunMakinesi(molaSol+13.6, molaOn-.5, Math.PI); oyunMakinesi(molaSol+14.6, molaOn-.5, Math.PI);
  saksi(molaSol+.6, molaOn-.6, .9); saksi(molaSol+12.4, molaOn-.6, 1, 0xf472b6); saksi(molaSag-.6, molaArka+.6, 1.1);
}
// ---- Detay eşyaları (Habbo tadında küçük şeyler) ----
RESIM.takvim = resimDoku('takvim', (k) => { k.fillStyle = '#fff'; k.fillRect(0,0,32,24); k.fillStyle = '#dc2626'; k.fillRect(0,0,32,6); k.fillStyle = '#111'; for (let i=0;i<5;i++) for (let j=0;j<4;j++) k.fillRect(3+i*6, 8+j*4, 3, 2); k.fillStyle = '#dc2626'; k.fillRect(15,12,3,2); });
RESIM.harita = resimDoku('harita', (k) => { k.fillStyle = '#a5d8f0'; k.fillRect(0,0,32,24); k.fillStyle = '#7fb069'; for (const [x,y,w,h] of [[3,4,8,6],[6,10,5,8],[14,3,6,5],[15,8,4,9],[22,4,8,7],[25,12,4,5]]) k.fillRect(x,y,w,h); k.fillStyle = '#dc2626'; k.fillRect(17,6,2,2); });
RESIM.kahvePoster = resimDoku('kahvePoster', (k) => { k.fillStyle = '#3b2416'; k.fillRect(0,0,32,24); k.fillStyle = '#f4efe6'; k.fillRect(10,8,12,11); k.fillRect(22,10,3,5); k.fillStyle = '#7a4a28'; k.fillRect(11,9,10,3); k.fillStyle = '#d6a678'; for (let i=0;i<3;i++) k.fillRect(12+i*4,3+(i%2),1,4); });
RESIM.swift = resimDoku('swift', (k) => { k.fillStyle = '#f05138'; k.fillRect(0,0,32,24); k.fillStyle = '#fff'; k.beginPath(); k.moveTo(6,17); k.quadraticCurveTo(16,22,26,14); k.lineTo(27,19); k.quadraticCurveTo(18,10,9,6); k.quadraticCurveTo(16,13,20,15); k.quadraticCurveTo(12,12,6,17); k.fill(); });
function radyator(x, z, ry=0, w=1.4) { const L = yerel(x, z, ry); for (let i=0;i<Math.round(w/.12);i++) L(.08,.62,.14,0xeceff1,-w/2+.06+i*.12,.12,0); L(w,.04,.1,0xcfd8dc,0,.18,0); L(w,.04,.1,0xcfd8dc,0,.68,0); L(.04,.12,.04,0xcfd8dc,-w/2+.1,0,0); L(.04,.12,.04,0xcfd8dc,w/2-.1,0,0); }
function askilik(x, z, ceket=[0x1f2937,0xb45309]) { const L = yerel(x, z); L(.4,.04,.4,DEMIR,0,0,0,SIL_G); L(.05,1.8,.05,CEVIZ,0,.04,0); for (const a of [0,1.57,3.14,4.71]) L(.05,.05,.22,CEVIZ,Math.sin(a)*.1,1.7,Math.cos(a)*.1); L(.36,.7,.12,ceket[0],0,1.0,.1); L(.32,.6,.12,ceket[1],.12,1.05,-.09); L(.24,.14,.24,0x9a3412,-.05,1.85,0,SIL_G); }
function copKutusu(x, z, renk=0x4b5563) { const L = yerel(x, z); L(.3,.4,.3,renk,0,0,0,SIL_G); L(.32,.03,.32,ton(renk,.7),0,.4,0,SIL_G); L(.12,.05,.1,0xf8fafc,.04,.4,0); }
function duvarRafi(x, y, z, ry, w=1.4, esya=[0xf59e0b,0x3b82f6,0x22c55e]) { const L = yerel(x, z, ry); L(w,.05,.28,CEVIZ_ACIK,0,y,.14); for (const dx of [-w/2+.15,w/2-.15]) L(.04,.16,.2,DEMIR,dx,y-.16,.1);
  esya.forEach((r,i) => { const dx = -w/2+.3+i*(w-.5)/Math.max(1,esya.length-1); if (i%3===0) { L(.14,.18,.14,r,dx,y+.05,.14,SIL_G); L(.22,.22,.22,0x2f7d3a,dx,y+.2,.14,TAC_G,.3); } else if (i%3===1) { L(.16,.24,.16,0xc9a24a,dx,y+.05,.14,SIL_G); L(.24,.06,.16,0xc9a24a,dx,y+.29,.14); } else for (let j=0;j<4;j++) L(.05,.22,.18,[r,0xe7e1d2,0x7c4dbe,0xd35f2a][j],dx-.1+j*.06,y+.05,.14); }); }
function yuvarlakMasa(x, z, r=.6, sandalyeSayi=4, renk=0x334155) { const L = yerel(x, z); L(r*2,.05,r*2,CEVIZ_ACIK,0,.74,0,SIL_G); L(.1,.74,.1,DEMIR,0,0,0,SIL_G); L(.5,.04,.5,DEMIR,0,0,0,SIL_G);
  for (let i=0;i<sandalyeSayi;i++) { const a = i/sandalyeSayi*Math.PI*2 + Math.PI/4; sandalye(x+Math.sin(a)*(r+.45), z+Math.cos(a)*(r+.45), a+Math.PI, renk); } L(.12,.1,.12,0xf4efe6,.15,.79,.1,SIL_G); L(.3,.02,.22,0xf8fafc,-.15,.79,-.1); }
function vazo(L, lx, y, lz, cicek=0xf472b6) { L(.14,.26,.14,0x2e6fb7,lx,y,lz,SIL_G); for (const [dx,dz,h] of [[0,0,.2],[.06,.03,.16],[-.05,-.03,.18]]) { L(.02,h,.02,0x2f7d3a,lx+dx,y+.26,lz+dz); L(.08,.08,.08,cicek,lx+dx,y+.26+h,lz+dz,TAC_G); } }
function otomat(x, z, ry=0) { const L = yerel(x, z, ry); L(.95,1.9,.8,0xdc2626,0,0,0); L(.7,1.2,.03,0x1f2937,-.06,.55,.41); for (let r=0;r<4;r++) for (let c=0;c<3;c++) L(.14,.16,.02,[0xfacc15,0x22c55e,0x3b82f6,0xf97316,0xa855f7][(r*3+c)%5],-.27+c*.2,.68+r*.27,.43); L(.14,.5,.03,0x9ca3af,.36,.8,.41); L(.5,.12,.04,0x111827,-.06,.2,.42); }
function priz(x, y, z, ry) { const L = yerel(x, z, ry); L(.12,.16,.03,0xf8fafc,0,y,0); }
function duvarLambasi(x, y, z, ry) { const L = yerel(x, z, ry); L(.1,.1,.12,0xc9a24a,0,y,.06); L(.24,.18,.2,0xfde68a,0,y+.05,.16,SIL_G); }
function kaktus(L, lx, y, lz) { L(.14,.12,.14,0xb5653a,lx,y,lz,SIL_G); L(.08,.22,.08,0x3d9446,lx,y+.12,lz); L(.05,.1,.05,0x3d9446,lx+.06,y+.2,lz); }
// Şef odası detay: toplantı masası, askılık, radyatör, duvar rafı (kupa/bitki/kitap), vazo, çöp kutusu, duvar lambaları, takvim
{ const { X, Z, hw, hd } = odaCer('Şef odası'); const duvarZ = -hd+.14;
  yuvarlakMasa(X(3.6), Z(3.3), .65, 4, 0x6e2a1e);
  askilik(X(hw-.5), Z(2.7)); radyator(X(.7), Z(-hd+.25), 0, 1.6);
  duvarRafi(X(-hw+.12), 2.05, Z(-1.4), SAG, 1.4, [0x2f7d3a,0xc9a24a,0xc0392b]);
  { const L = yerel(X(.7), Z(-hd+.4)); vazo(L, .6, .83, 0, 0xf2c14e); }
  copKutusu(X(1.0), Z(-1.3), 0x6b4426); duvarLambasi(X(-hw+.12), 1.85, Z(3.6), SAG); duvarLambasi(X(-hw+.12), 1.85, Z(1.0), SAG);
  tablo(RESIM.takvim, X(-hw+.14), 1.6, Z(-3.6), SAG, .6, .5, 0xe5e7eb); priz(X(-1.5), .3, Z(-hd+.12), 0);
}
// iOS detay: Swift posteri, radyatör, raf, toplantı masası, askılık, çöp kutusu, kaktüsler, duvar lambaları
{ const { X, Z, hw, hd } = odaCer('iOS'); 
  tablo(RESIM.swift, X(-hw+.14), 1.7, Z(1.6), SAG, 1.0, .75, 0xf8fafc); radyator(X(-.6), Z(-hd+.25), 0, 1.8);
  duvarRafi(X(1.95), 2.2, Z(-hd+.12), 0, 1.0, [0x3b82f6,0xc9a24a,0x0ea5e9]);
  duvarRafi(X(-hw+.12), 2.05, Z(-4.6), SAG, 1.4, [0x22c55e,0xc9a24a,0xff7a1a]);
  yuvarlakMasa(X(4.6), Z(4.2), .6, 3, 0x2c5590); askilik(X(hw-.5), Z(4.4), [0x3b82f6,0x111827]);
  copKutusu(X(-1.5), Z(-1.2), 0x2c5590); copKutusu(X(5.0), Z(-1.2), 0x2c5590);
  { const L = yerel(X(-hw+.5), Z(-1.6), SAG); kaktus(L, 1.15, .94, .2); }
  duvarLambasi(X(-3.1), 1.95, Z(-hd+.12), 0); tablo(RESIM.takvim, X(-hw+.14), 1.6, Z(3.6), SAG, .6, .5, 0xe5e7eb);
}
// Sunucu detay: rack önü uyarı şeridi, ikinci klima, alet arabası, monitör duvarı yanında harita, çöp kutusu, şeffaf zemin kapağı
{ const { X, Z, hw, hd } = odaCer('Sunucu');
  for (let i=0;i<22;i++) partiEkle(PARTI, KUTU_G, i%2 ? 0x111111 : 0xfacc15, X(-10.5+i), .012, Z(-4.95), 1, .02, .14);
  { const A = yerel(X(-8.4), Z(hd-.6), Math.PI); A(1.1,.85,.55,0xdc2626,0,.1,0); for (let i=0;i<3;i++) A(1.0,.02,.5,0x991b1b,0,.35+i*.25,.01); for (const dx of [-.45,.45]) A(.1,.1,.1,DEMIR,dx,0,0,SIL_G); A(.5,.1,.1,0x9ca3af,-.1,.96,0); A(.3,.06,.06,0xfacc15,.25,.96,.05); }
  tablo(RESIM.harita, X(-hw+.14), 1.6, Z(-3.6), SAG, 1.6, 1.15, 0x111111);
  copKutusu(X(0), Z(4.8)); copKutusu(X(6.5), Z(4.8), 0x22c55e);
  for (const [dx,dz] of [[-7,1],[7.5,1.2],[0,-.3]]) { const L = yerel(X(dx), Z(dz)); L(1.1,.02,1.1,0x6b7280,0,.005,0); L(.3,.02,.06,0xd1d5db,0,.02,.4); }
  tablo(RESIM.uyari, X(-hw+.14), 1.95, Z(-5.6), SAG, .9, .68, 0x111111);
  duvarRafi(X(-6), 2.3, Z(-hd+.12), 0, 1.4, [0x22c55e,0xc9a24a,0x3b82f6]);
}
// İçerik detay: radyatör, raflar, askılık, toplantı masası, çöp kutuları, duvar lambaları, takvim, vazo
{ const { X, Z, hw, hd } = odaCer('İçerik ve belge');
  radyator(X(-1.1), Z(-hd+.25), 0, 1.6); duvarRafi(X(5.6), 2.35, Z(-hd+.12), 0, 1.5, [0x8c6a2e,0xc9a24a,0xc0392b]);
  duvarRafi(X(-hw+.12), 2.1, Z(-.4), SAG, 1.5, [0x2f7d3a,0xc9a24a,0x2e6fb7]);
  yuvarlakMasa(X(5.2), Z(4.4), .7, 4, 0x3f6b54); askilik(X(-hw+.5), Z(-4.5), [0x9c6b30,0x1f2937]);
  for (const dx of [-3.8,1.7,7.2]) copKutusu(X(dx), Z(-1.2), 0x8b6a3e);
  duvarLambasi(X(-hw+.12), 1.85, Z(3.2), SAG); tablo(RESIM.takvim, X(-hw+.14), 1.6, Z(-2.6+1.3), SAG, .6, .5, 0xe5e7eb);
  { const L = yerel(X(-2.3), Z(4.3)); vazo(L, .45, .48, 0, 0xfbbf24); }
}
// İnceleme detay: radyatör, raf, askılık, çöp kutusu, büyük büyüteç, duvar lambası, takvim
{ const { X, Z, hw, hd } = odaCer('İnceleme (ikinci göz)');
  radyator(X(1.4), Z(-hd+.25), 0, 1.4); duvarRafi(X(-hw+.12), 2.15, Z(-1.6), SAG, 1.2, [0x56784a,0xc9a24a,0xc0392b]);
  askilik(X(hw-.5), Z(hd-.5), [0x5f7350,0x111827]); copKutusu(X(1.6), Z(-1.2), 0x5f7350);
  { const B = yerel(X(3.1), Z(-hd+.8)); B(.06,1.1,.06,DEMIR,0,0,0); B(.5,.04,.5,DEMIR,0,0,0,SIL_G); B(.6,.6,.06,0x111827,0,1.1,0,SIL_G); B(.5,.5,.07,0xbfe3f2,0,1.15,0,SIL_G); }
  duvarLambasi(X(-hw+.12), 1.85, Z(4.4), SAG); tablo(RESIM.takvim, X(-4.9), 1.95, Z(-hd+.14), 0, .6, .5, 0xe5e7eb);
}
// Firebase detay: radyatör, raflar, yuvarlak masa, askılık, çöp kutuları, harita, duvar lambaları
{ const { X, Z, hw, hd } = odaCer('Firebase');
  radyator(X(-1.2), Z(-hd+.25), 0, 1.6); duvarRafi(X(5.3), 2.3, Z(-hd+.12), 0, 1.2, [0xf59e0b,0xc9a24a,0xef4444]);
  tablo(RESIM.harita, X(-hw+.14), 1.65, Z(3.6), SAG, 1.4, 1.0, 0x1f2937);
  yuvarlakMasa(X(4.3), Z(4.2), .6, 3, 0xb45309); askilik(X(-hw+.5), Z(-4.6), [0xf59e0b,0x1f2937]);
  copKutusu(X(-1.5), Z(-1.2), 0xb45309); copKutusu(X(5.0), Z(-1.2), 0xb45309);
  duvarLambasi(X(-3.4), 1.95, Z(-hd+.12), 0); duvarLambasi(X(.9), 1.95, Z(-hd+.12), 0);
}
// KPSS detay: radyatör, raf (kupa/çiçek), askılık, çöp kutusu (buruşuk kâğıt), takvim, duvar lambası, ikinci saksı
{ const { X, Z, hw, hd } = odaCer('KPSS çalışma odası');
  duvarRafi(X(-hw+.12), 2.0, Z(-3.6), SAG, 1.4, [0xc0392b,0xc9a24a,0x2e6fb7]);
  tablo(RESIM.takvim, X(-hw+.14), 1.75, Z(-1.5), SAG, .7, .55, 0xe5e7eb); askilik(X(hw-.5), Z(-1.5), [0x7f1d1d,0x1f2937]);
  copKutusu(X(.4), Z(.9), 0x7f1d1d); for (const [dx,dz] of [[.75,1.1],[.2,1.3],[.6,.55]]) { const L = yerel(X(dx), Z(dz)); L(.1,.1,.1,0xf8fafc,0,0,0,TAC_G); }
  duvarLambasi(X(-hw+.12), 1.85, Z(4.5), SAG); radyator(X(4.6), Z(-hd+.25), 0, 1.2); saksi(X(-hw+.55), Z(-.2), .9, 0xfbbf24);
}
// Mola detay: otomatlar, kahve posteri, mikrodalga, duvar saati, pano, armut koltuklar, yuvarlak masa, çöp/geri dönüşüm kutuları, radyatörler, tabure masa üstü
{ otomat(molaSol+7.8, molaArka+.55); otomat(molaSol+8.78, molaArka+.55);
  tablo(RESIM.kahvePoster, molaSol+.14, 1.75, molaArka+2.6, SAG, 1.0, .75, 0x3b2416); duvarSaati(molaSol+.14, 2.2, molaArka+7.2, SAG);
  beyazTahta(RESIM.plan, molaSol+.14, 1.6, molaArka+15.4, SAG, 1.6, 1.0);
  { const L = yerel(molaSol+3.9, molaArka+.7); L(.5,.3,.36,0xe5e7eb,0,1.11,-.05); L(.3,.2,.02,0x111827,-.05,1.16,.14); L(.3,.12,.2,0xfbbf24,.6,1.11,0); L(.2,.15,.14,0xb91c1c,.95,1.11,0); }
  for (const [dx,r] of [[14.2,0xf59e0b],[15.3,0x22c55e],[16.4,0x3b82f6],[17.5,0xef4444]]) pufKoltuk(molaSol+dx, molaArka+12.6, r);
  sehpa(molaSol+15.85, molaArka+13.8, 0, 1.6, .6);
  for (const [dx,r] of [[0,0x22c55e],[.45,0x3b82f6],[.9,0x9ca3af]]) copKutusu(molaSol+.35, molaArka+4.2+dx, r);
  for (let i=0;i<pencereSayisi;i++) radyator(molaSol+8.2+(i+.5)*pencereAralik, molaArka+.32, 0, 1.6);
  for (const bar of barlar) { const L = yerel(bar.x, bar.z); kaktus(L, 0, 1.32, 0); }
  duvarRafi(molaSol+.12, 2.05, molaArka+11, SAG, 1.6, [0x3b6258,0xc9a24a,0xf2c14e]);
}
// Koridorlar: kırmızı yolluk, duvar dibinde banklar, odalar arası boşluklarda bekleme köşeleri, su sebili, yangın tüpleri, giriş paspası
{ const yolluk = pikselDoku('yolluk', 16, 16, (k) => { k.fillStyle = '#8f2d22'; k.fillRect(0,0,16,16); k.fillStyle = '#e2b86a'; k.fillRect(0,1,16,1); k.fillRect(0,14,16,1); k.fillStyle = '#6e2318'; k.fillRect(0,3,16,1); k.fillRect(0,12,16,1); k.fillStyle = '#b8453a'; for (let x=0;x<16;x+=4) k.fillRect(x+1,7,2,2); });
  const bas = BINA.sol + 1, son = BINA.sag - 1;
  dokuluYuzey(yolluk, son - bas, 2.0, (bas+son)/2, .02, KORIDOR_Z, 0, true, (son-bas)/2, 1);
  for (const x of [-23.5, -3, 17.5, 38, 48]) bank(x, -4.75, 0, 2.2);
  for (const x of [-22, -3, 23, 52.5]) bank(x, 3.1, Math.PI, 2.2);
  const kuzeyBosluk = [-14.5, 8.5, 26.5], guneyBosluk = [-11.5, 5.5, 40.5];
  for (const gx of kuzeyBosluk) { halı(haliDesen('kb'+gx,'#2f4858','#3e6176','#d9c08a'), gx, -13.6, 3.6, 3.4);
    kanepe(gx, -15.3, 0, 2.8, 0x3e6176, [0xe2b86a,0xb8453a]); sehpa(gx, -13.7, 0, 1.3, .7); koltuk(gx-1.6, -12.3, Math.PI*.75, 0x8f2d22); koltuk(gx+1.6, -12.3, -Math.PI*.75, 0x8f2d22);
    saksi(gx-1.9, -16.8, 1.1); saksi(gx+1.9, -16.8, 1.1, 0xf472b6); ayakliLamba(gx+2.0, -14.6); suSebili(gx-2.0, -9.6, SAG); copKutusu(gx-2.0, -8.7); }
  for (const gx of guneyBosluk) { halı(haliDesen('gb'+gx,'#3f5a36','#56784a','#e6d39a'), gx, 13.6, 3.6, 3.4);
    kanepe(gx, 15.3, Math.PI, 2.8, 0x56784a, [0xf2c14e,0x2e6fb7]); sehpa(gx, 13.7, 0, 1.3, .7); pufKoltuk(gx-1.5, 12.2, 0xf59e0b); pufKoltuk(gx+1.5, 12.2, 0x3b82f6);
    saksi(gx-1.9, 16.8, 1.1, 0xfbbf24); saksi(gx+1.9, 16.8, 1.1); yanginTupu(gx+2.1, 9.0); kitapYigini(gx-2.0, 9.2, 4); }
  for (const x of [-30.2, 0, 29.5, 62.2]) yanginTupu(x, -4.9);
  { const L = yerel(GIRIS_X, CEPHE.on-1.1); L(1.6,.02,1.1,0x3f3f46,0,0,0); L(1.4,.022,.9,0x52525b,0,0,0); }
  saksi(GIRIS_X-1.0, CEPHE.on-.5, 1.1, 0xf472b6); saksi(GIRIS_X+1.0, CEPHE.on-.5, 1.1);
  { const L = yerel(GIRIS_X+1.0, CEPHE.on-1.6); L(.3,.55,.3,0x1f2937,0,0,0,SIL_G); L(.04,.5,.04,0x2563eb,.05,.5,0); L(.04,.45,.04,0xdc2626,-.06,.5,.04); }
}
// Dış mekânlar: menü panoları, tezgâh üstü (espresso, kasa, pasta vitrini, bardaklar), sarkıt lambalar, yan duvarlarda tablolar, saksılar, halılar; yurtta dolaplar, çalışma masası, poster
for (const [ad, m] of Object.entries(MEKAN)) { const sol = m.x - m.w/2, sag = m.x + m.w/2, arka = m.z - m.d/2, on = m.z + m.d/2;
  saksi(sol+.6, on-.6, 1.1); saksi(sag-.6, on-.6, 1.1, 0xf472b6); saksi(sol+.6, arka+.6, 1); saksi(sag-.6, arka+.6, 1, 0xfbbf24);
  if (ad === 'yurt') {
    for (const dx of [-7.8, 7.8]) { const D = yerel(m.x+dx, arka+.45); D(1.1,2.1,.6,0x8b5e3c,0,0,0); D(.02,1.9,.02,0x5b3a1f,0,.1,.31); D(.05,.2,.04,0xe6c293,-.1,1.0,.32); D(.05,.2,.04,0xe6c293,.1,1.0,.32); }
    tablo(RESIM.manzara, sol+.14, 1.6, m.z-1.5, SAG, 1.6, 1.1); tablo(RESIM.kpss, sag-.14, 1.6, m.z-1.5, SOL, 1.2, .9, 0xe5e7eb);
    tablo(RESIM.bogaz, sol+.14, 1.6, m.z+2.6, SAG, 1.4, 1.0); duvarSaati(sag-.14, 2.0, m.z+2.0, SOL);
    { const M = yerel(sag-.7, m.z+.3, SOL); M(1.4,.06,.7,MESE,0,.76,0); for (const [dx,dz] of [[-.62,-.28],[.62,-.28],[-.62,.28],[.62,.28]]) M(.06,.76,.06,DEMIR,dx,0,dz); masaLambasi(M,.45,.82,-.15); kitapYigini(sag-.7, m.z+.1, 3); }
    halı(haliDesen('yurt','#1e3a5f','#2d5487','#f3e8d8'), sol+2.0, m.z-.5, 2.2, 1.6);
    continue;
  }
  const shabby = ad === 'shabby';
  tablo(shabby ? RESIM.menuShabby : RESIM.menuKahve, m.x, 1.75, arka+.14, 0, 3.2, 1.0, shabby ? 0x5a331b : 0x1f2937);
  { const T = yerel(m.x, arka+.95); T(5.1,.06,1.06,shabby ? 0xc0854f : 0x2f3a2f,0,1.1,0);
    T(.6,.55,.45,0x263438,-1.9,1.16,-.15); T(.18,.08,.14,0xf4efe6,-1.9,1.18,.12); T(.4,.25,.35,0x111827,1.9,1.16,0); T(.3,.12,.02,0x22c55e,1.9,1.33,.18);
    T(1.2,.5,.6,0xe0f2fe,0,1.16,0); for (let i=0;i<4;i++) T(.2,.12,.2,shabby ? [0xe0a03a,0xfde68a,0x7a4a28,0xf472b6][i] : [0x7a4a28,0xfde68a,0xf472b6,0x16a34a][i],-.4+i*.27,1.2,0,SIL_G);
    for (let i=0;i<5;i++) T(.12,.16,.12,shabby ? 0xf4efe6 : 0xffffff,-1.2+i*.15,1.16,.3,SIL_G); }
  for (const tz of [m.z-.9, m.z+2.5]) for (const tx of [m.x-3.9, m.x+3.9]) sarkitLamba(tx, tz, 2.4, shabby ? 0xfde68a : 0xfff7ed);
  tablo(shabby ? RESIM.manzara : RESIM.kahvePoster, sol+.14, 1.6, m.z, SAG, 1.6, 1.15, shabby ? 0x5a331b : 0x1f2937);
  tablo(shabby ? RESIM.soyut : RESIM.bogaz, sag-.14, 1.6, m.z, SOL, 1.6, 1.15, shabby ? 0x5a331b : 0x1f2937);
  halı(haliDesen('mk'+ad, shabby ? '#5a331b' : '#14532d', shabby ? '#7a4a28' : '#166534', shabby ? '#fde68a' : '#d1fae5'), m.x, on-1.0, 3.2, 1.4);
  kanepe(sol+.62, m.z+.8, SAG, 2.6, shabby ? 0x9a3412 : 0x166534, [0xfde68a,0xf472b6]);
  copKutusu(sag-.5, m.z+3.6, shabby ? 0x5a331b : 0x14532d);
}
// ODA_DEKOR_SON
partiBitir(PARTI);

// Oda içinde sandalyelerin arkasından, odalar arasında kapılardan geç.
const molaKoridorZ = molaArka + 2.35;
const molaGuneyZ = DINLENME.kapi.z;
const molaOrtaZ = (molaKoridorZ + molaGuneyZ) / 2;
const molaDoguX = molaSag - 1.6;
function koridoraCik(oda, p, olcek) {
  const k = oda.kapi;
  if (oda === DINLENME) {
    const disX = k.x + k.yon * 2;
    if (kanepeAlani && p.x >= kanepeAlani.sol && p.x <= kanepeAlani.sag && p.z >= kanepeAlani.arka && p.z <= kanepeAlani.on) {
      const araX = p.x < kanepeAlani.x ? kanepeAlani.sol + 1.7 : kanepeAlani.sag - 1.7;
      const araZ = p.z < kanepeAlani.z ? molaKoridorZ : k.z;
      return [[araX,p.z],[araX,araZ],[molaDoguX,araZ],[molaDoguX,k.z],[k.x,k.z],[disX,k.z],[disX,KORIDOR_Z]];
    }
    const gecisZ = p.z < molaOrtaZ ? molaKoridorZ : k.z;
    return [[p.x,gecisZ],[molaDoguX,gecisZ],[molaDoguX,k.z],
      [k.x,k.z],[disX,k.z],[disX,KORIDOR_Z]];
  }
  const sandalyeArkasi = p.z + olcek;
  return [[p.x+.9,p.z],[p.x+.9,sandalyeArkasi],[k.x,sandalyeArkasi],[k.x,k.z],[k.x,KORIDOR_Z]];
}

const v3 = ([x,z]) => new THREE.Vector3(x,0,z);
// Bulunduğu yerden (masa, mola odası, dışarıdaki mekân ya da sokak) ana koridora kapılardan çıkış yolu.
function cikisYolu(g) {
  // Yürürken hedef değişirse eski yolu bitirmeden olduğu yerden en yakın koridora döner.
  if (g.hareket?.gecilen) {
    const { yol, koridorda } = window.ofisYuru.geriYol(g.hareket.gecilen, g.hareket.noktalar, KORIDOR_Z, false);
    if (koridorda || !g.oda) return yol;
    return [...yol, ...koridoraCik(g.oda, yol[yol.length-1] || g.kisi.position, g.masaOlcegi || 1).map(v3)];
  }
  const kalan = g.hareket?.noktalar || [];
  const bas = kalan.length ? kalan[kalan.length-1] : g.masa ? g.hedef : g.kisi.position;
  let yol;
  if (g.seat) {
    const s = g.seat, yx = s.x + (s.yat ? 1.05 : s.yanX || 0);
    yol = [[yx, s.yat ? s.z + 1.25 : s.z],[yx,MEKAN_ONU_Z],[GIRIS_X,MEKAN_ONU_Z],[GIRIS_X,SOKAK_Z],[GIRIS_X,KORIDOR_Z]];
  } else if (g.oda) yol = koridoraCik(g.oda, bas, g.masaOlcegi || 1);
  else { if (!kalan.length) g.kisi.position.set(GIRIS_X,0,SOKAK_Z); yol = [[GIRIS_X,SOKAK_Z],[GIRIS_X,KORIDOR_Z]]; } // yeni gelen sokaktan girer
  return [...kalan, ...yol.map(v3)];
}
// Koridordan dışarıdaki mekânın koltuğuna/yatağına
const mekanYolu = s => { const yx = s.x + (s.yat ? 1.05 : s.yanX || 0);
  return [[GIRIS_X,KORIDOR_Z],[GIRIS_X,SOKAK_Z],[GIRIS_X,MEKAN_ONU_Z],[yx,MEKAN_ONU_Z],[yx, s.yat ? s.z + 1.25 : s.z]].map(v3); };
const yuruyebilir = () => !hareketiAzalt.matches && !anindaYerlestir;
function yuruyusBaslat(g, noktalar, son) {
  g.hareket = { noktalar, son, gecilen: [g.kisi.position.clone()] };
  g.kisi.position.y = 0; g.kisi.rotation.x = g.kisi.rotation.z = 0; g.kisi.scale.setScalar(1);
  g.oturus.visible = false; g.bardak.visible = false;
  for (const bacak of g.bacaklar) bacak.visible = true;
}

function masayaYol(g, masa, hedef, olcek) {
  const varis = koridoraCik(masa.oda, hedef, olcek);
  // Yoldayken yürüyüşün başladığı masaya geri çağrılırsa geçtiği yoldan döner.
  if (g.hareket?.gecilen && window.ofisYuru.ayniYer(g.hareket.gecilen[0], hedef))
    return [...window.ofisYuru.geriYol(g.hareket.gecilen, g.hareket.noktalar, KORIDOR_Z, true).yol, hedef];
  // Aynı odada masa değişirse kapıdan çıkmadan oda içindeki geçişi kullan.
  if (g.oda === masa.oda && g.masa && !g.hareket) {
    const cikis = koridoraCik(g.oda, g.hedef, g.masaOlcegi);
    return [...[...cikis.slice(0,3),...varis.slice(0,3).reverse()].map(v3), hedef];
  }
  return [...cikisYolu(g), ...varis.reverse().map(v3), hedef];
}

function masayaOtur(g) {
  g.hareket = null;
  g.kisi.position.copy(g.hedef);
  g.kisi.rotation.set(0,0,0);
  g.kisi.scale.setScalar(g.masaOlcegi);
  g.oturus.visible = true;
  g.kolL.rotation.x = g.kolR.rotation.x = 0;
  for (const bacak of g.bacaklar) bacak.visible = false;
}

function masayaYuru(g, t, dt) {
  const p = g.kisi.position, noktalar = g.hareket.noktalar;
  let adim = 1.8 * dt; // sakin yürüyüş
  while (noktalar.length && adim > 0) {
    const nokta = noktalar[0];
    const dx = nokta.x-p.x, dz = nokta.z-p.z;
    const mesafe = Math.hypot(dx,dz);
    if (mesafe <= adim) {
      p.copy(nokta);
      g.hareket.gecilen?.push(noktalar.shift());
      adim -= mesafe;
    } else {
      g.kisi.rotation.y = Math.atan2(-dx,-dz);
      p.x += dx/mesafe*adim;
      p.z += dz/mesafe*adim;
      break;
    }
  }
  if (!noktalar.length || hareketiAzalt.matches) {
    const son = g.hareket.son; g.hareket = null;
    for (const p of noktalar.splice(0)) g.kisi.position.copy(p);
    (son || masayaOtur)(g);
    return;
  }
  const salinim = Math.sin(t*5);
  g.bacaklar[0].rotation.x = salinim*.45;
  g.bacaklar[1].rotation.x = -salinim*.45;
  g.kolL.rotation.set(Math.PI/2 - salinim*.55,0,0);
  g.kolR.rotation.set(Math.PI/2 + salinim*.55,0,0);
  g.kolL.position.set(-.4,.95,salinim*.12);
  g.kolR.position.set(.4,.95,-salinim*.12);
}

function masayaGit(g, masa, renk, calis) {
  const { x, z } = masa.grup.position;
  const olcek = masa.grup.scale.x;
  const hedef = new THREE.Vector3(x, -.1 * olcek, z + 1.1 * olcek);
  if (!g.hedef?.equals(hedef) || g.masa !== masa) {
    const noktalar = yuruyebilir() ? masayaYol(g, masa, hedef, olcek) : null;
    g.hedef = hedef;
    g.masa = masa;
    g.oda = masa.oda;
    g.masaOlcegi = olcek;
    if (noktalar) {
      g.hareket = { noktalar, gecilen: [g.kisi.position.clone()] };
      g.kisi.position.y = 0;
      g.kisi.rotation.x = g.kisi.rotation.z = 0;
      g.kisi.scale.setScalar(1);
      g.oturus.visible = false;
      g.bas.rotation.set(0,0,0);
      g.sac.rotation.set(0,0,0);
      g.sac.position.set(0,2.08,0);
    } else masayaOtur(g);
  }
  masa.ekran.material = masaEkranlari[g.durum]?.malzeme || kapaliEkran;
  if (g.esya.parent !== masa.grup) masa.grup.add(g.esya);
  masa.kahve.visible = !calis;
  g.isik.position.set(x,1.8 * olcek,z);
  g.isik.color.setHex(renk);
  g.isik.intensity = calis ? 1.4 : 0;
}

// Komşu noktalara giden yollar birbirini yalnızca uçlarında keser ve mobilyalardan geçmez.
const barNoktalari = barlar.flatMap(bar => [
  { x: bar.x - 1.4, z: bar.z, yuz: -Math.PI/2 },
  { x: bar.x + 1.4, z: bar.z, yuz: Math.PI/2 },
]);
const kahveNoktasi = { x: KAHVE.x, z: molaKoridorZ, yuz: 0, kahve: true };
const molaNoktalari = [kahveNoktasi, ...barNoktalari];
const molaEngeller = [
  ...barlar.map(b => ({ sol: b.x - .85, sag: b.x + .85, arka: b.z - .65, on: b.z + .65 })),
  ...(kanepeAlani ? [kanepeAlani] : []),
];
const molaZler = [molaKoridorZ, barZ, (barZ + molaGuneyZ) / 2, molaGuneyZ];
const molaXler = [
  molaSol + 1.3, molaSol + 3.8, molaSol + 6.3, molaSol + 8.8,
  molaSol + 11.6, molaSag - 7.1, molaSag - 4.7, molaDoguX,
].filter((x, i, arr) => x > molaSol + .6 && x < molaSag - .6 && arr.indexOf(x) === i);
for (const z of molaZler) for (const x of molaXler) {
  if (molaEngeller.some(e => x >= e.sol && x <= e.sag && z >= e.arka && z <= e.on)) continue;
  if (molaNoktalari.some(n => Math.hypot(n.x - x, n.z - z) < .4)) continue;
  molaNoktalari.push({ x, z });
}
const yolAcik = (a, b) => {
  const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
  const minZ = Math.min(a.z, b.z), maxZ = Math.max(a.z, b.z);
  return !molaEngeller.some(e => maxX >= e.sol && minX <= e.sag && maxZ >= e.arka && minZ <= e.on);
};
for (const n of molaNoktalari) {
  n.komsular = [];
  for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const aday = molaNoktalari
      .filter(k => k !== n && (dx ? k.z === n.z && (k.x - n.x) * dx > 0 : k.x === n.x && (k.z - n.z) * dz > 0))
      .sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z))[0];
    if (aday && Math.hypot(aday.x - n.x, aday.z - n.z) <= 3.6 && yolAcik(n, aday)) n.komsular.push(aday);
  }
}
const tumMolaNoktalari = [kahveNoktasi, ...kanepeNoktalari, ...barNoktalari, ...molaNoktalari.filter(n => n !== kahveNoktasi && !barNoktalari.includes(n))];

function molaBos(nokta) {
  return !Object.values(isciler).some(g => g.mola?.nokta === nokta || g.mola?.hedef === nokta);
}

function molaYakinlik(nokta, haric) {
  let enYakin = Infinity;
  for (const o of Object.values(isciler)) {
    if (o === haric || !o.mola) continue;
    const k = o.mola.hedef || o.mola.nokta;
    enYakin = Math.min(enYakin, Math.hypot(nokta.x - k.x, nokta.z - k.z));
  }
  return enYakin;
}

function molayaGir(g, t, cikis) {
  if (g.mola) return true;
  const boslar = tumMolaNoktalari.filter(molaBos);
  if (!boslar.length) return false;
  // Öğle saatinde (12:00–13:30) kahve makinesi önünde kuyruk olur.
  const kuyrukBos = ogleSaati() ? boslar.filter(n => n.z === molaKoridorZ && n.x >= KAHVE.x - .1) : [];
  const puan = aday => molaYakinlik(aday, g) + (aday.yuz !== undefined ? 1.5 : 0);
  const nokta = kuyrukBos.length ? kuyrukBos.reduce((a,b) => a.x <= b.x ? a : b) : boslar.reduce((enIyi, aday) => puan(aday) > puan(enIyi) ? aday : enIyi);
  const kuyruk = kuyrukBos.length > 0;
  const otur = () => { g.kisi.position.set(nokta.x, nokta.otur ? -.10 : 0, nokta.z); g.kisi.rotation.set(0, kuyruk && !nokta.kahve ? Math.PI/2 : nokta.yuz ?? 0, 0); g.mola.bekle = sahneZamani + molaSuresi(nokta); };
  g.mola = { nokta, kuyruk, bekle: t + molaSuresi(nokta) };
  if (cikis && yuruyebilir()) {
    const giris = koridoraCik(DINLENME, nokta).reverse().map(v3);
    yuruyusBaslat(g, [...cikis, ...giris, new THREE.Vector3(nokta.x,0,nokta.z)], otur);
  } else otur();
  return true;
}

function molaSuresi(nokta) {
  return nokta.yuz === undefined ? .8 + Math.random()*3 : 8 + Math.random()*7;
}

function molaYuruyus(g, t, dt) {
  const m = g.mola;
  const p = g.kisi.position;
  if (hareketiAzalt.matches) {
    // Yürüyüş ortasında tercih değişirse konumu koru.
    m.bekle = t + 1;
  } else {
    if (m.kuyruk && ogleSaati()) m.bekle = t + 1; else m.kuyruk = false;
    if (!m.hedef && t >= m.bekle && m.nokta.komsular.length) {
      const komsular = m.nokta.komsular.filter(k => molaBos(k) && molaYakinlik(k, g) >= 2.2);
      m.hedef = komsular[Math.floor(Math.random()*komsular.length)];
      if (!m.hedef) m.bekle = t + .6 + Math.random();
    }
    if (m.hedef) {
      const dx = m.hedef.x-p.x, dz = m.hedef.z-p.z;
      const mesafe = Math.hypot(dx,dz), adim = dt*.64;
      if (mesafe <= adim) {
        m.nokta = m.hedef;
        m.hedef = null;
        p.set(m.nokta.x,0,m.nokta.z);
        g.kisi.rotation.y = m.nokta.yuz ?? g.kisi.rotation.y;
        m.bekle = t + molaSuresi(m.nokta);
      } else {
        g.kisi.rotation.y = Math.atan2(-dx,-dz);
        p.x += dx/mesafe*adim;
        p.z += dz/mesafe*adim;
      }
    }
  }
  const oturuyor = !m.hedef && !!m.nokta.otur;
  g.oturus.visible = oturuyor;
  p.y = oturuyor ? -.10 : 0;
  for (const bacak of g.bacaklar) bacak.visible = !oturuyor;
  const salinim = m.hedef && !hareketiAzalt.matches ? Math.sin(t*7) : 0;
  g.bacaklar[0].rotation.x = salinim*.45;
  g.bacaklar[1].rotation.x = -salinim*.45;
  if (oturuyor) {
    g.kolL.rotation.x = g.kolR.rotation.x = 0;
    g.kolL.position.set(-.35,1.15,-.4);
    g.kolR.position.set(.35,1.15,-.4);
  } else {
    g.kolL.rotation.x = Math.PI/2 - salinim*.55;
    g.kolR.rotation.x = Math.PI/2 + salinim*.55;
    g.kolL.position.set(-.40,.95,salinim*.12);
    g.kolR.position.set(.40,.95,-salinim*.12);
  }
  g.bardak.visible = !m.hedef && !!m.nokta.kahve;
  if (g.bardak.visible) {
    g.kolR.position.set(.36,1.16,-.32);
    g.kolR.rotation.x = 0;
  }
  if (hareketiAzalt.matches) g.bas.rotation.y = 0;
}

const yuruKayit = {};
function uygula(veri) {
  if (!veri) return;
  const odalar = new Map(ODALAR.map(oda => [oda.ad, []]));
  const yerler = new Map();
  const simdi = Date.now(), griBekleyen = new Set();
  for (const w of veri.workers) {
    const disarida = yer(w.id);
    yerler.set(w.id, disarida);
    const bos = w.state !== 'calisiyor' && w.state !== 'test';
    const kayit = yuruKayit[w.id] ||= {};
    const g = isciler[w.id], mevcut = g?.masa && g.oda !== DINLENME && odalar.has(g.oda?.ad) ? g.oda.ad : null;
    // Kısa gri düşüşlerde masasında soluk bekler; mola yürüyüşü ancak gri kesintisiz sürünce başlar.
    const bekle = !disarida && window.ofisYuru.griBekliyor(kayit, !bos, simdi) && !!mevcut;
    if (disarida || (bos && !bekle)) continue;
    if (bekle) griBekleyen.add(w.id);
    const istenen = bekle ? mevcut : odalar.has(w.oda) ? w.oda : odalar.has(VARSAYILAN_ODA[w.id]) ? VARSAYILAN_ODA[w.id] : 'Sunucu';
    const oda = odalar.get(window.ofisYuru.odaKarari(kayit, istenen, mevcut, simdi));
    if (w.id === 'neon') oda.unshift(w.id);
    else oda.push(w.id);
  }
  const sefOdasi = odalar.get('Şef odası');
  if (sefOdasi.length > 1) {
    const sef = sefOdasi.includes('sef') ? 'sef' : sefOdasi[0];
    odalar.get('Sunucu').push(...sefOdasi.filter(id => id !== sef));
    odalar.set('Şef odası', [sef]);
  }
  const sunucu = ODALAR.find(oda => oda.ad === 'Sunucu');
  const uygunOdalar = ODALAR.filter(oda => oda !== sunucu && oda.kapasite !== 1);
  for (const id of odalar.get(sunucu.ad).splice(sunucu.kapasite)) {
    const varsayilan = uygunOdalar.find(oda => oda.ad === VARSAYILAN_ODA[id]);
    const bosOda = uygunOdalar.reduce((a,b) => odalar.get(a.ad).length <= odalar.get(b.ad).length ? a : b);
    const oda = varsayilan && odalar.get(varsayilan.ad).length < (varsayilan.kapasite || 3) ? varsayilan : bosOda;
    odalar.get(oda.ad).push(id);
  }
  const masalar = new Map();
  for (const oda of ODALAR) {
    const kisiler = odalar.get(oda.ad);
    masalariYerlestir(oda, kisiler.length);
    kisiler.forEach((id, i) => masalar.set(id, oda.masalar[i]));
  }
  // Copilot boştayken (dışarıda değilse) KPSS masasına oturur.
  const copilot = veri.workers.find(w => w.id === 'copilot');
  if (copilot && !yerler.get('copilot') && copilot.state !== 'calisiyor' && copilot.state !== 'test' && !griBekleyen.has('copilot')) masalar.set('copilot', kpssMasa);
  // Kaydı artık gelmeyen karakterleri ve kartlarını kaldır.
  for (const [id, g] of Object.entries(isciler)) {
    if (yerler.has(id)) continue;
    sahne.remove(g.kisi, g.isik); g.esya.parent?.remove(g.esya); g.div.remove(); g.kart.remove();
    delete isciler[id];
  }
  const mekanSayilari = { shabby:0, starbucks:0, yurt:0 };
  const tasanlar = [];
  for (const [id, g] of Object.entries(isciler)) {
    if (!g.mola || (!yerler.get(id) && !masalar.has(id))) continue;
    g.mola = null;
    g.oturus.visible = false;
    g.kisi.position.y = 0;
    g.kolL.rotation.x = g.kolR.rotation.x = 0;
    g.kolL.position.set(-.35,1.15,-.4);
    g.kolR.position.set(.35,1.15,-.4);
    g.bardak.visible = false;
  }
  let n = 0;
  for (const w of veri.workers) {
    const yeni = !isciler[w.id];
    const g = isciler[w.id] || isciKur(w.id);
    const cikis = (yeni || g.masa || g.seat || g.hareket) ? cikisYolu(g) : null;
    const calis = w.state === 'calisiyor' || w.state === 'test';
    const renk = EKRAN[w.state] ?? EKRAN.bekliyor;
    g.durum = w.state;
    if (calis) n++;
    g.div.className = 'et ' + w.state;
    // son iş: çalışırken yapılan işi sakla; beklemeye geçince 'son iş' olarak göster
    const sk = 'ofis-son-' + w.id;
    let son = null; try { son = JSON.parse(localStorage.getItem(sk)); } catch {}
    if (calis) { son = { is: w.plain || w.task, bitti: null }; }
    else if (son && !son.bitti) { son.bitti = Math.floor(Date.now()/1000); }
    try { localStorage.setItem(sk, JSON.stringify(son)); } catch {}
    g.son = son;
    g.div.querySelector('.ad').textContent = kisaModel(w.model);
    g.div.querySelector('.sade').textContent = calis ? (w.plain || w.task) : (g.son?.is ? 'Son iş: ' + g.son.is : (w.plain || 'Henüz iş almadı'));
    g.div.classList.toggle('bos', !calis);
    g.kart.className = 'kart ' + w.state + (calis ? '' : ' bos');
    g.kart.style.order = calis ? 0 : 1;
    g.kart.querySelector('.kad').textContent = w.name; g.kart.querySelector('.mdl').textContent = w.model;
    g.kart.querySelector('.ne').textContent = g.div.querySelector('.sade').textContent;
    g.div.querySelector('.is').textContent = `${w.model} · ${DURUM[w.state]} — ayrıntı: ${w.task}`;
    // süre: sunucudan gelen başlangıç; yoksa durum değiştiği an (tarayıcıda saklanır)
    let bas = w.since || 0;
    if (!bas) { const k = 'ofis-bas-' + w.id, eski = (() => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } })();
      if (eski && eski.d === w.state) bas = eski.t; else { bas = Math.floor(Date.now()/1000); try { localStorage.setItem(k, JSON.stringify({ d:w.state, t:bas })); } catch {} } }
    g.basla = bas; g.sureEtiket = DURUM[w.state];
    const masa = masalar.get(w.id);
    const y = yerler.get(w.id); g.disarida = y; g.div.style.display = ''; g.div.classList.toggle('disarida', !!y); // dışarıdakiler de adıyla görünsün
    if (!masa) {
      if (g.masa) {
        g.kolL.position.set(-.35,1.15,-.4);
        g.kolR.position.set(.35,1.15,-.4);
        g.kolR.rotation.y = g.bas.rotation.z = 0;
        g.sac.position.set(0,2.08,0);
        g.sac.rotation.set(0,0,0);
      }
      g.esya.parent?.remove(g.esya);
      g.masa = null; if (!g.hareket?.son) g.hareket = null;
      g.oda = y ? null : DINLENME;
      g.oturus.visible = !!(g.mola && !g.mola.hedef && g.mola.nokta.otur);
      g.kisi.scale.setScalar(1); g.isik.intensity = 0;
    }
    if (y) {
      const m = MEKAN[y.mekan], s = m.koltuk[mekanSayilari[y.mekan]++ % m.koltuk.length];
      const otur = g => {
        if (s.yat) { g.kisi.rotation.set(-Math.PI/2, 0, 0); g.kisi.position.set(s.x, .87 + (s.h||0), s.z + 1.25); s.yorgan.position.y = 1.07 + (s.h||0); s.yorgan.scale.set(1,1,1); }
        else { g.kisi.rotation.set(0, s.yuz, 0); g.kisi.position.set(s.x, -.35, s.z); }
        for (const bacak of g.bacaklar) bacak.visible = false;
      };
      // Limit bitince mekâna yürüyerek gider (ışınlanma yok); yerine varınca oturur/yatar.
      if (g.seat !== s) { if (cikis && yuruyebilir()) yuruyusBaslat(g, [...cikis, ...mekanYolu(s)], otur); else { g.hareket = null; otur(g); } }
      else if (!g.hareket) otur(g);
      g.seat = s;
      const not = `${NEREDE[y.mekan]}${y.don ? ' · ' + y.don + '\'te döner' : ''}`;
      g.div.className = 'et bos'; g.kart.className = 'kart bos disari'; g.kart.querySelector('.ne').textContent = not; g.div.querySelector('.sade').textContent = not; g.div.querySelector('.is').textContent = `${w.model} · ${not}`; g.sureEtiket = not; g.durum = 'disarida'; g.disAd = w.name; }
    else if (!masa) {
      if (!molayaGir(g, sahneZamani, cikis)) tasanlar.push(g);
      g.seat = null;
      g.div.querySelector('.is').textContent = `${w.model} · Mola odasında`;
    }
    else { masayaGit(g, masa, renk, calis); g.seat = null;
      if (masa === kpssMasa) { const not = 'Boşta: KPSS çalışıyor'; g.div.querySelector('.is').textContent = `${w.model} · ${not}`; g.kart.querySelector('.ne').textContent = not; g.sureEtiket = 'KPSS'; } }
    for (const bacak of g.bacaklar) {
      bacak.visible = !!(g.hareket || (g.mola && (g.mola.hedef || !g.mola.nokta.otur)));
      if (!bacak.visible) bacak.rotation.x = 0;
    }
  }
  // Oda çok kalabalıksa yürüyüş yollarını boş bırakıp geniş alanda bekle.
  const sutun = Math.ceil(Math.sqrt(tasanlar.length));
  const tasmaSol = kanepeAlani ? kanepeAlani.sol - 2.2 : molaSag - 2.6;
  const tasmaEn = 2.2;
  const tasmaBoy = Math.max(2, molaGuneyZ - molaKoridorZ - 1);
  tasanlar.forEach((g,i) => {
    for (const bacak of g.bacaklar) bacak.visible = true;
    g.kisi.scale.setScalar(Math.min(1,tasmaEn/sutun));
    g.kisi.position.set(tasmaSol+(i%sutun+.5)*tasmaEn/sutun,0,molaKoridorZ+(Math.floor(i/sutun)+.5)*tasmaBoy/sutun);
    g.kisi.rotation.set(0,0,0);
  });
  for (const m of Object.values(MEKAN)) for (const k of m.koltuk) { const dolu = Object.values(isciler).some(o => o.disarida && o.seat === k); if (k.ikon) k.ikon.visible = dolu; if (k.zz) k.zz.visible = dolu; if (k.yorgan && !dolu) k.yorgan.position.y = .7; }
  for (const [ad, m] of Object.entries(MEKAN)) { const kim = Object.values(isciler).filter(o => o.disarida && o.disarida.mekan===ad);
    m.div.style.display = kim.length ? '' : 'none'; const not = document.createElement('div');
    not.style.cssText = 'font-size:11px;letter-spacing:0;font-weight:600;color:#fbbf24;white-space:nowrap;text-align:center';
    not.textContent = kim.length ? kim.length + ' kişi' + (kim[0].disarida.don ? ' · ' + kim[0].disarida.don + "'te döner" : '') : '';
    m.div.replaceChildren(not); m.div.title = kim.map(o=>o.disAd).join(', '); m.div.style.pointerEvents = 'auto'; }
  const calisanEl = document.getElementById('calisan'); if (calisanEl) calisanEl.textContent = `${n} çalışıyor · ${veri.workers.length} kişi`;
  const L = window.LIMIT || {};
  function limitCiz(id, ad, limit, donemler) {
    const el = document.getElementById(id);
    el.replaceChildren(ad + ' ');
    function yuzde(deger, zaman) {
      const b = document.createElement('b');
      b.textContent = Number.isFinite(deger) ? deger + '%' : '?';
      if (Number.isFinite(deger)) b.style.color = deger < 15 ? '#f87171' : deger < 35 ? '#fbbf24' : '#4ade80';
      el.append(b);
      if (zaman) {
        const span = document.createElement('span');
        span.style.opacity = '.6';
        span.textContent = ' (' + zaman + ')';
        el.append(span);
      }
    }
    for (const [anahtar, ayirac] of donemler) {
      if (ayirac) el.append(ayirac);
      yuzde(limit[anahtar], limit[anahtar + 'Y']);
    }
  }
  const standartDonemler = [['oturum'], ['hafta', ' · hf ']];
  limitCiz('codex', 'Codex', L.codex || {}, standartDonemler);
  limitCiz('claude', 'Claude', L.claude || {}, standartDonemler);
  limitCiz('argon', 'AGY', L.agy || {}, standartDonemler);
  limitCiz('copilot-kota', 'Copilot', L.copilot || {}, [['premium']]);
  window.SON_VERI = Date.now();
  document.getElementById('uyari').textContent = window.HAN_DEMO ? 'Demo modu (örnek veri)' : '';
  const bl = (window.BITEN || []).slice().sort((a,b) => new Date(b.zaman) - new Date(a.zaman)).slice(0, 7);
  const once = t => { const d = Math.max(0, (Date.now() - new Date(t))/60000); return d < 60 ? Math.floor(d) + ' dk önce' : d < 1440 ? Math.floor(d/60) + ' sa önce' : Math.floor(d/1440) + ' gün önce'; };
  const bitSay = document.getElementById('bitSay'), btl = document.getElementById('btl');
  if (bitSay) bitSay.textContent = bl.length;
  if (btl) btl.replaceChildren(...bl.map(b => {
    const kart = document.createElement('div');
    kart.className = 'bt';
    kart.textContent = '✓ ' + b.ne;
    const zaman = document.createElement('div');
    zaman.className = 'bk';
    zaman.textContent = b.kim + ' · ' + once(b.zaman);
    kart.append(zaman);
    return kart;
  }));
}

// Paneller açılıp kapanır, seçim hatırlanır
for (const id of ['isciPanel','biten']) { const pn = document.getElementById(id); if (!pn) continue;
  try { if (localStorage.getItem('ofis-panel-'+id) === 'kapali') pn.classList.add('kapali'); } catch {}
  pn.querySelector('.ph').addEventListener('click', () => { pn.classList.toggle('kapali'); try { localStorage.setItem('ofis-panel-'+id, pn.classList.contains('kapali') ? 'kapali' : 'acik'); } catch {} }); }
let sonOkuma = 0;
let okuyor = false;
let sonImza = '';
async function oku() {
  if (document.hidden || okuyor) return;
  okuyor = true;
  try {
    const [[ofis, limit, biten, sistem], [mola]] = await Promise.all([
      window.ofisVeriOku('durum.js', ['OFIS', 'LIMIT', 'BITEN', 'SISTEM']),
      window.ofisVeriOku('mola.js', ['MOLA']),
    ]);
    if (!Array.isArray(ofis?.workers)) throw new Error();
    const imza = JSON.stringify([ofis, limit, biten, mola]);
    if (imza === sonImza && Date.now() - sonOkuma < 5000) return;
    sonImza = imza;
    window.ofisOrtak.ofisRayGuncelle({ ofis, limit, biten, sistem });
    window.LIMIT = limit;
    window.BITEN = biten;
    window.MOLA = mola;
    uygula(ofis);
    kalabalikGuncelle();
    anindaYerlestir = false;
    sonOkuma = Date.now();
  } catch {
    document.getElementById('uyari').textContent = 'durum.js henüz açılamadı. Veriler geldiğinde ofis güncellenecek.';
  } finally { okuyor = false; }
}
if (matchMedia('(max-width:899px)').matches) {
  document.querySelectorAll('.panel').forEach(panel => panel.classList.add('kapali'));
}
oku(); setInterval(oku, 1000); // iş başlayınca/bitince hemen görünsün; veri değişmediyse 5 sn'de bir uygulanır
document.addEventListener('visibilitychange', oku);
setInterval(() => { const n = new Date(), sn = window.SON_VERI ? Math.round((Date.now()-window.SON_VERI)/1000) : null; document.getElementById('saat').textContent = n.toLocaleTimeString('tr-TR') + (sn==null ? '' : ` · veri ${sn} sn önce`); }, 1000);
setInterval(() => { if (sonOkuma && Date.now()-sonOkuma > 20000) document.getElementById('uyari').textContent = 'Veri 20 sn\'dir gelmiyor: topla-dongu.sh durmuş olabilir'; }, 5000);

const v = new THREE.Vector3();
function konum(div, p) {
  v.copy(p).project(kamera);
  div.style.left = ((v.x+1)/2*sahneAlani.clientWidth) + 'px'; div.style.top = ((1-v.y)/2*sahneAlani.clientHeight) + 'px';
}
function masaAnimasyonu(g, t) {
  const hareketli = !hareketiAzalt.matches;
  const faz = t + g.masa.grup.position.x * .37 + 10;
  const fareGecisi = hareketli ? Math.max(0, Math.min(1, (Math.cos(faz*1.15)-.55)*4)) : 0;
  const fare = fareGecisi * fareGecisi * (3 - 2 * fareGecisi);
  const solVurus = hareketli ? Math.sin(faz*29)*.024 : 0;
  const sagVurus = hareketli ? Math.sin(faz*33+1)*.024 : 0;
  g.kolL.position.set(-.26,1.31+solVurus,-.47);
  g.kolR.position.set(.26+.26*fare,1.31+sagVurus*(1-fare),-.47);
  g.kolR.rotation.y = -.48 * fare;
  g.bas.rotation.set(hareketli ? Math.sin(faz*1.7)*.035 : 0, hareketli ? Math.sin(faz*1.3)*.055 : 0, hareketli ? Math.sin(faz*1.5)*.045 : 0);
  g.sac.rotation.copy(g.bas.rotation);
  g.sac.position.set(-Math.sin(g.bas.rotation.z)*.28,2.08,Math.sin(g.bas.rotation.x)*.28);
}

// Yapılandırılan saat dilimine göre ışık: gündüz güneş, akşam sokak lambaları ve pencereler yanar, gece karanlık.
const GUN_DOGUMU = [8.45,8.2,7.6,6.9,6.25,5.9,6.0,6.4,6.9,7.4,7.9,8.35];
const GUN_BATIMI = [17.1,17.6,18.15,18.7,19.2,19.6,19.65,19.3,18.6,17.85,17.2,16.9];
const yerelSaat = () => {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone:SAAT_DILIMI, hour:'2-digit', minute:'2-digit', month:'numeric', hourCycle:'h23' });
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  const z = location.hash.match(/saat=([\d.]+)/);
  return { saat:z ? +z[1] : +p.hour + p.minute/60, ay:+p.month - 1 };
};
const yumusak = (a, b, x) => { const t = Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); };
const RENK = { gun:new THREE.Color(0xb9d3e4), alaca:new THREE.Color(0xe7a77f), gece:new THREE.Color(0x26314d), bulut:new THREE.Color(0x9aa3ab),
  gunes:new THREE.Color(0xffffff), alacaGunes:new THREE.Color(0xffb27a), ay:new THREE.Color(0x9fb3ff) };
let ISIK = { gun:1, gece:0 };
function isikGuncelle() {
  const { saat, ay } = yerelSaat(), dogus = GUN_DOGUMU[ay], batis = GUN_BATIMI[ay];
  const gun = yumusak(dogus - .4, dogus + .6, saat) * (1 - yumusak(batis - .6, batis + .4, saat));
  const alaca = Math.max(0, 1 - Math.min(Math.abs(saat - dogus), Math.abs(saat - batis)) / .9) * (1 - gun * .5);
  const gece = 1 - gun;
  // Gece yarısından sonra karşı binalardaki ışıklar söner; akşam saatlerinde yanar.
  const aksam = gece * (saat >= 12 ? 1 : yumusak(6.5, 5.5, saat) * .25 + (saat < 1 ? 1 - saat : 0));
  const bulut = (window.HAVA?.bulut ?? 0) / 100;
  const gok = RENK.gece.clone().lerp(RENK.gun, gun).lerp(RENK.alaca, alaca * .6).lerp(RENK.bulut, bulut * gun * .55);
  sahne.background.copy(gok); sahne.fog.color.copy(gok);
  for (const m of DIS_MALZEME) { m.userData.renk ??= m.color.clone(); m.color.copy(m.userData.renk).multiplyScalar(.5 + .5 * gun); }
  gokIsik.intensity = .85 - .27 * gun; gokIsik.color.setHex(0xffffff).lerp(new THREE.Color(0xc4cde6), gece * .6);
  gunes.intensity = (.3 + .42 * gun) * (1 - bulut * .55);
  gunes.color.copy(RENK.ay).lerp(RENK.gunes, gun).lerp(RENK.alacaGunes, alaca * .7);
  const yay = Math.max(0, Math.min(1, (saat - dogus) / (batis - dogus)));
  const aci = (gun > .02 ? yay : .5) * Math.PI;
  gunes.position.copy(gorunumMerkezi).add(new THREE.Vector3(Math.cos(aci) * -40, 18 + Math.sin(aci) * 30, 14));
  lambaBasMalzeme.emissiveIntensity = gece * 1.4; lambaHavuz.material.opacity = gece * .22;
  karsiPencere.emissiveIntensity = aksam * .7;
  binaCam.emissiveIntensity = 0; binaCam.color.setHex(0x88aebc).lerp(new THREE.Color(0x1c2733), gece * .85);
  ISIK = { gun, gece, saat, aksam };
}
isikGuncelle(); setInterval(isikGuncelle, 60e3);

// Statik sahne: hareket etmeyen düz kutular tek çizim çağrısına iner (yorganlar ve gece kararan dış malzemeler hariç)
const cevre = window.hanCevre?.({ THREE, sahne, CEPHE, GIRIS_X, SOKAK_Z, CADDE_Z, CADDE_EN, CEVRE_SOL, CEVRE_SAG, OTOPARK, binaZ, KARSI_BINA, karsiPencere, DIS_MALZEME, betonDoku, agaclar:[agacGovde, agacTac], yurtSag:MEKAN.yurt.x + MEKAN.yurt.w/2, sokakSol, sokakSag, yolOn, kaldirimOn, KAT_PLANI, KAPI_GENISLIGI, asfaltDoku, isikGuncelle, gece:() => ISIK.gece, saatDilimi:SAAT_DILIMI }); isikGuncelle(); // çevre: cevre.js
{ const haric = new Set(MEKAN.yurt.koltuk.map(k => k.yorgan)); const dis = new Set(DIS_MALZEME); birlestir(sahne, m => !haric.has(m) && !dis.has(m.material)); malzemeyeGoreBirlestir(sahne, m => !haric.has(m) && m !== kpssSayac && m !== grafik); }
const ogleSaati = () => { const s = yerelSaat().saat; return s >= 12 && s < 13.5; };
// Starbucks kalabalığı: sabah (8–10), öğle (12–14) ve akşamüstü (17–19) yabancı müşteriler gelir.
const MUSTERI = Array.from({ length:10 }, (_, i) => {
  const ilk = sahne.children.length, renk = [0x7c3aed,0x0891b2,0xbe123c,0x4d7c0f,0xa16207,0x334155][i%6], ten = [0xe8b48a,0xc68642,0xf1c27d,0x8d5524][i%4];
  kutu(.6,.75,.4,renk,0,1.1,0); kutu(.45,.45,.45,ten,0,1.75,0); kutu(.47,.12,.47,[0x1f2937,0x78350f,0xfde68a][i%3],0,2.02,0);
  const bacak = [kutu(.22,.75,.22,0x334155,-.15,.37,0), kutu(.22,.75,.22,0x334155,.15,.37,0)];
  const g = new THREE.Group(); g.add(...sahne.children.slice(ilk)); g.visible = false; sahne.add(g); return { g, bacak };
});
function kalabalikGuncelle() {
  const s = yerelSaat().saat, yogun = (s >= 8 && s < 10) || (s >= 12 && s < 14) || (s >= 17 && s < 19);
  const m = MEKAN.starbucks, bos = m.koltuk.filter(k => !Object.values(isciler).some(o => o.seat === k));
  const kuyrukSay = yogun ? 4 : 0, oturan = yogun ? Math.min(6, bos.length) : 0;
  MUSTERI.forEach(({ g, bacak }, i) => {
    if (i < kuyrukSay) { g.visible = true; g.position.set(m.x - .8 + (i%2)*.2, 0, m.z - m.d/2 + 2.1 + i*.85); g.rotation.set(0,0,0); bacak.forEach(b => b.visible = true); }
    else if (i - kuyrukSay < oturan) { const k = bos[(i - kuyrukSay) * 2 % bos.length]; g.visible = true; g.position.set(k.x, -.35, k.z); g.rotation.set(0, k.yuz, 0); bacak.forEach(b => b.visible = false); }
    else g.visible = false;
  });
}

// Yapılandırılan konumun canlı hava durumu (Open-Meteo, anahtarsız): yağmur/kar taneleri, bulut ışığı kısar.
const YAGIS_SAYI = 900, YAGIS_ALAN = { x0:CEPHE.sol-6, x1:CEPHE.sag+6, z0:CEPHE.arka-4, z1:CADDE_Z+4, y:14 };
const yagisGeo = new THREE.BufferGeometry(), yagisPoz = new Float32Array(YAGIS_SAYI*6);
for (let i=0;i<YAGIS_SAYI;i++) { const x = YAGIS_ALAN.x0 + Math.random()*(YAGIS_ALAN.x1-YAGIS_ALAN.x0), z = YAGIS_ALAN.z0 + Math.random()*(YAGIS_ALAN.z1-YAGIS_ALAN.z0), y = Math.random()*YAGIS_ALAN.y;
  yagisPoz.set([x,y,z,x-.05,y+.5,z], i*6); }
yagisGeo.setAttribute('position', new THREE.BufferAttribute(yagisPoz, 3));
const yagmur = new THREE.LineSegments(yagisGeo, new THREE.LineBasicMaterial({ color:0xa9c4e0, transparent:true, opacity:.45 }));
const kar = new THREE.Points(yagisGeo, new THREE.PointsMaterial({ color:0xffffff, size:3, sizeAttenuation:false, transparent:true, opacity:.85 }));
yagmur.visible = kar.visible = false; yagmur.frustumCulled = kar.frustumCulled = false; sahne.add(yagmur, kar);
const havaChip = document.createElement('span'); havaChip.className = 'chip'; havaChip.title = 'Hava durumu (Open-Meteo)';
document.getElementById('ust')?.prepend(havaChip); havaChip.style.display = 'none';
const HAVA_IKON = c => c >= 95 ? '⛈' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? '🌨' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? '🌧' : c >= 45 && c <= 48 ? '🌫' : c >= 2 ? '☁️' : (ISIK.gun > .5 ? '☀️' : '🌙');
async function havaOku() {
  if (document.hidden) return;
  const { sehir, enlem, boylam } = HAVA_KONUM || {};
  if (!Number.isFinite(Number(enlem)) || !Number.isFinite(Number(boylam))) { havaChip.style.display = 'none'; return; }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(enlem)}&longitude=${encodeURIComponent(boylam)}&current=weather_code,cloud_cover,temperature_2m&timezone=${encodeURIComponent(SAAT_DILIMI)}`;
    const y = await (await fetch(url)).json();
    const c = y.current.weather_code;
    window.HAVA = { kod:c, bulut:y.current.cloud_cover, sicaklik:y.current.temperature_2m,
      yagis: (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'kar' : (c >= 51 && c <= 67) || c >= 80 ? 'yagmur' : null };
    havaChip.title = `${sehir || 'Yerel'} hava durumu (Open-Meteo)`;
    havaChip.textContent = `${HAVA_IKON(c)} ${sehir || ''} ${Math.round(HAVA.sicaklik)}°C`.replace(/\s+/g, ' ').trim();
    havaChip.style.display = '';
    isikGuncelle();
  } catch { window.HAVA = null; havaChip.style.display = 'none'; }
  yagmur.visible = window.HAVA?.yagis === 'yagmur'; kar.visible = window.HAVA?.yagis === 'kar';
}
Promise.resolve(window.hanAyarOku?.()).then(a => {
  if (a?.saatDilimi) SAAT_DILIMI = a.saatDilimi;
  if (a?.havaDurumu && typeof a.havaDurumu === 'object') HAVA_KONUM = { ...HAVA_KONUM, ...a.havaDurumu };
  if (typeof a?.kpssTarihi === 'string') { KPSS_TARIHI = a.kpssTarihi; kpssSayacCiz(); }
  if (Array.isArray(a?.isciler)) {
    for (const i of a.isciler) {
      if (i?.id && i.oda) VARSAYILAN_ODA[i.id] = i.oda;
      if (i?.id && i.havuz) HAVUZ[i.id] = i.havuz;
    }
  }
  isikGuncelle();
  havaOku();
});
setInterval(havaOku, 15*60e3);
function yagisAdim(dt) {
  if (!(yagmur.visible || kar.visible) || hareketiAzalt.matches) return;
  const hiz = yagmur.visible ? 18 : 1.6, a = yagisGeo.attributes.position.array;
  for (let i=0;i<a.length;i+=6) { let y = a[i+1] - hiz*dt; if (kar.visible) { a[i] += Math.sin(y + i) * dt * .3; a[i+3] = a[i]; }
    if (y < -.3) y += YAGIS_ALAN.y; a[i+1] = y; a[i+4] = y + .5; }
  yagisGeo.attributes.position.needsUpdate = true;
}

const kareAraligi = 1000 / 30;
const dokuAraligi = 250;
let kareIstegi = null, oncekiKare = null, oncekiDoku = -Infinity;
function dongu(zaman) {
  kareIstegi = null;
  if (document.hidden) return;
  kareIstegi = requestAnimationFrame(dongu);
  if (oncekiKare !== null && zaman - oncekiKare < kareAraligi) return;
  const gecen = oncekiKare === null ? 0 : (zaman - oncekiKare) / 1000;
  oncekiKare = zaman;
  const t = (sahneZamani += gecen);
  const dt = Math.min(.05, gecen);
  const ekip = Object.values(isciler);
  buhar.forEach((puf,i) => {
    const asama = (i/buhar.length + t*.62)%1;
    puf.visible = !hareketiAzalt.matches;
    puf.position.set(KAHVE.x + Math.sin(asama*7+i)*.13,1.99+asama*.77,KAHVE.z-.12);
    puf.scale.setScalar(.65+asama*1.65);
    puf.material.opacity = (1-asama)*.42;
  });
  for (const g of ekip) {
    g.kolL.position.y = g.kolR.position.y = 1.15;
    g.bas.rotation.y = g.durum==='disarida' ? Math.sin(t*.8)*.15 : Math.sin(t*.5)*.35;
    if (g.hareket) { g.govde.scale.y = 1; masayaYuru(g, t, dt); }
    else if (g.durum==='disarida' && g.seat) {
      if (g.seat.yat) { g.govde.scale.y = 1 + Math.sin(t*1.6)*.05; g.bas.rotation.y = 0; if (g.seat.zz) { g.seat.zz.position.y = 2.2 + (g.seat.h||0) + (t*.4 % 1)*.8; g.seat.zz.material.opacity = 1 - (t*.4 % 1); } }
      else { const a = Math.max(0, Math.sin(t*2.2)); g.kolR.position.y = 1.15 + a*.45; g.kolR.position.z = -.4 + a*.25; g.bas.rotation.x = a*.15; if (g.seat.ikon) g.seat.ikon.position.y = 2.9 + Math.sin(t*2)*.08; } }
    else if (g.masa) { g.govde.scale.y = 1; masaAnimasyonu(g, t); }
    else { g.govde.scale.y = 1; g.bas.rotation.x = 0; g.kolR.position.z = -.4; }
    if (g.mola && !g.hareket) molaYuruyus(g, t, dt);
    if (g.basla) { const sn = Math.max(0, Math.floor(Date.now()/1000) - g.basla), sa = Math.floor(sn/3600), dk = Math.floor(sn%3600/60);
      const yazi = `${sa ? sa + ' sa ' : ''}${dk} dk${sa ? '' : ' ' + (sn%60) + ' sn'}`;
      const bekle = !(g.durum==='calisiyor'||g.durum==='test');
      let t = `${g.sureEtiket} · ${yazi}`;
      if (g.durum==='disarida') t = g.sureEtiket;
      else if (bekle && g.son?.bitti) { const ss = Math.max(0, Math.floor(Date.now()/1000) - g.son.bitti); t = `bekliyor · ${ss < 3600 ? Math.floor(ss/60) + ' dk' : Math.floor(ss/3600) + ' sa'} önce bitirdi`; }
      else if (bekle) t = 'bekliyor';
      if (g.sonSureYazisi !== t) {
        g.div.querySelector('.sure').textContent = t; g.kart.querySelector('.zm').textContent = t;
        g.sonSureYazisi = t;
      } }
    g.p.set(g.kisi.position.x, g.seat?.yat ? 1.4 + (g.seat.h||0) : g.kisi.position.y + 2.55 * g.kisi.scale.y, g.kisi.position.z);
    konum(g.div, g.p);
  }
  odaEtiket.forEach(o => konum(o.div, o.p));
  const acik = ekip.filter(g => g.div.style.display !== 'none').map(g => ({ d:g.div, r:g.div.getBoundingClientRect() })).sort((a,b) => b.r.bottom - a.r.bottom);
  for (let i = 1; i < acik.length; i++) for (let j = 0; j < i; j++) {
    const a = acik[j].r, b = acik[i].r;
    if (b.left < a.right && b.right > a.left && b.bottom > a.top && b.top < a.bottom) {
      const sag = (b.left + b.right) >= (a.left + a.right); const kay = sag ? (a.right - b.left + 8) : -(b.right - a.left + 8); acik[i].d.style.left = (parseFloat(acik[i].d.style.left) + kay) + 'px'; acik[i].r = acik[i].d.getBoundingClientRect();
    }
  }
  if (zaman - oncekiDoku >= dokuAraligi) {
    oncekiDoku = zaman;
    grafikCiz(t);
    for (const durum of Object.keys(masaEkranlari)) {
      if (ekip.some(g => g.masa && g.durum === durum)) masaEkraniCiz(durum, t);
    }
  }
  yagisAdim(dt);
  cevre?.adim?.(t, dt);
  { let degisti = false; LEDLER.forEach((l, i) => { const yanik = Math.sin(t*4 + l.ph) > .2; if (yanik !== l.yanik) { l.yanik = yanik; ledMesh.setColorAt(i, yanik ? LED_ACIK : LED_KAPALI); degisti = true; } }); if (degisti) ledMesh.instanceColor.needsUpdate = true; }
  kontrol.update(); cizer.render(sahne, kamera);
}
function gorunurlukDegisti() {
  if (kareIstegi !== null) cancelAnimationFrame(kareIstegi);
  oncekiKare = null;
  kareIstegi = document.hidden ? null : requestAnimationFrame(dongu);
}
document.addEventListener('visibilitychange', gorunurlukDegisti);
gorunurlukDegisti();
cizer.domElement.addEventListener('dblclick', () => { kontrol.reset(); sigdir(); });
// #oda=Ad ile tek odaya yakın bakış (görsel çekimi ve paylaşılan bağlantılar için)
const odaOdak = () => { const ad = decodeURIComponent((location.hash.match(/oda=([^&]+)/) || [])[1] || ''); if (!ad) return;
  const m = MEKAN[ad.toLowerCase()]; const o = KAT_PLANI.find(o => o.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')) || (m && { x:m.x, z:m.z, w:m.w, d:m.d });
  if (!o) return; const fark = new THREE.Vector3(o.x, 1, o.z).sub(kontrol.target); kontrol.target.add(fark); kamera.position.add(fark);
  kamera.zoom = Math.min(sahneAlani.clientWidth / (o.w + o.d) / 1.05, sahneAlani.clientHeight / (o.w + o.d) / .62) / olcek * 2; kamera.updateProjectionMatrix(); kontrol.update(); };
odaOdak(); addEventListener('hashchange', odaOdak);
cizer.domElement.style.cursor = 'grab';
let sonSahneEn = en, sonSahneBoy = boy;
const sahneBoyutu = new ResizeObserver(() => {
  const w = sahneAlani.clientWidth, h = sahneAlani.clientHeight;
  if (!w || !h) return;
  const pikselOrani = Math.min(devicePixelRatio, 1.5);
  if (w === sonSahneEn && h === sonSahneBoy && pikselOrani === cizer.getPixelRatio()) return;
  sonSahneEn = w;
  sonSahneBoy = h;
  Object.assign(kamera, { left:-w/olcek, right:w/olcek, top:h/olcek, bottom:-h/olcek });
  if (pikselOrani !== cizer.getPixelRatio()) cizer.setPixelRatio(pikselOrani);
  cizer.setSize(w, h);
  sigdir();
});
sahneBoyutu.observe(sahneAlani);

}
