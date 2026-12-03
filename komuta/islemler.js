'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DAL = /^[a-z0-9][a-z0-9-]{1,40}$/;
const VARSAYILAN_MODELLER = Object.freeze({ opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5' });
const VARSAYILAN_CODEX = Object.freeze({ basit: 'gpt-6-luna', orta: 'gpt-6.2-sol', ust: 'gpt-6.2-astra' });
const VARSAYILAN_GLM = Object.freeze({ model: 'glm-5.3', saglayici: 'glm', takilmaDk: '45', limitAtla: '1' });
const KUYRUK_DOSYASI = /^(\d{2})-([a-z0-9][a-z0-9-]{1,40})\.md$/;
const CANLI_MIGRATION_ACIK = false;

class Hata extends Error {
  constructor(kod, mesaj) { super(mesaj); this.kod = kod; }
}

function iste(kosul, mesaj = 'Alanları bir daha kontrol edelim.', kod = 400) {
  if (!kosul) throw new Hata(kod, mesaj);
}

function metin(deger, sinir = 48000) {
  iste(typeof deger === 'string' && deger.trim() && !deger.includes('\0') && Buffer.byteLength(deger) <= sinir);
  return deger;
}

function dal(deger) {
  iste(typeof deger === 'string' && DAL.test(deger) && !['main', 'head'].includes(deger), 'Dal adını küçük harf, rakam ve kısa çizgiyle yazalım.');
  return deger;
}

function guvenliParca(parca) {
  return parca && !parca.startsWith('.') && !/[\u0000-\u001f\u007f\\]/.test(parca);
}

function goreli(yol) {
  iste(typeof yol === 'string' && yol.length <= 512 && yol.split('/').every(guvenliParca), 'Bu dosya yolu kullanılamıyor.');
  return yol;
}

// Her bileşeni denetle. Depo ve ofis içinden başka bir dizine bağ izleme.
function iceride(kok, yol, tur = 'dosya', eksik = false) {
  goreli(yol);
  const hedef = path.resolve(kok, yol);
  iste(hedef.startsWith(kok + path.sep), 'Dosya izinli klasörde olmalı.');
  let ara = kok;
  const kokBilgi = fs.lstatSync(kok, { throwIfNoEntry: false });
  if (!kokBilgi?.isDirectory() || fs.realpathSync(kok) !== kok) return null;
  const parcalar = yol.split('/');
  for (const [i, parca] of parcalar.entries()) {
    ara = path.join(ara, parca);
    const son = i === parcalar.length - 1;
    const bilgi = fs.lstatSync(ara, { throwIfNoEntry: false });
    if (!bilgi) return son && eksik ? hedef : null;
    if (son && tur === 'dosya' ? !bilgi.isFile() || bilgi.nlink !== 1 : !bilgi.isDirectory()) return null;
  }
  return hedef;
}

// Bayt okumadan önce açılan dosyanın izinli yoldaki inode olduğunu doğrula.
function dosyaAc(kok, yol) {
  let fd;
  try {
    const dosya = iceride(kok, yol);
    if (!dosya) return null;
    const once = fs.lstatSync(dosya, { throwIfNoEntry: false });
    if (!once?.isFile() || once.nlink !== 1 || fs.realpathSync(dosya) !== dosya) return null;
    fd = fs.openSync(dosya, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const bilgi = fs.fstatSync(fd);
    if (!bilgi.isFile() || bilgi.nlink !== 1 || bilgi.dev !== once.dev || bilgi.ino !== once.ino
      || fs.realpathSync(dosya) !== dosya) return null;
    const sonra = fs.lstatSync(dosya);
    if (sonra.dev !== bilgi.dev || sonra.ino !== bilgi.ino) return null;
    const acilan = { fd, bilgi };
    fd = undefined;
    return acilan;
  } catch (err) {
    if (!['ENOENT', 'ENOTDIR', 'ELOOP'].includes(err.code)) throw err;
    return null;
  } finally { if (fd !== undefined) fs.closeSync(fd); }
}

function oku(dosya, { kanit = false, sinir = 512 * 1024, kuyruk = false, bayt = false } = {}) {
  if (dosya == null) return '';
  const fd = typeof dosya === 'number' ? dosya : fs.openSync(dosya, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const bilgi = fs.fstatSync(fd);
    iste(bilgi.isFile() && bilgi.nlink === 1, 'Dosya güvenli biçimde açılamadı.');
    if (kanit) iste(bilgi.size <= sinir, 'Dosya güvenli okuma sınırını aşıyor.');
    const boyut = Math.min(bilgi.size, sinir);
    const tampon = Buffer.alloc(boyut);
    const bas = kuyruk ? bilgi.size - boyut : 0;
    const n = fs.readSync(fd, tampon, 0, boyut, bas);
    if (bayt) return tampon.subarray(0, n);
    const yazi = tampon.toString('utf8', 0, n);
    // Kesik ilk satırı gösterme. Gizli işaret okunmayan bölümde kalmış olabilir.
    return bas ? (yazi.includes('\n') ? yazi.slice(yazi.indexOf('\n') + 1) : '') : yazi;
  } finally { fs.closeSync(fd); }
}

function yaz(dosya, veri, flags = fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_APPEND) {
  const fd = fs.openSync(dosya, flags | fs.constants.O_NOFOLLOW, 0o600);
  try {
    const bilgi = fs.fstatSync(fd);
    iste(bilgi.isFile() && bilgi.nlink === 1 && !(bilgi.mode & 0o077), 'Yerel dosya izinleri güvenli olmalı.');
    fs.writeFileSync(fd, veri);
  } finally { fs.closeSync(fd); }
}

function dizin(kok, ad) {
  goreli(ad);
  let ara = kok;
  for (const parca of ad.split('/')) {
    ara = path.join(ara, parca);
    try { fs.mkdirSync(ara, { mode: 0o700 }); }
    catch (err) { if (err.code !== 'EEXIST') throw err; }
    iste(fs.lstatSync(ara).isDirectory() && fs.realpathSync(ara) === ara, 'Yerel klasör güvenli biçimde açılamadı.');
  }
  return ara;
}

function dizinMutlak(hedef) {
  const tam = path.resolve(hedef);
  fs.mkdirSync(tam, { recursive: true, mode: 0o700 });
  const gercek = fs.realpathSync(tam);
  iste(fs.lstatSync(gercek).isDirectory(), 'Yerel klasör güvenli biçimde açılamadı.');
  return gercek;
}

function spawnKomut(spawn, program, argumanlar, secenekler = {}) {
  return spawn(program, argumanlar, { ...secenekler, shell: false, stdio: ['pipe', 'pipe', 'pipe'] });
}

function kisaYol(ev, yol) {
  if (!yol) return yol;
  return yol.startsWith(ev + path.sep) ? '~/' + yol.slice(ev.length + 1) : yol;
}

function claudeAyarlari(oturum, k) {
  const ofis = k ? kisaYol(k.ev, k.ofis) : '~/.han-office';
  const cfg = k ? kisaYol(k.ev, k.configKok) : '~/.config/han-office';
  const yollar = ['//**/.env*', cfg + '/**', '~/.ssh/**', '~/.aws/**',
    ofis + '/oturumlar.json', ofis + '/komuta-cikti/**', ofis + '/sohbet/*.jsonl'];
  const engeller = yollar.flatMap(yol => ['Read(' + yol + ')', 'Edit(' + yol + ')']);
  if (oturum) engeller.push('Edit(' + ofis + '/sohbet/ekler/**)');
  const ayar = {
    permissions: { deny: engeller },
    sandbox: { enabled: true, failIfUnavailable: true, allowUnsandboxedCommands: false,
      filesystem: { denyRead: yollar, denyWrite: [ofis, cfg] } },
    disableClaudeAiConnectors: true,
  };
  return ['--settings', JSON.stringify(ayar), '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}'];
}

function sqlYolu(k, deger, klasor) {
  goreli(deger);
  const onek = 'supabase/' + klasor + '/';
  iste(deger.startsWith(onek) && deger.endsWith('.sql') && iceride(k.proje, deger), 'Var olan bir SQL dosyasının proje içindeki yolunu yazalım.');
  return deger;
}

function worktree(k, ad) {
  const yol = iceride(path.dirname(k.proje), k.worktreeOnek + ad, 'dizin');
  iste(yol, 'İşçinin çalışma klasörü henüz hazır değil.', 404);
  return yol;
}

function git(k, cwd, args, secenek) {
  return k.komut('git', ['--literal-pathspecs', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-C', cwd, ...args],
    { cwd, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' }, ...secenek });
}

async function temiz(k, cwd) {
  const sonuc = await git(k, cwd, ['status', '--porcelain', '--untracked-files=all'], { sessiz: true });
  iste(!sonuc.kesik && !sonuc.cikti.trim(), 'Çalışma klasöründe kaydedilmemiş değişiklikler var. Önce onları gözden geçirelim.', 409);
}

async function main(k) {
  const sonuc = await git(k, k.proje, ['symbolic-ref', '--quiet', 'HEAD'], { sessiz: true, izin: [1] });
  iste(sonuc.cikti.trim() === 'refs/heads/main', 'Proje klasöründe main açık olmalı.', 409);
}

function regexKacis(metin) {
  return metin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function dalDeseni(ad) {
  // Doğrulanmış adın tireleri POSIX ERE sınıfında düz karakterdir.
  return ad.replaceAll('-', '[-]');
}

function isciDeseni(ad = '[a-z0-9][a-z0-9-]{1,40}') {
  return '(^|[[:space:]/])bash[[:space:]]+([^[:space:]]*/)?codex-isci[.]sh[[:space:]]+(basit|orta|ust)[[:space:]]+'
    + ad + '([[:space:]]|$)';
}

async function calisanlar(k, ad) {
  const sonuc = await k.komut('/usr/bin/pgrep', ['-f', '-l', isciDeseni(ad ? dalDeseni(ad) : undefined)], { sessiz: true, izin: [1] });
  return [...new Set([...sonuc.cikti.matchAll(/(?:^|[\s/])codex-isci\.sh\s+(?:basit|orta|ust)\s+([a-z0-9][a-z0-9-]{1,40})(?=\s|$)/gm)]
    .map(es => es[1]).filter(ad => DAL.test(ad)))];
}

async function disIsciGruplari(k, ad) {
  const arama = await k.komut('/usr/bin/pgrep', ['-f', isciDeseni(dalDeseni(ad))], { sessiz: true, izin: [1] });
  const gruplar = new Set();
  for (const pid of arama.cikti.trim().split(/\s+/).filter(s => /^[1-9]\d{0,9}$/.test(s))) {
    const ps = () => k.komut('/bin/ps', ['-ww', '-p', pid, '-o', 'pgid=', '-o', 'uid=', '-o', 'lstart=', '-o', 'command='], { sessiz: true, izin: [1] });
    const ilk = (await ps()).cikti.trim();
    const m = /^(\d+)\s+(\d+)\s+\S+\s+\S+\s+\d+\s+\S+\s+\d{4}\s+(.*)$/.exec(ilk);
    // Dışarıdan yalnız doğrulanabilen, kendi grubunun başındaki işçiyi durdur.
    if (!m || m[1] !== pid || Number(m[2]) !== process.getuid() || Number(pid) <= 1) continue;
    const betik = 'scripts/codex-isci.sh';
    const komut = /^(?:\/bin\/)?bash\s+(.+?)\s+(?:basit|orta|ust)\s+([a-z0-9-]+)(?:\s|$)/.exec(m[3]);
    if (!komut || komut[2] !== ad || ![betik, path.join(k.proje, betik)].includes(komut[1])) continue;
    const cwd = await k.komut('/usr/sbin/lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], { sessiz: true, izin: [1] });
    if (!cwd.cikti.split('\n').includes('n' + k.proje) || !iceride(k.proje, betik)) continue;
    if ((await ps()).cikti.trim() === ilk) gruplar.add(Number(pid));
  }
  return [...gruplar];
}

async function glmSayisi(k) {
  const glmModel = k.glmAyar.model;
  const desen = '(^|[[:space:]/])codex[[:space:]]+exec.*[[:space:]]' + glmModel.replaceAll('.', '[.]') + '([[:space:]]|$)';
  const sonuc = await k.komut('/usr/bin/pgrep', ['-f', '-l', desen], { sessiz: true, izin: [1] });
  const dallar = new Set(k.glmDallari);
  let adsiz = 0;
  const wtDesen = new RegExp('(?:^|\\s)-C\\s+[^\\s]*\\/' + regexKacis(k.worktreeOnek) + '([a-z0-9][a-z0-9-]{1,40})(?=\\s|$)');
  for (const satir of sonuc.cikti.trim().split('\n').filter(Boolean)) {
    const ad = wtDesen.exec(satir)?.[1];
    if (ad) dallar.add(ad);
    else adsiz++;
  }
  return dallar.size + adsiz;
}

function raporDosyasi(k, ad, dosya) {
  return iceride(k.isciKok, ad + '/' + dosya);
}

function kabulRaporu(k, ad) {
  const rapor = oku(raporDosyasi(k, ad, 'kabul.txt'), { kanit: true });
  iste(/^KABUL \(\d+ dosya değişti\)/.test(rapor), 'Bu dal için önce KABUL raporunun gelmesini bekleyelim.', 409);
  const ayirac = '\nDeğişen dosyalar:\n';
  const i = rapor.lastIndexOf(ayirac);
  iste(i >= 0, 'Kabul raporunda dosya listesi yok.', 409);
  const dosyalar = rapor.slice(i + ayirac.length).split('\n').filter(Boolean);
  iste(dosyalar.length && dosyalar.length <= 200 && new Set(dosyalar).size === dosyalar.length, 'Kabul raporundaki dosya listesini kontrol edelim.', 409);
  for (const dosya of dosyalar) {
    goreli(dosya);
    iste(!/(^|\/)(GOREVLER\.md|CLAUDE\.md|graphify-out|_arsiv)(\/|$)/i.test(dosya)
      && !dosya.toLowerCase().startsWith('ios/ekran/'), 'Kabul listesinde korunan bir dosya var.');
  }
  return { rapor, dosyalar };
}

function kuyruk(k) {
  const kok = iceride(k.isciKok, 'glm-kuyruk', 'dizin');
  return kok ? fs.readdirSync(kok, { withFileTypes: true }).filter(g => g.isFile() && KUYRUK_DOSYASI.test(g.name))
    .map(g => g.name).sort() : [];
}

function glmMi(k, saglayici) {
  return saglayici === 'glm' || saglayici === k.glmAyar.saglayici;
}

async function isciBaslat(k, a, brifYolu) {
  iste(!k.dalKilitleri.has(a.dal), 'Bu dalda onaylı işlem sürüyor.', 409);
  iste(!k.isciler.has(a.dal), 'Bu dalın işi zaten sürüyor.', 409);
  k.isciler.set(a.dal, k.id);
  const glm = glmMi(k, a.saglayici);
  if (glm) k.glmDallari.add(a.dal);
  try {
    if (glm) iste(await glmSayisi(k) <= 2, 'İki GLM işi sürüyor. Yeni işi kuyruğa alabiliriz.', 409);
    const calisan = await calisanlar(k, a.dal);
    iste(!calisan.length, 'Bu dalın işi zaten sürüyor.', 409);
    if (!brifYolu) {
      dizinMutlak(k.isciKok);
      brifYolu = path.join(k.isciKok, 'brif-ofis-' + a.dal + '.md');
      const gecici = brifYolu + '.' + k.id;
      yaz(gecici, a.brif + '\n', fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL);
      try { fs.renameSync(gecici, brifYolu); }
      finally { if (fs.existsSync(gecici)) fs.unlinkSync(gecici); }
    }
    const env = { ...process.env };
    delete env.CODEX_SAGLAYICI;
    delete env.CODEX_MODEL;
    const glmEnv = {
      CODEX_TAKILMA_DK: String(k.glmAyar.takilmaDk || '45'),
      CODEX_LIMIT_ATLA: String(k.glmAyar.limitAtla || '1'),
      CODEX_SAGLAYICI: k.glmAyar.saglayici,
      CODEX_MODEL: k.glmAyar.model,
    };
    Object.assign(env, glm ? glmEnv : { CODEX_MODEL: a.model || k.codexModeller[a.seviye] });
    return await k.komut('/usr/bin/caffeinate', ['-i', '/bin/bash', path.join(k.proje, 'scripts/codex-isci.sh'),
      a.seviye, a.dal, brifYolu, 'main'], { env, detached: true, basladi: pid => k.isciGruplari.set(a.dal, pid) });
  } finally {
    k.isciGruplari.delete(a.dal);
    k.isciler.delete(a.dal);
    k.glmDallari.delete(a.dal);
  }
}

async function kabulPlani(k, a) {
  iste(!k.isciler.has(a.dal) && !(await calisanlar(k, a.dal)).length, 'İşçi tamamlanınca kabulü açabiliriz.', 409);
  const cwd = worktree(k, a.dal);
  const { rapor, dosyalar } = kabulRaporu(k, a.dal);
  const ref = await git(k, cwd, ['symbolic-ref', '--quiet', 'HEAD'], { sessiz: true, izin: [1] });
  iste(ref.cikti.trim() === 'refs/heads/' + a.dal, 'İşçinin klasörü farklı bir dalda açık.', 409);
  const icerikler = dosyalar.map(dosya => {
    const dosyaYolu = iceride(cwd, dosya);
    iste(dosyaYolu || !fs.lstatSync(path.join(cwd, dosya), { throwIfNoEntry: false }),
      'Kabul listesinde güvenli biçimde açılamayan bir dosya var.', 409);
    return dosyaYolu ? k.ozet(oku(dosyaYolu, { kanit: true, sinir: 16 * 1024 * 1024, bayt: true })) : null;
  });
  const head = await git(k, cwd, ['rev-parse', 'HEAD'], { sessiz: true });
  const fark = await git(k, cwd, ['diff', '--no-ext-diff', '--no-textconv', '--binary', 'HEAD', '--', ...dosyalar], { sessiz: true });
  const durum = await git(k, cwd, ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--', ...dosyalar], { sessiz: true });
  iste(!fark.kesik && !durum.kesik && durum.cikti, 'Kabul listesinde kaydedilecek değişiklik bulunamadı veya fark çok büyük.', 409);
  const degisen = new Set(durum.cikti.split('\0').filter(Boolean).map(s => s.slice(3)));
  const yollar = dosyalar.filter(d => degisen.has(d));
  iste(yollar.length === degisen.size && yollar.length, 'Kabul raporunda bir dosya yerine klasör görünüyor.', 409);
  const imza = [rapor, head.cikti, fark.cikti, durum.cikti, icerikler];
  const izinliModeller = [...Object.values(k.codexModeller), k.glmAyar.model];
  const modelDesen = new RegExp('(?:^|\\n)(?:Model:\\s*|codex:\\s*)(' + izinliModeller.map(regexKacis).join('|') + ')\\b', 'im');
  const raporModeli = modelDesen.exec(rapor + '\n' + oku(raporDosyasi(k, a.dal, 'calis.log')))?.[1];
  const kayit = oku(iceride(k.ofis, 'komuta.log'), { kuyruk: true }).split('\n').reverse().map(satir => {
    try { return JSON.parse(satir); } catch { return null; }
  }).find(g => g?.islem === 'isci-baslat' && g.cikis === 0 && g.argumanlar.dal === a.dal);
  const kayitModeli = kayit && glmMi(k, kayit.argumanlar.saglayici) ? k.glmAyar.model
    : kayit?.argumanlar.model || k.codexModeller[kayit?.argumanlar.seviye];
  const model = raporModeli || kayitModeli || a.model;
  iste(izinliModeller.includes(model), 'Bu işin Codex modelini seçelim.', 409);
  const mesaj = a.mesaj.replace(/^.*Co-Authored-By:.*$/gim, '').trim() + ' (Codex ' + model + ')';
  return { cwd, yollar, mesaj, imza: k.ozet(JSON.stringify([...imza, mesaj])) };
}

const islemler = {
  'isci-baslat': {
    dogrula: (a, k) => {
      const seviye = a.seviye;
      const saglayici = a.saglayici ?? 'codex';
      iste(typeof seviye === 'string' && Object.hasOwn(k.codexModeller, seviye) && ['codex', 'glm', k.glmAyar.saglayici].includes(saglayici));
      iste(a.model === undefined || Object.values(k.codexModeller).includes(a.model));
      return { dal: dal(a.dal), seviye, saglayici, model: a.model, brif: metin(a.brif) };
    },
    arka: true,
    calistir: isciBaslat,
  },
  'isci-durdur': {
    dogrula: a => ({ dal: dal(a.dal) }),
    calistir: async (k, a) => {
      const grup = k.isciGruplari.get(a.dal);
      const gruplar = grup ? [grup] : await disIsciGruplari(k, a.dal);
      let gonderildi = false;
      for (const pid of gruplar) {
        try { k.sinyal(-pid, 'SIGTERM'); gonderildi = true; }
        catch (err) { if (err.code !== 'ESRCH') throw err; }
      }
      return { mesaj: gonderildi ? 'İşçiye durma isteği ulaştı.' : 'Bu dalda güvenle durdurabileceğimiz bir işçi görünmüyor.' };
    },
  },
  'isci-rapor': {
    oku: true, dogrula: a => ({ dal: dal(a.dal) }),
    calistir: async (k, a) => {
      const kabul = oku(raporDosyasi(k, a.dal, 'kabul.txt')).split('\n').slice(0, 40).join('\n');
      const son = oku(raporDosyasi(k, a.dal, 'son.md'));
      const cwd = iceride(path.dirname(k.proje), k.worktreeOnek + a.dal, 'dizin');
      const [durum, fark] = cwd ? await Promise.all([
        git(k, cwd, ['status', '--short'], { sessiz: true }),
        git(k, cwd, ['diff', '--no-ext-diff', '--no-textconv', '--stat', 'HEAD'], { sessiz: true }),
      ]) : [{ cikti: '' }, { cikti: '' }];
      return { kabul, son, durum: durum.cikti, fark: fark.cikti };
    },
  },
  'isci-diff': {
    oku: true, dogrula: a => ({ dal: dal(a.dal), dosya: goreli(a.dosya) }),
    calistir: async (k, a) => {
      const cwd = worktree(k, a.dal);
      const mevcut = path.join(cwd, a.dosya);
      const bilgi = fs.lstatSync(mevcut, { throwIfNoEntry: false });
      iste(!bilgi || iceride(cwd, a.dosya), 'Bu dosya çalışma klasöründe güvenli biçimde açılamadı.');
      const yollar = await git(k, cwd, ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z', 'HEAD', '--', a.dosya], { sessiz: true });
      iste(!yollar.kesik && yollar.cikti.split('\0').filter(Boolean).every(yol => yol === a.dosya), 'Fark için tek bir dosya yolu yazalım.');
      let sonuc = await git(k, cwd, ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', 'HEAD', '--', a.dosya], { sessiz: true });
      if (!sonuc.cikti && bilgi) {
        const yeni = await git(k, cwd, ['ls-files', '--others', '--exclude-standard', '--', a.dosya], { sessiz: true });
        if (yeni.cikti) sonuc = await git(k, cwd, ['diff', '--no-ext-diff', '--no-textconv', '--no-index', '--', '/dev/null', a.dosya], { sessiz: true, izin: [1] });
      }
      return { cikti: sonuc.cikti, kesik: sonuc.kesik };
    },
  },
  'glm-ekle': {
    dogrula: a => ({
      dal: dal(a.dal), brif: metin(a.brif), yol: metin(a.yol, 2048).trim().split(/ +/).map(yol => {
        iste(/^[A-Za-z0-9_/.-]+$/.test(yol) && !yol.startsWith('-'));
        goreli(yol.replace(/\/$/, ''));
        return yol;
      }).join(' '),
    }),
    calistir: (k, a) => {
      const kok = dizin(dizinMutlak(k.isciKok), 'glm-kuyruk');
      const liste = kuyruk(k);
      iste(!liste.some(ad => KUYRUK_DOSYASI.exec(ad)[2] === a.dal), 'Bu dal zaten GLM kuyruğunda.', 409);
      iste(liste.length < 99, 'Kuyruk dolu. Önce sıradaki işlerden birini tamamlayalım.', 409);
      let no = liste.length ? Number(liste.at(-1).slice(0, 2)) + 1 : 1;
      if (no > 99) {
        islemler['glm-sirala'].calistir(k, { liste });
        no = liste.length + 1;
      }
      const dosya = String(no).padStart(2, '0') + '-' + a.dal + '.md';
      yaz(path.join(kok, dosya), '# yol: ' + a.yol + '\n' + a.brif + '\n', fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL);
      return { dosya };
    },
  },
  'glm-sirala': {
    dogrula: a => {
      iste(Array.isArray(a.liste) && a.liste.length <= 99 && a.liste.every(ad => typeof ad === 'string' && KUYRUK_DOSYASI.test(ad)));
      return { liste: a.liste };
    },
    calistir: (k, a) => {
      const varOlan = kuyruk(k);
      iste(varOlan.join('\n') === [...a.liste].sort().join('\n'), 'Kuyruk yeni değişti. Güncel sırayla tekrar deneyelim.', 409);
      const kok = dizin(dizinMutlak(k.isciKok), 'glm-kuyruk');
      const plan = a.liste.map((ad, i) => {
        const kaynak = iceride(kok, ad);
        iste(kaynak, 'Kuyruk yeni değişti. Güncel sırayla tekrar deneyelim.', 409);
        return { kaynak, gecici: path.join(kok, '.sirala-' + k.id + '-' + i),
          hedef: path.join(kok, String(i + 1).padStart(2, '0') + '-' + ad.slice(3)), durum: 'kaynak' };
      });
      try {
        for (const g of plan) { fs.renameSync(g.kaynak, g.gecici); g.durum = 'gecici'; }
        for (const g of plan) { fs.renameSync(g.gecici, g.hedef); g.durum = 'hedef'; }
      } catch (err) {
        for (const g of plan.filter(g => g.durum === 'hedef')) { fs.renameSync(g.hedef, g.gecici); g.durum = 'gecici'; }
        for (const g of plan.filter(g => g.durum === 'gecici')) fs.renameSync(g.gecici, g.kaynak);
        throw err;
      }
      return { kuyruk: kuyruk(k) };
    },
  },
  'glm-sil': {
    dogrula: a => { iste(typeof a.dosya === 'string' && KUYRUK_DOSYASI.test(a.dosya)); return { dosya: a.dosya }; },
    calistir: (k, a) => {
      const dosya = iceride(k.isciKok, 'glm-kuyruk/' + a.dosya);
      iste(dosya, 'İş kuyrukta görünmüyor.', 404);
      fs.unlinkSync(dosya);
      return { mesaj: 'İş kuyruktan çıkarıldı.' };
    },
  },
  'glm-daemon-baslat': {
    dogrula: () => ({}),
    calistir: async k => {
      const sonuc = await k.komut('/usr/bin/pgrep', ['-f', '(^|[[:space:]/])glm-daemon[.]sh([[:space:]]|$)'], { sessiz: true, izin: [1] });
      iste(sonuc.kod === 1, 'Eski GLM kuyruğu çalışıyor. Sıra çakışmasın diye önce onu kapatalım.', 409);
      k.glm.baslat();
      return { mesaj: 'GLM kuyruğu çalışıyor.' };
    },
  },
  'glm-daemon-durdur': {
    dogrula: () => ({}),
    calistir: k => { k.glm.durdur(); return { mesaj: 'Kuyruktan yeni iş alınması durdu.' }; },
  },
  'claude-is': {
    dogrula: (a, k) => {
      iste(typeof a.model === 'string' && Object.hasOwn(k.claudeModeller, a.model) && typeof a.yazabilir === 'boolean');
      return { model: a.model, istem: metin(a.istem), yazabilir: a.yazabilir };
    },
    arka: true,
    calistir: async (k, a) => {
      const cwd = a.yazabilir ? path.join(path.dirname(k.proje), k.claudeWorktreeOnek + k.id) : k.proje;
      if (a.yazabilir) await git(k, k.proje, ['worktree', 'add', '-b', 'ofis-claude-' + k.id, cwd, 'refs/heads/main']);
      return k.komut('claude', ['-p', '--model', k.claudeModeller[a.model], '--output-format', 'text',
        '--permission-mode', a.yazabilir ? 'acceptEdits' : 'plan', ...claudeAyarlari(null, k)], { cwd, stdin: a.istem });
    },
  },
  'sefe-not': {
    dogrula: a => ({ metin: metin(a.metin) }),
    calistir: (k, a) => {
      yaz(path.join(k.ofis, 'sefe-notlar.jsonl'), JSON.stringify({ zaman: k.zaman(), metin: k.maskele(a.metin), okundu: false }) + '\n');
      return { mesaj: 'Not şefin masasında.' };
    },
  },
  'kabul-et': {
    dogrula: (a, k) => {
      const mesaj = metin(a.mesaj, 2000).trim();
      iste(!/(?:claude|co-authored-by)/i.test(mesaj), 'Kabul mesajında yalnız değişikliğin özeti olsun.');
      iste(a.model === undefined || [...Object.values(k.codexModeller), k.glmAyar.model].includes(a.model));
      return { dal: dal(a.dal), mesaj, model: a.model };
    },
    onizle: async (k, a) => {
      const plan = await kabulPlani(k, a);
      return { dokum: [a.dal + ' dalında şu dosyalar kaydedilecek:', ...plan.yollar, plan.mesaj], imza: plan.imza };
    },
    calistir: async (k, a, onay) => {
      const plan = await kabulPlani(k, a);
      iste(plan.imza === onay.imza, 'Kabul dosyaları önizlemeden sonra değişti. Bir daha gözden geçirelim.', 409);
      const yeni = await git(k, plan.cwd, ['ls-files', '--others', '--exclude-standard', '-z', '--', ...plan.yollar], { sessiz: true });
      const yeniYollar = yeni.cikti.split('\0').filter(Boolean);
      iste(!yeni.kesik && yeniYollar.every(yol => plan.yollar.includes(yol)), 'Yeni dosya listesi değişti. Önizlemeyi yeniden açalım.', 409);
      if (yeniYollar.length) await git(k, plan.cwd, ['add', '--intent-to-add', '--', ...yeniYollar]);
      try { return await git(k, plan.cwd, ['commit', '--only', '-m', plan.mesaj, '--', ...plan.yollar]); }
      catch (err) {
        if (yeniYollar.length) await git(k, plan.cwd, ['reset', '-q', 'HEAD', '--', ...yeniYollar]);
        throw err;
      }
    },
  },
  birlestir: {
    dogrula: a => ({ dal: dal(a.dal) }),
    onizle: async (k, a) => {
      await birlestirmeHazir(k, a.dal);
      const [taban, hedef] = await dalUclari(k, a.dal);
      const fark = await git(k, k.proje, ['diff', '--no-ext-diff', '--no-textconv', '--name-only', '-z',
        taban + '...' + hedef, '--'], { sessiz: true });
      iste(!fark.kesik, 'Değişen dosya listesi çok uzun. Dalı gözden geçirelim.', 409);
      const dosyalar = fark.cikti.split('\0').filter(Boolean);
      const build = dosyalar.some(f => !/^(ios\/|docs\/|[^/]+\.md$)/.test(f));
      const testDosyalari = dosyalar.filter(f => /(?:^|\/)(?:__tests__|tests?|specs?|fixtures)(?:\/|$)|(?:^|[.-])(?:test|spec|vitest|jest|eslint|next)(?:[.-]|$)|(?:^|\/)(?:package[^/]*\.json|npm-shrinkwrap\.json|\.npmrc|[^/]*lock[^/]*)$/i.test(f));
      return { taban, hedef, build, dosyalar: testDosyalari, sha: { main: taban, [a.dal]: hedef }, dokum: [
        a.dal + ' dalı geçici çalışma ağacında birleştirilecek.',
        'Bu dalın test kodu Mac’inde çalışacak. Ağ erişimi kapalı, ortamda yalnız PATH, HOME ve LANG var.',
        'Kontroller: npm test, npm run lint' + (build ? ', npm run build' : ''),
      ] };
    },
    calistir: async (k, a, onay) => {
      await birlestirmeHazir(k, a.dal);
      await uclariDogrula(k, a.dal, onay);
      const kok = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'komuta-birlestir-'));
      const cwd = path.join(kok, 'worktree');
      try {
        // main başka bir çalışma ağacında açık. Aynı onaylı tabanı detached aç.
        await git(k, k.proje, ['worktree', 'add', '--detach', cwd, onay.taban]);
        await git(k, cwd, ['merge', '--no-ff', '-m', a.dal + ' dalını main ile birleştir', onay.hedef]);
        const sha = await gitSha(k, cwd, 'HEAD');
        await temiz(k, cwd);
        await birlestirmeTestleri(k, cwd, kok, onay.build);
        iste(await gitSha(k, cwd, 'HEAD') === sha, 'Test edilen kayıt değişti. Yeni önizleme açalım.', 409);
        await temiz(k, cwd);
        await uclariDogrula(k, a.dal, onay);
        await main(k);
        await temiz(k, k.proje);
        await git(k, k.proje, ['merge', '--ff-only', '--no-overwrite-ignore', sha]);
        return { mesaj: 'Kontroller tamamlandı ve test edilen kayıt main dalına alındı.' };
      } catch (err) {
        if (err instanceof Hata && err.kod === 409) throw err;
        throw Object.assign(new Hata(409, 'Geçici çalışma ağacındaki işlem aksadı. Ayrıntılar işlem çıktısında.'), { cikis: err.cikis ?? 1 });
      } finally {
        try {
          if (fs.existsSync(cwd)) await git(k, k.proje, ['worktree', 'remove', '--force', cwd]);
          else await git(k, k.proje, ['worktree', 'remove', '--force', cwd], { izin: [128] });
        } finally { fs.rmSync(kok, { recursive: true, force: true }); }
      }
    },
  },
  push: {
    dogrula: () => ({}),
    onizle: async k => {
      const ref = await gitSha(k, k.proje, 'refs/heads/main');
      return { ref, sha: { 'Gönderilecek main': ref }, dokum: ['origin/main güncellenecek.'] };
    },
    calistir: async (k, a, onay) => {
      iste(await gitSha(k, k.proje, 'refs/heads/main') === onay.ref, 'main değişti. Yeni önizleme açalım.', 409);
      return git(k, k.proje, ['push', 'origin', onay.ref + ':refs/heads/main']);
    },
  },
  'sql-kanit': sqlKaniti('test'),
  'sql-kanit-canli': sqlKaniti('canli'),
  'migration-canli': {
    dogrula: (a, k) => ({ migration: sqlYolu(k, a.migration, 'migrations') }),
    onizle: (k, a) => ({ dokum: ['Canlı veritabanının yedeği alınacak. Başarılı yedekten sonra saklama süresi dolan eski kopyalar temizlenebilir.', 'Test projesine uygulanacak: ' + a.migration, 'Canlı uygulama şefin elle yaptığı adımdır.'],
      imza: sqlImza(k, [[a.migration, sqlOku(k, a.migration)]]) }),
    calistir: async (k, a, onay) => {
      iste(!CANLI_MIGRATION_ACIK, 'Canlı uygulama için kurulumun şef tarafından güncellenmesi gerekiyor.', 409);
      const sql = [[a.migration, sqlOku(k, a.migration)]];
      iste(sqlImza(k, sql) === onay.imza, 'Migration değişti. Yeni önizleme açalım.', 409);
      return sqlKopyasi(k, 'sql-uygula-test.sh', sql, async (betik, kok) => {
        await k.komut('/bin/bash', ['scripts/yedek/yedek.sh']);
        return k.komut('/bin/zsh', [betik, path.join(kok, a.migration)]);
      });
    },
  },
  deploy: {
    dogrula: () => ({}),
    onizle: async k => {
      const cwd = dagitim(k);
      await temiz(k, cwd);
      const ref = await gitSha(k, cwd, 'refs/remotes/origin/main');
      return { ref, sha: { 'Dağıtılacak origin/main': ref },
        dokum: ['Dağıtım klasöründe onaylanan kayıt açılacak.', 'Vercel üretime dağıtılacak.', 'Sağlık ucu kontrol edilecek.'] };
    },
    calistir: async (k, a, onay) => {
      const cwd = dagitim(k);
      await temiz(k, cwd);
      await git(k, cwd, ['fetch', 'origin']);
      iste(await gitSha(k, cwd, 'refs/remotes/origin/main') === onay.ref, 'origin/main değişti. Yeni önizleme açalım.', 409);
      await temiz(k, cwd);
      await git(k, cwd, ['checkout', '--detach', onay.ref]);
      iste(await gitSha(k, cwd, 'HEAD') === onay.ref, 'Dağıtım kaydı değişti. Yeni önizleme açalım.', 409);
      await temiz(k, cwd);
      await k.komut('npx', ['vercel', 'deploy', '--prod', '--yes'], { cwd });
      const saglikUrl = k.canli?.saglikUrl;
      if (!saglikUrl) return { mesaj: 'Dağıtım tamamlandı (sağlık ucu yapılandırılmamış).' };
      const duman = async url => {
        const r = await k.komut('/usr/bin/curl', ['--disable', '--silent', '--show-error', '--max-time', '20',
          '--retry', '3', '--output', '/dev/null', '--write-out', '%{http_code}', url], { sessiz: true });
        const kod = r.cikti.trim();
        k.not(url + ' · HTTP ' + kod);
        return kod;
      };
      let kod = await duman(saglikUrl);
      if (kod === '404' && k.canli?.yedekSaglikUrl) kod = await duman(k.canli.yedekSaglikUrl);
      iste(/^2[0-9]{2}$/.test(kod), 'Dağıtım yapıldı. Duman isteği aksadı. Ayrıntılar işlem çıktısında.', 502);
      return { mesaj: 'Dağıtım ve duman isteği tamamlandı.' };
    },
  },
  'limit-tazele': {
    dogrula: () => ({}),
    calistir: async k => {
      const betik = path.join(k.toplayiciKok, 'limit-oku.py');
      const sonuc = await k.komut('python3', ['-I', betik], { cwd: k.ofis, sessiz: true });
      let veri;
      try { veri = JSON.parse(sonuc.cikti); } catch { throw new Hata(502, 'Limit verisi okunamadı.'); }
      iste(veri && typeof veri === 'object' && !sonuc.kesik, 'Limit verisi okunamadı.', 502);
      const gecici = path.join(k.ofis, '.limitler-' + k.id);
      yaz(gecici, JSON.stringify(k.temizle(veri)) + '\n', fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL);
      try { fs.renameSync(gecici, path.join(k.ofis, 'limitler.json')); }
      finally { if (fs.existsSync(gecici)) fs.unlinkSync(gecici); }
      return { mesaj: 'Limitler güncellendi.' };
    },
  },
  durum: {
    oku: true, dogrula: () => ({}),
    calistir: async k => {
      const disa = await calisanlar(k);
      const ust = path.dirname(k.proje);
      const onek = k.worktreeOnek;
      const adaylar = fs.existsSync(ust)
        ? fs.readdirSync(ust, { withFileTypes: true })
          .filter(g => g.isDirectory() && g.name.startsWith(onek)).map(g => g.name.slice(onek.length))
          .filter(ad => DAL.test(ad) && !k.isciler.has(ad) && !disa.includes(ad))
        : [];
      const kabul = [];
      for (const ad of adaylar) {
        if (!/^KABUL \(/.test(oku(raporDosyasi(k, ad, 'kabul.txt'), { sinir: 512 }))) continue;
        const cwd = worktree(k, ad);
        const sonuc = await git(k, cwd, ['status', '--porcelain', '--untracked-files=all'], { sessiz: true, izin: [128] });
        const birlesti = !sonuc.cikti && sonuc.kod === 0
          ? await git(k, k.proje, ['merge-base', '--is-ancestor', 'refs/heads/' + ad, 'refs/heads/main'], { sessiz: true, izin: [1, 128] })
          : null;
        if (sonuc.kod === 0 && (!birlesti || birlesti.kod === 1)) kabul.push({ dal: ad, kayitli: Boolean(birlesti) });
      }
      const gunluk = oku(iceride(k.ofis, 'komuta.log'), { kuyruk: true }).trim().split('\n').filter(Boolean).slice(-20);
      return { isciler: [...new Set([...disa, ...k.isciler.keys()])].map(ad => ({ dal: ad, id: k.isciler.get(ad) })),
        kuyruk: kuyruk(k), glm: k.glm.acik(), kabul, gunluk, isler: k.isListesi() };
    },
  },
};

function tamSha(sha) {
  iste(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha ?? ''), 'Git kaydını doğrulayamadık.', 409);
  return sha;
}

async function gitSha(k, cwd, ref) {
  const r = await git(k, cwd, ['rev-parse', '--verify', ref], { sessiz: true, izin: [128] });
  return tamSha(r.cikti.trim());
}

async function dalUclari(k, ad) {
  const refs = await git(k, k.proje, ['rev-parse', 'refs/heads/main', 'refs/heads/' + ad], { sessiz: true, izin: [128] });
  const [taban, hedef] = refs.cikti.trim().split('\n');
  return [tamSha(taban), tamSha(hedef)];
}

async function uclariDogrula(k, ad, onay) {
  const [taban, hedef] = await dalUclari(k, ad);
  iste(taban === onay.taban && hedef === onay.hedef, 'Dal önizlemeden sonra değişti. Yeni önizleme açalım.', 409);
}

async function birlestirmeHazir(k, ad) {
  await main(k);
  await temiz(k, k.proje);
  iste(!k.isciler.has(ad) && !(await calisanlar(k, ad)).length, 'İşçi tamamlanınca dalı birleştirebiliriz.', 409);
  const cwd = iceride(path.dirname(k.proje), k.worktreeOnek + ad, 'dizin');
  if (cwd) await temiz(k, cwd);
}

async function birlestirmeTestleri(k, cwd, kok, build) {
  const home = dizin(kok, 'ev');
  const cache = path.join(k.ev, '.npm', '_cacache');
  const env = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: home, LANG: process.env.LANG || 'en_US.UTF-8' };
  const nodeKok = path.dirname(path.dirname(fs.realpathSync(process.execPath)));
  const kokKural = yol => '(subpath ' + JSON.stringify(yol) + ')';
  const profil = [
    '(version 1)', '(allow default)', '(deny network*)',
    '(deny file-read* ' + kokKural(k.ev) + ')',
    '(allow file-read* ' + [kok, nodeKok, cache].map(kokKural).join(' ') + ')',
    '(deny file-read* (regex #"(^|/)\\.env[^/]*(/|$)"))',
    '(deny file-write*)',
    '(allow file-write* ' + kokKural(kok) + ' (literal "/dev/null"))',
  ].join('\n');
  const npm = args => k.komut('/usr/bin/sandbox-exec', ['-p', profil, 'npm', ...args], { cwd, env });
  if (fs.existsSync(path.join(cwd, 'package-lock.json')) || fs.existsSync(path.join(cwd, 'npm-shrinkwrap.json'))) {
    // Var olan npm önbelleği salt okunur. npm geçici HOME altındaki kopyayı kullanır.
    if (fs.existsSync(cache)) {
      const hedef = dizin(home, 'npm-cache');
      await k.komut('/usr/bin/sandbox-exec', ['-p', profil, '/bin/cp', '-R', cache, path.join(hedef, '_cacache')], { cwd, env });
    }
    await npm(['ci', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--cache', path.join(home, 'npm-cache')]);
  }
  for (const test of [['test'], ['run', 'lint'], ...(build ? [['run', 'build']] : [])]) await npm(test);
}

function sqlOku(k, yol) {
  const acilan = dosyaAc(k.proje, yol);
  iste(acilan, 'SQL dosyası artık görünmüyor.', 409);
  return oku(acilan.fd, { kanit: true, sinir: 4 * 1024 * 1024, bayt: true });
}

function sqlImza(k, sql) {
  return k.ozet(JSON.stringify(sql.map(([yol, bayt]) => [yol, k.ozet(bayt)])));
}

function kanitDosyalari(k, a) {
  const sql = ['supabase/tests/_yardimci.sql', a.migration, a.test].filter(Boolean)
    .map(yol => [yol, sqlOku(k, yol)]);
  sql.forEach(([, bayt], i) => {
    const uyari = 'SQL dosyasını UTF-8 olarak kontrol edelim.';
    let metin;
    try { metin = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bayt); }
    catch { throw new Hata(400, uyari); }
    iste(!/\u0000|^\uFEFF/.test(metin), uyari);
    kanitSozdizimi(metin, i > 0);
  });
  return sql;
}

async function sqlKopyasi(k, ad, sql, calistir) {
  const kok = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'komuta-sql-'));
  const betikYolu = 'scripts/' + ad;
  try {
    const acilan = dosyaAc(k.proje, betikYolu);
    iste(acilan, 'Proje SQL betiği bulunamadı.', 409);
    const betik = oku(acilan.fd, { kanit: true, bayt: true });
    for (const [yol, bayt] of [[betikYolu, betik], ...sql]) {
      const dizinYolu = dizin(kok, path.dirname(yol));
      yaz(path.join(dizinYolu, path.basename(yol)), bayt, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL);
    }
    return await calistir(path.join(kok, betikYolu), kok);
  } finally { fs.rmSync(kok, { recursive: true, force: true }); }
}

function sqlKaniti(hedef) {
  return {
    dogrula: (a, k) => ({ migration: a.migration ? sqlYolu(k, a.migration, 'migrations') : undefined,
      test: sqlYolu(k, a.test, 'tests') }),
    onizle: (k, a) => ({
      dokum: [(hedef === 'test' ? 'Test' : 'Canlı') + ' projesinde SQL kanıtı çalışacak.',
        'Değişiklikler geri alınır ama sequence gibi bazı etkiler geri alınmaz.', ...[a.migration, a.test].filter(Boolean)],
      imza: sqlImza(k, kanitDosyalari(k, a)),
    }),
    calistir: (k, a, onay) => {
      const sql = kanitDosyalari(k, a);
      iste(sqlImza(k, sql) === onay.imza, 'SQL dosyası değişti. Yeni önizleme açalım.', 409);
      return sqlKopyasi(k, 'sql-kanit.sh', sql, (betik, kok) =>
        k.komut('/bin/zsh', [betik, hedef, ...sql.slice(1).map(([yol]) => path.join(kok, yol))],
          { env: { ...process.env, TMPDIR: kok, PSQLRC: '/dev/null' } }));
    },
  };
}

// Kaynak betiğin sildiği yalın işlem satırları dışında, sarmalı delen SQL ve psql
// istemci yönergelerini reddet. Alıntılar, iç içe yorumlar ve dollar-quote gövdeler
// içerik olarak kalır; gerçek SQL ayrıştırmasını PostgreSQL yapar.
function kanitSozdizimi(metin, yaliniSil) {
  const sql = yaliniSil ? metin.replace(/^[\t ]*(begin|commit|rollback)[\t ]*(transaction|work)?[\t ]*;[\t \r]*$/gim, '') : metin;
  const token = /\s+|--[^\r\n]*|\/\*|(?:[eE])?'|"|\$(?:[a-zA-Z_][a-zA-Z_0-9]*)?\$|[a-zA-Z_][a-zA-Z_0-9$]*|::|[\s\S]/gy;
  let ilk = true;
  let onceki = '';
  const ret = () => { throw new Hata(400, 'SQL kanıtında işlem sarmalının dışında çalışan bir yönerge var. Dosyayı gözden geçirelim.'); };
  while (token.lastIndex < sql.length) {
    const parca = token.exec(sql)[0];
    if (!parca.trim() || parca.startsWith('--')) continue;
    if (parca === '/*') {
      let derinlik = 1;
      const yorum = /\/\*|\*\//g;
      yorum.lastIndex = token.lastIndex;
      while (derinlik) {
        const es = yorum.exec(sql);
        if (!es) ret();
        derinlik += es[0] === '/*' ? 1 : -1;
      }
      token.lastIndex = yorum.lastIndex;
      continue;
    }
    if (parca.startsWith('$') && parca.endsWith('$') && parca.length > 1) {
      const son = sql.indexOf(parca, token.lastIndex);
      if (son < 0) ret();
      token.lastIndex = son + parca.length;
    } else if (parca.endsWith("'") || parca === '"') {
      const tirnak = parca.at(-1);
      for (;;) {
        const harf = sql[token.lastIndex++];
        if (harf === undefined) ret();
        if (harf === '\\' && tirnak === "'") {
          if (parca.length === 2) { token.lastIndex++; continue; }
          if (sql[token.lastIndex] === "'") ret();
        }
        if (harf !== tirnak) continue;
        if (sql[token.lastIndex] !== tirnak) break;
        token.lastIndex++;
      }
    } else {
      const kelime = parca.toUpperCase();
      if (parca === '\\' || parca === ':' || kelime === 'STANDARD_CONFORMING_STRINGS'
        || (ilk && /^(BEGIN|COMMIT|ROLLBACK|ABORT|END|START|PREPARE|COPY|DISCARD|CALL)$/.test(kelime))
        || (onceki === 'SET' && kelime === 'TRANSACTION')) ret();
      onceki = kelime;
    }
    ilk = parca === ';';
  }
}

function dagitim(k) {
  iste(k.dagitimKok, 'Dağıtım klasörü yapılandırılmamış.', 404);
  const ust = path.dirname(k.dagitimKok);
  const ad = path.basename(k.dagitimKok);
  const cwd = iceride(ust, ad, 'dizin');
  iste(cwd, 'Dağıtım klasörü henüz hazır değil.', 404);
  return cwd;
}

// Sıralama, silme ve kuyruktan alma aynı Node sürecinde gerçekleşir.
function glmYonetimi(k, baslat) {
  let zamanlayici;
  let taraniyor = false;
  let nesil = 0;
  const tara = async () => {
    if (!zamanlayici || taraniyor || k.glmDallari.size >= 2) return;
    taraniyor = true;
    const suAn = nesil;
    try {
      const kamu = k.baglam();
      const eski = await kamu.komut('/usr/bin/pgrep', ['-f', '(^|[[:space:]/])glm-daemon[.]sh([[:space:]]|$)'], { sessiz: true, izin: [1] });
      if (eski.kod === 0) return;
      const dis = await calisanlar(kamu);
      const glm = await glmSayisi(kamu);
      if (!zamanlayici || nesil !== suAn || glm >= 2) return;
      const dosya = kuyruk(k).find(ad => !dis.includes(KUYRUK_DOSYASI.exec(ad)[2]) && !k.isciler.has(KUYRUK_DOSYASI.exec(ad)[2]));
      if (!dosya) return;
      const ad = KUYRUK_DOSYASI.exec(dosya)[2];
      dal(ad);
      const kaynak = iceride(k.isciKok, 'glm-kuyruk/' + dosya);
      iste(kaynak, 'Kuyruk dosyası açılamadı.');
      const alindi = dizin(dizinMutlak(k.isciKok), 'glm-kuyruk/alindi');
      const hedef = path.join(alindi, dosya);
      // Aynı isimle önceki bir tur varsa onu arşivde sakla.
      if (fs.existsSync(hedef)) fs.renameSync(hedef, hedef + '.' + kamu.id);
      fs.renameSync(kaynak, hedef);
      void baslat(ad, hedef);
    } catch { /* Kuyruk yerinde kalır. Sonraki tur yeniden dener. */ }
    finally { taraniyor = false; }
  };
  return {
    acik: () => Boolean(zamanlayici),
    baslat() {
      if (zamanlayici) return;
      nesil++;
      zamanlayici = setInterval(tara, 20000);
      void tara();
    },
    durdur() { nesil++; clearInterval(zamanlayici); zamanlayici = undefined; },
  };
}

module.exports = {
  islemler: Object.freeze(islemler), spawnKomut, glmYonetimi, claudeAyarlari, Hata, iste, metin,
  MODELLER: VARSAYILAN_MODELLER, VARSAYILAN_CODEX, VARSAYILAN_GLM,
  dizin, dizinMutlak, iceride, dosyaAc, oku, yaz, regexKacis,
};
