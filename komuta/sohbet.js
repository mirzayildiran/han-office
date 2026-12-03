'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { Hata, iste, metin, dizin, iceride, oku, yaz, spawnKomut, claudeAyarlari, regexKacis } = require('./islemler.js');

const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const IZINLER = new Set(['auto', 'acceptEdits', 'plan']);
const EK_ADI = /^[\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,100}\.(png|jpe?g|webp|pdf)$/iu;
const EK_SINIRI = 20 * 1024 * 1024;
const PARCA_SINIRI = 45 * 1024;
const YAZMA = fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL;
const EK_OMRU = 24 * 60 * 60 * 1000;
const EK_KOTASI = 500 * 1024 * 1024;

function jsonSatirlari(metin) {
  return metin.split('\n').filter(Boolean).flatMap(satir => {
    try { return [JSON.parse(satir)]; } catch { return []; }
  });
}

function sohbetKur(k) {
  const kok = dizin(k.ofis, 'sohbet');
  const ekKok = dizin(kok, 'ekler');
  // Yükleme kimlikleri yalnız bu süreçte geçerli. Önceki açılıştan kalan ekler sahipsiz.
  for (const ad of fs.readdirSync(ekKok)) fs.rmSync(path.join(ekKok, ad), { recursive: true, force: true });
  const oturumDosyasi = path.join(k.ofis, 'oturumlar.json');
  const oturumlar = new Map();
  const durumlar = new Map();
  const yuklemeler = new Map();
  const ekler = new Map();
  let kapali = false;

  const wtDesen = new RegExp('^(?:' + regexKacis(k.worktreeOnek) + '|' + regexKacis(k.claudeWorktreeOnek) + ')[a-z0-9][a-z0-9-]{1,64}$');

  function sakla() {
    const gecici = oturumDosyasi + '.' + crypto.randomUUID();
    yaz(gecici, JSON.stringify([...oturumlar.values()], null, 2) + '\n', YAZMA);
    try { fs.renameSync(gecici, oturumDosyasi); }
    finally { if (fs.existsSync(gecici)) fs.unlinkSync(gecici); }
  }

  function cwdDogrula(cwd) {
    if (cwd === k.proje) {
      iste(fs.realpathSync(k.proje) === k.proje && fs.statSync(k.proje).isDirectory(), 'Proje klasörü açılamadı.');
      return cwd;
    }
    const ad = typeof cwd === 'string' ? path.basename(cwd) : '';
    const ust = path.dirname(k.proje);
    iste(wtDesen.test(ad) && cwd === path.join(ust, ad)
      && iceride(ust, ad, 'dizin'), 'Projenin ya da bir işçi worktree’sinin tam yolunu yazalım.');
    return cwd;
  }

  const kayit = iceride(k.ofis, 'oturumlar.json');
  if (kayit) {
    const liste = JSON.parse(oku(kayit, { kanit: true }));
    iste(Array.isArray(liste) && liste.length <= 50, 'Oturum kayıtları okunamadı.');
    for (const s of liste) {
      iste(s && UUID.test(s.sessionId) && Object.values(k.claudeModeller).includes(s.model) && IZINLER.has(s.izin)
        && typeof s.cwd === 'string' && typeof s.ad === 'string' && typeof s.olusturma === 'string'
        && !oturumlar.has(s.sessionId), 'Bir oturum kaydı okunamadı.');
      oturumlar.set(s.sessionId, s);
    }
  } else {
    iste(!fs.lstatSync(oturumDosyasi, { throwIfNoEntry: false }), 'Oturum dosyası güvenli biçimde açılamadı.');
    const varsayilan = Array.isArray(k.varsayilanOturumlar) && k.varsayilanOturumlar.length
      ? k.varsayilanOturumlar
      : [{ ad: 'Şef', model: 'opus', izin: 'auto' }, { ad: 'Uygulama işçisi', model: 'opus', izin: 'plan' }];
    for (const o of varsayilan) {
      const sessionId = crypto.randomUUID();
      const model = k.claudeModeller[o.model] || k.claudeModeller.opus;
      const izin = IZINLER.has(o.izin) ? o.izin : 'plan';
      oturumlar.set(sessionId, { ad: o.ad, sessionId, model, cwd: k.proje, izin, olusturma: k.zaman() });
    }
    sakla();
  }

  function oturum(id) {
    iste(typeof id === 'string' && UUID.test(id) && oturumlar.has(id), 'Bu oturum burada yok.', 404);
    return oturumlar.get(id);
  }

  function durum(id) {
    if (!durumlar.has(id)) durumlar.set(id, { aktif: null, kuyruk: [], dinleyen: new Set() });
    return durumlar.get(id);
  }

  function gonder(d, tur, veri) {
    const satir = 'event: ' + tur + '\ndata: ' + JSON.stringify(k.temizle(veri)) + '\n\n';
    for (const res of d.dinleyen) {
      if (res.writableLength > 256 * 1024) res.destroy();
      else res.write(satir);
    }
  }

  function kaydet(id, d, tur, veri) {
    const satir = k.temizle({ tur, zaman: k.zaman(), ...veri });
    const dosya = path.join(kok, id + '.jsonl');
    yaz(dosya, JSON.stringify(satir) + '\n');
    gonder(d, 'kayit', satir);
  }

  function durumVerisi(d) {
    return { calisiyor: Boolean(d.aktif), duruyor: Boolean(d.aktif?.duruyor),
      sirada: d.kuyruk.map(g => g.id), akis: d.aktif ? { id: d.aktif.id, metin: d.aktif.onizleme } : null };
  }

  function aracOzeti(metin, hata) {
    const ilk = typeof metin === 'string' ? metin.split(/\r\n|[\r\n]/, 1)[0] : '';
    return { metin: Array.from(k.maskele(ilk)).slice(0, 160).join(''), hata: hata === true };
  }

  function baglanti(id, res) {
    const d = durum(id);
    iste(d.dinleyen.size < 8, 'Bu oturum çok sayıda sekmede açık.', 429);
    const gecmis = jsonSatirlari(oku(iceride(kok, id + '.jsonl'), { kuyruk: true, sinir: 12 * 1024 * 1024 })).slice(-200)
      .map(s => s.tur === 'arac-sonuc' ? { tur: s.tur, id: s.id, zaman: s.zaman, ...aracOzeti(s.metin, s.hata) } : s);
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
    res.write('event: gecmis\ndata: ' + JSON.stringify(k.temizle({ gecmis, ...durumVerisi(d) })) + '\n\n');
    d.dinleyen.add(res);
    const nabiz = setInterval(() => {
      if (res.writableLength > 256 * 1024) res.destroy();
      else res.write(': açık\n\n');
    }, 15000);
    res.once('close', () => { clearInterval(nabiz); d.dinleyen.delete(res); });
  }

  function baslat(s, d) {
    if (kapali || d.aktif || !d.kuyruk.length) return;
    const g = d.kuyruk.shift();
    d.aktif = g;
    g.onizleme = '';
    const id = s.sessionId;
    const argumanlar = ['-p', s.basladi ? '--resume' : '--session-id', id, '--model', s.model,
      '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-mode', s.izin, ...claudeAyarlari(id, k)];
    let cocuk;
    let tamam = false;
    let sonuc;
    let logHatasi = false;
    let parcaVar = false;
    let sonDelta = false;
    let satir = '';
    let uzun = false;
    const araclar = new Map();

    const yayinla = parca => {
      if (!parca || g.onizleme.length >= 48000) return;
      const metin = parca.slice(0, 48000 - g.onizleme.length);
      g.onizleme += metin;
      gonder(d, 'parca', { id: g.id, metin });
    };

    function satiriYayinla() {
      yayinla(uzun ? '[Uzun satır maskelendi]' : k.maskele(satir));
      satir = '';
      uzun = false;
    }

    function delta(veri) {
      if (typeof veri !== 'string' || !veri) return;
      parcaVar = true;
      const satirlar = veri.split('\n');
      for (let i = 0; i < satirlar.length; i++) {
        if (satir.length + satirlar[i].length > 16000) { uzun = true; satir = ''; }
        if (!uzun) satir += satirlar[i];
        if (i < satirlar.length - 1) { satiriYayinla(); yayinla('\n'); }
      }
    }

    function yazKayit(tur, veri) {
      try { kaydet(id, d, tur, { id: g.id, ...veri }); }
      catch { logHatasi = true; }
    }

    function basladi() {
      if (s.basladi) return;
      s.basladi = true;
      try { sakla(); } catch { logHatasi = true; }
    }

    function arac(b) {
      if (typeof b.id !== 'string' || araclar.has(b.id) || araclar.size >= 150) return;
      sonDelta = false;
      const ad = String(b.name || 'Araç').replace(/[^\w .-]/g, '').slice(0, 60) || 'Araç';
      const girdi = b.input || {};
      const ayrinti = k.maskele(girdi.command || girdi.file_path || girdi.path || girdi.pattern || '').split('\n')[0].slice(0, 250);
      const etiket = ad + (ayrinti ? ': ' + ayrinti : '');
      araclar.set(b.id, { etiket, gizli: ayrinti.startsWith('[Gizli içerik maskelendi]') });
      yazKayit('arac', { metin: etiket });
    }

    function mesajParcalari(mesaj) {
      if (!Array.isArray(mesaj?.content)) return;
      for (const b of mesaj.content) {
        if (b.type === 'text' && !sonDelta && b.text) delta(b.text);
        if (b.type === 'tool_use') arac(b);
        if (b.type === 'tool_result') {
          const metin = typeof b.content === 'string' ? b.content
            : Array.isArray(b.content) ? b.content.find(p => p.type === 'text')?.text : '';
          const arac = araclar.get(b.tool_use_id);
          yazKayit('arac-sonuc', aracOzeti(!arac || arac.gizli ? '[İçerik gizlendi]' : metin, b.is_error));
        }
      }
    }

    function olay(o) {
      if (o.type === 'system' && o.subtype === 'init' && (!o.session_id || o.session_id === id)) basladi();
      if (o.type === 'stream_event') {
        const e = o.event;
        if (e?.type === 'content_block_delta' && e.delta?.type === 'text_delta') {
          delta(e.delta.text);
          sonDelta = true;
        }
      }
      if (o.type === 'assistant') { mesajParcalari(o.message); sonDelta = false; }
      if (o.type === 'user') mesajParcalari(o.message);
      if (o.type === 'result') {
        sonuc = o;
        if (!parcaVar && typeof o.result === 'string' && !o.is_error) delta(o.result);
      }
    }

    function bitir(kod, sinyal) {
      if (tamam) return;
      tamam = true;
      clearTimeout(g.durdurma);
      const basarili = kod === 0 && !sonuc?.is_error;
      if (basarili) basladi();
      satiriYayinla();
      if (parcaVar) yazKayit('asistan', { metin: g.onizleme });
      const maliyet = sonuc?.total_cost_usd;
      const jeton = sonuc?.usage;
      const sure = sonuc?.duration_ms;
      const hata = g.duruyor ? 'Koşu durdu.' : basarili ? undefined : 'Claude koşusu tamamlanamadı.';
      const bitis = { metin: hata, sure: Number.isFinite(sure) ? sure : undefined,
        maliyet: Number.isFinite(maliyet) ? maliyet : undefined,
        girdiJeton: Number.isFinite(jeton?.input_tokens) ? jeton.input_tokens : undefined,
        ciktiJeton: Number.isFinite(jeton?.output_tokens) ? jeton.output_tokens : undefined };
      yazKayit('bitis', bitis);
      try { k.gunluk('sohbet-mesaj', g.id, { oturum: id, model: s.model }, basarili ? 0 : kod || (sinyal === 'SIGINT' ? 130 : 1)); }
      catch { logHatasi = true; }
      d.aktif = null;
      gonder(d, 'bitis', { id: g.id, cevap: parcaVar, ad: s.ad, hata: logHatasi ? 'Sohbet kaydına yazamadık.' : hata });
      gonder(d, 'durum', durumVerisi(d));
      if (basarili && parcaVar) for (const dinlenen of durumlar.values()) gonder(dinlenen, 'bildirim', { ad: s.ad });
      baslat(s, d);
    }

    gonder(d, 'durum', durumVerisi(d));
    try {
      const cwd = cwdDogrula(s.cwd);
      cocuk = spawnKomut(k.spawnSahte, 'claude', argumanlar, { cwd, detached: true });
      g.cocuk = cocuk;
      g.grup = cocuk.pid;
      let bekleyen = '';
      let atla = false;
      const satirOku = veri => {
        if (!veri) return;
        try { olay(JSON.parse(veri)); } catch { /* Eksik veya tanınmayan kayıt atlanır. */ }
      };
      cocuk.stdout.setEncoding('utf8');
      cocuk.stdout.on('data', parca => {
        const parcalar = parca.split('\n');
        for (let i = 0; i < parcalar.length; i++) {
          if (bekleyen.length + parcalar[i].length > 2 * 1024 * 1024) { atla = true; bekleyen = ''; }
          if (!atla) bekleyen += parcalar[i];
          if (i < parcalar.length - 1) { if (!atla) satirOku(bekleyen); bekleyen = ''; atla = false; }
        }
      });
      cocuk.stderr.resume();
      cocuk.stdin.on('error', () => {});
      cocuk.once('error', () => bitir(1));
      cocuk.once('close', (kod, sinyal) => { if (!atla) satirOku(bekleyen); bitir(kod, sinyal); });
      cocuk.stdin.end(g.metni);
    } catch { bitir(1); }
  }

  const sil = yukleme => {
    try { fs.unlinkSync(yukleme.gecici); } catch (err) { if (err.code !== 'ENOENT') throw err; }
    yuklemeler.delete(yukleme.id);
  };

  function ekleriTemizle() {
    const simdi = k.simdi();
    for (const y of yuklemeler.values()) if (y.son <= simdi) sil(y);
    for (const [id, ek] of ekler) {
      if (ek.son > simdi) continue;
      fs.rmSync(ek.yol, { force: true });
      ekler.delete(id);
    }
  }

  const ekTemizligi = setInterval(() => {
    try { ekleriTemizle(); } catch { /* Sonraki turda tekrar dene. */ }
  }, 60_000);
  ekTemizligi.unref();

  function durdur(g, sinyal) {
    try {
      if (g.grup) k.sinyal(-g.grup, sinyal);
      else g.cocuk.kill(sinyal);
    } catch (err) { if (err.code !== 'ESRCH') throw err; }
  }

  function ekDogrula(dosya, sonEk) {
    const fd = fs.openSync(dosya, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    try {
      const bas = Buffer.alloc(12);
      const n = fs.readSync(fd, bas, 0, bas.length, 0);
      const jpg = sonEk === 'jpg' || sonEk === 'jpeg';
      const png = n >= 8 && bas.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
      const webp = n === 12 && bas.toString('ascii', 0, 4) === 'RIFF' && bas.toString('ascii', 8, 12) === 'WEBP';
      if (jpg) return n >= 3 && bas.subarray(0, 3).toString('hex') === 'ffd8ff';
      if (sonEk === 'png') return png;
      if (sonEk === 'webp') return webp;
      return n >= 5 && bas.toString('ascii', 0, 5) === '%PDF-';
    } finally { fs.closeSync(fd); }
  }

  function ekDizini(id) {
    return dizin(ekKok, id);
  }

  function ekAl(a) {
    const id = oturum(a.oturum).sessionId;
    ekleriTemizle();
    let y;
    if (a.yukleme === undefined) {
      iste(typeof a.dosya === 'string' && !a.dosya.includes('..') && EK_ADI.test(a.dosya), 'Ek adı ve uzantısını kontrol edelim.');
      iste(Number.isSafeInteger(a.boyut) && a.boyut > 0 && a.boyut <= EK_SINIRI && a.sira === 0, 'Ek için 20 MB sınırı var.');
      iste(yuklemeler.size < 12 && ekler.size < 100, 'Ekler hazırlanıyor. Birazdan tekrar deneyelim.', 429);
      const ayrilan = [...yuklemeler.values(), ...ekler.values()].reduce((toplam, ek) => toplam + ek.boyut, 0);
      iste(ayrilan + a.boyut <= (k.ekKotasi ?? EK_KOTASI), 'Ek alanı dolu. Biraz sonra tekrar deneyelim.', 413);
      const ekId = crypto.randomUUID();
      const kok = ekDizini(id);
      y = { id: ekId, oturum: id, gecici: path.join(kok, '.' + ekId + '.parca'),
        hedef: path.join(kok, ekId + '-' + a.dosya), sonEk: EK_ADI.exec(a.dosya)[1].toLowerCase(),
        boyut: a.boyut, yazilan: 0, sira: 0, son: k.simdi() + EK_OMRU };
    } else {
      y = typeof a.yukleme === 'string' ? yuklemeler.get(a.yukleme) : undefined;
      iste(y && y.oturum === id && a.sira === y.sira, 'Ek parçası sırayla gönderilmeli.');
    }
    iste(typeof a.parca === 'string' && a.parca.length <= PARCA_SINIRI * 4 / 3
      && /^[A-Za-z0-9+/]+={0,2}$/.test(a.parca), 'Ek parçası okunamadı.');
    const tampon = Buffer.from(a.parca, 'base64');
    iste(tampon.length && tampon.toString('base64') === a.parca && y.yazilan + tampon.length <= y.boyut
      && (tampon.length === PARCA_SINIRI || y.yazilan + tampon.length === y.boyut), 'Ek boyutu uyuşmuyor.');
    try {
      yaz(y.gecici, tampon, y.sira === 0 ? YAZMA : undefined);
      y.yazilan += tampon.length;
      y.sira++;
      if (y.yazilan < y.boyut) {
        yuklemeler.set(y.id, y);
        return { kod: 202, veri: { yukleme: y.id } };
      }
      iste(ekDogrula(y.gecici, y.sonEk), 'Dosya içeriği uzantısıyla uyuşmuyor.');
      fs.renameSync(y.gecici, y.hedef);
      yuklemeler.delete(y.id);
      ekler.set(y.id, { oturum: id, yol: y.hedef, son: y.son, boyut: y.boyut });
    } catch (err) {
      sil(y);
      throw err;
    }
    return { kod: 201, veri: { ek: y.id } };
  }

  const post = {
    '/api/oturum': a => {
      iste(typeof a.model === 'string' && Object.hasOwn(k.claudeModeller, a.model) && IZINLER.has(a.izin));
      iste(oturumlar.size < 50, 'Oturum listesi dolu.', 409);
      const s = { ad: metin(a.ad, 80).trim(), sessionId: crypto.randomUUID(), model: k.claudeModeller[a.model],
        cwd: cwdDogrula(a.cwd || k.proje), izin: a.izin, olusturma: k.zaman() };
      iste(!k.gizliSatir(s.ad), 'Oturum için farklı bir ad seçelim.');
      oturumlar.set(s.sessionId, s);
      try { sakla(); } catch (err) { oturumlar.delete(s.sessionId); throw err; }
      return { kod: 201, veri: s };
    },
    '/api/mesaj': a => {
      ekleriTemizle();
      const s = oturum(a.oturum);
      const d = durum(s.sessionId);
      const metni = metin(a.metin);
      cwdDogrula(s.cwd);
      iste(d.kuyruk.length < 12, 'Bu oturumun sırası dolu. Bir koşu bitince tekrar deneyelim.', 429);
      const ekIdleri = a.ekler ?? [];
      iste(Array.isArray(ekIdleri) && ekIdleri.length <= 6 && new Set(ekIdleri).size === ekIdleri.length);
      const yollar = ekIdleri.map(id => {
        const ek = typeof id === 'string' ? ekler.get(id) : null;
        iste(ek?.oturum === s.sessionId && !ek.kullanildi && ek.son > k.simdi()
          && iceride(ekDizini(s.sessionId), path.basename(ek.yol)), 'Ek artık hazır görünmüyor. Yeniden ekleyelim.');
        return ek.yol;
      });
      const g = { id: crypto.randomBytes(12).toString('hex'),
        metni: [metni, ...yollar.map(yol => 'Ek: ' + yol)].join('\n') };
      const sirada = Boolean(d.aktif);
      kaydet(s.sessionId, d, 'kullanici', { id: g.id, metin: g.metni });
      ekIdleri.forEach(id => { ekler.get(id).kullanildi = true; });
      d.kuyruk.push(g);
      if (sirada) gonder(d, 'durum', durumVerisi(d));
      else baslat(s, d);
      return { kod: 202, veri: { id: g.id, sirada } };
    },
    '/api/durdur': a => {
      const d = durum(oturum(a.oturum).sessionId);
      const g = d.aktif;
      if (g?.cocuk && !g.duruyor) {
        g.duruyor = true;
        durdur(g, 'SIGINT');
        g.durdurma = setTimeout(() => { if (d.aktif === g) durdur(g, 'SIGTERM'); }, 10000);
        g.durdurma.unref();
      }
      gonder(d, 'durum', durumVerisi(d));
      return { veri: { calisiyor: Boolean(g) } };
    },
    '/api/ek': ekAl,
  };

  function get(rota, res, json) {
    if (rota === '/api/oturumlar') {
      json(res, 200, [...oturumlar.values()].map(({ basladi, ...s }) => ({ ...s, calisiyor: Boolean(durumlar.get(s.sessionId)?.aktif) })));
      return true;
    }
    const m = /^\/api\/akis\/([^/]+)$/.exec(rota);
    if (!m) return false;
    baglanti(oturum(m[1]).sessionId, res);
    return true;
  }

  return { post, get, kapat() {
    kapali = true;
    clearInterval(ekTemizligi);
    for (const d of durumlar.values()) {
      for (const res of d.dinleyen) res.end();
      if (d.aktif?.cocuk) durdur(d.aktif, 'SIGINT');
    }
    for (const y of yuklemeler.values()) sil(y);
  } };
}

module.exports = { sohbetKur };
