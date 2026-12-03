import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { PassThrough, Readable, Writable } from 'node:stream';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { girisUret, komutaKur } from './komuta.js';

const origin = 'http://127.0.0.1:8766';
const host = '127.0.0.1:8766';
const anahtar = '9'.repeat(64);
const birlesmis = '3'.repeat(40);
const taban = '1'.repeat(40);
const hedef = '2'.repeat(40);

class Yanit extends Writable {
  headers = {};
  govde = '';
  kod = 200;
  headersSent = false;
  _write(chunk, _encoding, done) { this.govde += chunk.toString(); done(); }
  setHeader(ad, deger) { this.headers[ad.toLowerCase()] = deger; }
  writeHead(kod, basliklar = {}) {
    this.kod = kod;
    this.headersSent = true;
    for (const [ad, deger] of Object.entries(basliklar)) this.setHeader(ad, deger);
  }
  json() { return JSON.parse(this.govde); }
}

function cocukKur() {
  const cocuk = new EventEmitter();
  cocuk.stdout = new PassThrough();
  cocuk.stderr = new PassThrough();
  cocuk.stdin = new PassThrough();
  const parcalar = [];
  cocuk.stdin.on('data', veri => parcalar.push(veri));
  cocuk.girdi = () => Buffer.concat(parcalar).toString();
  cocuk.bitir = (kod = 0, sinyal = null) => {
    cocuk.stdout.end();
    cocuk.stderr.end();
    cocuk.emit('close', kod, sinyal);
  };
  cocuk.kill = sinyal => { cocuk.sinyal = sinyal; setImmediate(() => cocuk.bitir(null, sinyal)); };
  return cocuk;
}

function spawner(davranis) {
  const cagrilar = [];
  const spawnSahte = (program, args, secenek) => {
    assert.equal(secenek.shell, false);
    const cocuk = cocukKur();
    if (program === '/usr/bin/caffeinate') cocuk.pid = 501;
    const cagri = { program, args, secenek, cocuk };
    cagrilar.push(cagri);
    setImmediate(() => {
      const sonuc = davranis?.(cagri) ?? standart(cagri);
      if (sonuc === 'bekle') return;
      for (const veri of sonuc.cikti ?? []) cocuk.stdout.write(veri);
      for (const veri of sonuc.hata ?? []) cocuk.stderr.write(veri);
      cocuk.bitir(sonuc.kod);
    });
    return cocuk;
  };
  return { cagrilar, spawnSahte };
}

function standart({ program, args, secenek }) {
  if (program === '/usr/bin/pgrep') return { kod: 1 };
  if (program !== 'git') return {};
  const komut = args.slice(args.indexOf('-C') + 2);
  if (komut[0] === 'symbolic-ref') return { cikti: ['refs/heads/main\n'] };
  if (komut[0] === 'rev-parse' && komut[1] === 'refs/heads/main') return { cikti: [taban + '\n' + hedef + '\n'] };
  if (komut[0] === 'rev-parse') return { cikti: [(secenek.cwd.endsWith('/worktree') ? birlesmis : taban) + '\n'] };
  return {};
}

function sonrakiIs() { return new Promise(resolve => setImmediate(resolve)); }

async function ortam(t, davranis, { sinyal, ekKotasi, hazirla } = {}) {
  const ev = realpathSync(mkdtempSync('/tmp/komuta-test-'));
  const proje = path.join(ev, 'projects/my-app');
  const dagitimKok = path.join(ev, 'projects/my-app-deploy');
  const ofis = path.join(ev, '.han-office');
  const isciKok = path.join(ev, '.han-office/isciler');
  const configKok = path.join(ev, '.config/han-office');
  mkdirSync(path.join(proje, 'supabase/migrations'), { recursive: true });
  mkdirSync(path.join(proje, 'supabase/tests'), { recursive: true });
  mkdirSync(isciKok, { recursive: true });
  writeFileSync(path.join(proje, 'supabase/migrations/001.sql'), 'select 1;');
  writeFileSync(path.join(proje, 'supabase/tests/001.sql'), 'select 1;');
  writeFileSync(path.join(proje, 'supabase/tests/_yardimci.sql'), 'select 1;');
  mkdirSync(path.join(proje, 'scripts'));
  mkdirSync(dagitimKok, { recursive: true });
  for (const ad of ['sql-kanit.sh', 'sql-uygula-test.sh', 'codex-isci.sh']) writeFileSync(path.join(proje, 'scripts', ad), '# sahte');
  hazirla?.(ev);
  let simdi = Date.now();
  const { cagrilar, spawnSahte } = spawner(davranis);
  const { istek, sunucu } = komutaKur({
    ev, proje, ofis, isciKok, dagitimKok, configKok,
    sinyal, ekKotasi, spawnSahte, simdi: () => simdi,
  });
  t.after(() => { sunucu.emit('close'); rmSync(ev, { force: true, recursive: true }); });
  let belirtec;
  async function cagir(url, secenek = {}) {
    const govde = secenek.ham ?? (secenek.girdi === undefined ? undefined : JSON.stringify(secenek.girdi));
    const post = govde !== undefined;
    const req = Readable.from(post ? [Buffer.from(govde)] : []);
    req.url = url;
    req.method = post ? 'POST' : 'GET';
    req.headers = { host, origin, 'content-type': 'application/json',
      ...(belirtec ? { 'x-komuta-oturum': belirtec } : {}), ...secenek.headers };
    const yanit = new Yanit();
    await istek(req, yanit);
    if (!secenek.akis && !yanit.writableFinished) await new Promise(resolve => yanit.once('finish', resolve));
    return yanit;
  }
  const post = (url, girdi, headers) => cagir(url, { girdi, headers });
  const girisKodu = () => new URL(girisUret({ ev, configKok, simdi: () => simdi })).searchParams.get('kod');
  async function gir(kod = girisKodu()) {
    const yanit = await post('/api/giris', { kod });
    assert.equal(yanit.kod, 200, yanit.govde);
    assert.equal(yanit.headers['set-cookie'], undefined);
    belirtec = yanit.json().belirtec;
    assert.match(belirtec, /^[a-f0-9]{64}$/);
    return belirtec;
  }
  const calistir = (islem, argumanlar, onayKodu) => post('/api/calistir', { islem, argumanlar, onayKodu });
  async function onizle(islem, argumanlar) {
    const r = await post('/api/onizle', { islem, argumanlar });
    assert.equal(r.kod, 200, r.govde);
    assert.ok(r.json().dokum.length);
    return r.json().onayKodu;
  }
  const oturum = async () => (await cagir('/api/oturumlar')).json()[0].sessionId;
  return { cagir, post, gir, girisKodu, calistir, onizle, oturum, cagrilar, proje, ofis, isciKok, configKok, ev, beklet: ms => { simdi += ms; } };
}

test('1 · Başlık, 12 saatlik oturum, Host ve Origin', async t => {
  const k = await ortam(t);
  const girdi = { islem: 'sefe-not', argumanlar: { metin: 'Not' } };
  assert.equal((await k.post('/api/calistir', girdi)).kod, 401);
  assert.equal((await k.post('/api/calistir', girdi, { cookie: 'komuta=' + anahtar })).kod, 401);
  await k.gir();
  assert.equal((await k.post('/api/calistir', girdi, { origin: 'http://127.0.0.1:8767' })).kod, 403);
  assert.equal((await k.post('/api/calistir', girdi, { host: 'localhost:8766' })).kod, 403);
  assert.equal((await k.post('/api/calistir', girdi, { origin: undefined })).kod, 403);
  assert.equal((await k.post('/api/calistir', girdi)).kod, 200);
  assert.equal((await k.cagir('/api/akis/bulunmayan', { headers: { 'x-komuta-oturum': undefined } })).kod, 401);
  k.beklet(12 * 60 * 60 * 1000);
  assert.equal((await k.post('/api/calistir', girdi)).kod, 401);
});

test('10 · Giriş kodu tek kullanımlık ve iki dakikalık', async t => {
  const k = await ortam(t);
  const kod = k.girisKodu();
  const acilis = await k.cagir('/giris?kod=' + kod);
  assert.equal(acilis.headers['set-cookie'], undefined);
  await k.gir(kod);
  assert.equal((await k.post('/api/giris', { kod })).kod, 401);
  const sureli = k.girisKodu();
  k.beklet(120000);
  assert.equal((await k.post('/api/giris', { kod: sureli })).kod, 401);
  assert.equal((await k.post('/api/giris', { kod: anahtar })).kod, 401);
  const dosyalar = readdirSync(k.configKok);
  assert.deepEqual(dosyalar, ['komuta-giris']);
});

test('bütün JSON gövdelerinde 64 KB sınırı', async t => {
  const k = await ortam(t);
  await k.gir();
  assert.equal((await k.cagir('/api/mesaj', { ham: 'x'.repeat(65537) })).kod, 413);
  assert.equal((await k.cagir('/api/ek', { ham: 'x'.repeat(65537), headers: { 'content-length': '65537' } })).kod, 413);
  assert.equal((await k.cagir('/api/calistir', { ham: ']' })).kod, 400);
});

test('geçersiz dallar ve SQL dizini dışındaki yollar reddedilir', async t => {
  const k = await ortam(t);
  await k.gir();
  for (const dal of ['a;rm -rf', '../x', 'main']) assert.equal((await k.calistir('isci-baslat', { seviye: 'orta', dal, brif: 'Örnek' })).kod, 400);
  for (const migration of ['../x.sql', 'supabase/tests/001.sql', 'supabase/migrations/../tests/001.sql']) {
    assert.equal((await k.calistir('migration-canli', { migration })).kod, 400);
  }
  symlinkSync('../tests/001.sql', path.join(k.proje, 'supabase/migrations/bag.sql'));
  assert.equal((await k.calistir('migration-canli', { migration: 'supabase/migrations/bag.sql' })).kod, 400);
  assert.equal(k.cagrilar.length, 0);
});

test('onay kodsuz, süresi geçmiş, yanlış iş ve tekrar kullanım', async t => {
  const k = await ortam(t);
  await k.gir();
  assert.equal((await k.calistir('push')).kod, 409);
  const eski = await k.onizle('push');
  k.beklet(300000);
  assert.equal((await k.calistir('push', {}, eski)).kod, 409);
  const kod = await k.onizle('push');
  assert.equal((await k.calistir('migration-canli', { migration: 'supabase/migrations/001.sql' }, kod)).kod, 409);
  assert.equal((await k.calistir('push', {}, kod)).kod, 200);
  assert.equal((await k.calistir('push', {}, kod)).kod, 409);
  assert.equal(k.cagrilar.filter(c => c.args.includes('push')).length, 1);
  assert.deepEqual(k.cagrilar.find(c => c.args.includes('push')).args.slice(-3), ['push', 'origin', taban + ':refs/heads/main']);
});

test('aynı anda yalnız bir onaylı işlem çalışır', async t => {
  let push;
  const k = await ortam(t, c => {
    if (c.args.includes('push')) { push = c.cocuk; return 'bekle'; }
  });
  await k.gir();
  const bir = await k.onizle('push');
  const iki = await k.onizle('push');
  const aktif = k.calistir('push', {}, bir);
  while (!push) await sonrakiIs();
  assert.equal((await k.calistir('push', {}, iki)).kod, 423);
  push.bitir();
  assert.equal((await aktif).kod, 200);
});

test('2 · Ağsız worktree testi ve hata temizliği', async t => {
  const k = await ortam(t, c => {
    if (c.program === '/usr/bin/sandbox-exec') return { kod: 5, cikti: ['test aksadı\n'] };
    if (c.args.includes('--name-only')) return { cikti: ['app/ornek.test.js\0package-lock.json\0'] };
  });
  await k.gir();
  const a = { dal: 'ornek-is' };
  const plan = (await k.post('/api/onizle', { islem: 'birlestir', argumanlar: a })).json();
  assert.match(plan.dokum.join('\n'), /test kodu Mac’inde çalışacak/);
  assert.deepEqual(plan.dosyalar, ['app/ornek.test.js', 'package-lock.json']);
  const r = await k.calistir('birlestir', a, plan.onayKodu);
  assert.equal(r.kod, 409, r.govde);
  const ekle = k.cagrilar.find(c => c.args.includes('worktree') && c.args.includes('add'));
  const testRun = k.cagrilar.find(c => c.program === '/usr/bin/sandbox-exec');
  assert.notEqual(testRun.secenek.cwd, k.proje);
  assert.ok(ekle.args.includes(testRun.secenek.cwd) && ekle.args.includes(taban));
  assert.deepEqual(Object.keys(testRun.secenek.env).sort(), ['HOME', 'LANG', 'PATH']);
  assert.match(testRun.args[1], /deny network/);
  assert.ok(k.cagrilar.some(c => c.args.includes('remove') && c.args.includes(testRun.secenek.cwd)));
  assert.ok(!k.cagrilar.some(c => c.args.includes('--ff-only')));
  assert.ok(!existsSync(path.dirname(testRun.secenek.cwd)));
  assert.equal(JSON.parse(readFileSync(path.join(k.ofis, 'komuta.log'), 'utf8')).cikis, 5);
});

test('5 · Kirlenen main durur, temiz main test edilen SHA’yı alır', async t => {
  let dirty = false;
  let kirlet = true;
  const k = await ortam(t, c => {
    if (c.program === '/usr/bin/sandbox-exec' && kirlet) dirty = true;
    if (dirty && c.args.includes('status') && c.secenek.cwd.endsWith('/my-app')) return { cikti: ['M  ilgisiz.js\n'] };
  });
  await k.gir();
  const a = { dal: 'ornek-is' };
  assert.equal((await k.calistir('birlestir', a, await k.onizle('birlestir', a))).kod, 409);
  assert.ok(!k.cagrilar.some(c => c.args.includes('--ff-only')));
  dirty = kirlet = false;
  assert.equal((await k.calistir('birlestir', a, await k.onizle('birlestir', a))).kod, 200);
  const birlestirme = k.cagrilar.find(c => c.args.includes('--ff-only'));
  assert.equal(birlestirme.args.at(-1), birlesmis);
  assert.equal(birlestirme.secenek.cwd, k.proje);
  assert.ok(k.cagrilar.filter(c => c.args.includes('--no-ff')).every(c => c.secenek.cwd.endsWith('/worktree')));
  assert.equal(k.cagrilar.filter(c => c.args.includes('remove')).length, 2);
});

test('migration yalnız yedek ve test uygulaması yapar, değişen dosya yeni onay ister', async t => {
  const k = await ortam(t);
  await k.gir();
  const migration = 'supabase/migrations/001.sql';
  const a = { migration };
  const eski = await k.onizle('migration-canli', a);
  writeFileSync(path.join(k.proje, migration), 'select 2;');
  assert.equal((await k.calistir('migration-canli', a, eski)).kod, 409);
  assert.equal(k.cagrilar.length, 0);
  assert.equal((await k.calistir('migration-canli', a, await k.onizle('migration-canli', a))).kod, 200);
  assert.deepEqual(k.cagrilar.map(c => path.basename(c.args[0])), ['yedek.sh', 'sql-uygula-test.sh']);
  assert.notEqual(k.cagrilar[1].args[1], path.join(k.proje, migration));
});

test('çıktı maskelenir ve statik sunucu özel dosyaları sunmaz', async t => {
  const k = await ortam(t, c => c.args.includes('push') ? { cikti: ['selam\nsk-', 'abc\n', 'postgres://adres\neyJornek\nson\n'] } : undefined);
  await k.gir();
  const r = await k.calistir('push', {}, await k.onizle('push'));
  const kayit = readFileSync(path.join(k.ofis, 'komuta-cikti', r.json().id + '.log'), 'utf8');
  const cikti = (await k.cagir('/api/cikti?id=' + r.json().id)).json().cikti;
  for (const veri of [kayit, cikti]) {
    assert.match(veri, /selam\n\[Gizli içerik maskelendi\]/);
    assert.doesNotMatch(veri, /sk-abc|postgres:\/\/|eyJornek/);
  }
  for (const yol of ['/../.env', '/%2e%2e/.env', '/%2eenv', '/.config/han-office/komuta-anahtar', '/oturumlar.json', '/komuta.js']) {
    assert.equal((await k.cagir(yol)).kod, 404);
  }
  symlinkSync(path.join(k.proje, 'supabase/migrations/001.sql'), path.join(k.ofis, 'bag.json'));
  assert.equal((await k.cagir('/bag.json')).kod, 404);
  const html = await k.cagir('/komuta.html');
  assert.equal(html.kod, 200);
  assert.match(html.govde, /Sohbet/);
  assert.doesNotMatch(html.headers['content-security-policy'], /unsafe-inline/);
});

test('sohbet izin listesi ve dosya adı güvenliği', async t => {
  const k = await ortam(t);
  await k.gir();
  assert.equal((await k.post('/api/oturum', { ad: 'Yeni', model: 'opus', izin: 'bypassPermissions' })).kod, 400);
  const oturum = await k.oturum();
  for (const dosya of ['../ornek.png', 'iki..nokta.pdf', 'ornek.exe']) {
    assert.equal((await k.post('/api/ek', { oturum, dosya, boyut: 3, sira: 0, parca: 'YWJj' })).kod, 400);
  }
  assert.equal(k.cagrilar.length, 0);
});

test('tek Claude koşusu, kuyruk, session-id ve resume, güvenli SSE ve geçmiş', async t => {
  const k = await ortam(t, c => c.program === 'claude' ? 'bekle' : undefined);
  await k.gir();
  const oturum = await k.oturum();
  const aktarim = await k.cagir('/api/akis/' + oturum, { akis: true });
  assert.match(aktarim.headers['content-type'], /text\/event-stream/);
  const bir = await k.post('/api/mesaj', { oturum, metin: 'İlk mesaj' });
  assert.equal(bir.kod, 202);
  assert.equal(bir.json().sirada, false);
  const iki = await k.post('/api/mesaj', { oturum, metin: 'İkinci mesaj' });
  assert.equal(iki.json().sirada, true);
  assert.equal(k.cagrilar.length, 1);
  const ilk = k.cagrilar[0];
  assert.equal(ilk.args[1], '--session-id');
  assert.equal(ilk.args[2], oturum);
  assert.equal(ilk.cocuk.girdi(), 'İlk mesaj');
  assert.ok(!ilk.args.includes('İlk mesaj'));
  const yaz = veri => ilk.cocuk.stdout.write(JSON.stringify(veri) + '\n');
  yaz({ type: 'system', subtype: 'init', session_id: oturum });
  yaz({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Merhaba ekip!' } } });
  assert.doesNotMatch(aktarim.govde, /Merhaba ekip!/);
  yaz({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: '\n' } } });
  yaz({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 's' } } });
  yaz({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'k-' } } });
  yaz({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'abc\n' } } });
  yaz({ type: 'assistant', message: { content: [
    { type: 'text', text: 'Merhaba ekip!' }, { type: 'tool_use', id: 'abc', name: 'Bash', input: { command: 'npm test' } },
  ] } });
  yaz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'abc', content: 'Testler yeşil' }] } });
  yaz({ type: 'result', is_error: false, duration_ms: 1000, total_cost_usd: 0.03, usage: { input_tokens: 42, output_tokens: 11 } });
  ilk.cocuk.bitir();
  assert.equal(k.cagrilar.length, 2);
  const ikinci = k.cagrilar[1];
  assert.equal(ikinci.args[1], '--resume');
  assert.equal(ikinci.cocuk.girdi(), 'İkinci mesaj');
  const r = await k.post('/api/durdur', { oturum });
  assert.equal(r.kod, 200);
  await sonrakiIs();
  assert.equal(ikinci.cocuk.sinyal, 'SIGINT');
  assert.match(aktarim.govde, /event: parca\ndata: .*Merhaba ekip!/);
  assert.match(aktarim.govde, /Bash: npm test/);
  assert.match(aktarim.govde, /Testler yeşil/);
  assert.match(aktarim.govde, /event: bildirim/);
  assert.match(aktarim.govde, /"girdiJeton":42/);
  assert.doesNotMatch(aktarim.govde, /sk-abc|content_block_delta/);
  const taze = await k.cagir('/api/akis/' + oturum, { akis: true });
  assert.match(taze.govde, /event: gecmis\ndata: .*Merhaba ekip!/);
  aktarim.end();
  taze.end();
});

test('20 MB protokolü JSON sınırı altında parçalar alır ve ek yolu yalnız stdin’e girer', async t => {
  const k = await ortam(t, c => c.program === 'claude' ? 'bekle' : undefined);
  await k.gir();
  const oturum = await k.oturum();
  const veri = Buffer.alloc(46 * 1024, 65);
  Buffer.from('%PDF-').copy(veri);
  const r = await k.post('/api/ek', { oturum, dosya: 'not.pdf', boyut: veri.length, sira: 0,
    parca: veri.subarray(0, 45 * 1024).toString('base64') });
  assert.equal(r.kod, 202);
  const son = await k.post('/api/ek', { oturum, yukleme: r.json().yukleme, sira: 1,
    parca: veri.subarray(45 * 1024).toString('base64') });
  assert.equal(son.kod, 201);
  const m = await k.post('/api/mesaj', { oturum, metin: 'Ekli not', ekler: [son.json().ek] });
  assert.equal(m.kod, 202);
  const { cocuk, args } = k.cagrilar[0];
  const ekYolu = cocuk.girdi().split('\nEk: ')[1];
  assert.ok(ekYolu.startsWith(path.join(k.ofis, 'sohbet/ekler', oturum)));
  assert.deepEqual(readFileSync(ekYolu), veri);
  assert.ok(!args.includes(ekYolu));
  cocuk.bitir();
});

test('kabul önizlemesi değişen dosyaya bağlanır ve commit yalnız rapor yollarını alır', async t => {
  const k = await ortam(t, ({ program, args }) => {
    if (program !== 'git') return;
    if (args.includes('symbolic-ref')) return { cikti: ['refs/heads/ornek-is\n'] };
    if (args.includes('status')) return { cikti: [' M app/bir.js\0?? app/iki.js\0'] };
    if (args.includes('ls-files')) return { cikti: ['app/iki.js\0'] };
  });
  const raporKok = path.join(k.isciKok, 'ornek-is');
  mkdirSync(raporKok);
  writeFileSync(path.join(raporKok, 'kabul.txt'), 'KABUL (2 dosya değişti)\n\nDeğişen dosyalar:\napp/bir.js\napp/iki.js\n');
  const cwd = path.join(k.ev, 'projects/han-worker-ornek-is/app');
  mkdirSync(cwd, { recursive: true });
  for (const ad of ['bir.js', 'iki.js', 'diger.js']) writeFileSync(path.join(cwd, ad), '123');
  await k.gir();
  const a = { dal: 'ornek-is', mesaj: 'Örnek kayıt', model: 'gpt-6.2-sol' };
  const eski = await k.onizle('kabul-et', a);
  writeFileSync(path.join(cwd, 'iki.js'), 'değişti');
  assert.equal((await k.calistir('kabul-et', a, eski)).kod, 409);
  assert.ok(!k.cagrilar.some(c => c.args.includes('commit')));
  assert.equal((await k.calistir('kabul-et', a, await k.onizle('kabul-et', a))).kod, 200);
  const commit = k.cagrilar.find(c => c.args.includes('commit'));
  assert.deepEqual(commit.args.slice(-7), ['commit', '--only', '-m', 'Örnek kayıt (Codex gpt-6.2-sol)', '--', 'app/bir.js', 'app/iki.js']);
  assert.ok(k.cagrilar.some(c => c.args.includes('--intent-to-add')));
});

test('SQL kanıtı denetimi tek satır sarmalını kabul eder, istemci ve işlem kaçışını reddeder', async t => {
  const k = await ortam(t);
  const a = { test: 'supabase/tests/001.sql' };
  await k.gir();
  for (const sql of ['select 1; commit and chain; select 2;', 'select 1; \\i baska.sql',
    '--yorum\rrollback and chain; select 2;', 'select 1; copy tablo from stdin;']) {
    writeFileSync(path.join(k.proje, a.test), sql);
    assert.equal((await k.post('/api/onizle', { islem: 'sql-kanit', argumanlar: a })).kod, 400);
  }
  writeFileSync(path.join(k.proje, a.test), "begin;\nselect 'commit;', 1::integer;\ndo $$ begin null; end; $$;\nrollback;\n");
  assert.equal((await k.calistir('sql-kanit', a, await k.onizle('sql-kanit', a))).kod, 200);
  assert.equal(k.cagrilar[0].args[1], 'test');
});

test('GLM kuyruğu güncel listenin sırasını ve iş içeriğini korur', async t => {
  const k = await ortam(t);
  await k.gir();
  const a = { dal: 'ornek-bir', yol: 'app/bir.js', brif: 'Hedef: bir' };
  const b = { dal: 'ornek-iki', yol: 'app/iki.js', brif: 'Hedef: iki' };
  const ilk = (await k.calistir('glm-ekle', a)).json().dosya;
  const ikinci = (await k.calistir('glm-ekle', b)).json().dosya;
  assert.equal((await k.calistir('glm-sirala', { liste: [ilk, ilk] })).kod, 409);
  const r = await k.calistir('glm-sirala', { liste: [ikinci, ilk] });
  assert.equal(r.kod, 200);
  assert.deepEqual(r.json().kuyruk, ['01-ornek-iki.md', '02-ornek-bir.md']);
  assert.equal(readFileSync(path.join(k.isciKok, 'glm-kuyruk/01-ornek-iki.md'), 'utf8'), '# yol: app/iki.js\nHedef: iki\n');
  assert.equal((await k.calistir('glm-sil', { dosya: '01-ornek-iki.md' })).kod, 200);
  assert.equal(k.cagrilar.length, 0);
});

test('3 · Statik paket ve çalıştırılamayan ofis verisi', async t => {
  const k = await ortam(t);
  for (const ad of ['rapor.html', 'rapor.js', 'ortak.css', 'durum.js', 'karne.js', 'mola.js', 'yol.js']) {
    writeFileSync(path.join(k.ofis, ad), 'ofis verisi');
  }
  mkdirSync(path.join(k.ofis, 'gorsel'));
  const tipler = {
    'gorsel/bir.png': 'image/png', 'gorsel/iki.jpg': 'image/jpeg', 'gorsel/uc.webp': 'image/webp',
  };
  for (const [ad, tip] of Object.entries(tipler)) {
    writeFileSync(path.join(k.ofis, ad), 'örnek');
    const r = await k.cagir('/' + ad);
    assert.equal(r.kod, 200, r.govde);
    assert.equal(r.headers['content-type'], tip);
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.equal(r.headers['content-disposition'], undefined);
  }
  writeFileSync(path.join(k.ofis, 'gorsel/rapor.js'), 'veri');
  for (const ad of ['rapor.html', 'rapor.js', 'gorsel/rapor.js']) assert.equal((await k.cagir('/' + ad)).kod, 404);
  for (const ad of ['durum.js', 'karne.js', 'mola.js', 'yol.js']) {
    const r = await k.cagir('/' + ad);
    assert.equal(r.headers['content-type'], 'text/plain; charset=utf-8');
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.equal(r.headers['content-disposition'], undefined);
  }
  assert.notEqual((await k.cagir('/ortak.css')).govde, 'ofis verisi');
  for (const ad of ['bitenler', 'karne', 'limitler', 'yol']) assert.equal((await k.cagir('/' + ad + '.html')).kod, 200);
  const ayarYanit = await k.cagir('/ayar.json');
  assert.equal(ayarYanit.kod, 200);
  assert.ok(ayarYanit.json().saatDilimi);
  assert.equal(ayarYanit.json().ofisDizini, undefined, 'yerel dosya yolları tarayıcıya gitmez');
  const sayfa = await k.cagir('/ofis.html');
  const sri = /integrity="([^"]+)"/.exec(sayfa.govde)[1];
  assert.match(sri, /^sha512-/);
  assert.ok(sayfa.headers['content-security-policy'].includes("script-src 'self' '" + sri + "'"));
  assert.match(sayfa.headers['content-security-policy'], /connect-src 'self'/);
});

test('1 ve 3 · Tarayıcı istemcisi başlığı aynı origin’e yollar ve veriyi JSON olarak okur', async t => {
  const k = await ortam(t);
  const yanit = await k.cagir('/ortak.js');
  const cagrilar = [];
  const adres = origin + '/komuta.html?kod=tek-sefer';
  let veri = 'window.OFIS = {"not":"tırnak: \\" ve ;"}; window.BITEN = [];';
  const secimler = new Map();
  const window = {};
  const baslik = { dataset: { gezinme: 'komuta' }, append() {} };
  vm.runInNewContext(yanit.govde, {
    Intl, URL, Headers, window, location: { href: adres, origin },
    history: { replaceState(_a, _b, url) { assert.equal(url, '/komuta.html'); } },
    sessionStorage: { setItem: (ad, v) => secimler.set(ad, v), getItem: ad => secimler.get(ad) },
    document: {
      querySelector: () => baslik,
      createElement: () => ({ setAttribute() {}, append() {} }),
      createElementNS: () => ({ setAttribute() {}, append() {} }),
      getElementById: () => null,
    },
    fetch: async (url, options) => {
      cagrilar.push({ url: String(url), options });
      return { ok: true, json: async () => ({ belirtec: anahtar }), text: async () => veri };
    },
  });
  assert.equal((await window.ofisVeriOku('durum.js', ['OFIS', 'BITEN']))[0].not, 'tırnak: " ve ;');
  assert.equal(cagrilar[0].url, '/api/giris');
  assert.equal(cagrilar[1].options.headers.get('x-komuta-oturum'), anahtar);
  assert.equal(cagrilar[1].options.credentials, 'omit');
  assert.equal(cagrilar[1].options.redirect, 'error');
  await assert.rejects(window.komutaIstek('http://127.0.0.1:8767/api/akis/bir'), /ofis adresine/);
  assert.equal(cagrilar.length, 2);
  veri += 'window.BASKA = 42;';
  assert.equal((await window.ofisVeriOku('durum.js', ['OFIS', 'BITEN'])).length, 0);
});

test('4 · SQL varsayılanı test, canlı ayrı onaylı ve geri alma uyarılı', async t => {
  const k = await ortam(t);
  await k.gir();
  const argumanlar = { test: 'supabase/tests/001.sql' };
  const plan = (await k.post('/api/onizle', { islem: 'sql-kanit', argumanlar })).json();
  assert.match(plan.dokum[0], /^Test projesinde/);
  assert.ok(plan.dokum.includes('Değişiklikler geri alınır ama sequence gibi bazı etkiler geri alınmaz.'));
  assert.equal((await k.calistir('sql-kanit-canli', argumanlar, plan.onayKodu)).kod, 409);
  assert.equal((await k.calistir('sql-kanit', argumanlar, plan.onayKodu)).kod, 200);
  assert.equal(k.cagrilar[0].args[1], 'test');
  assert.equal((await k.calistir('sql-kanit-canli', argumanlar)).kod, 409);
  assert.equal((await k.calistir('sql-kanit-canli', argumanlar, await k.onizle('sql-kanit-canli', argumanlar))).kod, 200);
  assert.equal(k.cagrilar[1].args[1], 'canli');
});

test('6 · Push ve deploy tam onay SHA’sını kullanır, değişen dal 409 döner', async t => {
  let sha = taban;
  const k = await ortam(t, c => {
    if (c.args.includes('rev-parse')) return { cikti: [sha + '\n'] };
    if (c.program === '/usr/bin/curl') return { cikti: ['200'] };
  });
  await k.gir();
  for (const [islem, etiket] of [['push', 'Gönderilecek main'], ['deploy', 'Dağıtılacak origin/main']]) {
    sha = taban;
    const r = await k.post('/api/onizle', { islem });
    assert.equal(r.json().sha[etiket], taban);
    sha = hedef;
    assert.equal((await k.calistir(islem, {}, r.json().onayKodu)).kod, 409);
    sha = taban;
    assert.equal((await k.calistir(islem, {}, await k.onizle(islem))).kod, 200);
  }
  assert.deepEqual(k.cagrilar.filter(c => c.args.includes('push')).map(c => c.args.at(-1)), [taban + ':refs/heads/main']);
  assert.deepEqual(k.cagrilar.filter(c => c.args.includes('checkout')).map(c => c.args.slice(-2)), [['--detach', taban]]);
  assert.equal(k.cagrilar.filter(c => c.program === 'npx').length, 1);
});

test('7 · SSE ve geçmişte maskeli tam satır ve 160 karakterlik araç özeti', async t => {
  const k = await ortam(t, () => 'bekle');
  await k.gir();
  const oturum = await k.oturum();
  const aktarim = await k.cagir('/api/akis/' + oturum, { akis: true });
  await k.post('/api/mesaj', { oturum, metin: 'Örnek' });
  const cocuk = k.cagrilar[0].cocuk;
  const yaz = olay => cocuk.stdout.write(JSON.stringify(olay) + '\n');
  const delta = text => yaz({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text } } });
  delta('Daha önce görülmemeli: ');
  assert.doesNotMatch(aktarim.govde, /görülmemeli/);
  delta('az'.repeat(20) + '\n');
  delta('Bu satır görünür\n');
  yaz({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'arac', name: 'Bash', input: { command: 'örnek' } }] } });
  const sonuc = content => yaz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'arac', is_error: true, content }] } });
  sonuc('ab'.repeat(20) + '\nGizli ikinci satır');
  sonuc('uzun özet '.repeat(40) + '\rGizli ikinci satır');
  cocuk.bitir();
  const gecmis = readFileSync(path.join(k.ofis, 'sohbet', oturum + '.jsonl'), 'utf8');
  for (const metin of [aktarim.govde, gecmis]) {
    assert.doesNotMatch(metin, /görülmemeli|(?:ab){16}|ikinci satır/);
    assert.match(metin, /Bu satır görünür/);
    assert.match(metin, /Gizli içerik maskelendi/);
  }
  const ozetler = gecmis.trim().split('\n').map(s => JSON.parse(s)).filter(s => s.tur === 'arac-sonuc');
  assert.deepEqual(ozetler.map(s => [s.hata, s.metin.length, s.baslik]), [[true, '[Gizli içerik maskelendi]'.length, undefined], [true, 160, undefined]]);
  aktarim.end();
});

test('8 · Üst dizin bağlantısı reddedilir ve SQL doğrulanan özel kopyayı kullanır', async t => {
  let kok;
  let kaynak;
  const k = await ortam(t, c => {
    if (c.program !== '/bin/zsh') return;
    kok = path.dirname(path.dirname(c.args[0]));
    writeFileSync(kaynak, 'select 2;');
    assert.equal(readFileSync(c.args[2], 'utf8'), 'select 1;');
    assert.equal(readFileSync(path.join(kok, 'supabase/tests/_yardimci.sql'), 'utf8'), 'select 1;');
    assert.notEqual(c.args[2], kaynak);
    assert.equal(c.secenek.env.TMPDIR, kok);
  });
  kaynak = path.join(k.proje, 'supabase/tests/001.sql');
  mkdirSync(path.join(k.proje, 'gorsel-kaynak'));
  writeFileSync(path.join(k.proje, 'gorsel-kaynak/ornek.png'), 'buradan sunulmaz');
  symlinkSync(path.join(k.proje, 'gorsel-kaynak'), path.join(k.ofis, 'gorsel'));
  assert.equal((await k.cagir('/gorsel/ornek.png')).kod, 404);
  await k.gir();
  const a = { test: 'supabase/tests/001.sql' };
  assert.equal((await k.calistir('sql-kanit', a, await k.onizle('sql-kanit', a))).kod, 200);
  assert.ok(kok && !existsSync(kok));
});

test('9 · Ek kotası, 24 saatte diskten silme ve açılış temizliği', async t => {
  const k = await ortam(t, c => c.program === 'claude' ? 'bekle' : undefined, { ekKotasi: 12, hazirla(ev) {
    const klasor = path.join(ev, '.han-office/sohbet/ekler/eski');
    mkdirSync(klasor, { recursive: true });
    writeFileSync(path.join(klasor, 'yetim.pdf'), '%PDF-');
  } });
  const kok = path.join(k.ofis, 'sohbet/ekler');
  assert.deepEqual(readdirSync(kok), []);
  await k.gir();
  const oturum = await k.oturum();
  const yukle = () => k.post('/api/ek', { oturum, dosya: 'ornek.pdf', boyut: 7, sira: 0, parca: Buffer.from('%PDF-12').toString('base64') });
  const ilk = await yukle();
  assert.equal(ilk.kod, 201);
  const is = await k.post('/api/mesaj', { oturum, metin: 'Ekli not', ekler: [ilk.json().ek] });
  assert.equal(is.kod, 202);
  const eski = path.join(kok, oturum, readdirSync(path.join(kok, oturum))[0]);
  k.cagrilar[0].cocuk.bitir();
  assert.ok(existsSync(eski));
  k.beklet(24 * 60 * 60 * 1000 - 1);
  await k.gir();
  assert.equal((await yukle()).kod, 413);
  k.beklet(1);
  assert.equal((await yukle()).kod, 201);
  assert.ok(!existsSync(eski));
});

test('11 · Durdurma PID grubu, tam betik yolu ve proje kökünü doğrular', async t => {
  const sinyaller = [];
  const k = await ortam(t, c => {
    if (c.program === '/usr/bin/caffeinate') return 'bekle';
    if (c.program === '/usr/bin/pgrep' && !c.args.includes('-l')) return { cikti: ['111\n222\n333\n444\n'] };
    if (c.program === '/bin/ps') {
      const pid = c.args[2];
      const komut = pid === '222' ? '/baska/scripts/codex-isci.sh' : path.join(k.proje, 'scripts/codex-isci.sh');
      return { cikti: [pid + ' ' + process.getuid() + ' Fri Nov 27 12:00:00 2026 /bin/bash ' + komut + ' orta ornek-is\n'] };
    }
    if (c.program === '/usr/sbin/lsof') return { cikti: ['n' + (c.args[2] === '333' ? '/baska' : k.proje) + '\n'] };
  }, { sinyal: (...args) => sinyaller.push(args) });
  const kSpawn = k.cagrilar;
  await k.gir();
  const a = { dal: 'ornek-is' };
  await k.calistir('isci-durdur', a);
  assert.deepEqual(sinyaller, [[-111, 'SIGTERM'], [-444, 'SIGTERM']]);
  assert.equal((await k.calistir('isci-baslat', { ...a, seviye: 'orta', brif: 'Örnek' })).kod, 202);
  while (!kSpawn.some(c => c.program === '/usr/bin/caffeinate')) await sonrakiIs();
  const kendi = kSpawn.find(c => c.program === '/usr/bin/caffeinate');
  assert.equal(kendi.secenek.detached, true);
  await k.calistir('isci-durdur', a);
  assert.deepEqual(sinyaller.at(-1), [-501, 'SIGTERM']);
  kendi.cocuk.bitir();
  await sonrakiIs();
});

function ofisYuru() {
  const window = {};
  vm.runInNewContext(readFileSync(new URL('./ofis-yuru.js', import.meta.url), 'utf8'), { window });
  return window.ofisYuru;
}

test('Ofis · yolda iken yeşile dönen işçi olduğu yerden geri döner', () => {
  const { geriYol, ayniYer } = ofisYuru();
  const masa = { x: 10, z: -5 };
  const gecilen = [masa, { x: 10.9, z: -5 }, { x: 12, z: -5 }, { x: 12, z: -.8 }, { x: 20, z: -.8 }];
  const kalan = [{ x: 30, z: -.8 }, { x: 30, z: 4 }, { x: 33, z: 6 }];
  const masayaDon = geriYol(gecilen, kalan, -.8, ayniYer(gecilen[0], masa));
  assert.deepEqual(Array.from(masayaDon.yol, p => p.x), [20, 12, 12, 10.9, 10]);
  assert.ok(!masayaDon.yol.some(p => p.x >= 30), 'mola odasına uğramadan döner');
  assert.deepEqual(Array.from(geriYol(gecilen, kalan, -.8, false).yol), [{ x: 20, z: -.8 }]);
  assert.deepEqual(Array.from(geriYol(gecilen.slice(0, 2), gecilen.slice(2), -.8, false).yol), [{ x: 12, z: -5 }, { x: 12, z: -.8 }]);
});

test('Ofis · kısa gri mola yürüyüşü başlatmaz, oda değişikliği kararlı olunca olur', () => {
  const { griBekliyor, odaKarari, BEKLE } = ofisYuru();
  assert.ok(BEKLE >= 45000 && BEKLE <= 60000);
  const kayit = {};
  assert.equal(griBekliyor(kayit, false, 1000), true, 'gri başladı: masada bekler');
  assert.equal(griBekliyor(kayit, false, 1000 + BEKLE - 1), true);
  assert.equal(griBekliyor(kayit, true, 1000 + BEKLE - 1), false, 'yeşile dönüş anında');
  assert.equal(griBekliyor(kayit, false, 1000 + BEKLE + 10), true, 'yeni gri sayacı baştan başlar');
  assert.equal(griBekliyor(kayit, false, 1000 + 2 * BEKLE + 10), false, 'kesintisiz gri: molaya gider');
  const oda = {};
  assert.equal(odaKarari(oda, 'iOS', 'Sunucu', 0), 'Sunucu');
  assert.equal(odaKarari(oda, 'Sunucu', 'Sunucu', 1000), 'Sunucu', 'kısa oda değişikliği yok sayılır');
  assert.equal(odaKarari(oda, 'iOS', 'Sunucu', 2000), 'Sunucu');
  assert.equal(odaKarari(oda, 'iOS', 'Sunucu', 2000 + BEKLE), 'iOS');
  assert.equal(odaKarari({}, 'iOS', null, 0), 'iOS', 'masası olmayan hemen gider');
});

const duz = x => JSON.parse(JSON.stringify(x));

function karneKarar() {
  const window = {};
  vm.runInNewContext(readFileSync(new URL('./karne-karar.js', import.meta.url), 'utf8'), { window, Math, Map, Set, Object });
  return window.karneKarar;
}

function isUret(model, tur, sonuclar, ek = {}) {
  return sonuclar.map((sonuc, i) => ({ dal: `${model}-${tur}-${i}`, model, tur, sonuc, turSayisi: 1, dakika: 10,
    tarih: `2026-11-${String(10 + i).padStart(2, '0')}`, sefDuzeltme: null, birlesti: false, ...ek }));
}

test('Karne · az örnekli %100, çok örnekli güçlü modelin önüne geçmez', () => {
  const { wilsonAlt, turKarari } = karneKarar();
  assert.ok(wilsonAlt(9, 10) > wilsonAlt(1, 1), '9/10 > 1/1');
  assert.ok(wilsonAlt(3, 3) > wilsonAlt(1, 1));
  assert.equal(wilsonAlt(0, 0), 0);
  const k = turKarari([...isUret('Sol', 'sunucu', Array(9).fill('kabul').concat('red')), ...isUret('Luna', 'sunucu', ['kabul'])]);
  assert.equal(k.oneri.model, 'Sol');
  assert.equal(k.yedek.model, 'Luna');
  assert.equal(k.yedek.s.azVeri, true, 'tek işlik hücre az veri');
  assert.equal(k.oneri.s.azVeri, false);
});

test('Karne · düşük kabul "kaçın", kota/limit modele yazılmaz, eşik altı önerilmez', () => {
  const { yonlendirmeTablosu } = karneKarar();
  const isler = [
    ...isUret('Astra', 'test', ['kabul', 'kabul', 'kabul', 'red']),
    ...isUret('GLM', 'test', ['red', 'red', 'kabul', 'devredildi']),
    ...isUret('Neon', 'test', ['altyapi', 'altyapi']),
    ...isUret('GLM', 'icerik', ['red', 'red', 'kabul']),
    ...isUret('Luna', 'icerik', ['red']),
    ...isUret('Opus', 'diger', ['kabul']),
  ];
  const tablo = yonlendirmeTablosu(isler, [{ id: 'test', ad: 'Test yazımı' }]);
  assert.deepEqual(duz(tablo.map(s => s.tur)), ['test', 'icerik'], 'diğer türü tabloya girmez, çok işli tür üstte');
  const [test_, icerik] = tablo;
  assert.equal(test_.ad, 'Test yazımı');
  assert.equal(test_.oneri.model, 'Astra');
  assert.equal(test_.yedek, null);
  assert.deepEqual(duz(test_.kacin.map(a => a.model)), ['GLM'], 'devredilen iş red sayılır');
  assert.equal(test_.toplam, 8, 'kota bitmesi sayılmaz');
  assert.ok(!test_.adaylar.some(a => a.model === 'Neon'));
  assert.equal(icerik.oneri, null, 'eşik altında öneri yok');
  assert.equal(icerik.guven, 'yok');
  assert.deepEqual(duz(icerik.kacin.map(a => a.model)), ['Luna', 'GLM']);
});

test('Karne · fazla düzeltme turu ve şefin ağır düzeltmesi sıralamayı düşürür', () => {
  const { turKarari, gerekce, ek } = karneKarar();
  const hizli = isUret('Sonnet', 'sunucu', ['kabul', 'kabul', 'kabul'], { sefDuzeltme: 'yok' });
  const yavas = isUret('Sol', 'sunucu', ['kabul', 'kabul', 'kabul'], { turSayisi: 3, sefDuzeltme: 'çok' });
  const k = turKarari([...yavas, ...hizli]);
  assert.equal(k.oneri.model, 'Sonnet');
  assert.equal(k.yedek.model, 'Sol');
  assert.equal(gerekce(k.oneri.s), "3 işin 3'ü kabul · ort. 1 tur · 10 dk · şef 3/3 düzeltmesiz");
  assert.deepEqual([1, 2, 6, 9, 10, 16, 40, 100].map(n => n + "'" + ek(n)), ["1'i", "2'si", "6'sı", "9'u", "10'u", "16'sı", "40'ı", "100'ü"]);
});

test('Karne · toplayıcı iş türünü brif kapsamından, sonucu kabul kapısından çıkarır', () => {
  const kok = mkdtempSync(path.join(realpathSync(process.env.TMPDIR || '/tmp'), 'karne-'));
  try {
    const codex = path.join(kok, 'codex');
    const brif = (dal, kapsam, kabul) => {
      mkdirSync(path.join(codex, dal), { recursive: true });
      writeFileSync(path.join(codex, dal, 'brif.md'), `Hedef: ${dal} işi\nKapsam: ${kapsam}\n`);
      if (kabul) writeFileSync(path.join(codex, dal, 'kabul.txt'), kabul + '\n');
    };
    brif('ekran-x', 'ios/App/Ekran.swift', 'KABUL (1 dosya değişti)');
    brif('soru-havuzu', 'data/soru-havuzu.json', 'RED (1 sorun)');
    brif('sss', 'docs/app-store/sss.md', 'KABUL');
    brif('uc-y', 'lib/y.ts app/api/v1/y/ supabase/migrations/070_y.sql', 'KABUL');
    brif('seri', 'supabase/migrations/072_seri.sql supabase/tests/072_seri.sql', 'KABUL');
    brif('lint-temiz', 'lib/, app/ (supabase/ ve ios/ hariç)', 'KABUL');
    brif('rls', 'supabase/tests/068.sql', null);
    writeFileSync(path.join(kok, 'kayit.tsv'), [
      'tarih\tdal\tseviye\tmodel\tdakika\tdurum\tdegisen_dosya',
      '2026-11-20-1000\tekran-x\torta\tgpt-6.2-sol\t5\ttamam\t1',
      '2026-11-20-1010\tekran-x\torta\tgpt-6.2-sol\t3\ttamam\t1',
      '2026-11-20-1100\tsoru-havuzu\tbasit\tglm-5.3\t40\ttamam\t1',
      '2026-11-20-1200\tsss\tbasit\tglm-5.3\t8\ttamam\t1',
      '2026-11-20-1300\tuc-y\torta\tgpt-6.2-sol\t12\ttamam\t3',
      '2026-11-20-1400\tseri\tbasit\tgpt-6-luna\t1\thata\t0',
      '2026-11-20-1500\tlint-temiz\torta\tgpt-6.2-sol\t9\ttamam\t4',
      '2026-11-20-1600\trls\tust\tgpt-6.2-astra\t6\tlimit-bitti\t0',
      '2026-11-20-1700\trls\tust\tgpt-6.2-astra\t7\thata\t0',
      '2026-11-20-1800\trls\torta\tgpt-6.2-sol\t4\tkabul\t2',
      '2026-11-20-1900\tagy-x\torta\tagy:gemini-4-neon\t5\tkota-bitti\t0',
      '2026-11-20-2000\tsurum-x\tsurum\tsurum.sh\t-\tcanli\t2',
      '',
    ].join('\n'));
    writeFileSync(path.join(kok, 'dersler.md'), [
      '# Dersler', '', '## Model karnesi', '',
      '| Tarih | Dal | Seviye → model | Süre | Sonuç | Şefin düzeltmesi | Not |',
      '|---|---|---|---|---|---|---|',
      '| 20.11 | sss | basit → glm-5.3 | 8 dk | KABUL ilk tur | ret | ruhsuz metin |',
      '| 20.11 | ios-ayar | iOS → claude-opus-5-5 | ~35 dk | KABUL | yok | |',
      '',
    ].join('\n'));
    const cikti = path.join(kok, 'karne.js');
    const sonuc = spawnSync('python3', ['-I', fileURLToPath(new URL('../toplayici/karne-topla.py', import.meta.url)),
      path.join(kok, 'dersler.md'), path.join(kok, 'kayit.tsv'), cikti, '--codex', codex, '--repo', kok], { encoding: 'utf8' });
    assert.equal(sonuc.status, 0, sonuc.stderr);
    const window = {};
    vm.runInNewContext(readFileSync(cikti, 'utf8'), { window });
    const isler = Object.fromEntries(window.KARNE.isler.map(i => [`${i.dal}/${i.model}`, i]));
    const ozet = k => duz([isler[k].tur, isler[k].sonuc, isler[k].turSayisi]);
    assert.deepEqual(ozet('ekran-x/Sol'), ['ios', 'kabul', 2]);
    assert.equal(isler['ekran-x/Sol'].dakika, 8);
    assert.deepEqual(ozet('soru-havuzu/GLM'), ['icerik', 'red', 1]);
    assert.deepEqual(ozet('sss/GLM'), ['belge', 'red', 1], 'şefin RET kararı kapıyı ezer');
    assert.equal(isler['sss/GLM'].not, 'ruhsuz metin');
    assert.deepEqual(ozet('uc-y/Sol'), ['sunucu', 'kabul', 1]);
    assert.deepEqual(ozet('seri/Luna'), ['sql', 'red', 1]);
    assert.deepEqual(ozet('lint-temiz/Sol'), ['bakim', 'kabul', 1], 'parantez içindeki "ios/ hariç" yol sayılmaz');
    assert.deepEqual(ozet('rls/Astra'), ['sql', 'devredildi', 1], 'limit turu sayılmaz, iş Sol\'a geçti');
    assert.deepEqual(ozet('rls/Sol'), ['sql', 'kabul', 1]);
    assert.deepEqual(ozet('agy-x/Neon'), ['diger', 'altyapi', 0]);
    assert.deepEqual(ozet('ios-ayar/Opus'), ['ios', 'kabul', 1], 'yalnız dersler.md\'deki Claude işi de sayılır');
    assert.ok(!Object.keys(isler).some(k => k.endsWith('/surum.sh')), 'sürüm betiği model değil');
    assert.deepEqual(duz(window.KARNE.isTurleri.map(t => t.id).slice(0, 3)), ['ios', 'gorsel', 'icerik']);
    assert.ok(window.KARNE.modeller.Sol, 'eski alanlar duruyor');
  } finally {
    rmSync(kok, { recursive: true, force: true });
  }
});
