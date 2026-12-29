import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { olcu, ozellikler } from '../oyun/js/sekil.js';
import { ekle, kullanilan, EK_HAK } from '../oyun/js/murekkep.js';
import { boyaDene, dolgu } from '../oyun/js/boya.js';
import { adTak } from '../oyun/js/ad.js';
import { botHamle, HAMLELER, raunt, yener } from '../oyun/js/dovus.js';
import { iskelet, solveTwoBoneIK } from '../oyun/js/iskelet.js';
import { KADRO } from '../oyun/js/kadro.js';
import { ADIM_SURE, bekle, DOGUS_SURE, dogus, HUY_LAFLARI, MASA, raundKur, SAYFA } from '../oyun/js/koreografi.js';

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
        const darbeler = oyun.olaylar.filter(({ uzuv }) => uzuv);
        let once = oyun.an(0);
        let hizlar = { a: [0, 0], b: [0, 0] };
        for (let k = 1; k <= Math.ceil(oyun.sure * 60); k++) {
          const t = k / 60;
          const simdi = oyun.an(t);
          sonlu(simdi);
          // Atışta rakip elde taşınır; gövdeler bilerek değer.
          const temas = darbeler.some((o) => t >= o.t - .12 && t <= o.t + Math.max(o.don + .16, o.tasima ?? 0));
          if (!temas && t < mantik.adimlar.length * ADIM_SURE) {
            const aralik = (p, isk, aci) => {
              const c = Math.cos(p.aci - aci), s = Math.sin(p.aci - aci);
              const merkez = p.x * Math.cos(aci) + p.y * Math.sin(aci);
              const uclar = isk.disHat.map(([x, y]) => merkez + c * x * p.sx * p.yon - s * y * p.sy);
              const pay = isk.kalinlik / 2 * Math.hypot(c * p.sx, s * p.sy);
              return [Math.min(...uclar) - pay, Math.max(...uclar) + pay];
            };
            const farkli = [0, Math.PI / 2, simdi.a.aci, simdi.a.aci + Math.PI / 2,
              simdi.b.aci, simdi.b.aci + Math.PI / 2].some((aci) => {
              const [a0, a1] = aralik(simdi.a, iskA, aci), [b0, b1] = aralik(simdi.b, iskB, aci);
              return Math.min(a1, b1) - Math.max(a0, b0) <= 4;
            });
            assert.ok(farkli, etiket + ' gövdeler t=' + t);
          }
          for (const kim of ['a', 'b']) {
            const p = simdi[kim], o = once[kim];
            const mesaj = etiket + ' ' + kim + ' t=' + t;
            assert.ok(fark(p, o) <= 14, mesaj + ' gövde ' + fark(p, o));
            assert.ok(Math.abs(p.aci - o.aci) <= 0.5, mesaj + ' açı');
            assert.ok(p.sx >= .75 && p.sx <= 1.27 && p.sy >= .75 && p.sy <= 1.27 &&
              Math.abs(p.sx * p.sy - 1) < .15, mesaj + ' ezilme ' + [p.sx, p.sy]);
            for (const [a, kol] of p.kol.entries()) {
              assert.ok(fark(kol.el, o.kol[a].el) < 53, mesaj + ' yumruk');
              for (const nokta of [kol.dirsek, kol.el]) {
                assert.ok(nokta.y <= (Math.abs(nokta.x) <= SAYFA ? 0 : MASA) + 1e-6, mesaj + ' kol zeminde');
              }
            }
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
              if (t < mantik.adimlar.length * ADIM_SURE && Math.abs(g.y) < 0.005 && Math.abs(b.bilek.y) < 0.005) {
                assert.ok(Math.abs(g.x - b.bilek.x) < 0.5, mesaj + ' pati kayması ' + JSON.stringify({ ayak, g, b, x0:o.x, x1:p.x, hal:p.hal }));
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
          const { a: sol, b: sag } = oyun.an((n + 1) * ADIM_SURE - 0.001);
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
      assert.ok(Math.abs(kalca.x - (p.x + Math.cos(p.aci) * x * p.sx * p.yon - Math.sin(p.aci) * y * p.sy)) < 1e-9);
      assert.ok(Math.abs(kalca.y - (p.y + Math.sin(p.aci) * x * p.sx * p.yon + Math.cos(p.aci) * y * p.sy)) < 1e-9);
    }
  }
});

test('varyasyon, temas anı ve kol-ayak uçları gerçek hareketi izler', () => {
  const iskeletler = sekiller.map(iskelet);
  const hatalar = new Map();
  for (const [i, a] of iskeletler.entries()) {
    for (const [j, b] of iskeletler.entries()) {
      for (const ha of HAMLELER) for (const hb of HAMLELER) {
        const oyun = raundKur(raunt(a.guc, b.guc, tekrar(ha), tekrar(hb)), a, b);
        const sahneler = oyun.olaylar.filter((o) => o.tur === 'kart').map((o) => o.sahne);
        assert.equal(new Set(sahneler).size, sahneler.length);
        for (const o of oyun.olaylar.filter((o) => o.uzuv)) {
          const f = oyun.an(o.t);
          const v = o.vuran === 0 ? f.a : f.b;
          const isk = o.vuran === 0 ? a : b;
          const el = v.kol[o.kol].el;
          const uc = o.uzuv === 'ayak' ? v.bacak[1].uc : o.uzuv === 'omuz' ? v.kol[1].omuz :
            { x: el.x + v.yon * isk.elBoy * .9, y: el.y };
          const mesafe = fark(uc, o);
          const tur = o.uzuv + (o.havada ? ' çapraz' : '') + ' ' + o.sahne;
          if (mesafe > (hatalar.get(tur)?.mesafe ?? 0)) hatalar.set(tur, { mesafe, i, j, t: o.t });
          if (o.hareket === 'tut' || o.hareket === 'bacakTut') {
            const p = oyun.an(o.t + o.don + .15);
            const vuran = o.vuran === 0 ? p.a : p.b;
            const hedef = o.hedef === 0 ? p.a : p.b;
            const [x, y] = o.yer;
            const c = Math.cos(hedef.aci), s = Math.sin(hedef.aci);
            const tutus = o.bacaga ? hedef.bacak[1].diz : {
              x: hedef.x + c * x * hedef.sx * hedef.yon - s * y * hedef.sy,
              y: hedef.y + s * x * hedef.sx * hedef.yon + c * y * hedef.sy,
            };
            const el = vuran.kol[o.kol].el;
            assert.ok(fark({ x: el.x + vuran.yon * isk.elBoy * .9, y: el.y }, tutus) <= 4, JSON.stringify(o));
          }
          const don = oyun.an(o.t + o.don * .7);
          assert.ok(fark(don.a, f.a) < 1e-8 && fark(don.b, f.b) < 1e-8, JSON.stringify(o));
        }
      }
    }
  }
  const sorunlar = [...hatalar].filter(([, { mesafe }]) => mesafe > 4);
  assert.equal(sorunlar.length, 0, JSON.stringify(sorunlar));
});

test('küçük ayrı kafa, çöp adam, armut, çizgi ve nokta orantılı yüz alır', () => {
  const tasi = (s, x, y) => s.map(([u, v]) => [u + x, v + y]);
  const kucuk = iskelet(resim(tasi(halka(52, 64), 0, 19), tasi(halka(12), 0, -56)));
  const cop = iskelet(resim(tasi(halka(17), 0, -44), [[0, -27], [0, 44], [-18, 81]],
    [[0, 44], [21, 78]], [[-23, -7], [0, -13], [23, -7]]));
  const armut = iskelet(resim([[0, -60], [11, -56], [15, -41], [11, -24], [35, 15],
    [39, 38], [22, 60], [-18, 60], [-38, 42], [-34, 15], [-12, -24], [-16, -41], [-11, -56], [0, -60]]));
  for (const isk of [kucuk, cop, armut, ...sekiller.map(iskelet)]) {
    const [sol, sag] = isk.gozler;
    assert.ok(sol.rx >= 1 && sol.rx <= 9.5);
    const oran = (sag.x - sol.x + sol.rx + sag.rx) / isk.yuzEn;
    if (isk.yuzSiniri && isk.yuzEn < 62) assert.ok(oran >= .53 && oran <= .70, String(oran));
  }
  assert.ok(kucuk.gozler[0].rx < 4 && kucuk.gozler[0].y < -30);
  assert.ok(cop.gozler[0].rx < 5);
  assert.ok(iskelet(sekiller[2]).gozler[0].rx > 8);
});

test('taraflar değişince sahne seçimi ve animasyon yatayda aynalanır', () => {
  const a = iskelet(sekiller[2]), b = iskelet(sekiller[4]);
  for (const ha of HAMLELER) for (const hb of HAMLELER) {
    const sol = raundKur(raunt(a.guc, b.guc, tekrar(ha), tekrar(hb)), a, b);
    const sag = raundKur(raunt(b.guc, a.guc, tekrar(hb), tekrar(ha)), b, a);
    assert.deepEqual(sol.olaylar.map((o) => o.sahne), sag.olaylar.map((o) => o.sahne));
    for (const t of [.2, .94, 1.62, 2.24, 6.31, 9.55, 11.99, sol.sure]) {
      const p = sol.an(t).a, q = sag.an(t).b;
      assert.ok(Math.abs(p.x + q.x) < 1e-8 && Math.abs(p.y - q.y) < 1e-8, [ha, hb, t, p.x, q.x, p.y, q.y].join(' '));
      assert.ok(Math.abs(p.aci + q.aci) < 1e-8);
      for (const [i, kol] of p.kol.entries()) {
        assert.ok(Math.abs(kol.el.x + q.kol[i].el.x) < 1e-8 && Math.abs(kol.el.y - q.kol[i].el.y) < 1e-8);
      }
    }
  }
});

test('atış, aparkat ve süpürme rakibi ayrı biçimde havalandırır', () => {
  const iskeletler = [iskelet(sekiller[2]), iskelet(sekiller[4])];
  const gorulen = new Set();
  for (const a of sekiller.map(iskelet)) {
    for (const b of iskeletler) {
      for (const ha of HAMLELER) for (const hb of HAMLELER) {
        const oyun = raundKur(raunt(a.guc, b.guc, tekrar(ha), tekrar(hb)), a, b);
        for (const o of oyun.olaylar.filter((x) => ['asirt', 'bacakKaldir', 'aparkat', 'supur'].includes(x.hareket))) {
          if (o.tur === 'darbe' || !o.kim) continue;
          const kim = o.hedef ? 'b' : 'a', isk = o.hedef ? b : a;
          let tepe = 0;
          for (let t = o.t; t < o.t + .9; t += 1 / 60) {
            const p = oyun.an(t)[kim];
            const alt = Math.max(...isk.disHat.map(([x, y]) =>
              p.y + Math.sin(p.aci) * x * p.sx * p.yon + Math.cos(p.aci) * y * p.sy));
            tepe = Math.max(tepe, -alt);
          }
          const enAz = { asirt: isk.boy / 2, bacakKaldir: isk.boy / 2, aparkat: isk.boy / 2, supur: 8 }[o.hareket];
          assert.ok(tepe >= enAz, o.hareket + ' ' + tepe + ' < ' + enAz);
          gorulen.add(o.hareket);
        }
      }
    }
  }
  assert.ok(gorulen.has('asirt') && gorulen.has('aparkat') && gorulen.has('supur'), [...gorulen].join());
});

test('gözler topuz, kulak ve ponpona değil kafaya oturur', () => {
  const nene = iskelet(KADRO[0].resim);
  const topuz = nene.cizgiler[2];
  const orta = (i) => topuz.reduce((n, p) => n + p[i], 0) / topuz.length;
  for (const g of nene.gozler) {
    assert.ok(Math.hypot(g.x - orta(0), g.y - orta(1)) > 10, 'göz topuzda');
    assert.ok(g.y < 0 && g.rx > 3.5, JSON.stringify(g));
  }
  const kedi = iskelet(resim(halka(50), [[-42, -28], [-38, -68], [-12, -48], [-42, -28]],
    [[42, -28], [38, -68], [12, -48], [42, -28]]));
  const ponpon = iskelet(resim(halka(50), halka(8).map(([x, y]) => [x, y - 56])));
  for (const isk of [kedi, ponpon]) {
    assert.ok(isk.gozler[0].rx > 6 && isk.yuzEn > 60, JSON.stringify([isk.gozler[0], isk.yuzEn]));
  }
  for (const karakter of KADRO) {
    const [sol, sag] = iskelet(karakter.resim).gozler;
    assert.ok(sol.rx >= 2.5 && sag.x > sol.x, karakter.ad + JSON.stringify(sol));
  }
});

test('donma süresi darbe ve karakter ağırlığına göre artar, vurulan titrer, gerilme okunur', () => {
  const hafif = iskelet(sekiller[1]); // nokta (düşük ağırlık)
  const agir = iskelet(sekiller[2]);  // yuvarlak (yüksek ağırlık)
  assert.ok(agir.guc.agirlik > hafif.guc.agirlik);

  const oyunAgir = raundKur(raunt(agir.guc, hafif.guc, tekrar('atil'), tekrar('celme')), agir, hafif);
  const oyunHafif = raundKur(raunt(hafif.guc, agir.guc, tekrar('atil'), tekrar('celme')), hafif, agir);

  // İlk adım (düşürmeyen): yoklama (~3 kare) < orta (~6 kare) < belirleyici (10-12 kare)
  const adim0 = oyunAgir.olaylar.filter((o) => o.adim === 0 && o.uzuv);
  const yokla = adim0.find((o) => o.n === 0);
  const orta = adim0.find((o) => o.n === 1);
  const belirleyici = adim0.find((o) => o.sonDarbe);
  assert.ok(yokla && orta && belirleyici);
  assert.ok(yokla.don >= 2.5 / 60 && yokla.don <= 3.6 / 60, 'yoklama: ' + yokla.don * 60);
  assert.ok(orta.don >= 5.2 / 60 && orta.don <= 6.8 / 60, 'orta: ' + orta.don * 60);
  assert.ok(belirleyici.don >= 10 / 60 - 1e-4 && belirleyici.don <= 12 / 60 + 1e-4, 'belirleyici: ' + belirleyici.don * 60);
  assert.ok(yokla.don < orta.don && orta.don < belirleyici.don);

  // Maçı düşüren belirleyici darbe en çok 14 kare ve düşürmeyenden uzun
  const dusuren = oyunAgir.olaylar.find((o) => o.dusuren);
  assert.ok(dusuren);
  assert.ok(dusuren.don > belirleyici.don && dusuren.don <= 14 / 60 + 1e-6, 'dusuren: ' + dusuren.don * 60);

  // Ağır karakterin belirleyici donması hafif karakterden uzun
  const belirleyiciHafif = oyunHafif.olaylar.find((o) => o.adim === 0 && o.sonDarbe);
  assert.ok(belirleyici.don > belirleyiciHafif.don);

  // Donma sırasında vurulan çok az titrer, vuran kıpırdamaz
  const donOrta = oyunAgir.an(belirleyici.t + belirleyici.don * 0.42);
  const vuran = belirleyici.vuran === 0 ? donOrta.a : donOrta.b;
  const vurulan = belirleyici.hedef === 0 ? donOrta.a : donOrta.b;
  assert.equal(Math.hypot(vuran.titreme.x, vuran.titreme.y), 0);
  const tit = Math.hypot(vurulan.titreme.x, vurulan.titreme.y);
  assert.ok(tit > 0.2 && tit < 4, 'titreşim: ' + tit);

  // Belirleyici darbeden önce en az 0.12 sn sabit gerilme pozu
  const g1 = oyunAgir.an(belirleyici.t - 0.18)[belirleyici.vuran === 0 ? 'a' : 'b'];
  const g2 = oyunAgir.an(belirleyici.t - 0.06)[belirleyici.vuran === 0 ? 'a' : 'b'];
  assert.equal(g1.hal, 'hazirlan');
  assert.equal(g2.hal, 'hazirlan');
  assert.ok(fark(g1, g2) < 1e-6);
});

test('her huy çifti sürekli, zemin üstünde, aynı konumda ve aynalanabilir', () => {
  const HUYLAR = ['kizgin', 'neseli', 'dertli', 'kiskanc', 'asik', 'gizemli', 'boyasiz'];
  const iskA = iskelet(sekiller[2]);
  const iskB = iskelet(sekiller[4]);
  const mantik = raunt(iskA.guc, iskB.guc, ['atil', 'celme', 'dur'], ['celme', 'dur', 'atil']);
  const baz = raundKur(mantik, iskA, iskB);

  for (const huyA of HUYLAR) {
    for (const huyB of HUYLAR) {
      const oyun = raundKur(mantik, iskA, iskB, { huyA, huyB });
      assert.equal(oyun.sure, baz.sure);
      let once = oyun.an(0);
      for (let k = 1; k <= Math.ceil(oyun.sure * 60); k++) {
        const t = k / 60;
        const simdi = oyun.an(t);
        const ref = baz.an(t);
        sonlu(simdi);
        for (const kim of ['a', 'b']) {
          const p = simdi[kim], o = once[kim];
          const mesaj = huyA + '/' + huyB + ' ' + kim + ' t=' + t.toFixed(2);
          // Huy gövde x konumunu değiştirmez
          assert.ok(Math.abs(p.x - ref[kim].x) < 1e-6, mesaj + ' konum farkı');
          assert.ok(fark(p, o) <= 14, mesaj + ' gövde hızı ' + fark(p, o));
          assert.ok(Math.abs(p.aci - o.aci) <= 0.5, mesaj + ' açı');
          for (const [ci, kol] of p.kol.entries()) {
            assert.ok(fark(kol.el, o.kol[ci].el) < 53, mesaj + ' yumruk');
            for (const nokta of [kol.dirsek, kol.el]) {
              assert.ok(nokta.y <= (Math.abs(nokta.x) <= SAYFA ? 0 : MASA) + 1e-6, mesaj + ' kol zemin');
            }
          }
          for (const b of p.bacak) {
            for (const nokta of [b.diz, b.bilek, b.uc]) {
              assert.ok(nokta.y <= (Math.abs(nokta.x) <= SAYFA ? 0 : MASA) + 1e-6, mesaj + ' bacak zemin');
            }
          }
        }
        once = simdi;
      }
    }
  }

  // Huy çiftleri a/b yer değiştirince aynalanır
  const mantikTers = raunt(iskB.guc, iskA.guc, ['celme', 'dur', 'atil'], ['atil', 'celme', 'dur']);
  const sol = raundKur(mantik, iskA, iskB, { huyA: 'kizgin', huyB: 'asik' });
  const sag = raundKur(mantikTers, iskB, iskA, { huyA: 'asik', huyB: 'kizgin' });
  for (const t of [0, 0.35, 1.85, 3.4, 5.2, sol.sure - 0.5]) {
    const p = sol.an(t).a, q = sag.an(t).b;
    assert.ok(Math.abs(p.x + q.x) < 1e-8 && Math.abs(p.y - q.y) < 1e-8);
    assert.ok(Math.abs(p.aci + q.aci) < 1e-8);
    assert.ok(Math.abs(p.titreme.x + q.titreme.x) < 1e-8);
  }
});

test('huyların gard pozları birbirinden ölçülür biçimde farklıdır', () => {
  const HUYLAR = ['kizgin', 'neseli', 'dertli', 'kiskanc', 'asik', 'gizemli', 'boyasiz'];
  const isk = iskelet(sekiller[2]);
  const mantik = raunt(isk.guc, isk.guc, tekrar('atil'), tekrar('celme'));
  const pozlar = HUYLAR.map((huy) => raundKur(mantik, isk, isk, { huyA: huy, huyB: 'boyasiz' }).an(0).a);
  const beklemeler = HUYLAR.map((huy) => bekle(isk, 0, 1, 0.4, huy));

  const gardFarki = (p, q) =>
    Math.abs(p.aci - q.aci) * 40 +
    Math.abs(p.y - q.y) +
    fark(p.kol[0].el, q.kol[0].el) +
    fark(p.kol[1].el, q.kol[1].el);

  for (let i = 0; i < HUYLAR.length; i++) {
    for (let j = i + 1; j < HUYLAR.length; j++) {
      const df = gardFarki(pozlar[i], pozlar[j]);
      assert.ok(df > 8, HUYLAR[i] + ' vs ' + HUYLAR[j] + ' gard farkı: ' + df);
      const db = gardFarki(beklemeler[i], beklemeler[j]);
      assert.ok(db > 8, HUYLAR[i] + ' vs ' + HUYLAR[j] + ' bekle farkı: ' + db);
    }
  }
});

test('laf seçimi belirli, raunt içinde tekrarsız, aynalanabilir ve yazı dosyasına uyumludur', () => {
  const HUYLAR = ['kizgin', 'neseli', 'dertli', 'kiskanc', 'asik', 'gizemli', 'boyasiz'];
  const izinli = /^[A-Za-zÇĞİÖŞÜçğıöşü0-9 .,!?…]+$/;
  for (const huy of HUYLAR) {
    assert.ok(HUY_LAFLARI[huy]);
    for (const rol of ['kazanan', 'kaybeden']) {
      assert.ok(HUY_LAFLARI[huy][rol].length >= 3, huy + ' ' + rol);
      for (const s of HUY_LAFLARI[huy][rol]) {
        assert.match(s, izinli, 'izinsiz harf: ' + s);
      }
    }
  }

  const iskA = iskelet(sekiller[2]);
  const iskB = iskelet(sekiller[4]);
  const mantik = raunt(iskA.guc, iskB.guc, ['atil', 'celme', 'dur'], ['celme', 'dur', 'atil']);
  const mantikTers = raunt(iskB.guc, iskA.guc, ['celme', 'dur', 'atil'], ['atil', 'celme', 'dur']);

  for (const huyA of HUYLAR) {
    for (const huyB of HUYLAR) {
      const o1 = raundKur(mantik, iskA, iskB, { huyA, huyB });
      const o2 = raundKur(mantik, iskA, iskB, { huyA, huyB });
      const laflar1 = o1.olaylar.filter((o) => o.tur === 'laf');
      const laflar2 = o2.olaylar.filter((o) => o.tur === 'laf');
      // Belirlilik
      assert.deepEqual(laflar1, laflar2);
      // Adım başına en çok 1 laf ve raunt içinde tekrar etmez
      assert.ok(laflar1.length >= 1 && laflar1.length <= mantik.adimlar.length);
      assert.equal(new Set(laflar1.map((l) => l.adim)).size, laflar1.length);
      assert.equal(new Set(laflar1.map((l) => l.metin)).size, laflar1.length, huyA + '/' + huyB);
      for (const l of laflar1) {
        assert.ok(l.sure >= 0.8 && l.sure <= 1.05, 'laf süresi: ' + l.sure);
        const an = o1.an(l.t + l.sure * 0.5);
        assert.equal(an[l.kim].laf?.metin, l.metin);
        assert.equal(an[aynala(l.kim)].laf, null);
      }
      // Ayna: a ve b yer değiştirince konuşan aynalanır, metin aynı kalır
      const ters = raundKur(mantikTers, iskB, iskA, { huyA: huyB, huyB: huyA });
      const laflarTers = ters.olaylar.filter((o) => o.tur === 'laf');
      assert.equal(laflarTers.length, laflar1.length);
      for (let k = 0; k < laflar1.length; k++) {
        assert.equal(laflarTers[k].kim, aynala(laflar1[k].kim));
        assert.equal(laflarTers[k].metin, laflar1[k].metin);
      }
    }
  }
});

test('büyük huy hareketleri çalışır ve işaretler sürekli değil şaka anında çıkar', () => {
  const iskA = iskelet(sekiller[2]);
  const iskB = iskelet(sekiller[4]);
  const mantik = raunt(iskA.guc, iskB.guc, ['atil', 'celme', 'dur'], ['celme', 'dur', 'atil']);

  // Gardda (t=0.25) işaret sürekli durmaz
  for (const huy of ['kizgin', 'neseli', 'dertli', 'kiskanc', 'asik', 'gizemli']) {
    const oyun = raundKur(mantik, iskA, iskB, { huyA: huy, huyB: 'boyasiz' });
    assert.equal(oyun.an(0.25).a.isaret, null, huy + ' gardda işaret durmamalı');
  }

  // Kızgın: ayağını vurunca defterZiplama ve rakip hafifçe zıplar
  const baz = raundKur(mantik, iskA, iskB);
  const kizgin = raundKur(mantik, iskA, iskB, { huyA: 'kizgin', huyB: 'boyasiz' });
  let maxDefter = 0, maxRakipKalk = 0, ofkeGorundu = false;
  for (let t = 2.22; t <= 2.86; t += 1 / 60) {
    const f = kizgin.an(t), r = baz.an(t);
    maxDefter = Math.max(maxDefter, Math.abs(f.a.defterZiplama));
    maxRakipKalk = Math.max(maxRakipKalk, r.b.y - f.b.y);
    if (f.a.isaret === 'ofke') ofkeGorundu = true;
  }
  assert.ok(maxDefter > 1.5 && maxRakipKalk > 4 && ofkeGorundu, [maxDefter, maxRakipKalk, ofkeGorundu].join());

  // Neşeli: şaka penceresinde tam tur (2π) döner
  const neseli = raundKur(mantik, iskA, iskB, { huyA: 'neseli', huyB: 'boyasiz' });
  assert.ok(neseli.an(2.90).a.aci - neseli.an(2.20).a.aci > 5.5);
  assert.equal(neseli.an(2.50).a.isaret, 'nota');

  // Dertli: yere bakar ve ter damlası çıkar
  const dertli = raundKur(mantik, iskA, iskB, { huyA: 'dertli', huyB: 'boyasiz' });
  assert.ok(dertli.an(2.52).a.goz.bakY > 0.6);
  assert.equal(dertli.an(2.52).a.isaret, 'ter');

  // Kıskanç: kaybederken de taklit eder ve soru işareti çıkar
  const kiskanc = raundKur(mantik, iskA, iskB, { huyA: 'boyasiz', huyB: 'kiskanc' });
  assert.equal(kiskanc.an(2.60).b.isaret, 'soru');

  // Âşık: öpücük yollar, kalp rakibe hedeflenir
  const asik = raundKur(mantik, iskA, iskB, { huyA: 'asik', huyB: 'boyasiz' });
  const fa = asik.an(2.62);
  assert.equal(fa.a.isaret, 'kalp');
  assert.ok(Math.abs(fa.a.isaretHedefX - fa.b.x) < 1e-6);

  // Gizemli: gizemliFaz > 0 ve ucnokta işareti
  const gizemli = raundKur(mantik, iskA, iskB, { huyA: 'gizemli', huyB: 'boyasiz' });
  assert.ok(gizemli.an(2.55).a.gizemliFaz > 0.3);
  assert.equal(gizemli.an(2.55).a.isaret, 'ucnokta');
});
