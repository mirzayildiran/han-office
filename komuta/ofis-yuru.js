// Ofis işçilerinin yürüme kararları: sahneden bağımsız, saf işlevler (komuta.test.mjs bunları dener).
(() => {
  // Gri (boşta) bu kadar kesintisiz sürmeden mola yürüyüşü başlamaz; oda değişikliği de bu kadar kararlı olmalı.
  const BEKLE = 50000;

  // Yeşile dönüş anında: kayıt silinir. Gri başlayınca saat tutulur; süre dolana kadar true (masada bekle).
  function griBekliyor(kayit, calis, simdi, bekle = BEKLE) {
    if (calis) { kayit.griBas = 0; return false; }
    if (!kayit.griBas) kayit.griBas = simdi;
    return simdi - kayit.griBas < bekle;
  }

  // İstenen oda mevcut odadan farklıysa ancak bekle süresince aynı kalırsa ona geçilir.
  function odaKarari(kayit, istenen, mevcut, simdi, bekle = BEKLE) {
    if (!mevcut || istenen === mevcut) { kayit.oda = null; return istenen; }
    if (kayit.oda !== istenen) { kayit.oda = istenen; kayit.t = simdi; }
    if (simdi - kayit.t >= bekle) { kayit.oda = null; return istenen; }
    return mevcut;
  }

  // Yürürken hedef değişince olduğu yerden dönüş yolu.
  // gecilen: yürüyüşün başı dahil geçilen noktalar; kalan: önündeki noktalar.
  // basaDon: yeni hedef yürüyüşün başladığı yerse geçilen yolu tersten izle.
  // Değilse geriye doğru en yakın koridor noktasına kadar dön; arkada koridor yoksa önündeki ilk koridor noktasına git.
  function geriYol(gecilen, kalan, koridorZ, basaDon) {
    const geri = [...gecilen].reverse();
    if (basaDon) return { yol: geri, koridorda: false };
    const koridor = p => Math.abs(p.z - koridorZ) < 1e-6;
    const i = geri.findIndex(koridor);
    if (i >= 0) return { yol: geri.slice(0, i + 1), koridorda: true };
    const j = kalan.findIndex(koridor);
    if (j >= 0) return { yol: kalan.slice(0, j + 1), koridorda: true };
    return { yol: geri, koridorda: false };
  }

  const ayniYer = (a, b) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < .05;

  window.ofisYuru = { BEKLE, griBekliyor, odaKarari, geriYol, ayniYer };
})();
