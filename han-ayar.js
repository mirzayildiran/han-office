'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const KOK = __dirname;
const VARSAYILAN = JSON.parse(fs.readFileSync(path.join(KOK, 'han.config.example.json'), 'utf8'));

function genislet(yol, ev = os.homedir()) {
  if (typeof yol !== 'string' || !yol) return yol;
  if (yol === '~') return ev;
  if (yol.startsWith('~/')) return path.join(ev, yol.slice(2));
  return yol;
}

function birlestir(taban, ust) {
  if (!ust || typeof ust !== 'object' || Array.isArray(ust)) return taban;
  const sonuc = { ...taban };
  for (const [k, v] of Object.entries(ust)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && taban[k] && typeof taban[k] === 'object' && !Array.isArray(taban[k])) {
      sonuc[k] = birlestir(taban[k], v);
    } else if (v !== undefined) {
      sonuc[k] = v;
    }
  }
  return sonuc;
}

function ayarYukle({ ev = process.env.HOME || os.homedir(), dosya } = {}) {
  const adaylar = [
    dosya,
    process.env.HAN_CONFIG,
    path.join(KOK, 'han.config.json'),
    path.join(ev, '.config/han-office/han.config.json'),
  ].filter(Boolean);

  let ham = {};
  let kaynak = null;
  for (const yol of adaylar) {
    try {
      ham = JSON.parse(fs.readFileSync(yol, 'utf8'));
      kaynak = yol;
      break;
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  const a = birlestir(VARSAYILAN, ham);
  return {
    ...a,
    _kaynak: kaynak,
    _kok: KOK,
    ofisDizini: genislet(a.ofisDizini, ev),
    configDizini: genislet(a.configDizini, ev),
    isciDizini: genislet(a.isciDizini, ev),
    yolHaritasi: genislet(a.yolHaritasi, ev),
    projeler: {
      ...a.projeler,
      ana: genislet(a.projeler.ana, ev),
      dagitim: genislet(a.projeler.dagitim, ev),
      ek: Array.isArray(a.projeler.ek) ? a.projeler.ek.map(p => genislet(p, ev)) : [],
    },
    karne: {
      ...a.karne,
      dersler: genislet(a.karne.dersler, ev),
      kayit: genislet(a.karne.kayit, ev),
    },
    limit: {
      ...a.limit,
      codexbarYolu: genislet(a.limit.codexbarYolu, ev),
    },
  };
}

// Tarayıcıya gönderilebilecek salt görünüm ayarları (yerel dosya yolları içermez).
function istemciAyari(a) {
  return {
    projeAdi: a.projeAdi,
    saatDilimi: a.saatDilimi,
    havaDurumu: a.havaDurumu,
    kpssTarihi: a.kpssTarihi,
    modeller: a.modeller,
    isciler: a.isciler,
  };
}

module.exports = { ayarYukle, istemciAyari, genislet, VARSAYILAN };
