'use strict';

const http = require('node:http');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const { ayarYukle, istemciAyari } = require('../han-ayar.js');
const {
  islemler, spawnKomut, glmYonetimi, Hata, iste, dizin, dizinMutlak, iceride, dosyaAc, oku, yaz,
  MODELLER, VARSAYILAN_CODEX, VARSAYILAN_GLM,
} = require('./islemler.js');
const { sohbetKur } = require('./sohbet.js');

const SINIR = 64 * 1024;
const GIRIS_OMRU = 2 * 60 * 1000;
const OTURUM_OMRU = 12 * 60 * 60 * 1000;
const KOD_OMRU = 5 * 60 * 1000;
const ID = /^[a-f0-9]{24}$/;
const TIPLER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const VARLIK_TIPLERI = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const PAKET = new Set([
  'komuta.html', 'komuta-panel.js', 'komuta.css', 'ortak.js', 'ortak.css',
  'isciler.html', 'ofis.html', 'ofis-sahne.js', 'bitenler.html', 'limitler.html', 'karne.html', 'yol.html',
  'orbit-controls-r128.js', 'kule.css', 'cevre.js', 'ofis-yuru.js', 'cekirdek.js',
  'isciler.js', 'bitenler.js', 'limitler.js', 'karne-panel.js', 'karne-karar.js', 'yol-panel.js',
  'ornek-durum.json',
]);
const VERI_BETIKLERI = new Set(['durum.js', 'karne.js', 'mola.js', 'yol.js']);
const THREE_SRI = 'sha512-dLxUelApnYxpLt6K2iomGngnHO83iUvZytA3YjDUCjT0HDOHKXnVYdf3hU4JjM8uEhxf9nD1/ey98U3t2vZ0qQ==';
const BELIRTEC = /^[a-f0-9]{64}$/;
const EXCLUSIVE = fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL;

function ozet(veri) { return crypto.createHash('sha256').update(veri).digest('hex'); }

function girisDizini(configKok) {
  const tam = dizinMutlak(configKok);
  const kok = dizin(tam, 'komuta-giris');
  const bilgi = fs.statSync(kok);
  iste(bilgi.uid === process.getuid() && !(bilgi.mode & 0o077), 'Giriş klasörünün izinlerini kontrol edelim.');
  return kok;
}

function girisUret({ ev = process.env.HOME, configKok, host, port, simdi = Date.now } = {}) {
  const gercekEv = fs.realpathSync(ev);
  const ayar = ayarYukle({ ev: gercekEv });
  const kok = girisDizini(configKok || ayar.configDizini);
  const h = host || ayar.sunucu.host || '127.0.0.1';
  const p = port || ayar.sunucu.port || 8766;
  const origin = 'http://' + h + ':' + p;
  for (const ad of fs.readdirSync(kok)) {
    if (!BELIRTEC.test(ad)) continue;
    const dosya = path.join(kok, ad);
    const bilgi = fs.lstatSync(dosya, { throwIfNoEntry: false });
    if (bilgi && simdi() - bilgi.mtimeMs >= GIRIS_OMRU) fs.rmSync(dosya, { force: true });
  }
  const kod = crypto.randomBytes(32).toString('hex');
  yaz(path.join(kok, ozet(kod)), String(simdi() + GIRIS_OMRU), EXCLUSIVE);
  return origin + '/giris?kod=' + kod;
}

function girisTuket(kok, kod, simdi) {
  if (typeof kod !== 'string' || !BELIRTEC.test(kod)) return false;
  const ad = ozet(kod);
  const acilan = dosyaAc(kok, ad);
  if (!acilan) return false;
  const son = Number(oku(acilan.fd, { kanit: true, sinir: 24 }));
  try { fs.unlinkSync(path.join(kok, ad)); }
  catch (err) { if (err.code === 'ENOENT') return false; throw err; }
  return Number.isSafeInteger(son) && son > simdi;
}

async function jsonOku(req) {
  iste(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || ''), 'JSON gövdesi bekleniyor.', 415);
  if (Number(req.headers['content-length']) > SINIR) {
    req.resume();
    throw new Hata(413, 'İstek 64 KB sınırını aşıyor.');
  }
  const parcalar = [];
  let boyut = 0;
  // Fazla veri gelirse yanıtı yazabilmek için soketi açık bırak ve gövdeyi boşalt.
  await new Promise((resolve, reject) => {
    req.on('data', parca => {
      if (boyut > SINIR) return;
      boyut += parca.length;
      if (boyut > SINIR) { parcalar.length = 0; reject(new Hata(413, 'İstek 64 KB sınırını aşıyor.')); }
      else parcalar.push(parca);
    });
    req.once('end', resolve);
    req.once('error', reject);
    req.once('aborted', () => reject(new Hata(400, 'İstek yarıda kaldı.')));
  });
  let veri;
  try { veri = JSON.parse(Buffer.concat(parcalar).toString('utf8')); }
  catch { throw new Hata(400, 'İstek gövdesini okuyamadık.'); }
  iste(veri && typeof veri === 'object' && !Array.isArray(veri));
  return veri;
}

function komutaKur({
  ev = process.env.HOME, proje, ofis: ofisSec, isciKok: isciSec, dagitimKok: dagitimSec, configKok: configSec,
  ayar: ayarSec, spawnSahte = spawn, sinyal = process.kill, ekKotasi, simdi = Date.now,
} = {}) {
  ev = fs.realpathSync(ev);
  const ayar = ayarSec || ayarYukle({ ev });
  const HOST = ayar.sunucu?.host || '127.0.0.1';
  const PORT = ayar.sunucu?.port || 8766;
  const OTORITE = HOST + ':' + PORT;
  const ORIGIN = 'http://' + OTORITE;

  const ofis = dizinMutlak(ofisSec || ayar.ofisDizini);
  const ciktiKok = dizin(ofis, 'komuta-cikti');
  const isciKok = isciSec || ayar.isciDizini;
  const configKok = dizinMutlak(configSec || ayar.configDizini);
  const girisKok = girisDizini(configKok);
  const projeKok = proje || ayar.projeler.ana;
  const dagitimKok = dagitimSec ?? ayar.projeler.dagitim;
  const worktreeOnek = ayar.projeler.worktreeOnek || 'han-worker-';
  const claudeWorktreeOnek = ayar.projeler.claudeWorktreeOnek || 'han-claude-';
  const toplayiciKok = path.join(ayar._kok, 'toplayici');
  const claudeModeller = ayar.modeller?.claude || MODELLER;
  const codexModeller = ayar.modeller?.codex || VARSAYILAN_CODEX;
  const glmAyar = { ...VARSAYILAN_GLM, ...(ayar.modeller?.glm || {}) };
  const canli = ayar.canli || {};
  const varsayilanOturumlar = ayar.oturumlar;
  const tarayiciAyari = istemciAyari(ayar);

  const oturumlar = new Map();
  const tehlikeli = /sk-|eyJ|postgres(?:ql)?:\/\/|(?:^|[/~])\.config\/han-office(?:\/|\b)|(?:^|[ /"'=])\.env[\w.-]*\b|\b(?:API[_-]?KEY|SERVICE_ROLE_KEY|ACCESS_TOKEN|PASSWORD|SECRET)(?:\s*[:=])|[A-Za-z0-9+/]{32,}/i;
  const gizliSatir = satir => tehlikeli.test(satir);
  const maskele = veri => String(veri).split('\n').map(satir => gizliSatir(satir) ? '[Gizli içerik maskelendi]' : satir).join('\n');
  function temizle(veri) {
    if (typeof veri === 'string') return maskele(veri);
    if (Array.isArray(veri)) return veri.map(temizle);
    if (veri && typeof veri === 'object') return Object.fromEntries(Object.entries(veri).map(([ad, deger]) => [maskele(ad), temizle(deger)]));
    return veri;
  }

  const isciler = new Map();
  const isciGruplari = new Map();
  const glmDallari = new Set();
  const dalKilitleri = new Set();
  const isler = new Map();
  const onaylar = new Map();
  let kilit;
  const zaman = () => new Date(simdi()).toISOString();
  const gunluk = (islem, id, argumanlar, cikis) => {
    const { brif, istem, metin, mesaj, ...acik } = argumanlar;
    yaz(path.join(ofis, 'komuta.log'), JSON.stringify(temizle({ zaman: zaman(), islem, id, argumanlar: acik, cikis })) + '\n');
  };

  function baglam(id = crypto.randomBytes(12).toString('hex'), cikti = false) {
    const dosya = path.join(ciktiKok, id + '.log');
    return {
      id, ev, proje: projeKok, ofis, isciKok, configKok, dagitimKok, worktreeOnek, claudeWorktreeOnek, toplayiciKok,
      claudeModeller, codexModeller, glmAyar, canli, varsayilanOturumlar,
      isciler, isciGruplari, sinyal, glmDallari, dalKilitleri, zaman, ozet, maskele, temizle, glm, baglam,
      isListesi: () => [...isler.values()].slice(-30).reverse(),
      not: s => { if (cikti) yaz(dosya, maskele(s) + '\n'); },
      komut: (program, argumanlar, { cwd = projeKok, env, stdin, sessiz = false, izin = [], detached = false, basladi } = {}) =>
        new Promise((resolve, reject) => {
          let cocuk;
          try {
            // Argüman değerleri bir kullanıcı metni içerebilir. Çıktıya yalnız programı yaz.
            if (cikti && !sessiz) yaz(dosya, '$ ' + path.basename(program) + '\n');
            cocuk = spawnKomut(spawnSahte, program, argumanlar, { cwd, env, detached });
            if (cocuk.pid) basladi?.(cocuk.pid);
          } catch { reject(new Hata(502, 'Yerel program başlatılamadı.')); return; }
          let toplam = '';
          let kesik = false;
          let logHatasi = false;
          const ayir = akim => {
            let bekleyen = '';
            let uzun = false;
            const satirYaz = satir => {
              try { yaz(dosya, maskele(satir) + '\n'); }
              catch { logHatasi = true; }
            };
            akim?.setEncoding('utf8');
            akim?.on('data', parca => {
              if (akim === cocuk.stdout && sessiz) {
                if (toplam.length + parca.length <= 2 * 1024 * 1024 && !kesik) toplam += parca;
                else kesik = true;
              }
              if (!cikti || sessiz) return;
              const satirlar = parca.split('\n');
              for (let i = 0; i < satirlar.length; i++) {
                if (!uzun && bekleyen.length + satirlar[i].length <= 128 * 1024) bekleyen += satirlar[i];
                else { uzun = true; bekleyen = ''; }
                if (i < satirlar.length - 1) {
                  satirYaz(uzun ? '[Uzun satır gizlendi]' : bekleyen);
                  bekleyen = ''; uzun = false;
                }
              }
            });
            return () => { if (bekleyen || uzun) satirYaz(uzun ? '[Uzun satır gizlendi]' : bekleyen); };
          };
          const sonlar = [ayir(cocuk.stdout), ayir(cocuk.stderr)];
          cocuk.stdin?.on('error', () => {});
          cocuk.once('error', () => reject(new Hata(502, 'Yerel program başlatılamadı.')));
          cocuk.once('close', (kod, sinyal) => {
            sonlar.forEach(son => son());
            if (logHatasi) reject(new Hata(500, 'Çıktı dosyasına yazamadık.'));
            else if (kod === 0 || izin.includes(kod)) resolve({ kod, cikti: toplam, kesik });
            else {
              const hata = new Hata(502, 'Yerel komut tamamlanamadı. Ayrıntılar işlem çıktısında.');
              hata.cikis = kod ?? (sinyal === 'SIGINT' ? 130 : sinyal === 'SIGTERM' ? 143 : 1);
              reject(hata);
            }
          });
          cocuk.stdin?.end(stdin);
        }),
    };
  }

  const glm = glmYonetimi({ ev, isciKok, isciler, glmDallari, baglam }, (dal, dosya) =>
    baslat('isci-baslat', islemler['isci-baslat'], { dal, seviye: 'basit', saglayici: glmAyar.saglayici }, undefined, dosya).sonuc);

  function baslat(ad, islem, argumanlar, onay, brifYolu) {
    const k = baglam(undefined, true);
    const durum = { id: k.id, islem: ad, dal: argumanlar.dal, zaman: zaman(), durum: 'çalışıyor' };
    isler.set(k.id, durum);
    if (islem.onizle) {
      kilit = k.id;
      if (argumanlar.dal) dalKilitleri.add(argumanlar.dal);
    }
    for (const [id, is] of isler) {
      if (isler.size <= 150) break;
      if (is.durum !== 'çalışıyor') isler.delete(id);
    }
    const sonuc = (async () => {
      let cikis = 0;
      try {
        yaz(path.join(ofis, 'komuta.log'), '');
        k.not(ad + ' · ' + durum.zaman);
        const veri = await islem.calistir(k, argumanlar, brifYolu ?? onay);
        durum.durum = 'tamamlandı';
        return { id: k.id, ...veri };
      } catch (err) {
        cikis = err.cikis ?? 1;
        durum.durum = 'aksadı';
        durum.hata = err instanceof Hata ? err.message : 'Yerel işlem tamamlanamadı.';
        try { k.not(durum.hata); } catch { /* İşlem hatası korunur. */ }
        throw Object.assign(new Hata(err instanceof Hata ? err.kod : 500, durum.hata), { id: k.id });
      } finally {
        durum.cikis = cikis;
        if (kilit === k.id) {
          kilit = undefined;
          if (argumanlar.dal) dalKilitleri.delete(argumanlar.dal);
        }
        gunluk(ad, k.id, argumanlar, cikis);
      }
    })();
    // Arka plandaki başarısızlık durum ve günlük üzerinden görünür.
    sonuc.catch(() => {});
    return { id: k.id, sonuc };
  }

  const sohbet = sohbetKur({
    ev, proje: projeKok, ofis, configKok, worktreeOnek, claudeWorktreeOnek, claudeModeller, varsayilanOturumlar,
    zaman, simdi, maskele, temizle, gizliSatir, gunluk, spawnSahte, sinyal, ekKotasi,
  });
  const okuVerisi = (dosya, n) => {
    const metin = oku(dosya, { kuyruk: true });
    return metin.slice(0, Math.max(0, metin.lastIndexOf('\n'))).split('\n').slice(-n).join('\n');
  };

  function isciCiktisi(dal, baslangic) {
    const yollar = ['calis.log', 'log.jsonl', 'hata.log'].map(ad => iceride(isciKok, dal + '/' + ad)).filter(Boolean);
    return yollar.filter(yol => !baslangic || fs.statSync(yol).mtimeMs >= Date.parse(baslangic))
      .map(yol => okuVerisi(yol, 200)).filter(Boolean).join('\n');
  }

  function json(res, kod, veri) {
    res.writeHead(kod, { 'Content-Type': TIPLER['.json'] });
    res.end(JSON.stringify(temizle(veri)));
  }

  async function istek(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    try {
      iste(req.headers.host === OTORITE, 'Ofisi yerel adresinden açalım.', 403);
      iste(req.method === 'GET' || req.method === 'POST', 'Bu yöntem burada kullanılamıyor.', 405);
      const hedef = String(req.url || '');
      const ham = hedef.split('?')[0];
      iste(ham.startsWith('/') && !ham.startsWith('//') && !/%(?:2f|5c)/i.test(ham), 'Bu sayfa burada yok.', 404);
      let rota;
      try { rota = decodeURIComponent(ham); } catch { throw new Hata(404, 'Bu sayfa burada yok.'); }
      iste(!/[\\\u0000-\u001f\u007f]/.test(rota) && !rota.split('/').some(p => p.startsWith('.')), 'Bu sayfa burada yok.', 404);
      const url = new URL(hedef, ORIGIN);
      if (req.method === 'GET' && rota === '/') {
        res.writeHead(303, { Location: '/komuta.html' });
        return res.end();
      }
      if (req.method === 'GET' && rota === '/ayar.json') {
        res.writeHead(200, { 'Content-Type': TIPLER['.json'] });
        return res.end(JSON.stringify(tarayiciAyari));
      }

      if (req.method === 'POST') {
        iste(req.headers.origin === ORIGIN, 'Bu işlem yalnız ofis sayfasından açılır.', 403);
        if (rota === '/api/giris') {
          const { kod } = await jsonOku(req);
          iste(girisTuket(girisKok, kod, simdi()), 'Bu bağlantı kullanılmış ya da süresi dolmuş. Yeni bir giriş bağlantısı açalım.', 401);
          for (const [ad, oturum] of oturumlar) if (oturum.son <= simdi()) oturumlar.delete(ad);
          const belirtec = crypto.randomBytes(32).toString('hex');
          oturumlar.set(ozet(belirtec), { son: simdi() + OTURUM_OMRU, akislar: new Set() });
          res.writeHead(200, { 'Content-Type': TIPLER['.json'] });
          return res.end(JSON.stringify({ belirtec }));
        }
      }
      let oturum;
      let kimlik;
      if (rota.startsWith('/api/')) {
        const belirtec = req.headers['x-komuta-oturum']; // X-Komuta-Oturum
        kimlik = typeof belirtec === 'string' && BELIRTEC.test(belirtec) ? ozet(belirtec) : '';
        oturum = oturumlar.get(kimlik);
        iste(oturum?.son > simdi(), 'Ofis oturumunu giriş bağlantısıyla açalım.', 401);
      }
      if (req.method === 'POST') {
        iste(oturum, 'Bu işlem burada yok.', 404);
        const veri = await jsonOku(req);
        iste(oturumlar.get(kimlik) === oturum && oturum.son > simdi(), 'Ofis oturumunu giriş bağlantısıyla açalım.', 401);
        if (rota === '/api/cikis') {
          oturumlar.delete(kimlik);
          for (const akis of oturum.akislar) akis.end();
          return json(res, 200, {});
        }
        if (Object.hasOwn(sohbet.post, rota)) {
          const sonuc = sohbet.post[rota](veri);
          return json(res, sonuc.kod ?? 200, sonuc.veri);
        }
        iste(['/api/onizle', '/api/calistir'].includes(rota), 'Bu işlem burada yok.', 404);
        iste(typeof veri.islem === 'string' && Object.hasOwn(islemler, veri.islem), 'Bu işlem burada yok.', 404);
        const ad = veri.islem;
        const islem = islemler[ad];
        iste(!islem.oku, 'Bu bilgi okuma ucunda açılır.', 405);
        const k = baglam();
        const girdi = veri.argumanlar ?? {};
        iste(girdi && typeof girdi === 'object' && !Array.isArray(girdi));
        const argumanlar = islem.dogrula(girdi, k);
        const imza = ozet(JSON.stringify([ad, argumanlar]));
        for (const [kod, onay] of onaylar) if (onay.son <= simdi()) onaylar.delete(kod);
        if (rota === '/api/onizle') {
          iste(islem.onizle, 'Bu işlem için önizleme yok.');
          const plan = await islem.onizle(k, argumanlar);
          while (onaylar.size >= 100) onaylar.delete(onaylar.keys().next().value);
          const onayKodu = crypto.randomBytes(24).toString('hex');
          onaylar.set(onayKodu, { son: simdi() + KOD_OMRU, imza, plan, oturum: kimlik });
          // Yalnız Git'ten doğrulanan yapısal SHA'lar çıktı filtresinin dışında kalır.
          res.writeHead(200, { 'Content-Type': TIPLER['.json'] });
          return res.end(JSON.stringify({ dokum: temizle(plan.dokum), sha: plan.sha,
            dosyalar: plan.dosyalar?.map(yol => yol.split('/').map(maskele).join('/')), onayKodu, sure: KOD_OMRU / 1000 }));
        }
        if (ad === 'isci-baslat') iste(!isciler.has(argumanlar.dal) && !dalKilitleri.has(argumanlar.dal), 'Bu dalın işi zaten sürüyor.', 409);
        let plan;
        if (islem.onizle) {
          iste(!kilit, 'Başka bir onaylı işlem sürüyor. Bitince tekrar deneyelim.', 423);
          const onay = onaylar.get(veri.onayKodu);
          iste(onay && onay.son > simdi() && onay.imza === imza && onay.oturum === kimlik, 'Önizlemeyi yeniden açıp onaylayalım.', 409);
          onaylar.delete(veri.onayKodu);
          plan = onay.plan;
        }
        const is = baslat(ad, islem, argumanlar, plan);
        if (islem.arka) return json(res, 202, { id: is.id });
        return json(res, 200, await is.sonuc);
      }

      if (sohbet.get(rota, res, json)) {
        if (rota.startsWith('/api/akis/')) {
          oturum.akislar.add(res);
          const sure = setTimeout(() => res.end(), oturum.son - simdi());
          sure.unref();
          res.once('close', () => { clearTimeout(sure); oturum.akislar.delete(res); });
        }
        return;
      }
      const okuma = /^\/api\/(durum|isci-rapor|isci-diff)$/.exec(rota)?.[1];
      if (okuma) {
        const k = baglam();
        const islem = islemler[okuma];
        const sonuc = await islem.calistir(k, islem.dogrula(Object.fromEntries(url.searchParams), k));
        return json(res, 200, sonuc);
      }
      if (rota === '/api/cikti') {
        const id = url.searchParams.get('id');
        const dal = url.searchParams.get('dal');
        if (id !== null) {
          iste(ID.test(id), 'Bu çıktı burada yok.', 404);
          const dosya = iceride(ciktiKok, id + '.log');
          const is = isler.get(id);
          iste(dosya || is, 'Çıktı henüz hazır değil.', 404);
          const isci = is?.islem === 'isci-baslat' && is.durum === 'çalışıyor' ? isciCiktisi(is.dal, is.zaman) : '';
          const cikti = [okuVerisi(dosya, 200), isci].filter(Boolean).join('\n').split('\n').slice(-200).join('\n');
          return json(res, 200, { cikti, durum: is?.durum ?? 'arşiv', hata: is?.hata });
        }
        islemler['isci-rapor'].dogrula({ dal });
        return json(res, 200, { cikti: isciCiktisi(dal).split('\n').slice(-200).join('\n') });
      }
      const ad = rota === '/giris' ? 'komuta.html' : rota.slice(1);
      const paket = PAKET.has(ad);
      const tip = paket ? TIPLER[path.extname(ad)]
        : VERI_BETIKLERI.has(ad) ? 'text/plain; charset=utf-8'
        : /^gorsel\//.test(ad) ? VARLIK_TIPLERI[path.extname(ad)] : undefined;
      iste(tip && ad.split('/').every(Boolean), 'Bu sayfa burada yok.', 404);
      const acilan = dosyaAc(paket ? __dirname : ofis, ad);
      iste(acilan, 'Bu sayfa burada yok.', 404);
      const { fd, bilgi } = acilan;
      const sahne = ad === 'ofis.html' || ad === 'yol.html' ? "style-src 'self' 'unsafe-inline'; " : '';
      // Ofis sahnesi yapılandırılan konumun hava durumunu anahtarsız Open-Meteo'dan okur.
      const baglanti = ad === 'ofis.html' ? "connect-src 'self' https://api.open-meteo.com; " : "connect-src 'self'; ";
      res.setHeader('Content-Security-Policy',
        "default-src 'self'; script-src 'self' '" + THREE_SRI + "'; " + baglanti + sahne +
        "img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
      res.writeHead(200, { 'Content-Type': tip, 'Content-Length': bilgi.size });
      const akim = fs.createReadStream(null, { fd });
      akim.on('error', () => res.destroy());
      res.once('close', () => akim.destroy());
      akim.pipe(res);
    } catch (err) {
      if (res.headersSent) { res.end(); return; }
      json(res, err instanceof Hata ? err.kod : 500, {
        hata: err instanceof Hata ? err.message : 'Ofis bu isteği tamamlayamadı.',
        id: err.id,
      });
    }
  }

  const sunucu = http.createServer({ maxHeaderSize: 8192, requestTimeout: 30000, headersTimeout: 10000 }, istek);
  sunucu.on('close', () => { glm.durdur(); sohbet.kapat(); });
  return { sunucu, istek, HOST, PORT };
}

if (require.main === module) {
  try {
    if (process.argv.length === 3 && process.argv[2] === '--giris') {
      console.log(girisUret());
    } else {
      const { sunucu, HOST, PORT } = komutaKur();
      sunucu.on('error', () => { console.error('Komuta sunucusu açılamadı.'); process.exitCode = 1; });
      sunucu.listen(PORT, HOST);
    }
  } catch {
    console.error('Komuta başlatılamadı. Yerel klasörleri ve dosya izinlerini kontrol edelim.');
    process.exitCode = 1;
  }
}

module.exports = { komutaKur, girisUret };
