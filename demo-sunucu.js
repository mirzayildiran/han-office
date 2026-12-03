'use strict';

// Demo ve hızlı önizleme sunucusu: kurulum yapmadan Han sahnesini ve Kontrol Kulesi sayfalarını açar.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { ayarYukle, istemciAyari } = require('./han-ayar.js');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 8765);
const KOMUTA_DIZINI = path.join(__dirname, 'komuta');
const TIPLER = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function istek(req, res) {
  const ham = String(req.url || '/').split('?')[0];
  if (ham === '/' || ham === '/index.html') {
    res.writeHead(302, { Location: '/ofis.html' });
    return res.end();
  }
  if (ham === '/ayar.json') {
    res.writeHead(200, { 'Content-Type': TIPLER['.json'], 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(istemciAyari(ayarYukle())));
  }
  const goreli = path.normalize(ham).replace(/^(\.\.[/\\])+/, '').replace(/^\/+/, '');
  const dosya = path.join(KOMUTA_DIZINI, goreli);
  if (!dosya.startsWith(KOMUTA_DIZINI + path.sep) || !fs.existsSync(dosya) || !fs.statSync(dosya).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bulunamadı');
  }
  const tip = TIPLER[path.extname(dosya)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': tip, 'Cache-Control': 'no-store' });
  fs.createReadStream(dosya).pipe(res);
}

if (require.main === module) {
  const sunucu = http.createServer(istek);
  sunucu.listen(PORT, HOST, () => {
    console.log(`Han demo sunucusu hazır: http://${HOST}:${PORT}/ofis.html`);
  });
}

module.exports = { istek };
