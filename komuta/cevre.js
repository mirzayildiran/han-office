// Han ofis çevresi: ön meydan, ağaç türleri, kaldırım taşı, yaya geçidi, otobüs durağı, trafik levhaları,
// karşı binalarda pencere ışıkları ve çatı detayı, çitler. ofis-sahne.js tek çağrıyla kullanır: window.hanCevre(baglam).
// Çizim çağrısı az kalsın diye: düz renkli her şey tek birleşik mesh, dokulu yüzeyler doku başına tek mesh, ağaçlar tür başına tek InstancedMesh.
window.hanCevre = (c) => {
  const T = c.THREE, sahne = c.sahne;
  const { CEPHE, GIRIS_X, SOKAK_Z, CADDE_Z, CADDE_EN, CEVRE_SOL, CEVRE_SAG, OTOPARK, binaZ } = c;
  let tohum = 20261202; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const ara = (a, b) => a + rnd() * (b - a);

  // ---- geometri birleştirme ----
  const G = { kutu:new T.BoxGeometry(1,1,1).toNonIndexed(), sil:new T.CylinderGeometry(1,1,1,10).toNonIndexed(), koni:new T.ConeGeometry(1,1,7).toNonIndexed(), top:new T.IcosahedronGeometry(1,0) };
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), nm = new T.Matrix3(), col = new T.Color();
  const yeni = () => ({ p:[], n:[], c:[], u:[] });
  function ekle(P, geo, renk, x, y, z, sx, sy, sz, ry=0, rx=0, rz=0) {
    m4.compose(v.set(x,y,z), q.setFromEuler(e.set(rx,ry,rz,'YXZ')), s3.set(sx,sy,sz)); nm.getNormalMatrix(m4); col.set(renk);
    const A = geo.attributes.position, N = geo.attributes.normal;
    for (let i=0;i<A.count;i++) { v.fromBufferAttribute(A,i).applyMatrix4(m4); P.p.push(v.x,v.y,v.z); v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize(); P.n.push(v.x,v.y,v.z); P.c.push(col.r,col.g,col.b); }
  }
  function bitir(P, malz, golge=true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P.p,3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.n,3)); g.setAttribute('color', new T.Float32BufferAttribute(P.c,3));
    if (P.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(P.u,2));
    const m = new T.Mesh(g, malz); m.castShadow = golge; m.receiveShadow = true; m.matrixAutoUpdate = false; sahne.add(m); return m;
  }
  // Düz yatay dörtgen (dünya koordinatına göre dokulu), dik levha (atlas hücresi)
  function yatay(P, x0, z0, x1, z1, y, renk, olcek=2) { col.set(renk);
    const k = [[x0,z1],[x1,z1],[x1,z0],[x0,z1],[x1,z0],[x0,z0]];
    for (const [x,z] of k) { P.p.push(x,y,z); P.n.push(0,1,0); P.c.push(col.r,col.g,col.b); P.u.push(x/olcek, -z/olcek); } }
  function levha(P, x, y, z, w, h, ry, hucre, renk=0xffffff) { col.set(renk); const cs = Math.cos(ry), sn = Math.sin(ry); const [u0,v0,u1,v1] = hucre;
    for (const [a,b,uu,vv] of [[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,-1,u0,v0],[1,1,u1,v1],[-1,1,u0,v1]]) {
      const lx = a*w/2; P.p.push(x + lx*cs, y + b*h/2, z - lx*sn); P.n.push(sn,0,cs); P.c.push(col.r,col.g,col.b); P.u.push(uu,vv); } }
  const pikselDoku = (w, h, ciz, tekrar=true) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; ciz(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; if (tekrar) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

  // ---- dokular ----
  const KALDIRIM = pikselDoku(16, 16, (k) => { k.fillStyle = '#a39c90'; k.fillRect(0,0,16,16); const r = ['#c4bdb1','#b8b1a5','#cbc5ba','#b0a99d'];
    for (let y=0;y<4;y++) for (const x of [-8,0,8,16]) { k.fillStyle = r[((x+8)/8+y*3)%4]; k.fillRect(x+(y%2)*4+1, y*4+1, 7, 3); } k.fillStyle = 'rgba(255,255,255,.18)'; for (let i=0;i<6;i++) k.fillRect((i*5)%16, (i*7)%16, 1, 1); });
  const CIM = pikselDoku(16, 16, (k) => { k.fillStyle = '#6a8f48'; k.fillRect(0,0,16,16); const r = ['#5d8140','#78a052','#628a44','#82a95a']; for (let i=0;i<70;i++) { k.fillStyle = r[i%4]; k.fillRect((i*7+i*i)%16, (i*11)%16, 1, 1 + (i%3===0)); } });
  const CICEK = pikselDoku(16, 16, (k) => { k.fillStyle = '#5b3a24'; k.fillRect(0,0,16,16); k.fillStyle = '#3f7a35'; for (let i=0;i<40;i++) k.fillRect((i*5)%16, (i*9)%16, 2, 1);
    const r = ['#ef4444','#facc15','#f472b6','#ffffff','#a855f7','#fb923c']; for (let i=0;i<22;i++) { k.fillStyle = r[i%6]; k.fillRect((i*7+3)%15, (i*5+2)%15, 2, 2); } });
  const ATLAS = pikselDoku(128, 128, (k) => {
    const hucre = (cx, cy, f) => { k.save(); k.translate(cx*32, cy*32); f(); k.restore(); };
    hucre(0,0,() => { k.fillStyle = '#1d4ed8'; k.fillRect(0,0,32,32); k.fillStyle = '#fff'; k.beginPath(); k.moveTo(16,3); k.lineTo(29,27); k.lineTo(3,27); k.closePath(); k.fill(); k.fillStyle = '#111';
      k.fillRect(15,10,3,3); k.fillRect(14,13,4,6); k.fillRect(13,19,2,5); k.fillRect(17,19,2,5); k.fillRect(8,24,16,1); });
    hucre(1,0,() => { k.fillStyle = '#1d4ed8'; k.fillRect(0,0,32,32); k.fillStyle = '#fff'; k.fillRect(5,7,22,15); k.fillStyle = '#1d4ed8'; k.fillRect(7,9,5,5); k.fillRect(13,9,5,5); k.fillRect(19,9,6,5); k.fillStyle = '#fff'; k.fillRect(7,22,4,3); k.fillRect(21,22,4,3); k.font = '700 6px sans-serif'; k.fillText('DURAK', 4, 31); });
    hucre(2,0,() => { k.fillStyle = '#dc2626'; k.beginPath(); k.arc(16,16,15,0,7); k.fill(); k.fillStyle = '#fff'; k.beginPath(); k.arc(16,16,11,0,7); k.fill(); k.fillStyle = '#111'; k.font = '900 13px sans-serif'; k.textAlign = 'center'; k.fillText('30', 16, 21); });
    hucre(3,0,() => { k.fillStyle = '#1d4ed8'; k.fillRect(0,0,32,32); k.fillStyle = '#fff'; k.font = '900 24px sans-serif'; k.textAlign = 'center'; k.fillText('P', 16, 25); });
    hucre(0,1,() => { k.fillStyle = '#dc2626'; k.beginPath(); for (let i=0;i<8;i++) { const a = Math.PI/8 + i*Math.PI/4; k.lineTo(16+15*Math.cos(a), 16+15*Math.sin(a)); } k.fill(); k.fillStyle = '#fff'; k.font = '900 10px sans-serif'; k.textAlign = 'center'; k.fillText('DUR', 16, 20); });
    hucre(1,1,() => { k.fillStyle = '#fef3c7'; k.fillRect(0,0,32,32); k.fillStyle = '#ea580c'; k.fillRect(0,0,32,9); k.fillStyle = '#fff'; k.font = '800 7px sans-serif'; k.fillText('KAHVE', 3, 7); k.fillStyle = '#7c2d12'; k.fillRect(8,13,14,12); k.fillRect(22,16,4,5); k.fillStyle = '#f4efe6'; k.fillRect(10,15,10,3); });
    k.save(); k.translate(64,32); k.fillStyle = '#1f1d24'; k.fillRect(0,0,64,32); k.fillStyle = '#ff7a1a'; k.fillRect(0,0,64,3); k.font = '900 17px sans-serif'; k.textAlign = 'center'; k.fillText('HAN', 32, 20); k.fillStyle = '#e7e1d2'; k.font = '700 7px sans-serif'; k.fillText('OFİS · GİRİŞ', 32, 29); k.restore();
    k.save(); k.translate(0,64); k.fillStyle = '#e5e7eb'; k.fillRect(0,0,64,32); k.fillStyle = '#16a34a'; k.fillRect(0,0,64,10); k.fillStyle = '#fff'; k.font = '800 8px sans-serif'; k.textAlign = 'center'; k.fillText('ŞEHİR PARKI', 32, 8); k.fillStyle = '#374151'; k.font = '600 6px sans-serif'; k.fillText('bisiklet · yürüyüş · çocuk', 32, 22); k.restore();
    k.save(); k.translate(0,96); k.fillStyle = '#0f172a'; k.fillRect(0,0,128,32); k.fillStyle = '#ff7a1a'; k.fillRect(0,28,128,4); k.fillStyle = '#fff'; k.font = '900 18px sans-serif'; k.textAlign = 'center'; k.fillText('HAN PARK', 64, 19);
    k.fillStyle = '#fbbf24'; k.font = '800 7px sans-serif'; k.fillText('ALIŞVERİŞ MERKEZİ', 64, 26); k.restore();
  }, false);
  const HUCRE = (cx, cy, w=1) => [cx/4, 1-(cy+1)/4, (cx+w)/4, 1-cy/4];
  const H = { yaya:HUCRE(0,0), durak:HUCRE(1,0), hiz:HUCRE(2,0), park:HUCRE(3,0), dur:HUCRE(0,1), ilan:HUCRE(1,1), han:HUCRE(2,1,2), parkTabela:HUCRE(0,2,2), avm:HUCRE(0,3,4) };

  const R = yeni();            // düz renkli her şey
  const D = { yol:yeni(), cim:yeni(), cicek:yeni(), atlas:yeni() };
  const K = (renk, x, y0, z, w, h, d, ry=0) => ekle(R, G.kutu, renk, x, y0+h/2, z, w, h, d, ry);
  const S = (renk, x, y0, z, r, h) => ekle(R, G.sil, renk, x, y0+h/2, z, r, h, r);
  // mesafe sisi: ofis bloğundan uzaklaştıkça renk mavi-griye kayar (dışarısı geri planda kalır)
  const SIS = new T.Color(0x9eacbb), GRI = new T.Color();
  const ofisUzak = (x, z) => Math.hypot(Math.max(0, CEPHE.sol - x, x - CEPHE.sag), Math.max(0, CEPHE.arka - z, z - CEPHE.on));
  const sisOrani = (x, z) => { const d = ofisUzak(x, z); const k = Math.min(1, Math.max(0, (d - 18) / 120)); return k * k * (3 - 2 * k) * .7; };
  const sisle = (P) => { for (let i=0, j=0; i<P.p.length; i+=3, j+=3) { const f = sisOrani(P.p[i], P.p[i+2]); if (!f) continue; P.c[j] += (SIS.r - P.c[j]) * f; P.c[j+1] += (SIS.g - P.c[j+1]) * f; P.c[j+2] += (SIS.b - P.c[j+2]) * f; } };
  const soldur = (renk, f=.45) => { const l = renk.r*.3 + renk.g*.59 + renk.b*.11; return renk.lerp(GRI.setRGB(l, l, l), f).lerp(GRI.setRGB(.66, .66, .68), .2); };
  const yerel = (x, z, ry=0) => { const cs = Math.cos(ry), sn = Math.sin(ry); return (w,h,d,renk,lx,y0,lz,geo=G.kutu,rx=0) => ekle(R, geo, renk, x+lx*cs+lz*sn, y0+h/2, z-lx*sn+lz*cs, w, h, d, ry, rx); };

  // ---- eski tek tip ağaçlar ve kare "ağaçlar" kalkar ----
  for (const m of c.agaclar) { sahne.remove(m); m.geometry.dispose(); }
  for (const m of [...sahne.children]) { const p = m.geometry?.parameters, h = m.material?.color?.getHex?.();
    if (m.isMesh && p && ((p.width===1.5 && p.height===1.6 && p.depth===1.5 && h===0x15803d) || (p.width===.35 && p.height===1.4 && p.depth===.35 && h===0x5b3a1f))) { sahne.remove(m); m.geometry.dispose(); } }

  // ---- kaldırım taşı: beton dokulu dış düzlemler ve kaldırım kutuları ----
  for (const m of sahne.children) {
    if (!m.isMesh || !m.material?.map) continue;
    if (m.material.map.image === c.betonDoku.image && m.geometry.type === 'PlaneGeometry') { const t = KALDIRIM.clone(); t.needsUpdate = true; t.repeat.copy(m.material.map.repeat).multiplyScalar(2); m.material.map = t; m.material.color.set(0xffffff); m.material.userData.renk = null; }
  }
  for (const m of sahne.children) { const p = m.geometry?.parameters;
    if (m.isMesh && p && m.geometry.type === 'BoxGeometry' && !m.material.map && m.material.color?.getHex() === 0xb6b1a7) { const t = KALDIRIM.clone(); t.needsUpdate = true; t.repeat.set(p.width/2, p.depth/2); m.material.map = t; m.material.color.set(0xf2eee8); m.material.needsUpdate = true; } }

  // ---- ofis adası: bina çevresinde açık renk taş şerit ve koyu bordür ----
  { const S0 = 1.7, y = -.352; const ac = 0xfff6e8, x0 = CEPHE.sol - S0, x1 = CEPHE.sag + S0, z0 = CEPHE.arka - S0;
    yatay(D.yol, x0, z0, x1, CEPHE.arka, y, ac, 1.5); yatay(D.yol, x0, CEPHE.arka, CEPHE.sol, CEPHE.on + .6, y, ac, 1.5); yatay(D.yol, CEPHE.sag, CEPHE.arka, x1, CEPHE.on + .6, y, ac, 1.5);
    K(0x7d766c, (x0 + x1)/2, -.37, z0 - .06, x1 - x0 + .24, .1, .12); K(0x7d766c, x0 - .06, -.37, (z0 + CEPHE.on + .6)/2, .12, .1, CEPHE.on + .6 - z0); K(0x7d766c, x1 + .06, -.37, (z0 + CEPHE.on + .6)/2, .12, .1, CEPHE.on + .6 - z0); }

  // ---- ağaç türleri: yapraklı (katmanlı taç), çam (koni katları), servi/kavak (uzun taç) ----
  const turGeo = (kur) => { const P = yeni(); kur(P); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.p,3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.n,3)); g.setAttribute('color', new T.Float32BufferAttribute(P.c,3)); return g; };
  const GOVDE = 0x5b3b24, GOVDE2 = 0x6b4a2e;
  const TUR = {
    yaprakli: turGeo(P => { ekle(P, G.sil, GOVDE, 0, .9, 0, .17, 1.8, .17); ekle(P, G.sil, GOVDE2, .25, 1.75, .05, .06, .7, .06, 0, 0, -.7); ekle(P, G.sil, GOVDE2, -.22, 1.85, -.05, .06, .6, .06, 0, 0, .7);
      for (const [x,y,z,r,cr] of [[0,2.3,0,1.15,0x4c7a36],[.55,2.75,.25,.85,0x5b8d41],[-.5,2.7,-.3,.85,0x55873c],[.1,2.65,-.6,.75,0x4f8039],[-.15,3.35,.1,.8,0x68a04b],[.3,3.7,-.05,.5,0x76ad55]]) ekle(P, G.top, cr, x, y, z, r, r*.9, r); }),
    cam: turGeo(P => { ekle(P, G.sil, GOVDE, 0, .5, 0, .13, 1.0, .13);
      for (const [y,r,h,cr] of [[1.55,1.25,1.5,0x2c5a36],[2.4,1.0,1.35,0x336540],[3.15,.75,1.2,0x3a7048],[3.8,.45,.95,0x42794f]]) ekle(P, G.koni, cr, 0, y, 0, r, h, r); }),
    servi: turGeo(P => { ekle(P, G.sil, GOVDE, 0, .45, 0, .12, .9, .12); ekle(P, G.top, 0x4a7a35, 0, 2.3, 0, .8, 1.9, .8); ekle(P, G.top, 0x5a8a3c, .1, 3.3, .05, .6, 1.3, .6); ekle(P, G.top, 0x689a46, 0, 4.2, 0, .35, .7, .35); }),
  };
  const DIKIM = { yaprakli:[], cam:[], servi:[] };
  const dik = (tur, x, z, b=1, y=-.4) => DIKIM[tur].push({ x, z, y, b:b*ara(.85,1.15), hy:ara(.9,1.15), r:rnd()*6.28, t:ara(-.06,.06), l:ara(.88,1.08) });
  // Cadde kenarı: düzenli yaprakli sırası (karşı kaldırım), tutarlı aralık
  for (let x = CEVRE_SOL + 4; x < CEVRE_SAG - 2; x += 8) dik('yaprakli', x, CADDE_Z + CADDE_EN/2 + 1.6, 1.05);
  // Binanın arkası: çam perdesi
  for (let x = CEPHE.sol - 2; x <= CEPHE.sag + 2; x += 5.5) dik('cam', x, CEPHE.arka - 5.6, 1.0);
  // Batı kaldırımı ve otopark doğusu: servi sırası
  for (let z = CEPHE.arka + 1; z < CEPHE.on; z += 5) dik('servi', CEPHE.sol - 5, z, .95);
  for (let z = OTOPARK.z - OTOPARK.d/2 + 1.5; z < OTOPARK.z + OTOPARK.d/2; z += 5) dik('servi', OTOPARK.x + OTOPARK.w/2 + 2.6, z, .95);
  // Batı parkı: küme küme karışık türler
  const PARK_YOL_Z = binaZ + 3, OYUN = { x:-50, z:binaZ + 9 };
  for (const [cx, cz, n] of [[-45,-14,6],[-57,-8,7],[-46,13,6],[-59,15,7],[-52,-22,5],[-64,3,5],[-41,24,4]]) {
    for (let i=0;i<n;i++) { const a = i/n*6.28 + rnd(), rr = i ? ara(1.8,4.2) : 0; const x = cx + Math.cos(a)*rr, z = cz + Math.sin(a)*rr*.85;
      if (Math.abs(z - PARK_YOL_Z) < 2.2 || (Math.abs(x - OYUN.x) < 5 && Math.abs(z - OYUN.z) < 3.8)) continue; dik(['yaprakli','yaprakli','cam','servi'][Math.floor(rnd()*4)], x, z, ara(.8,1.3)); } }

  // ---- ön meydan (Yurt ile giriş arası, yola bakan alan) ----
  const MX0 = c.yurtSag + 1.2, MX1 = c.sokakSag - .3, MZ0 = c.yolOn + .3, MZ1 = c.kaldirimOn - .25, Y = -.075;
  const YOL_X = GIRIS_X, ORTA_Z = (MZ0 + MZ1) / 2;
  // yürüyüş yolları (açık renkli taş)
  yatay(D.yol, YOL_X - 1.3, MZ0 - .3, YOL_X + 1.3, MZ1 + .2, Y + .006, 0xfff3e0);
  yatay(D.yol, MX0, ORTA_Z - 1.1, YOL_X - 1.3, ORTA_Z + 1.1, Y + .006, 0xfff3e0);
  const ADALAR = [[MX0 + 1.0, MZ0 + .9, MX0 + 13.8, ORTA_Z - 1.6], [MX0 + 1.0, ORTA_Z + 1.6, MX0 + 13.8, MZ1 - .7], [MX0 + 16.2, MZ0 + 2.6, YOL_X - 2.4, MZ1 - 1.9]];
  for (const [x0,z0,x1,z1] of ADALAR) { yatay(D.cim, x0, z0, x1, z1, Y + .03, 0xffffff, 1.5);
    for (const [ax,az,bx,bz] of [[x0,z0,x1,z0],[x0,z1,x1,z1]]) K(0xd6d3cc, (ax+bx)/2, Y, az, bx-ax+.16, .1, .16);
    for (const [ax,az,bz] of [[x0,z0,z1],[x1,z0,z1]]) K(0xd6d3cc, ax, Y, (az+bz)/2, .16, .1, bz-az); }
  // çiçek tarhları
  const tarh = (x0, z0, x1, z1) => { yatay(D.cicek, x0, z0, x1, z1, Y + .05, 0xffffff, 1);
    K(0x8b5e3c, (x0+x1)/2, Y, z0, x1-x0+.12, .14, .12); K(0x8b5e3c, (x0+x1)/2, Y, z1, x1-x0+.12, .14, .12); K(0x8b5e3c, x0, Y, (z0+z1)/2, .12, .14, z1-z0); K(0x8b5e3c, x1, Y, (z0+z1)/2, .12, .14, z1-z0); };
  { const [x0,z0,x1,z1] = ADALAR[0]; tarh(x0+.8, z1-1.6, x0+5.2, z1-.6); tarh(x1-5.2, z0+.6, x1-.8, z0+1.6); dik('yaprakli', x0+2.2, z0+1.6, 1.1, Y); dik('yaprakli', x1-2.0, z1-1.3, .95, Y); dik('cam', (x0+x1)/2+.5, (z0+z1)/2, .9, Y); }
  { const [x0,z0,x1,z1] = ADALAR[1]; tarh(x0+.8, z0+.6, x0+5.6, z0+1.6); tarh(x1-4.6, z1-1.6, x1-.8, z1-.6); dik('yaprakli', x1-2.0, z0+1.8, 1.15, Y); dik('servi', x0+1.5, z1-1.2, .9, Y); dik('servi', x0+3.3, z1-1.2, .9, Y); dik('yaprakli', (x0+x1)/2, (z0+z1)/2+.6, .85, Y); }
  { const [x0,z0,x1,z1] = ADALAR[2]; tarh(x0+1, (z0+z1)/2-1.2, x1-1, (z0+z1)/2+1.2); dik('cam', x0+1.4, z0+1.3, 1.0, Y); dik('cam', x1-1.4, z0+1.3, .9, Y); dik('yaprakli', x0+1.6, z1-1.4, 1.0, Y); dik('yaprakli', x1-1.6, z1-1.4, 1.1, Y); }
  // çalılar adaların kenarında
  for (const [x0,z0,x1,z1] of ADALAR) for (let x = x0 + .6; x < x1 - .4; x += 1.4) { if (rnd() < .45) continue; const r = ara(.35,.55); ekle(R, G.top, [0x3f7a35,0x4c8a3e,0x5a9447][Math.floor(rnd()*3)], x, Y + r*.55, rnd() < .5 ? z0 + .45 : z1 - .45, r, r*.7, r); }
  // havuzlu çeşme (iki ada arasında)
  { const fx = MX0 + 7.4, fz = ORTA_Z; S(0xcfc9bd, fx, Y, fz, 1.25, .45); S(0x6fb7d6, fx, Y + .45, fz, 1.08, .02); S(0xb8b1a5, fx, Y, fz, .2, 1.05); S(0xcfc9bd, fx, Y + 1.0, fz, .5, .14); S(0x8fd0ea, fx, Y + 1.14, fz, .42, .02); S(0xbfe7f5, fx, Y + 1.16, fz, .08, .35); }
  // banklar, çöp kutuları, park lambaları
  const bank = (x, z, ry, y0=Y) => { const L = yerel(x, z, ry); L(1.8,.07,.45,0x9f7254,0,y0+.42,0); for (let i=0;i<3;i++) L(1.8,.08,.04,0x9f7254,0,y0+.6+i*.13,-.2); for (const dx of [-.75,.75]) { L(.07,.42,.42,0x2f3438,dx,y0,0); L(.07,.45,.06,0x2f3438,dx,y0+.42,-.2); } };
  const cop = (x, z) => { S(0x1f5132, x, Y, z, .22, .7); S(0x14532d, x, Y + .7, z, .24, .06); };
  const parkLamba = (x, z) => { S(0x2f3438, x, Y, z, .06, 2.6); S(0x2f3438, x, Y, z, .16, .2); ekle(R, G.top, 0xfff4d6, x, Y + 2.75, z, .22, .22, .22); S(0x2f3438, x, Y + 2.9, z, .12, .05); };
  bank(MX0 + 3.0, ORTA_Z - 1.45, 0); bank(MX0 + 11.6, ORTA_Z - 1.45, 0); bank(MX0 + 3.0, ORTA_Z + 1.45, Math.PI); bank(MX0 + 11.6, ORTA_Z + 1.45, Math.PI);
  bank(YOL_X - 2.0, MZ0 + 3.0, Math.PI/2); bank(YOL_X - 2.0, MZ1 - 3.4, Math.PI/2);
  cop(MX0 + 5.2, ORTA_Z - 1.45); cop(MX0 + 9.6, ORTA_Z + 1.45); cop(YOL_X - 1.9, MZ0 + 4.6); cop(YOL_X + 1.6, MZ1 - .6);
  for (const [x,z] of [[MX0 + .6, ORTA_Z - 1.3],[MX0 + 14.6, ORTA_Z + 1.3],[YOL_X + 1.6, MZ0 + 1.0],[YOL_X - 1.6, ORTA_Z + 1.3],[YOL_X + 1.6, MZ1 - 2.6]]) parkLamba(x, z);
  // bayrak direkleri ve giriş tabelası (sokak tarafında)
  { const bx = YOL_X - 7.6, bz = MZ0 + 1.0; K(0xb8b1a5, bx + 1.2, Y, bz, 3.4, .2, 1.0);
    [[0xff7a1a,0xffffff],[0x1d4ed8,0xffffff],[0x16a34a,0xfacc15]].forEach(([a,b], i) => { const x = bx + i*1.2; S(0xd1d5db, x, Y + .2, bz, .05, 4.6); ekle(R, G.top, 0xe5e7eb, x, Y + 4.85, bz, .08, .08, .08);
      K(a, x + .62, Y + 3.85, bz, 1.2, .72, .03); K(b, x + .62, Y + 4.13, bz + .005, 1.2, .14, .03); }); }
  { const tx = YOL_X - 3.2, tz = MZ0 + 1.0; K(0x8a8378, tx, Y, tz, 2.8, .35, .7); K(0x26232b, tx, Y + .35, tz, 2.5, 1.25, .45); levha(D.atlas, tx, Y + .35 + .62, tz + .23, 2.3, 1.15, 0, H.han); K(0xff7a1a, tx, Y + 1.6, tz, 2.5, .06, .47); }
  // bisiklet parkı (girişin doğusu)
  { const px = YOL_X + 2.4, pz = MZ0 + 1.3; K(0x9ca3af, px + 1.6, Y, pz, 3.6, .03, .05);
    for (let i=0;i<4;i++) { const x = px + i*.9; K(0x9ca3af, x, Y, pz, .05, .75, .05); K(0x9ca3af, x, Y + .75, pz, .05, .05, .6); }
    [0xdc2626, 0x2563eb, 0x16a34a].forEach((r, i) => { const x = px + .45 + i*.9, L = yerel(x, pz + .05, Math.PI/2);
      for (const dx of [-.42, .42]) { L(.34,.03,.34,0x111111,dx,.325,0,G.sil,Math.PI/2); L(.24,.035,.24,0xd1d5db,dx,.3225,0,G.sil,Math.PI/2); }
      L(.86,.05,.05,r,0,.5,0); L(.05,.4,.05,r,-.15,.32,0); L(.05,.4,.05,r,.3,.32,0); L(.22,.05,.1,0x111111,-.18,.72,0); L(.05,.05,.4,0x111111,.34,.76,0); }); }
  // servis cebi: minibüs + otomobil, yer çizgileri, P levhası
  { const sx = c.sokakSag - 1.45, z0 = ORTA_Z - 2.2; for (let i=0;i<3;i++) K(0xf1efe6, sx, Y + .003, z0 - .2 + i*3.6, 2.4, .02, .1);
    const L = yerel(sx, z0 + 1.6, 0); L(1.7,1.0,3.3,0xf8fafc,0,.25,0); L(1.68,1.0,2.6,0xf8fafc,0,1.15,-.25); L(1.72,.45,2.5,0x1e293b,0,1.45,-.25); L(1.72,.1,3.32,0xff7a1a,0,.85,0);
    for (const [dx,dz] of [[-.8,-1.1],[.8,-1.1],[-.8,1.1],[.8,1.1]]) L(.22,.5,.5,0x111111,dx,0,dz);
    const A = yerel(sx, z0 + 5.3, 0); A(1.55,.62,3.4,0x0f766e,0,.22,0); A(1.4,.5,1.9,0x0f766e,0,.82,.1); A(1.42,.38,1.85,0x1e293b,0,.86,.1);
    S(0x6b7280, sx + 1.1, Y, z0 - .6, .04, 2.2); levha(D.atlas, sx + 1.1, Y + 2.0, z0 - .55, .5, .5, 0, H.park); }
  // otobüs durağı (cadde tarafı)
  { const dx = MX0 + 21, dz = MZ1 - .55, L = yerel(dx, dz, 0); L(3.6,.08,1.3,0x374151,0,2.3,-.1); for (const x of [-1.7,1.7]) L(.08,2.3,.08,0x374151,x,0,-.6);
    L(3.4,1.6,.05,0xbfe3f2,0,.55,-.62); L(3.4,.08,.08,0x374151,0,.5,-.6); L(.05,1.6,1.1,0xbfe3f2,-1.72,.55,-.1);
    L(2.4,.07,.4,0x9f7254,0,.48,-.35); for (const x of [-1.0,1.0]) L(.06,.48,.3,0x2f3438,x,0,-.35);
    levha(D.atlas, dx + 1.66, Y + 1.3, dz - .1, 1.0, 1.1, Math.PI/2, H.ilan);
    S(0x6b7280, dx + 2.4, Y, dz + .15, .045, 2.6); levha(D.atlas, dx + 2.4, Y + 2.35, dz + .2, .6, .6, 0, H.durak); }
  // çit: meydanın batı kenarında çalı çit (yürüyüş yoluna açıklık)
  for (const [z0, z1] of [[MZ0 + .2, ORTA_Z - 1.2], [ORTA_Z + 1.2, MZ1]]) { K(0x3f7a35, MX0 - .3, Y, (z0+z1)/2, .6, .85, z1-z0); K(0x4c8a3e, MX0 - .3, Y + .85, (z0+z1)/2, .5, .12, z1-z0-.1); }

  // ---- yaya geçitleri ve trafik levhaları ----
  const zebra = (x, za, zb, y, en=3) => { for (let z = za + .3; z < zb - .2; z += .9) K(0xf4f4f0, x, y, z + .22, en, .015, .45); };
  zebra(GIRIS_X, CADDE_Z - CADDE_EN/2, CADDE_Z + CADDE_EN/2, -.37);
  zebra(MX0 + 7.4, CADDE_Z - CADDE_EN/2, CADDE_Z + CADDE_EN/2, -.37);
  zebra(-12, CADDE_Z - CADDE_EN/2, CADDE_Z + CADDE_EN/2, -.37);
  zebra(GIRIS_X, SOKAK_Z - 1, SOKAK_Z + 1, -.13, 2.4);
  const tabelaDirek = (x, z, h, ry=0, y=Y) => { S(0x6b7280, x, y, z, .045, 2.4); levha(D.atlas, x + Math.sin(ry)*.05, y + 2.2, z + Math.cos(ry)*.05, .6, .6, ry, h); };
  tabelaDirek(GIRIS_X - 1.9, MZ1 - .1, H.yaya); tabelaDirek(MX0 + 5.7, MZ1 - .1, H.yaya); tabelaDirek(GIRIS_X - 1.6, MZ0 - .05, H.yaya);
  tabelaDirek(CEVRE_SOL + 20, CADDE_Z + CADDE_EN/2 + .5, H.hiz, 0, -.37); tabelaDirek(CEVRE_SAG - 24, CADDE_Z + CADDE_EN/2 + .5, H.hiz, 0, -.37);
  tabelaDirek(c.sokakSol + .4, c.yolOn + .4, H.dur, Math.PI/2);
  tabelaDirek(OTOPARK.x - OTOPARK.w/2 + .4, OTOPARK.z + OTOPARK.d/2 - .3, H.park, Math.PI/2, -.37);

  // ---- otopark çiti ve binanın arkasında tuğla duvar ----
  const cit = (x0, z0, x1, z1, y=-.37) => { const u = Math.hypot(x1-x0, z1-z0), ry = Math.atan2(x1-x0, z1-z0), n = Math.max(1, Math.round(u/2));
    for (let i=0;i<=n;i++) K(0x374151, x0 + (x1-x0)*i/n, y, z0 + (z1-z0)*i/n, .08, 1.2, .08);
    for (const h of [.35, .8, 1.15]) ekle(R, G.kutu, 0x4b5563, (x0+x1)/2, y + h, (z0+z1)/2, .04, .05, u, ry); };
  { const ox0 = OTOPARK.x - OTOPARK.w/2, ox1 = OTOPARK.x + OTOPARK.w/2, oz0 = OTOPARK.z - OTOPARK.d/2, oz1 = OTOPARK.z + OTOPARK.d/2;
    cit(ox1 + .3, oz0, ox1 + .3, oz1); cit(ox0, oz0 - .3, ox1 + .3, oz0 - .3); cit(ox0 + 5, oz1 + .3, ox1 + .3, oz1 + .3); }
  { const wz = CEPHE.arka - 3.0, x0 = CEPHE.sol - 3, x1 = CEPHE.sag + 3; K(0x9a4a32, (x0+x1)/2, -.37, wz, x1-x0, .7, .3); K(0xc9c2b6, (x0+x1)/2, .33, wz, x1-x0, .08, .38);
    for (let x = x0; x <= x1 + .01; x += 6) { K(0x87402b, x, -.37, wz, .45, .95, .45); K(0xc9c2b6, x, .58, wz, .52, .08, .52); } }
  // batı parkı: çakıl yol, banklar, lambalar, park tabelası
  yatay(D.yol, CEVRE_SOL + 2, PARK_YOL_Z - 1, CEPHE.sol - 3.3, PARK_YOL_Z + 1, -.385, 0xe9dcc0);
  for (const x of [-38, -48, -58, -68]) { S(0x2f3438, x, -.4, PARK_YOL_Z - 1.4, .06, 2.6); ekle(R, G.top, 0xfff4d6, x, 2.35, PARK_YOL_Z - 1.4, .22, .22, .22); }
  for (const x of [-46, -60]) { const L = yerel(x, PARK_YOL_Z - 1.6, 0); L(1.8,.07,.45,0x9f7254,0,.02,0); for (let i=0;i<3;i++) L(1.8,.08,.04,0x9f7254,0,.2+i*.13,-.2); for (const dx of [-.75,.75]) L(.07,.42,.42,0x2f3438,dx,-.4,0); }
  { const x = CEPHE.sol - 4.6; for (const dz of [-1.4, 1.4]) S(0x5b3a24, x, -.4, PARK_YOL_Z + dz, .07, 1.7); levha(D.atlas, x + .05, 1.0, PARK_YOL_Z, 2.6, 1.3, Math.PI/2, H.parkTabela); }

  // çocuk parkı: kum havuzu, salıncak, kaydırak, tahterevalli
  { const cx = OYUN.x, cz = OYUN.z; yatay(D.yol, cx - 3.2, cz - 2.4, cx + 3.2, cz + 2.4, -.385, 0xf5deb3); for (const [ax,az,w,d] of [[cx,cz-2.45,6.5,.15],[cx,cz+2.45,6.5,.15],[cx-3.25,cz,.15,5],[cx+3.25,cz,.15,5]]) K(0x8b5e3c, ax, -.4, az, w, .18, d);
    const L = yerel(cx - 1.4, cz - .6, 0); for (const dx of [-1.1, 1.1]) { L(.08,2.0,.08,0xdc2626,dx,-.4,-.5,G.kutu,.25); L(.08,2.0,.08,0xdc2626,dx,-.4,.5,G.kutu,-.25); } L(2.4,.08,.08,0xdc2626,0,1.5,0);
    for (const dx of [-.5, .5]) { L(.02,1.1,.02,0x9ca3af,dx-.18,.4,0); L(.02,1.1,.02,0x9ca3af,dx+.18,.4,0); L(.45,.06,.2,0x2563eb,dx,.38,0); }
    const Kd = yerel(cx + 1.7, cz + .4, 0); Kd(.8,.08,.8,0xfacc15,0,1.1,-.9); for (const [dx,dz] of [[-.35,-1.25],[.35,-1.25],[-.35,-.55],[.35,-.55]]) Kd(.07,1.15,.07,0x16a34a,dx,-.4,dz); Kd(.7,.06,1.9,0xfacc15,0,.4,.35,G.kutu,.6); for (let i=0;i<4;i++) Kd(.55,.04,.08,0x16a34a,0,-.25+i*.32,-1.3);
    const Tt = yerel(cx - 1.2, cz + 1.6, 0); Tt(.2,.35,.2,0x6b7280,0,-.4,0); Tt(2.6,.07,.25,0xf97316,0,-.05,0,G.kutu,0); 
    for (const dx of [-3.8, 3.8]) bank(cx + dx, cz + 1.8, dx < 0 ? Math.PI/2 : -Math.PI/2, -.4); }
  // ---- karşı binalar: çatı detayları, giriş saçakları, pencerelerin bir kısmı karanlık (gece hepsi yanmasın) ----
  for (const b of c.KARSI_BINA) { const p = b.geometry.parameters, x = b.position.x, z = b.position.z, ust = b.position.y + p.height/2 + .18;
    const kuzey = z > binaZ; const on = kuzey ? z - p.depth/2 : z + p.depth/2, yon = kuzey ? -1 : 1;
    K(0x8b8378, x, ust - .18 - .5, on + yon*.04, p.width + .1, .12, .1); // kat silmesi
    K(0x9ca3af, x - p.width/2 + 1.4, ust, z - p.depth/4, 1.0, .6, .8); K(0x9ca3af, x - p.width/2 + 2.7, ust, z - p.depth/4, 1.0, .6, .8);
    K(0x6b7280, x - p.width/2 + 1.4, ust + .6, z - p.depth/4, .7, .05, .5);
    K(ton(b.material.color.getHex(), .8), x + p.width/2 - 1.6, ust, z + p.depth/5, 1.6, 1.2, 1.6); K(0x5f5650, x + p.width/2 - 1.6, ust + 1.2, z + p.depth/5, 1.8, .1, 1.8);
    for (const [dx,dz] of [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]]) K(0x374151, x + 1 + dx*.8, ust, z + dz*.8, .06, .5, .06); S(0xe7e5e4, x + 1, ust + .5, z, .55, .9);
    S(0x374151, x - 1.5, ust, z + p.depth/4, .04, 1.8); K(0x374151, x - 1.5, ust + 1.5, z + p.depth/4, .9, .04, .04);
    const tente = [0xdc2626, 0x16a34a, 0x2563eb, 0xf59e0b][Math.abs(Math.round(x)) % 4];
    for (let tx = x - p.width/2 + 2; tx < x + p.width/2 - 1.5; tx += 4) ekle(R, G.kutu, tente, tx, 1.25, on + yon*.45, 2.6, .08, .9, 0, -yon*.35);
    K(0x3f2a1d, x, -.37, on + yon*.03, 1.1, 1.7, .06);
    // güneş paneli dizisi (güneye eğik, alüminyum çerçeve, hücre çizgileri) ya da uydu çanağı
    if (Math.abs(Math.round(x)) % 2 === 0) for (let px = x + .6; px < x + p.width/2 - 1.2; px += 1.5) for (const pz of [z - p.depth/2 + 1.0, z - p.depth/2 + 2.2]) {
      K(0x9ca3af, px, ust, pz + .25, .06, .35, .06); K(0x9ca3af, px, ust, pz - .3, .06, .12, .06);
      ekle(R, G.kutu, 0xcbd5e1, px, ust + .32, pz, 1.4, .05, 1.0, 0, -.42); ekle(R, G.kutu, 0x1e3a8a, px, ust + .345, pz, 1.3, .03, .9, 0, -.42);
      for (const dx of [-.33, 0, .33]) ekle(R, G.kutu, 0x5b7bc4, px + dx, ust + .36, pz, .02, .02, .9, 0, -.42); }
    else { const L = yerel(x + p.width/2 - 1.0, z - p.depth/2 + 1.0, .6); L(.06,.5,.06,0x6b7280,0,ust,0); L(.8,.08,.8,0xe5e7eb,0,ust + .55,0,G.sil,-.8); L(.04,.35,.04,0x6b7280,0,ust + .6,.18,G.kutu,-.8); } }
  for (const b of c.KARSI_BINA) { soldur(b.material.color, .35); if (b.material.userData.renk) soldur(b.material.userData.renk, .35); }
  const karanlik = new T.MeshStandardMaterial({ color:0x55697a, roughness:.35 });
  // kameraya bakan yüzlere de pencere (güney yüzü cadde karşısındakilerde, doğu yüzü hepsinde)
  { const pg = new T.BoxGeometry(.9,.8,.05), pgy = new T.BoxGeometry(.05,.8,.9);
    for (const b of c.KARSI_BINA) { const p = b.geometry.parameters, x = b.position.x, z = b.position.z, alt = b.position.y - p.height/2, kat = Math.max(1, Math.floor((p.height - .6) / 1.6));
      for (let k=0;k<kat;k++) { const y = alt + .98 + k*1.6;
        if (z > binaZ) for (let px = x - p.width/2 + 1.2; px < x + p.width/2 - .6; px += 2) { const m = new T.Mesh(pg, (Math.round(px*3+k*7)%3) ? c.karsiPencere : karanlik); m.position.set(px, y, z + p.depth/2 + .02); sahne.add(m); }
        for (let pz = z - p.depth/2 + 1.1; pz < z + p.depth/2 - .6; pz += 2) { const m = new T.Mesh(pgy, (Math.round(pz*3+k*5)%3) ? c.karsiPencere : karanlik); m.position.set(x + p.width/2 + .02, y, pz); sahne.add(m); } } } }
  for (const m of sahne.children) if (m.material === c.karsiPencere) { const h = Math.abs(Math.round(m.position.x*7 + m.position.y*13 + m.position.z*3)) % 10; if (h < 7) m.material = karanlik; }
  function ton(renk, f) { return new T.Color(renk).multiplyScalar(f).getHex(); }

  // ---- şehir dokusu: kameranın her köşesine uzanan sokak ızgarası, bloklar, AVM, parklar (tek dokulu mesh + yol mesh'i) ----
  const SEHIR = { x0:-300, x1:330, z0:-260, z1:280 };
  const CEPHE_KUZEY = CEPHE.arka - 14.5, ZN1 = CEPHE.arka - 20, Z2 = CADDE_Z + 24, XW1 = CEVRE_SOL - 7, XE1 = CEVRE_SAG + 26;
  const YOL_EN = 6, KAL = 1.6;
  const ADIM = 38;
  const xs = [XW1, XE1]; for (let x = XW1 - ADIM; x > SEHIR.x0; x -= ADIM) xs.unshift(x); for (let x = XE1 + ADIM; x < SEHIR.x1; x += ADIM) xs.push(x);
  const zs = [ZN1, Z2]; for (let z = ZN1 - ADIM*.9; z > SEHIR.z0; z -= ADIM*.9) zs.unshift(z); for (let z = Z2 + ADIM*.9; z < SEHIR.z1; z += ADIM*.9) zs.push(z);
  const Y_S = -.39, Y_YOL = -.375;
  const YOLLAR = yeni();
  const yolMalz = new T.MeshLambertMaterial({ map:c.asfaltDoku, vertexColors:true });
  // ana caddeyi iki yana uzat, kaldırımlarıyla
  for (const [a, b] of [[SEHIR.x0, CEVRE_SOL], [CEVRE_SAG, SEHIR.x1]]) { yatay(YOLLAR, a, CADDE_Z - CADDE_EN/2, b, CADDE_Z + CADDE_EN/2, Y_YOL - .005, 0xffffff, 6);
    for (const s of [-1, 1]) yatay(D.yol, a, CADDE_Z + s*CADDE_EN/2 + (s < 0 ? -KAL : 0), b, CADDE_Z + s*CADDE_EN/2 + (s < 0 ? 0 : KAL), Y_YOL, 0xd9d4cc, 2);
    for (let x = a + 2.5; x < b - 1; x += 5) K(0xf1efe6, x, Y_YOL, CADDE_Z, 2.2, .02, .16); }
  const yolCiz = (x0, z0, x1, z1) => { yatay(YOLLAR, x0, z0, x1, z1, Y_YOL, 0xffffff, 6);
    const dik = (z1 - z0) > (x1 - x0); if (dik) { const xm = (x0+x1)/2; for (let z = z0 + 2; z < z1 - 1; z += 5) K(0xe7e5df, xm, Y_YOL, z, .14, .02, 2.0); }
    else { const zm = (z0+z1)/2; for (let x = x0 + 2; x < x1 - 1; x += 5) K(0xe7e5df, x, Y_YOL, zm, 2.0, .02, .14); } };
  for (const z of zs) yolCiz(SEHIR.x0, z - YOL_EN/2, SEHIR.x1, z + YOL_EN/2);
  for (const x of xs) yolCiz(x - YOL_EN/2, SEHIR.z0, x + YOL_EN/2, SEHIR.z1);
  // cephe dokusu: 4x4 pencere bölmesi; gece için ayrı ışık haritası (rastgele yanan pencereler)
  const CEPHE_DOKU = pikselDoku(128, 128, (k) => { k.fillStyle = '#ffffff'; k.fillRect(0,0,128,128);
    for (let by=0;by<4;by++) for (let bx=0;bx<4;bx++) { const x = bx*32, y = by*32; k.fillStyle = '#e4e0d8'; k.fillRect(x, y + 29, 32, 3);
      k.fillStyle = '#3d4b5a'; k.fillRect(x+7, y+8, 18, 17); k.fillStyle = '#6f8597'; k.fillRect(x+7, y+8, 18, 5); k.fillStyle = '#d9d4cb'; k.fillRect(x+15, y+8, 2, 17); k.fillRect(x+6, y+25, 20, 2); } });
  const CEPHE_GECE = pikselDoku(128, 128, (k) => { k.fillStyle = '#000'; k.fillRect(0,0,128,128); let s = 7;
    for (let by=0;by<4;by++) for (let bx=0;bx<4;bx++) { s = (s * 48271) % 2147483647; if (s % 10 < 2) { k.fillStyle = ['#ffd58a','#ffe7b0','#cfe3ff'][s % 3]; k.fillRect(bx*32+7, by*32+8, 18, 17); } } });
  const BLOK = yeni();
  const ROOF_U = [.004, .004];
  function blok(x, z, w, d, h, renk, cati) { soldur(col.set(renk)); const r = col.r, g = col.g, b = col.b, y0 = Y_S, y1 = Y_S + h;
    const yuz = (ax, az, bx, bz, nx, nz) => { const u = Math.hypot(bx-ax, bz-az) / 12, v = h / 6.4;
      for (const [px, pz, py, uu, vv] of [[ax,az,y0,0,0],[bx,bz,y0,u,0],[bx,bz,y1,u,v],[ax,az,y0,0,0],[bx,bz,y1,u,v],[ax,az,y1,0,v]]) { BLOK.p.push(px,py,pz); BLOK.n.push(nx,0,nz); BLOK.c.push(r,g,b); BLOK.u.push(uu,vv); } };
    const xa = x - w/2, xb = x + w/2, za = z - d/2, zb = z + d/2;
    yuz(xa, zb, xb, zb, 0, 1); yuz(xb, zb, xb, za, 1, 0); yuz(xb, za, xa, za, 0, -1); yuz(xa, za, xa, zb, -1, 0);
    soldur(col.set(cati ?? 0x5f5650), .3); for (const [px, pz] of [[xa,zb],[xb,zb],[xb,za],[xa,zb],[xb,za],[xa,za]]) { BLOK.p.push(px,y1,pz); BLOK.n.push(0,1,0); BLOK.c.push(col.r,col.g,col.b); BLOK.u.push(...ROOF_U); } }
  const BINA_RENK = [0xe7dccb,0xd6c7b0,0xc9b8a0,0xb7a690,0xe0d4c0,0xcfc2ae,0xd9b99b,0xc4a484,0xbfc6cc,0xe8e2d6,0xc98f6b,0xa3b1a0];
  const merkez = { x:(CEPHE.sol + CEPHE.sag) / 2, z:binaZ };
  const otoparkCiz = (x0, z0, x1, z1) => { yatay(YOLLAR, x0, z0, x1, z1, Y_YOL + .002, 0xc8c8c8, 6);
    const siralar = []; for (let zz = z0 + 2.4; zz < z1 - 2; zz += 6.4) siralar.push(zz); if (z1 - 2.4 - siralar.at(-1) > 3) siralar.push(z1 - 2.4);
    for (let x = x0 + 1.5; x < x1 - 3; x += 2.8) for (const zz of siralar) { K(0xf1efe6, x, Y_YOL + .004, zz, .1, .02, 4.2); if (rnd() < .6) { const rr = ARABA_SEHIR[Math.floor(rnd()*ARABA_SEHIR.length)]; K(rr, x + 1.4, Y_YOL, zz, 1.5, .62, 3.3); K(0x1e293b, x + 1.4, Y_YOL + .62, zz + (zz < (z0+z1)/2 ? .2 : -.2), 1.35, .45, 1.8); } } };
  const ARABA_SEHIR = [0xb91c1c,0xe5e7eb,0x1f2937,0x2563eb,0x9ca3af,0xf59e0b,0x0f766e,0xf8fafc];
  function hucreDoldur(x0, z0, x1, z1) {
    const w = x1 - x0, d = z1 - z0; if (w < 6 || d < 6) return;
    // kaldırım halkası
    yatay(D.yol, x0, z0, x1, z0 + KAL, Y_YOL, 0xd9d4cc, 2); yatay(D.yol, x0, z1 - KAL, x1, z1, Y_YOL, 0xd9d4cc, 2);
    yatay(D.yol, x0, z0 + KAL, x0 + KAL, z1 - KAL, Y_YOL, 0xd9d4cc, 2); yatay(D.yol, x1 - KAL, z0 + KAL, x1, z1 - KAL, Y_YOL, 0xd9d4cc, 2);
    const uzak = Math.hypot((x0+x1)/2 - merkez.x, (z0+z1)/2 - merkez.z);
    for (let x = x0 + 3; x < x1 - 2 && uzak < 170; x += 9) { dik(rnd() < .8 ? 'yaprakli' : 'servi', x, z0 + .8, .85, Y_YOL); dik(rnd() < .8 ? 'yaprakli' : 'servi', x + 4, z1 - .8, .85, Y_YOL); }
    const ix0 = x0 + KAL + .6, ix1 = x1 - KAL - .6, iz0 = z0 + KAL + .6, iz1 = z1 - KAL - .6;
    const tur = rnd();
    if (tur < .13) { // mahalle parkı
      yatay(D.cim, ix0, iz0, ix1, iz1, Y_YOL - .004, 0xffffff, 1.5);
      const n = Math.floor((ix1 - ix0) * (iz1 - iz0) / 55); for (let i=0;i<n;i++) dik(['yaprakli','yaprakli','cam','servi'][Math.floor(rnd()*4)], ara(ix0 + 1, ix1 - 1), ara(iz0 + 1, iz1 - 1), ara(.8, 1.25), Y_YOL);
      yatay(D.yol, (ix0+ix1)/2 - .8, iz0, (ix0+ix1)/2 + .8, iz1, Y_YOL + .004, 0xe9dcc0, 2); return; }
    if (tur < .19 && w * d < 1300) { otoparkCiz(ix0, iz0, ix1, iz1); return; }
    // binalar: uzun kenar boyunca parseller, derinse iki sıra (arka bahçe)
    const sira = (d > 22) ? 2 : 1, derin = (iz1 - iz0) / sira;
    for (let s=0; s<sira; s++) { let x = ix0; const za = iz0 + s*derin, zb = za + derin;
      while (x < ix1 - 4) { const gen = Math.min(ix1 - x, ara(7, 14)); const bd = Math.min(derin - .8, ara(7, 12)); const bz = s === 0 ? za + bd/2 : zb - bd/2;
        const yuksek = uzak < 75 ? ara(2.6, 4.6) : uzak < 115 ? ara(3.4, 7.5) : ara(5.5, 17); blok(x + gen/2, bz, gen - .8, bd, yuksek, BINA_RENK[Math.floor(rnd()*BINA_RENK.length)], [0x5f5650,0x6b625b,0x4b4744,0x7a3e2e][Math.floor(rnd()*4)]);
        if (uzak < 140 && rnd() < .5) K(0x9ca3af, x + gen*.3, Y_S + yuksek, bz, 1.0, .6, .8);
        x += gen + ara(.4, 2.2); } } }
  // merkez sütun dışındaki tüm hücreler (ana cadde batı/doğu kollarını iki hücreye böler)
  for (let i=0; i<xs.length-1; i++) for (let j=0; j<zs.length-1; j++) {
    const ax = xs[i] + YOL_EN/2, bx = xs[i+1] - YOL_EN/2, az = zs[j] + YOL_EN/2, bz = zs[j+1] - YOL_EN/2;
    if (xs[i] === XW1 && zs[j] === ZN1) continue; // merkez: mevcut ofis çevresi
    if (zs[j] === ZN1) { hucreDoldur(ax, az, bx, CADDE_Z - CADDE_EN/2 - KAL); hucreDoldur(ax, CADDE_Z + CADDE_EN/2 + KAL, bx, bz); }
    else hucreDoldur(ax, az, bx, bz); }
  // batı parkı sıklaştırma: gölet, çakıl yollar, dağınık ağaç ve çalı (düz çimen kalmasın)
  { const GX = XW1 + 15, GZ = ZN1 + 14, px0 = XW1 + YOL_EN/2 + 1, px1 = CEPHE.sol - 6, pz0 = ZN1 + YOL_EN/2 + 1, pz1 = CADDE_Z - CADDE_EN/2 - 3;
    S(0xb8b1a5, GX, -.4, GZ, 6.2, .14); ekle(R, G.sil, 0x4f8fb0, GX, -.25, GZ, 5.6, .02, 4.2); ekle(R, G.sil, 0x6fb0cf, GX + .6, -.235, GZ - .4, 3.2, .01, 2.2);
    for (let i=0;i<9;i++) { const a = i/9*6.28; ekle(R, G.top, 0x8b8378, GX + Math.cos(a)*6.0, -.3, GZ + Math.sin(a)*4.5, .5, .3, .4); }
    yatay(D.yol, GX - 9, GZ + 5.6, CEPHE.sol - 7, GZ + 7.0, -.385, 0xe9dcc0); yatay(D.yol, GX + 8, GZ - 6, GX + 9.4, PARK_YOL_Z - 1, -.385, 0xe9dcc0);
    yatay(D.yol, XW1 + YOL_EN/2, PARK_YOL_Z - 1, CEVRE_SOL + 2, PARK_YOL_Z + 1, -.385, 0xe9dcc0);
    for (const [x, z] of [[GX - 4, GZ + 6.3], [GX + 4, GZ + 6.3]]) bank(x, z + .9, Math.PI, -.4);
    const bos = (x, z) => Math.hypot((x - GX)/7.5, (z - GZ)/6) < 1 || Math.abs(z - PARK_YOL_Z) < 2.2 || Math.abs(z - GZ - 6.3) < 1.6 || (Math.abs(x - OYUN.x) < 5 && Math.abs(z - OYUN.z) < 3.8) || (Math.abs(x - GX - 8.7) < 1.5 && z > GZ - 6 && z < PARK_YOL_Z) || x > CEPHE.sol - 8;
    for (let i=0;i<90;i++) { const x = ara(px0, px1), z = ara(pz0, pz1); if (bos(x, z)) continue; dik(['yaprakli','yaprakli','yaprakli','cam','servi'][Math.floor(rnd()*5)], x, z, ara(.75, 1.25)); }
    for (let i=0;i<70;i++) { const x = ara(px0, px1), z = ara(pz0, pz1); if (bos(x, z)) continue; const r = ara(.35, .7); ekle(R, G.top, [0x3f7a35,0x4c8a3e,0x5a9447,0x6b8f3a][Math.floor(rnd()*4)], x, -.4 + r*.5, z, r, r*.7, r); }
    for (let i=0;i<10;i++) { const x = ara(px0, px1 - 3), z = ara(pz0, pz1 - 2); if (bos(x, z)) continue; yatay(D.cicek, x, z, x + ara(1.5, 3), z + ara(1, 1.8), -.385, 0xffffff, 1); } }
  // merkez boşlukları: karşı sıranın doğu ucu, park üstü ağaç kuşağı
  hucreDoldur(CEVRE_SAG - 1, CADDE_Z + CADDE_EN/2 + KAL, XE1 - YOL_EN/2, Z2 - YOL_EN/2);
  for (let x = XW1 + 3; x < CEPHE.sol - 6; x += 5) { dik(rnd() < .5 ? 'cam' : 'yaprakli', x + ara(-1,1), ZN1 + YOL_EN/2 + 2.5 + ara(0,3), ara(.9,1.2)); }
  for (let z = ZN1 + YOL_EN/2 + 6; z < CADDE_Z - CADDE_EN/2 - 3; z += 7) dik('servi', XW1 + YOL_EN/2 + 1.2, z, .95);
  // AVM: otoparkın doğusunda, önünde açık otopark ve tabelalı giriş saçağı
  { const ax0 = OTOPARK.x + OTOPARK.w/2 + 6, ax1 = XE1 - YOL_EN/2 - 2.5, az0 = ZN1 + YOL_EN/2 + 2.5, az1 = az0 + 30, mx = (ax0 + ax1) / 2;
    yatay(D.yol, ax0 - 1.5, az0 - 1.5, ax1 + 1.5, az1 + 2.5, Y_YOL - .002, 0xe5e1da, 2);
    blok(mx, (az0 + az1) / 2, ax1 - ax0, az1 - az0, 7.5, 0xd9d4cc, 0x55504a);
    K(0x1e3a5f, mx, Y_S + 1.0, az1 + .06, ax1 - ax0 - 2, 2.4, .12); K(0x334f73, mx, Y_S + 4.0, az1 + .06, ax1 - ax0 - 2, 2.2, .12);
    K(0x6b6560, mx, Y_S + 7.5, (az0 + az1) / 2, ax1 - ax0 + .3, .25, az1 - az0 + .3); K(0xff7a1a, mx, Y_S + 7.5, az1 + .1, ax1 - ax0 + .4, .55, .3);
    K(0x9ca3af, mx, Y_S + 3.2, az1 + 1.6, 10, .2, 3.2); for (const dx of [-4.6, 4.6]) K(0x6b7280, mx + dx, Y_S, az1 + 3.0, .2, 3.2, .2);
    levha(D.atlas, mx, Y_S + 6.0, az1 + .14, 9, 2.25, 0, H.avm);
    for (const [dx, dz] of [[-10, 0], [8, 0], [-4, 12], [6, 18]]) { K(0x9ca3af, ax0 + 4 + dx*.0 + Math.abs(dx), Y_S + 7.5, az0 + 6 + dz*.3, 2.2, 1.0, 1.8); }
    otoparkCiz(ax0, az1 + 5.5, ax1, CADDE_Z - CADDE_EN/2 - KAL - 1);
  }
  // çizim çağrısı: karşı binalar ve dış zemin düzlemleri ayrı ayrı çiziliyordu; şehir mesh'lerine katılır
  for (const b of c.KARSI_BINA) { const p = b.geometry.parameters, x = b.position.x, z = b.position.z, y0 = b.position.y - p.height/2, h = p.height, w = p.width, d = p.depth;
    col.copy(b.material.userData.renk || b.material.color); const r = col.r, g = col.g, bb = col.b, y1 = y0 + h, xa = x - w/2, xb = x + w/2, za = z - d/2, zb = z + d/2;
    const yuz = (ax, az, bx, bz, nx, nz) => { for (const [px, pz, py] of [[ax,az,y0],[bx,bz,y0],[bx,bz,y1],[ax,az,y0],[bx,bz,y1],[ax,az,y1]]) { BLOK.p.push(px,py,pz); BLOK.n.push(nx,0,nz); BLOK.c.push(r,g,bb); BLOK.u.push(...ROOF_U); } };
    yuz(xa, zb, xb, zb, 0, 1); yuz(xb, zb, xb, za, 1, 0); yuz(xb, za, xa, za, 0, -1); yuz(xa, za, xa, zb, -1, 0);
    for (const [px, pz] of [[xa,zb],[xb,zb],[xb,za],[xa,zb],[xb,za],[xa,za]]) { BLOK.p.push(px,y1,pz); BLOK.n.push(0,1,0); BLOK.c.push(r*.8,g*.8,bb*.8); BLOK.u.push(...ROOF_U); }
    sahne.remove(b); }
  for (const m of [...sahne.children]) { if (!m.isMesh || m.geometry.type !== 'PlaneGeometry' || !m.material.map || m.position.y > -.3) continue;
    const p = m.geometry.parameters; if (p.width >= 400) continue; const x0 = m.position.x - p.width/2, x1 = m.position.x + p.width/2, z0 = m.position.z - p.height/2, z1 = m.position.z + p.height/2;
    if (m.material.map.image === c.asfaltDoku?.image) yatay(YOLLAR, x0, z0, x1, z1, m.position.y, 0xffffff, 6); else yatay(D.yol, x0, z0, x1, z1, m.position.y, 0xf2eee8, 2);
    sahne.remove(m); }
  sisle(YOLLAR); sisle(BLOK);
  const yolMesh = bitir(YOLLAR, yolMalz, false);
  const blokMalz = new T.MeshLambertMaterial({ map:CEPHE_DOKU, emissiveMap:CEPHE_GECE, emissive:0xffffff, emissiveIntensity:0, vertexColors:true });
  bitir(BLOK, blokMalz, false);
  // ---- mevsim: yapılandırılan saat dilimine göre yapraklı ağaç ve çim tonu (#mevsim=kis|ilkbahar|yaz|sonbahar ile denenir) ----
  const dilim = c.saatDilimi || window.HAN_AYAR?.saatDilimi || 'Europe/Istanbul';
  const MEVSIM = (location.hash.match(/mevsim=(kis|ilkbahar|yaz|sonbahar)/) || [])[1] ||
    ['kis','kis','ilkbahar','ilkbahar','ilkbahar','yaz','yaz','yaz','sonbahar','sonbahar','sonbahar','kis'][+new Intl.DateTimeFormat('en-GB', { timeZone:dilim, month:'numeric' }).format(new Date()) - 1];
  const SONBAHAR = [[1.55,.95,.35],[1.6,.7,.3],[1.35,1.15,.35],[1.5,.55,.3],[1.1,1.0,.45]];
  function mevsimRengi(tur, a, i) { col.setRGB(a.l + a.t, a.l + .04, a.l - a.t);
    if (tur !== 'yaprakli') return MEVSIM === 'kis' ? col.multiplyScalar(.85) : col;
    if (MEVSIM === 'sonbahar') { const [r,g,b] = SONBAHAR[i % SONBAHAR.length]; return col.setRGB(r * a.l, g * a.l, b * a.l); }
    if (MEVSIM === 'kis') return col.setRGB(1.05 * a.l, .78 * a.l, .62 * a.l);
    if (MEVSIM === 'ilkbahar') return i % 4 === 0 ? col.setRGB(1.7 * a.l, 1.05 * a.l, 1.25 * a.l) : col.setRGB(.95 * a.l, 1.15 * a.l, .8 * a.l);
    return col; }
  // ---- ağaç örnekleri ----
  const agacMalz = new T.MeshLambertMaterial({ vertexColors:true });
  const ag = [];
  for (const [tur, liste] of Object.entries(DIKIM)) { if (!liste.length) continue;
    const im = new T.InstancedMesh(TUR[tur], agacMalz, liste.length); const mt = new T.Matrix4(), qq = new T.Quaternion(), yy = new T.Vector3(0,1,0);
    liste.forEach((a, i) => { mt.compose(v.set(a.x, a.y, a.z), qq.setFromAxisAngle(yy, a.r), s3.set(a.b, a.b*a.hy, a.b)); im.setMatrixAt(i, mt); const mr = mevsimRengi(tur, a, i); im.setColorAt(i, mr.lerp(SIS, sisOrani(a.x, a.z))); });
    im.castShadow = true; im.receiveShadow = true; sahne.add(im); ag.push(im); }

  // ---- ofis içi: kablo kanalı ve prizler, split klima, yangın ihbar butonu, ışık anahtarı, kapı isim levhaları ----
  if (c.KAT_PLANI) { const KG = c.KAPI_GENISLIGI;
    const kanal = (a, b, dik, eksen, y=.34) => { if (b - a < .3) return; const orta = (a+b)/2, u = b - a;
      dik ? K(0xf1f0ec, eksen + .185, y, orta, .05, .1, u) : K(0xf1f0ec, orta, y, eksen + .185, u, .1, .05);
      for (let s = a + .9; s < b - .4; s += 2.4) { dik ? K(0xfafafa, eksen + .2, y - .02, s, .04, .14, .17) : K(0xfafafa, s, y - .02, eksen + .2, .17, .14, .04);
        for (const d of [-.035, .035]) dik ? K(0x3a3a3a, eksen + .222, y + .035, s + d, .01, .03, .02) : K(0x3a3a3a, s + d, y + .035, eksen + .222, .02, .03, .01); } };
    const LEVHA = []; 
    for (const o of c.KAT_PLANI) { const x0 = o.x - o.w/2, x1 = o.x + o.w/2, z0 = o.z - o.d/2, z1 = o.z + o.d/2, k = o.kapi, kuzeyKapi = k && Math.abs(k.z - z0) < .01 && k.yon === -1;
      if (kuzeyKapi) { kanal(x0 + .2, k.x - KG/2 - .1, false, z0); kanal(k.x + KG/2 + .1, x1 - .2, false, z0); } else kanal(x0 + .2, x1 - .2, false, z0);
      kanal(z0 + .3, z1 - .3, true, x0);
      if (o.ad !== 'Sunucu') { const kx = x0 + 1.5; K(0xf4f4f2, kx, 2.0, z0 + .24, 1.15, .32, .24); K(0xd4d4d0, kx, 2.02, z0 + .365, 1.0, .03, .01); K(0x9ca3af, kx + .45, 2.24, z0 + .3, .06, .03, .03); }
      // yangın ihbar butonu ve ışık anahtarı batı duvarında
      K(0xdc2626, x0 + .19, 1.32, z1 - 1.0, .05, .2, .2); K(0xffffff, x0 + .215, 1.38, z1 - 1.0, .01, .08, .08);
      K(0xfafafa, x0 + .19, 1.12, z1 - .55, .04, .14, .09); K(0xd4d4d0, x0 + .212, 1.16, z1 - .55, .01, .05, .03);
      if (k && !kuzeyKapi && o.ad.length) LEVHA.push({ ad:o.ad, renk:o.tabela, x:k.x + KG/2 + .07, y:1.55, z:k.z + .09 });
    }
    if (LEVHA.length) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64 * LEVHA.length; const k2 = cv.getContext('2d');
      LEVHA.forEach((l, i) => { k2.fillStyle = '#e7e5e4'; k2.fillRect(0, i*64, 256, 64); k2.fillStyle = l.renk || '#ff7a1a'; k2.fillRect(0, i*64, 14, 64); k2.fillStyle = '#1f1d24'; let fs = 30;
        do { k2.font = `800 ${fs}px -apple-system, Helvetica, sans-serif`; fs -= 2; } while (k2.measureText(l.ad).width > 222 && fs > 12); k2.textBaseline = 'middle'; k2.fillText(l.ad, 24, i*64 + 33); });
      const tx = new T.CanvasTexture(cv); tx.anisotropy = 4; const LP = yeni();
      LEVHA.forEach((l, i) => { K(0x6b7280, l.x - .2, l.y - .16, l.z - .02, .5, .32, .03); levha(LP, l.x - .2, l.y, l.z + .002, .46, .115, 0, [0, 1 - (i+1)/LEVHA.length, 1, 1 - i/LEVHA.length]); });
      const lm = new T.MeshLambertMaterial({ map:tx, vertexColors:true }); bitir(LP, lm, false); }
  }

  // ---- ofisi öne çıkar: sıcak dolgu ışığı (menzili ofisle sınırlı) ve duvar üst kenarında hafif hâle ----
  const sicak = new T.PointLight(0xffc690, .5, 105, 1); sicak.position.set((CEPHE.sol + CEPHE.sag) / 2, 26, (CEPHE.arka + CEPHE.on) / 2 + 3); sahne.add(sicak);
  const HALE = yeni();
  if (c.KAT_PLANI) for (const o of c.KAT_PLANI) { const x0 = o.x - o.w/2, x1 = o.x + o.w/2, z0 = o.z - o.d/2, z1 = o.z + o.d/2;
    ekle(HALE, G.kutu, 0xffe3b3, (x0 + x1)/2, 2.53, z0, o.w + .3, .07, .42); ekle(HALE, G.kutu, 0xffe3b3, x0, 2.53, (z0 + z1)/2, .42, .07, o.d + .3); }
  ekle(HALE, G.kutu, 0xffe3b3, (CEPHE.sol + CEPHE.sag)/2, 2.23, CEPHE.arka, CEPHE.sag - CEPHE.sol + .3, .06, .4); ekle(HALE, G.kutu, 0xffe3b3, CEPHE.sol, 2.23, (CEPHE.arka + CEPHE.on)/2, .4, .06, CEPHE.on - CEPHE.arka + .3);
  const haleMalz = new T.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:.22, blending:T.AdditiveBlending, depthWrite:false });
  const haleMesh = bitir(HALE, haleMalz, false); haleMesh.receiveShadow = false;

  // ---- hareketli hayat: caddede akan araçlar, kaldırımda yayalar, gökte kuş sürüsü (tür başına tek InstancedMesh) ----
  const azalt = matchMedia('(prefers-reduced-motion: reduce)');
  const ARAC = turGeo(P => { ekle(P, G.kutu, 0xffffff, 0, .55, 0, 3.4, .6, 1.5); ekle(P, G.kutu, 0xffffff, -.2, 1.1, 0, 1.9, .5, 1.36); ekle(P, G.kutu, 0x1e293b, -.2, 1.1, 0, 1.94, .36, 1.4);
    ekle(P, G.kutu, 0x1e293b, .72, 1.05, 0, .1, .4, 1.3, 0, 0, .5);
    for (const dx of [-1.1, 1.1]) for (const dz of [-.66, .66]) ekle(P, G.sil, 0x161616, dx, .27, dz, .27, .2, .27, 0, Math.PI/2);
    for (const dz of [-.5, .5]) { ekle(P, G.kutu, 0xfff7d6, 1.71, .65, dz, .04, .14, .3); ekle(P, G.kutu, 0xb91c1c, -1.71, .65, dz, .04, .14, .3); } });
  const ARAC_RENK = [0xb91c1c,0xe5e7eb,0x1f2937,0x2563eb,0x9ca3af,0xf59e0b,0x0f766e,0xf8fafc,0x7c2d12,0x334155];
  const araclar = []; const SERIT = [[CADDE_Z + 1.75, 1], [CADDE_Z - 1.75, -1]];
  SERIT.forEach(([z, yon], s) => { for (let i=0;i<5;i++) araclar.push({ x:CEVRE_SOL + (i + s*.5) / 5 * (CEVRE_SAG - CEVRE_SOL) + ara(-4,4), z, yon, hiz:ara(2.6,4.2), r:ARAC_RENK[(i*3 + s*5) % ARAC_RENK.length] }); });
  const aracIM = new T.InstancedMesh(ARAC, new T.MeshLambertMaterial({ vertexColors:true }), araclar.length);
  araclar.forEach((a, i) => aracIM.setColorAt(i, col.set(a.r)));
  aracIM.castShadow = true; aracIM.receiveShadow = true; aracIM.frustumCulled = false; sahne.add(aracIM);
  // gece: farlar, stop lambaları ve yolda far huzmesi (eklemeli karışım, gündüz gizli)
  const FAR = turGeo(P => { for (const dz of [-.5, .5]) { ekle(P, G.kutu, 0xfff1c0, 1.74, .65, dz, .04, .16, .32); ekle(P, G.kutu, 0xcc2222, -1.74, .65, dz, .04, .16, .32); }
    const h = 0x5a4a26; col.set(h); for (const [x,z] of [[1.8,-.45],[5.2,-1.3],[5.2,1.3],[1.8,-.45],[5.2,1.3],[1.8,.45]]) { P.p.push(x,.03,z); P.n.push(0,1,0); P.c.push(col.r,col.g,col.b); } });
  const farIM = new T.InstancedMesh(FAR, new T.MeshBasicMaterial({ vertexColors:true, blending:T.AdditiveBlending, transparent:true, depthWrite:false }), araclar.length);
  farIM.frustumCulled = false; farIM.visible = false; sahne.add(farIM);
  // yaya: gövde (gömlek rengi örnek başına) + baş/bacak (sabit renk)
  const YAYA_GOVDE = turGeo(P => { ekle(P, G.kutu, 0xffffff, 0, 1.12, 0, .26, .55, .42); for (const dz of [-.26, .26]) ekle(P, G.kutu, 0xffffff, 0, 1.08, dz, .12, .5, .1); });
  const YAYA_TEN = turGeo(P => { ekle(P, G.kutu, 0xe0b48c, 0, 1.58, 0, .28, .3, .28); ekle(P, G.kutu, 0x2b1d14, -.02, 1.75, 0, .3, .08, .3); for (const dz of [-.1, .1]) ekle(P, G.kutu, 0x2b2f3a, 0, .43, dz, .16, .86, .14); });
  const GOMLEK = [0xdc2626,0x2563eb,0xf8fafc,0x16a34a,0xf59e0b,0x7c3aed,0x0f766e,0xfb7185,0x475569,0xeab308];
  const KAL_YAKIN = c.kaldirimOn + .4, KAL_UZAK = CADDE_Z + CADDE_EN/2 + .75, KAL_UZAK2 = CADDE_Z + CADDE_EN/2 + 2.5;
  const yayalar = []; [[KAL_YAKIN, 1], [KAL_YAKIN + .3, -1], [KAL_UZAK, -1], [KAL_UZAK2, 1]].forEach(([z, yon], s) => { for (let i=0;i<3;i++) yayalar.push({ x:CEVRE_SOL + ara(0, CEVRE_SAG - CEVRE_SOL), z:z + ara(-.08,.08), yon, hiz:ara(.9,1.4), f:rnd()*6, b:ara(.92,1.08), r:GOMLEK[(i*4 + s*3) % GOMLEK.length] }); });
  const yayaMalz = new T.MeshLambertMaterial({ vertexColors:true });
  const yayaG = new T.InstancedMesh(YAYA_GOVDE, yayaMalz, yayalar.length), yayaT = new T.InstancedMesh(YAYA_TEN, yayaMalz.clone(), yayalar.length);
  yayalar.forEach((y, i) => yayaG.setColorAt(i, col.set(y.r)));
  for (const m of [yayaG, yayaT]) { m.frustumCulled = false; m.receiveShadow = true; sahne.add(m); }
  // kuşlar: V kanat, sürü batı parkı ve bina üstünde geniş daire çizer
  const KUS = turGeo(P => { ekle(P, G.kutu, 0x2a2a30, 0, 0, 0, .3, .08, .1); ekle(P, G.kutu, 0x2a2a30, 0, .1, .3, .14, .03, .55, 0, .45); ekle(P, G.kutu, 0x2a2a30, 0, .1, -.3, .14, .03, .55, 0, -.45); });
  const kuslar = Array.from({ length:11 }, (_, i) => ({ f:i * .19 + rnd()*.05, y:ara(9,12.5), r:ara(-1.4,1.4), k:ara(7,9) }));
  const kusIM = new T.InstancedMesh(KUS, new T.MeshLambertMaterial({ vertexColors:true }), kuslar.length); kusIM.frustumCulled = false; sahne.add(kusIM);
  const KUS_MERKEZ = { x:(CEVRE_SOL + CEPHE.sol) / 2 + 10, z:binaZ };
  const mt2 = new T.Matrix4(), yy2 = new T.Vector3(0,1,0), uzun = CEVRE_SAG - CEVRE_SOL;
  const sar = (x) => CEVRE_SOL + ((x - CEVRE_SOL) % uzun + uzun) % uzun;
  function adim(t, dt) {
    adim.say = (adim.say || 0) + 1; if (adim.say % 60 === 0) islaklik();
    const dur = azalt.matches; if (dur && adim.ilk) return; adim.ilk = true; if (dur) dt = 0;
    araclar.forEach((a, i) => { a.x = sar(a.x + a.yon * a.hiz * dt); mt2.compose(v.set(a.x, -.37, a.z), q.setFromAxisAngle(yy2, a.yon > 0 ? 0 : Math.PI), s3.set(1,1,1)); aracIM.setMatrixAt(i, mt2); farIM.setMatrixAt(i, mt2); });
    yayalar.forEach((y, i) => { y.x = sar(y.x + y.yon * y.hiz * dt); const sek = dur ? 0 : Math.abs(Math.sin(t * 6 * y.hiz + y.f)) * .06;
      mt2.compose(v.set(y.x, -.36 + sek, y.z), q.setFromAxisAngle(yy2, y.yon > 0 ? 0 : Math.PI), s3.set(y.b, y.b, y.b)); yayaG.setMatrixAt(i, mt2); yayaT.setMatrixAt(i, mt2); });
    kuslar.forEach((k, i) => { const a = t * .12 + k.f * 6.28 * .35; const R = 26 + k.r * 3;
      const x = KUS_MERKEZ.x + Math.cos(a) * R + Math.sin(i) * 1.6, z = KUS_MERKEZ.z + Math.sin(a) * R * .7 + k.r * 1.2, y = k.y + Math.sin(t * .7 + i) * .4;
      const kanat = dur ? 1 : Math.sin(t * k.k + i * 1.7);
      mt2.compose(v.set(x, y, z), q.setFromAxisAngle(yy2, -a), s3.set(1.2, 1.2 * kanat, 1.2)); kusIM.setMatrixAt(i, mt2); });
    const gece = c.gece?.() ?? 0; blokMalz.emissiveIntensity = gece * .5; sicak.intensity = .5 + .35 * gece; haleMalz.opacity = .22 + .3 * gece; farIM.visible = gece > .05; if (farIM.visible) { farIM.material.color.setScalar(gece); farIM.instanceMatrix.needsUpdate = true; }
    aracIM.instanceMatrix.needsUpdate = yayaG.instanceMatrix.needsUpdate = yayaT.instanceMatrix.needsUpdate = kusIM.instanceMatrix.needsUpdate = true;
  }
  adim(0, 0);

  // ---- bitir: düz renkli tek mesh + doku başına tek mesh; gece kararma listesine ekle ----
  const malzR = new T.MeshLambertMaterial({ vertexColors:true });
  sisle(R); for (const P of Object.values(D)) sisle(P);
  bitir(R, malzR);
  const dokuMalz = (t) => new T.MeshLambertMaterial({ map:t, vertexColors:true });
  const mYol = dokuMalz(KALDIRIM), mCim = dokuMalz(CIM), mCicek = dokuMalz(CICEK), mAtlas = dokuMalz(ATLAS);
  bitir(D.yol, mYol, false); bitir(D.cim, mCim, false); bitir(D.cicek, mCicek, false); bitir(D.atlas, mAtlas, false);
  if (MEVSIM === 'kis') mCim.color.setRGB(.95, .9, .78); else if (MEVSIM === 'sonbahar') mCim.color.setRGB(1.0, .95, .75);
  // yağmur: asfalt ve kaldırım koyulaşır ve parlar, çukurlarda su birikintisi (#yagis=yagmur ile denenir)
  const ISLAK = []; for (const m of sahne.children) { const mm = m.material; if (!m.isMesh || !mm?.map || m.geometry.type !== 'PlaneGeometry') continue;
    if (mm.map.image === c.asfaltDoku?.image || mm.map.image === KALDIRIM.image) ISLAK.push(mm); }
  ISLAK.push(mYol, yolMalz);
  const birikinti = new T.InstancedMesh(new T.CircleGeometry(1, 14), new T.MeshStandardMaterial({ color:0xa8bccb, emissive:0x2a3a48, roughness:.05, metalness:.35, transparent:true, opacity:.55, depthWrite:false }), 34);
  { const mt = new T.Matrix4(), rx = new T.Matrix4().makeRotationX(-Math.PI/2); let i = 0;
    const koy = (x, y, z) => { const sx = ara(.5, 1.4), sz = sx * ara(.45, .8); mt.makeTranslation(x, y, z).multiply(rx).multiply(new T.Matrix4().makeScale(sx, sz, 1)); birikinti.setMatrixAt(i++, mt); };
    for (let k=0;k<16;k++) koy(ara(CEVRE_SOL + 6, CEVRE_SAG - 6), -.355, CADDE_Z + ara(-3, 3) * (rnd() < .5 ? 1 : .6));
    for (let k=0;k<8;k++) koy(ara(OTOPARK.x - OTOPARK.w/2 + 1, OTOPARK.x + OTOPARK.w/2 - 1), -.355, ara(OTOPARK.z - OTOPARK.d/2 + 1, OTOPARK.z + OTOPARK.d/2 - 1));
    for (let k=0;k<6;k++) koy(GIRIS_X + ara(-1, 1), Y + .02, ara(MZ0 + .5, MZ1 - .5));
    for (let k=0;k<4;k++) koy(ara(CEVRE_SOL + 4, CEPHE.sol - 6), -.37, PARK_YOL_Z + ara(-.6, .6));
    birikinti.count = i; birikinti.visible = false; birikinti.renderOrder = 1; sahne.add(birikinti); }
  let islakMi = null;
  function islaklik() { const islak = /yagis=yagmur/.test(location.hash) || window.HAVA?.yagis === 'yagmur'; if (islak === islakMi) return; islakMi = islak;
    birikinti.visible = islak;
    for (const m of ISLAK) { m.userData.renk ??= m.color.clone(); m.userData.kuru ??= m.userData.renk.clone(); m.userData.renk.copy(m.userData.kuru).multiplyScalar(islak ? .68 : 1);
      if ('roughness' in m) { m.userData.kuruPuruz ??= m.roughness; m.roughness = islak ? .3 : m.userData.kuruPuruz; m.metalness = islak ? .15 : 0; } }
    c.isikGuncelle?.(); }
  islaklik();
  c.DIS_MALZEME.push(yolMalz, blokMalz, malzR, agacMalz, mYol, mCim, mCicek, mAtlas, karanlik, aracIM.material, yayaMalz, yayaT.material, kusIM.material);
  return { agaclar:ag, adim };
};
