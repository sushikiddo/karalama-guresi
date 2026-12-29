import test from 'node:test';
import assert from 'node:assert/strict';
import { adTak } from '../oyun/js/ad.js';
import { boyaDene, dolgu } from '../oyun/js/boya.js';
import { KADRO } from '../oyun/js/kadro.js';
import { coz, ekSadelestir, macCozumle, paketle, sadelestir } from '../oyun/js/paket.js';

const ID = '0dd0c0ffee123456';
const URL = 'http://192.168.0.18:8777/#';
const atil = Array(3).fill('atil');
const celme = Array(3).fill('celme');
const dur = Array(3).fill('dur');
const ek = [[20, 20], [50, 50]];
const davet = (a = 0) => ({
  id: ID,
  a,
  b: null,
  rauntlar: [],
  bekleyen: { taraf: 'a', hamle: atil, ek: null },
});

function gidisDonus(mac) {
  const metin = paketle(mac);
  assert.ok(metin);
  assert.deepEqual(coz(metin), mac);
  assert.equal(paketle(coz(metin)), metin);
  return metin;
}

function saglamali(dizi) {
  const baytlar = Buffer.from([...dizi, 0, 0, 0, 0]);
  let kontrol = 2166136261;
  for (const bayt of dizi) kontrol = Math.imul(kontrol ^ bayt, 16777619) >>> 0;
  baytlar.writeUInt32LE(kontrol, dizi.length);
  return baytlar.toString('base64url');
}

function ornekCizim(i) {
  const yuvarla = (n) => Math.round(n * 10) / 10;
  const cevre = Array.from({ length: 141 }, (_, j) => {
    const t = j * Math.PI / 70;
    const titre = 1 + 0.13 * Math.cos((i + 2) * t);
    return [yuvarla(100 + Math.cos(t) * (27 + i * 3) * titre), yuvarla(110 + Math.sin(t) * (53 - i) * titre)];
  });
  const resim = { cizgiler: [cevre, [[75, 96]], [[111, 94]], [[85, 123], [97, 127], [110, 123]]], boyalar: [] };
  resim.boyalar.push(boyaDene(resim, 101, 112, 'sari'));
  return resim;
}

test('Beş kadro ve on boyalı çizim birebir açılır ve sıradan bağlantılar 1200 karaktere sığar', () => {
  for (const [i, kadro] of KADRO.entries()) {
    const mac = davet(i);
    const metin = gidisDonus(mac);
    const kisi = macCozumle(coz(metin)).a;
    assert.equal(kisi.ad, kadro.ad);
    assert.deepEqual(kisi.resim, kadro.resim);
    console.log(`${kadro.ad}: ${URL.length + metin.length} karakter`);
    assert.ok(URL.length + metin.length <= 1200);
  }
  for (let i = 0; i < 10; i++) {
    const ham = ornekCizim(i);
    const sade = sadelestir(ham);
    assert.ok(sade, `${i + 1}. karalama sadeleşmedi`);
    assert.ok(sade.cizgiler[0].length < ham.cizgiler[0].length);
    assert.ok(dolgu(sade, 0), 'Boya kayboldu');
    const mac = davet(sade);
    const metin = gidisDonus(mac);
    assert.equal(macCozumle(coz(metin)).a.ad, adTak(sade).ad);
    console.log(`Karalama ${i + 1}: ${URL.length + metin.length} karakter`);
    assert.ok(URL.length + metin.length <= 1200);
  }
});

test('Duvarın yanındaki boya daha ince ızgarayla korunur', () => {
  const resim = {
    cizgiler: [[[0.1, 0.1], [80.1, 0.1], [80.1, 80.1], [0.1, 80.1], [0.1, 0.1]]],
    boyalar: [{ x: 76.6, y: 40, renk: 'mavi', n: 1 }],
  };
  assert.ok(dolgu(resim, 0));
  const sade = sadelestir(resim);
  assert.equal(sade.boyalar[0].x, 76.5);
  const alan = (r) => dolgu(r, 0).maske.reduce((adet, hucre) => adet + hucre, 0);
  assert.equal(alan(sade), alan(resim));
});

test('Bir karakter değişikliği ve bütün kesilme noktaları güvenli, hamleler düz yazılmıyor', () => {
  const mac = davet(sadelestir(ornekCizim(9)));
  const metin = gidisDonus(mac);
  assert.match(metin, /^[A-Za-z0-9_-]+$/);
  assert.doesNotMatch(metin, /atil|celme|dur/);
  const duz = Buffer.from(metin, 'base64url').toString('latin1');
  assert.doesNotMatch(duz, /atil|celme|dur/);
  for (let i = 0; i < metin.length; i++) {
    for (const harf of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_') {
      if (harf === metin[i]) continue;
      const sonuc = coz(metin.slice(0, i) + harf + metin.slice(i + 1));
      if (sonuc !== null) assert.ok(macCozumle(sonuc));
    }
    assert.equal(coz(metin.slice(0, i)), null);
    assert.equal(coz(metin.slice(0, i) + metin.slice(i + 1)), null);
  }
  for (const veri of [null, {}, '<script>', 'A'.repeat(100_000)]) assert.equal(coz(veri), null);
});

test('Eski sürüm, aşırı mürekkep, sınır aşımı, dev diziler ve imkânsız sıra reddedilir', () => {
  // Gövde özeti geçerli olsa da sürüm sıfır açılmaz.
  const eski = Buffer.from(paketle(davet()), 'base64url').subarray(0, -4);
  eski[0] = 0;
  assert.equal(coz(saglamali(eski)), null);
  // Sağlamadan geçen elle kurulmuş paketler de ayrıştırma ve kural sınırlarına takılır.
  const sahteDavet = (icerik) => saglamali([1, ...Buffer.from(ID, 'hex'), ...icerik, 0, 0, 1]);
  assert.equal(coz(sahteDavet([6, 1, 0, 255, 255, 127])), null); // Dev nokta sayısı
  assert.equal(coz(sahteDavet([6, 1, 0, 1, 130, 32, 0])), null); // x = 2049
  const ileriGeri = Array.from({ length: 23 }, (_, i) => [i % 2 ? 179 : 180, 1, 0]).flat();
  assert.equal(coz(sahteDavet([6, 1, 0, 24, 0, 0, ...ileriGeri])), null); // Fazla mürekkep
  const resim = (cizgiler) => ({ cizgiler, boyalar: [] });
  for (const hatali of [
    davet(resim([[[0, 0], [Number.MAX_VALUE, 1]]])),
    davet(resim([Array.from({ length: 25 }, (_, i) => [i % 2 * 90, 0])])),
    davet(resim([Array.from({ length: 15_000 }, () => [0, 0])])),
    davet(resim([[[0, 0], [1, 1]]]).cizgiler),
    { ...davet(), bekleyen: { taraf: 'b', hamle: atil, ek: null } },
    { ...davet(), bekleyen: { taraf: 'a', hamle: atil, ek } },
    { ...davet(), bekleyen: { taraf: 'a', hamle: ['dur', 'dur', '?'], ek: null } },
    { ...davet(), b: 1 },
    { ...davet(), bekleyen: null },
    { ...davet(), b: 1, rauntlar: [{ a: atil, b: celme, ek: null }], bekleyen: { taraf: 'b', hamle: dur, ek: null } },
    { ...davet(), b: 1, rauntlar: [{ a: atil, b: celme, ek: null }], bekleyen: { taraf: 'b', hamle: dur, ek: [[-1000, 0], [1000, 0]] } },
    { ...davet(), b: 1, rauntlar: [{ a: atil, b: celme, ek }, { a: atil, b: celme, ek }], bekleyen: null },
  ]) {
    assert.equal(paketle(hatali), null);
  }
});

test('İki taraf 2–0, 2–1 ve berabereli maçlarda aynı adı, gücü, skoru ve sonucu çıkarır', () => {
  for (const [siralar, skor] of [
    [[[atil, celme], [atil, celme]], { a: 2, b: 0 }],
    [[[atil, celme], [celme, atil], [dur, atil]], { a: 2, b: 1 }],
    [[[dur, dur], [atil, celme], [celme, atil], [dur, atil]], { a: 2, b: 1 }],
  ]) {
    let mac = { ...davet(sadelestir(ornekCizim(4))), bekleyen: { taraf: 'a', hamle: siralar[0][0], ek: null } };
    const taraflar = [mac, null];
    const rakip = 1;
    const ilkAd = macCozumle(mac).a.ad;
    for (const [i, [a, b]] of siralar.entries()) {
      const gelen = coz(gidisDonus(mac));
      const veren = macCozumle(mac);
      assert.deepEqual(macCozumle(gelen), veren);
      const taraf = veren.yollayan === 'a' ? 'b' : 'a';
      const eklenen = veren.kaybeden === taraf ? ekSadelestir(ek, veren[taraf].resim) : null;
      const yeniRaunt = { a, b, ek: mac.bekleyen.ek ?? eklenen };
      const siradaki = siralar[i + 1];
      const kaybeden = a[0] === b[0] ? null : a[0] === 'celme' ? 'a' : 'b';
      mac = {
        ...gelen,
        b: rakip,
        rauntlar: [...gelen.rauntlar, yeniRaunt],
        bekleyen: siradaki ? {
          taraf, hamle: siradaki[taraf === 'a' ? 0 : 1],
          ek: kaybeden === taraf ? ek : null,
        } : null,
      };
      taraflar[taraf === 'a' ? 0 : 1] = mac;
    }
    const sonuc = macCozumle(mac);
    const diger = macCozumle(coz(gidisDonus(mac)));
    assert.deepEqual(sonuc, diger);
    assert.deepEqual(sonuc.skor, skor);
    assert.equal(sonuc.kazanan, 'a');
    assert.equal(sonuc.a.ad, ilkAd);
    assert.equal(sonuc.b.ad, KADRO[rakip].ad);
    assert.equal(taraflar[sonuc.yollayan === 'a' ? 0 : 1], mac);
    assert.equal(sonuc.rauntlar.filter(({ sonuc }) => sonuc.kazanan === null).length, siralar.length - skor.a - skor.b);
    assert.ok(URL.length + paketle(mac).length < 4000);
  }
});

test('İki yoğun çizim, iki dolu ek çizgi ve uzun beraberlik dizisi 4000 karakterin altında', () => {
  const cizgiler = Array.from({ length: 85 }, (_, i) => [[110 + i * 2, 150], [111 + i * 2, 151], [112 + i * 2, 150]]);
  const a = { cizgiler, boyalar: [] };
  const b = { cizgiler: cizgiler.map((cizgi) => cizgi.map(([x, y]) => [x, y + 5])), boyalar: [] };
  const ek = Array.from({ length: 194 }, (_, i) => [100 + i, 153 + i % 2]);
  const mac = {
    id: ID, a, b,
    rauntlar: [
      ...Array.from({ length: 120 }, () => ({ a: dur, b: dur, ek: null })),
      { a: atil, b: celme, ek: null },
      { a: celme, b: atil, ek },
      { a: dur, b: atil, ek },
    ],
    bekleyen: null,
  };
  const uzunluk = URL.length + gidisDonus(mac).length;
  console.log(`Yoğun 2–1 maç (120 beraberlik): ${uzunluk} karakter`);
  assert.ok(uzunluk < 4000);
});

test('Onaylanmış yerel raunt yeniden açılır, bağlantı olarak reddedilir', async () => {
  const { kayitOku, kayitYaz } = await import('../oyun/js/kayit.js');
  const depo = Object.create(null);
  Object.defineProperties(depo, {
    getItem: { value: (anahtar) => depo[anahtar] ?? null },
    setItem: { value: (anahtar, deger) => { depo[anahtar] = deger; } },
  });
  Object.defineProperty(globalThis, 'localStorage', { value: depo, configurable: true });
  try {
    // A ilk raundu kaybetti. İkinci raundu kendi ek çizgisiyle kazandı.
    const mac = {
      id: ID, a: sadelestir(ornekCizim(0)), b: 1,
      rauntlar: [{ a: celme, b: atil, ek: null }, { a: atil, b: celme, ek }],
      bekleyen: null,
    };
    const gelen = {
      ...mac, rauntlar: mac.rauntlar.slice(0, 1),
      bekleyen: { taraf: 'b', hamle: celme, ek: null },
    };
    const paket = paketle(mac, { taslak: true });
    assert.ok(paket);
    assert.equal(paketle(mac), null);
    assert.equal(coz(paket), null);
    assert.equal(kayitYaz(gelen, 'a', paketle(gelen)), true);
    assert.equal(kayitYaz(mac, 'a', paket, { taslak: true }), true);

    const yenilenen = await import('../oyun/js/kayit.js?yenile');
    const kayit = yenilenen.kayitOku(ID);
    assert.equal(kayit.taslak, true);
    assert.equal(kayit.taraf, 'a');
    assert.deepEqual(kayit.mac, mac);
    assert.deepEqual(yenilenen.surenMaclar().map((k) => k.mac), [mac]);
    assert.deepEqual(macCozumle(kayit.mac, { taslak: true }).skor, { a: 1, b: 1 });

    const yollanan = { ...mac, bekleyen: { taraf: 'a', hamle: dur, ek: null } };
    const yanit = paketle(yollanan);
    assert.ok(yanit);
    assert.equal(yenilenen.kayitYaz(yollanan, 'a', yanit), true);
    assert.equal(kayitOku(ID).taslak, false);
    assert.deepEqual(kayitOku(ID).mac, yollanan);
  } finally {
    delete globalThis.localStorage;
  }
});
