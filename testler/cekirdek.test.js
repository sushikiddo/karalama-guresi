import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { olcu, ozellikler } from '../oyun/js/sekil.js';
import { ekle, kullanilan, EK_HAK } from '../oyun/js/murekkep.js';
import { boyaDene, dolgu } from '../oyun/js/boya.js';
import { adTak } from '../oyun/js/ad.js';
import { botHamle, HAMLELER, raunt, yener } from '../oyun/js/dovus.js';
import { iskelet, solveTwoBoneIK } from '../oyun/js/iskelet.js';
import { DOGUS_SURE, dogus, MASA, raundKur, SAYFA } from '../oyun/js/koreografi.js';

const resim = (...cizgiler) => ({ cizgiler, boyalar: [] });
const halka = (w, h = w) => Array.from({ length: 65 }, (_, i) => {
  const a = i * Math.PI / 32;
  return [Math.round(w * Math.cos(a) * 10) / 10, Math.round(h * Math.sin(a) * 10) / 10];
});
const sekiller = [
  resim([[0, 0], [150, 0]]),
  resim([[0, 0]]),
  resim(halka(95)),
  resim(halka(10, 97)),
  resim([[0, 0], [20, 10], [5, 20]], [[90, 60]], [[65, 10], [75, 24]], [[15, 68], [10, 60]]),
];
const gucler = sekiller.map(ozellikler);
const tekrar = (x) => [x, x, x];
const diziler = HAMLELER.flatMap((a) => HAMLELER.flatMap((b) => HAMLELER.map((c) => [a, b, c])));
const aynala = (kazanan) => kazanan === 'a' ? 'b' : kazanan === 'b' ? 'a' : null;

test('mekanik çekirdek yalnız izinli matematiği kullanır', () => {
  for (const ad of ['sekil', 'murekkep', 'dovus', 'ad']) {
    const kaynak = readFileSync(new URL('../oyun/js/' + ad + '.js', import.meta.url), 'utf8');
    assert.doesNotMatch(kaynak, /\b(?:Date|performance|crypto|random)\b|\*\*/);
    for (const [, islem] of kaynak.matchAll(/\bMath\.(\w+)/g)) {
      assert.ok(['sqrt', 'floor', 'round', 'min', 'max', 'abs'].includes(islem), islem);
    }
  }
});

test('güçler dış gövdeden, renk ve iç çizgilerden bağımsız hesaplanır', () => {
  const [cizgi, nokta, yuvarlak, uzun] = gucler;
  const sivri = ozellikler(resim([[-45, 40], [0, -55], [45, 40], [-45, 40]]));
  assert.ok(cizgi.agirlik > nokta.agirlik);
  assert.ok(yuvarlak.agirlik > uzun.agirlik);
  const kose = [[0, 0], [100, 0], [50, 90]];
  assert.ok(ozellikler(resim(...kose.map((p) => [p]))).agirlik <
    ozellikler(resim([...kose, kose[0]])).agirlik);
  assert.ok(uzun.boy > cizgi.boy);
  assert.ok(sivri.sivri > yuvarlak.sivri);
  assert.ok(yuvarlak.yuvarlak > uzun.yuvarlak);
  const suslu = resim(halka(95), [[-3, 2], [10, 10]]);
  suslu.boyalar.push({ x: 12, y: 12, renk: 'mavi', n: 1 });
  assert.deepEqual(ozellikler(suslu), yuvarlak);
  for (const guc of gucler) {
    assert.equal(guc.hiz, 100 - guc.agirlik);
    for (const puan of Object.values(guc)) assert.ok(Number.isInteger(puan) && puan >= 0 && puan <= 100);
  }
});

test('mürekkep karaktere göre ölçülür ve ek çizginin hakkı ayrıdır', () => {
  const kucuk = resim([[0, 0], [0, 100], [100, 100]]);
  const buyuk = resim([[20, 40], [20, 240], [220, 240]]);
  assert.equal(kullanilan(kucuk), kullanilan(buyuk));
  assert.equal(olcu(resim([[4, 5]])).S, 100);
  const cizgi = [];
  const kagit = resim(cizgi);
  assert.ok(ekle(cizgi, [0.04, 0.06], kagit, { ekBoy: 100 }));
  assert.deepEqual(cizgi[0], [0, 0.1]);
  assert.ok(ekle(cizgi, [200, 0.1], kagit, { ekBoy: 100 }));
  assert.equal(ekle(cizgi, [201, 0.1], kagit, { ekBoy: 100 }), false);
  assert.equal(kullanilan(kagit), 1);
  const geriIleri = Array.from({ length: 12 }, (_, i) => [100 * (i % 2), 0]);
  assert.equal(ekle(geriIleri, [0, 0], resim(geriIleri)), false);
  assert.ok(ekle([], [0, 0], resim(geriIleri), { ekBoy: 100 }));
  assert.equal(EK_HAK, 2);
});

const cerceve = (aralik) => [[50 - aralik / 2, 0], [0, 0], [0, 80], [100, 80], [100, 0], [50 + aralik / 2, 0]];
function maskeDegeri(alan, x, y) {
  const i = Math.floor((x - alan.x0) / alan.hucre), j = Math.floor((y - alan.y0) / alan.hucre);
  return i >= 0 && i < alan.en && j >= 0 && j < alan.boy ? alan.maske[j * alan.en + i] : 0;
}

test('boya görünür küçük açıklığı kapatır, büyük açıklıktan akar ve küçük gözleri doldurur', () => {
  const kagit = resim(cerceve(19));
  const boya = boyaDene(kagit, 50, 30, 'sari');
  assert.ok(boya);
  kagit.boyalar.push(boya);
  const alan = dolgu(kagit, 0);
  assert.equal(maskeDegeri(alan, 50, 30), 1);
  assert.equal(maskeDegeri(alan, 2.5, 30), 1, 'çizginin altına girer');
  assert.equal(maskeDegeri(alan, -0.5, 30), 0);
  assert.equal(maskeDegeri(alan, 50, -4), 0);
  for (const aralik of [23, 35]) assert.equal(boyaDene(resim(cerceve(aralik)), 50, 30, 'sari'), null);
  const goz = resim([[0, 0], [9, 0], [9, 9], [0, 9], [0, 0]]);
  assert.ok(boyaDene(goz, 4.5, 4.5, 'mavi'));
  assert.ok(boyaDene(resim([[1, 0], [0, 0], [0, 9], [9, 9], [9, 0], [8, 0]]), 4.5, 4.5, 'mavi'));
  kagit.cizgiler.push([[0, 45], [100, 45]]);
  assert.deepEqual(dolgu(kagit, 0), alan);
  assert.equal(maskeDegeri(dolgu({ ...kagit, boyalar: [boyaDene(kagit, 50, 30, 'pembe')] }, 0), 50, 68), 0);
});

test('telefon boyutundaki uzun bir açık kenar dolgusunun işlem süresi', () => {
  const kagit = resim([[118, 10], [10, 10], [10, 490], [240, 490], [240, 10], [131, 10]]);
  const bas = performance.now();
  const boya = boyaDene(kagit, 120, 240, 'yesil');
  const sure = performance.now() - bas;
  assert.ok(boya);
  assert.ok(sure < 50, sure + ' ms');
  console.log('250 × 500 birimlik çizimde Windows dolgu süresi', sure.toFixed(1) + ' ms');
});

test('baskın boya yeniden boyanınca huy değişir, şekil aynı adı tutar', () => {
  const kagit = resim(halka(35));
  const yalın = adTak(kagit);
  for (const [renk, huy, sifat] of [['kirmizi', 'kizgin', 'Kızgın'], ['mavi', 'dertli', 'Dertli']]) {
    kagit.boyalar.push(boyaDene(kagit, 0, 0, renk));
    assert.deepEqual(adTak(kagit), { ad: sifat + ' ' + yalın.ad, huy });
  }
  assert.equal(adTak(kagit).ad, adTak(structuredClone(kagit)).ad);
});

test('hamle üstünlükleri, itki ve bot ağırlıkları', () => {
  for (const [a, b] of [['atil', 'celme'], ['celme', 'dur'], ['dur', 'atil']]) {
    assert.equal(yener(a, b), 1);
    assert.equal(yener(b, a), -1);
    assert.equal(yener(a, a), 0);
    for (const gucA of gucler) {
      for (const gucB of gucler) {
        const raund = raunt(gucA, gucB, tekrar(a), tekrar(b));
        assert.equal(raund.bitis, 'dustu');
        assert.ok(raund.adimlar.every(({ itis }) => itis >= 34 && itis <= 45));
        assert.equal(raund.kazanan, 'a');
      }
    }
  }
  for (const hamle of HAMLELER) {
    assert.deepEqual(botHamle(-42, { atil: 0, celme: 0, dur: 0, [hamle]: 5 }), tekrar(hamle));
  }
  assert.deepEqual(botHamle(2026), botHamle(2026));
  assert.equal(raunt(gucler[0], gucler[2], tekrar('dur'), tekrar('dur')).bitis, 'berabere');
  const ilkItis = (a, b, hamA, hamB) => raunt(a, b, tekrar(hamA), tekrar(hamB)).adimlar[0].itis;
  const temel = { agirlik: 50, boy: 50, hiz: 50, sivri: 50, yuvarlak: 50 };
  for (const [a, b, kimin, ozellik, yon] of [
    ['atil', 'celme', 0, 'sivri', 1], ['atil', 'celme', 0, 'hiz', 1], ['atil', 'celme', 1, 'agirlik', -1],
    ['celme', 'dur', 0, 'boy', 1], ['celme', 'dur', 1, 'boy', 1], ['celme', 'dur', 1, 'yuvarlak', -1],
    ['dur', 'atil', 0, 'agirlik', 1], ['dur', 'atil', 1, 'sivri', -1],
  ]) {
    const puan = (deger) => {
      const taraflar = [temel, temel];
      taraflar[kimin] = { ...temel, [ozellik]: deger };
      return ilkItis(...taraflar, a, b);
    };
    assert.ok(yon * (puan(100) - puan(0)) > 0, a + ' ' + ozellik);
  }
});

test('729 hamle dizisiyle uç eşleşmelerde kazanma oranı, tekrar ve a/b aynası', () => {
  let alt = 1, ust = 0;
  for (const [i, a] of gucler.entries()) {
    for (const b of gucler.slice(i + 1)) {
      let galibiyet = 0;
      for (const da of diziler) {
        for (const db of diziler) {
          const x = raunt(a, b, da, db);
          const y = raunt(b, a, db, da);
          assert.deepEqual(raunt(a, b, da, db), x);
          assert.equal(y.bitis, x.bitis);
          assert.equal(y.kazanan, aynala(x.kazanan));
          assert.deepEqual(y.adimlar, x.adimlar.map((k) => ({
            ...k, a: k.b, b: k.a, konum: 0 - k.konum, kazanan: aynala(k.kazanan),
          })));
          if (x.kazanan === 'a') galibiyet++;
        }
      }
      const oran = galibiyet / (diziler.length * diziler.length);
      const karsi = diziler.flatMap((da) => diziler.map((db) => raunt(a, b, da, db).kazanan))
        .filter((x) => x === 'b').length / (diziler.length * diziler.length);
      alt = Math.min(alt, oran, karsi);
      ust = Math.max(ust, oran, karsi);
    }
  }
  assert.ok(alt >= 0.38 && ust <= 0.62, [alt, ust].join(' – '));
  console.log('Uç eşleşmelerde galibiyet aralığı', alt, ust);
});

test('iskelet çizgileri birleştirir, doğuş evreleri ve iki kemik sonludur', () => {
  const isk = iskelet(sekiller[4]);
  assert.ok(isk.kaymalar.some(({ x, y }) => x !== 0 || y !== 0));
  assert.equal(dogus(isk, 0, 1, 0).topla, 0);
  assert.deepEqual(dogus(isk, 0, 1, 0.5).goz.ac, [0, 0]);
  assert.equal(dogus(isk, 0, 1, 1.7).goz.ac[0], 1);
  assert.equal(dogus(isk, 0, 1, DOGUS_SURE).bacakOran, 1);
  const bacak = solveTwoBoneIK({ x: 0, y: 0 }, { x: 100, y: 100 }, 10, 9);
  const ara = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  assert.ok(Math.abs(ara(bacak.kalca, bacak.diz) - 10) < 1e-9);
  assert.ok(Math.abs(ara(bacak.diz, bacak.bilek) - 9) < 1e-9);
});

const fark = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sonlu = (deger) => {
  if (typeof deger === 'number') assert.ok(Number.isFinite(deger));
  else if (deger && typeof deger === 'object') Object.values(deger).forEach(sonlu);
};

test('uç çizimlerin tüm hamle çiftleri 60 Hz’de sürekli, dengeli ve tekrar edilebilir', () => {
  const iskeletler = sekiller.map(iskelet);
  for (const [i, iskA] of iskeletler.entries()) {
    for (const [j, iskB] of iskeletler.entries()) {
      const ornekler = HAMLELER.flatMap((ha) => HAMLELER.map((hb) => [tekrar(ha), tekrar(hb)]));
      ornekler.push([HAMLELER, ['celme', 'dur', 'atil']], [['dur', 'celme', 'atil'], HAMLELER]);
      for (const [ha, hb] of ornekler) {
        const mantik = raunt(iskA.guc, iskB.guc, ha, hb);
        const oyun = raundKur(mantik, iskA, iskB);
        const etiket = [i, j, ha, hb].join(' ');
        const ara = [0.4, 6.17, 2.13, 8.9].map(oyun.an);
        for (const k of [2, 0, 3, 1]) assert.deepEqual(oyun.an([0.4, 6.17, 2.13, 8.9][k]), ara[k]);
        assert.equal(oyun.olaylar.filter((o) => o.tur === 'kart').length, mantik.adimlar.length);
        let once = oyun.an(0);
        let hizlar = { a: [0, 0], b: [0, 0] };
        for (let k = 1; k <= Math.ceil(oyun.sure * 60); k++) {
          const t = k / 60;
          const simdi = oyun.an(t);
          sonlu(simdi);
          const yatay = (p, isk) => Math.max(...isk.disHat.map(([x, y]) =>
            Math.abs(Math.cos(p.aci) * x * p.sx - Math.sin(p.aci) * y * p.sy))) +
              isk.kalinlik / 2 * Math.hypot(Math.cos(p.aci) * p.sx, Math.sin(p.aci) * p.sy);
          const temas = t % 3 >= 1.18 && t % 3 <= 1.8;
          if (!temas && t < mantik.adimlar.length * 3) {
            assert.ok(simdi.b.x - simdi.a.x >= yatay(simdi.a, iskA) + yatay(simdi.b, iskB) - 4,
              etiket + ' gövdeler t=' + t);
          }
          for (const kim of ['a', 'b']) {
            const p = simdi[kim], o = once[kim];
            const mesaj = etiket + ' ' + kim + ' t=' + t;
            assert.ok(fark(p, o) <= 14, mesaj + ' gövde');
            assert.ok(Math.abs(p.aci - o.aci) <= 0.5, mesaj + ' açı');
            const hiz = Math.abs(p.x - o.x) < 0.025 ? 0 : Math.sign(p.x - o.x);
            const [ilki, ikincisi] = hizlar[kim];
            assert.ok(!(hiz && ilki === hiz && ikincisi === -hiz), mesaj + ' yatay titreme');
            hizlar[kim] = [ikincisi, hiz];
            for (const [ayak, b] of p.bacak.entries()) {
              for (const nokta of [b.diz, b.bilek, b.uc]) {
                const zemin = Math.abs(nokta.x) <= SAYFA ? 0 : MASA;
                assert.ok(nokta.y <= zemin + 1e-6, mesaj + ' zemin ' + JSON.stringify(nokta));
                assert.ok(Math.abs(nokta.x - simdi.kamera.x) <= simdi.kamera.en / 2);
                assert.ok(Math.abs(nokta.y - simdi.kamera.y) <= simdi.kamera.en / 2);
              }
              const g = o.bacak[ayak].bilek;
              if (t < mantik.adimlar.length * 3 && Math.abs(g.y) < 0.005 && Math.abs(b.bilek.y) < 0.005) {
                assert.ok(Math.abs(g.x - b.bilek.x) < 0.5, mesaj + ' pati kayması');
              }
            }
          }
          once = simdi;
        }
        const final = oyun.an(oyun.sure);
        if (mantik.kazanan) {
          const galip = final[mantik.kazanan];
          const maglup = final[aynala(mantik.kazanan)];
          assert.ok(Math.abs(galip.x) < SAYFA && galip.y < 0);
          assert.ok(Math.abs(maglup.x) > SAYFA && maglup.y > 0);
          assert.equal(maglup.hal, 'yatik');
        }
        for (const [n, a] of mantik.adimlar.entries()) {
          const { a: sol, b: sag } = oyun.an((n + 1) * 3 - 0.001);
          assert.ok(sol.x < sag.x);
          if (a.konum > 0) assert.ok(sag.x > oyun.an(0).b.x);
          if (a.konum < 0) assert.ok(sol.x < oyun.an(0).a.x);
        }
      }
    }
  }
});

test('boya kendi parçasına bağlı kalır, son çizgiyi takip etmez', () => {
  const tasi = (s, x, y) => s.map(([u, v]) => [u + x, v + y]);
  const kagit = resim(tasi(halka(22), 35, 45), tasi(halka(30), 135, 85),
    [[120, 145], [153, 147]], [[35, 45]]);
  kagit.boyalar.push(
    { x: 34, y: 44, renk: 'mavi', n: 3 },
    { x: 135, y: 85, renk: 'sari', n: 3 },
    { x: 40, y: 50, renk: 'pembe', n: 4 },
  );
  const isk = iskelet(kagit);
  assert.notDeepEqual(isk.kaymalar[0], isk.kaymalar[1]);
  assert.deepEqual(isk.boyaKaymalar, [isk.kaymalar[0], isk.kaymalar[1], isk.kaymalar[0]]);
  const merkez = olcu(kagit);
  for (const [i, cizgi] of kagit.cizgiler.entries()) {
    for (const [j, [x, y]] of cizgi.entries()) {
      assert.ok(Math.abs(isk.cizgiler[i][j][0] - isk.kaymalar[i].x - (x - merkez.cx) * isk.olcek) < 1e-9);
      assert.ok(Math.abs(isk.cizgiler[i][j][1] - isk.kaymalar[i].y - (y - merkez.cy) * isk.olcek) < 1e-9);
    }
  }
});

test('dağınık kaybedenin yüzü ve kalçaları toplu gövdeyle birlikte düşer', () => {
  const tasi = (s, x, y) => s.map(([u, v]) => [u + x, v + y]);
  const isk = iskelet(resim(tasi(halka(19), 30, 35), tasi(halka(26), 105, 66), [[25, 95], [62, 120]]));
  const nokta = iskelet(sekiller[1]);
  const oyun = raundKur(raunt(nokta.guc, isk.guc, tekrar('dur'), tekrar('atil')), nokta, isk);
  const kapsiyor = ({ x, y }, serit) => {
    let ic = false;
    for (let i = 1; i < serit.length; i++) {
      const [ax, ay] = serit[i - 1], [bx, by] = serit[i];
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) ic = !ic;
    }
    return ic;
  };
  for (const g of isk.gozler) assert.ok(isk.cizgiler.slice(0, 2).some((s) => kapsiyor(g, s)));
  for (const t of [0, 1.39, 9.65, 10.2, oyun.sure]) {
    const p = oyun.an(t).b;
    assert.equal(p.topla, 1);
    for (const [i, { kalca }] of p.bacak.entries()) {
      const { x, y } = isk.kalcalar[i];
      assert.ok(isk.cizgiler.some((s) => kapsiyor({ x, y }, s) ||
        s.some(([u, v]) => Math.hypot(u - x, v - y) <= isk.kalinlik)));
      assert.ok(Math.abs(kalca.x - (p.x + Math.cos(p.aci) * x * p.sx - Math.sin(p.aci) * y * p.sy)) < 1e-9);
      assert.ok(Math.abs(kalca.y - (p.y + Math.sin(p.aci) * x * p.sx + Math.cos(p.aci) * y * p.sy)) < 1e-9);
    }
  }
});

test('koşu, çelme ve siper ayrışır, temas yüz milisaniye donar', () => {
  const ince = iskelet(sekiller[0]), yuvarlak = iskelet(sekiller[2]);
  const kur = (sol, sag) => raundKur(raunt(ince.guc, yuvarlak.guc, tekrar(sol), tekrar(sag)), ince, yuvarlak);
  const blok = kur('atil', 'dur');
  const ilk = blok.an(0);
  const olay = blok.olaylar.find(({ tur }) => tur === 'blok');
  assert.ok(blok.an(0.7).a.x < ilk.a.x - 4);
  assert.ok(blok.an(olay.t).a.x > ilk.a.x + 45);
  assert.ok(blok.an(olay.t).a.sx < 0.7);
  assert.ok(blok.an(olay.t).b.sy < 0.8);
  assert.deepEqual(blok.an(olay.t), blok.an(olay.t + 0.09));
  assert.notDeepEqual(blok.an(olay.t), blok.an(olay.t + 0.12));

  const kafa = kur('atil', 'atil');
  const carpma = kafa.olaylar.find(({ tur }) => tur === 'carpma');
  assert.ok(kafa.an(carpma.t).a.x > kafa.an(0).a.x + 30);
  assert.ok(kafa.an(carpma.t).b.x < kafa.an(0).b.x - 30);
  assert.ok(kafa.an(carpma.t).b.sx < 0.8);
  const celme = kur('celme', 'celme');
  const degme = celme.olaylar.find(({ tur }) => tur === 'celme');
  const p = celme.an(degme.t);
  assert.ok(p.a.bacak[1].uc.x - p.a.bacak[1].kalca.x > 14);
  assert.ok(p.b.bacak[0].kalca.x - p.b.bacak[0].uc.x > 14);
  assert.ok(celme.an(degme.t + 0.39).a.bacak.every(({ uc }) => uc.y < -3));
  assert.ok(celme.an(degme.t + 0.39).b.bacak.every(({ uc }) => uc.y < -3));
  assert.ok(ilk.a.bacak.every(({ kalca }) => kalca.y < -15));

  const yatik = blok.an(blok.sure).a;
  assert.ok(Math.abs(Math.cos(yatik.aci) + 1) < 0.01);
  assert.ok(yatik.bacak.every(({ uc, kalca }) => uc.y < kalca.y));
});
