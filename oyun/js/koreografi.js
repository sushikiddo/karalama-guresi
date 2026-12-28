import { solveTwoBoneIK } from './iskelet.js';

export const SAYFA = 150;
export const MASA = 70;
export const DOGUS_SURE = 4.1;

export const ADIM_SURE = 3.4;
const TAM_TUR = 2 * Math.PI;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const oran = (t, bas, son) => clamp((t - bas) / (son - bas), 0, 1);
const yumusak = (u) => u * u * (3 - 2 * u);
const gec = (t, bas, son) => yumusak(oran(t, bas, son));
const ara = (a, b, u) => a + (b - a) * u;
const yay = (u) => 4 * u * (1 - u);
const vurgu = (t, a, b, c) => gec(t, a, b) * (1 - gec(t, b, c));

const goz = (yon, ac = [1, 1], tip = 'acik', bakY = 0) => ({ ac, tip, bakX: yon, bakY });
const kirp = (t, an) => 1 - vurgu(t, an - 0.06, an, an + 0.09);
const altKalca = (isk) => Math.max(...isk.kalcalar.map((k) => k.y));
const taban = (isk) => Math.max(isk.boy / 2 + 8, altKalca(isk) + isk.bacakBoy * 0.75);

function cevir(x, y, aci) {
  return { x: x * Math.cos(aci) - y * Math.sin(aci), y: x * Math.sin(aci) + y * Math.cos(aci) };
}

function yarilar(isk, aci, sx, sy) {
  const c = Math.cos(aci), s = Math.sin(aci);
  let x = 0, y = 0;
  for (const [px, py] of isk.disHat) {
    x = Math.max(x, Math.abs(c * px * sx - s * py * sy));
    y = Math.max(y, Math.abs(s * px * sx + c * py * sy));
  }
  return {
    x: x + isk.kalinlik / 2 * Math.hypot(c * sx, s * sy),
    y: y + isk.kalinlik / 2 * Math.hypot(s * sx, c * sy),
  };
}

function durus(isk, i, x, yon, zemin = 0) {
  const ayak = x + yon * (isk.kalcalar[i].x * 0.86 + (i ? 1 : -1) * isk.ayakBoy * 0.62);
  return { x: zemin === MASA ? ayak : clamp(ayak, -SAYFA + isk.ayakBoy, SAYFA - isk.ayakBoy), y: zemin };
}

function adimAyagi(isk, i, yon, bas, son, u, yukselis = 1, sure = 1) {
  if (bas === son) return durus(isk, i, bas, yon);
  const adet = Math.max(1, Math.min(Math.ceil(Math.abs(son - bas) / (isk.bacakBoy * .85)), Math.floor(sure * 9)));
  const dongu = Math.min(adet - 1, Math.floor(u * adet));
  const zaman = u * adet - dongu;
  const acik = oran(zaman, i / 2, (i + 1) / 2);
  const x = ara(bas, son, (dongu + yumusak(acik)) / adet);
  const ayak = durus(isk, i, x, yon);
  ayak.y -= yay(acik) * yukselis * (8 + isk.guc.hiz * 0.10);
  return ayak;
}

function poz(isk, x, yon, {
  aci = 0, sx = 1, sy = 1, zemin = 0, kalk = 0, cok = 0, kat = 0,
  ayaklar = isk.kalcalar.map((_, i) => durus(isk, i, x, yon, zemin)),
  tekme, bakis = goz(yon), bacakOran = 1, topla = 1, hal = 'bekle', burgu = 0, yat = 0,
} = {}) {
  sx = clamp(sx, .8, 1.25);
  sy = clamp(sy, .8, 1.25);
  const yari = yarilar(isk, aci * yon, sx, sy);
  const baglar = isk.kalcalar.map((k) => ({
    ...cevir(k.x * sx * yon, k.y * sy, aci),
    uzunluk: isk.bacakBoy + altKalca(isk) - k.y,
  }));
  const dizPayi = Math.max(...baglar.map((bag) => bag.y + bag.uzunluk * 0.52));
  // Yatan gövde bacak boyunda havada kalmaz, yere oturur.
  const y = ara(Math.min(zemin - taban(isk) + cok - kalk, zemin - yari.y - kalk,
    zemin - ara(dizPayi, yari.y, kat)), zemin - yari.y - kalk, yat);
  const bacak = baglar.map((bag, i) => {
    const kalca = { x: x + bag.x, y: y + bag.y };
    const { uzunluk } = bag;
    const havada = cevir((i ? 1 : -1) * yon * uzunluk * 0.26, uzunluk * 0.3, aci);
    const hedef = {
      x: ara(ayaklar[i].x, kalca.x + havada.x, kat),
      // Yatanın bacakları havaya kalkar; yerde sürünmez.
      y: Math.min(zemin - yat * kat * isk.bacakBoy * .35, ara(ayaklar[i].y, kalca.y + havada.y, kat)),
    };
    if (i === 1 && tekme) {
      hedef.x = ara(hedef.x, tekme.x - yon * isk.ayakBoy, tekme.u);
      hedef.y = ara(hedef.y, Math.min(zemin, tekme.y), tekme.u);
    }
    const eklemler = solveTwoBoneIK(kalca, hedef, uzunluk * 0.52, uzunluk * 0.48, -yon);
    const ucY = ayaklar[i].ucY ?? 0;
    const parmak = cevir(yon * Math.sqrt(isk.ayakBoy * isk.ayakBoy - ucY * ucY), ucY, aci * kat * (i === 1 && tekme ? 1 - tekme.u : 1));
    return {
      ...eklemler,
      uc: { x: eklemler.bilek.x + parmak.x, y: Math.min(zemin, eklemler.bilek.y + parmak.y) },
    };
  });
  const tasma = Math.max(0, ...bacak.map(({ diz }) => diz.y - zemin));
  if (tasma) {
    for (const eklem of bacak) for (const nokta of Object.values(eklem)) nokta.y -= tasma;
  }
  return { x, y: y - tasma, aci, sx, sy, yon, goz: bakis, bacak, bacakOran, topla, hal, burgu };
}

export function bekle(isk, x, yon, t, huy) {
  const nefes = Math.sin(t * (huy === 'kizgin' ? 5 : 3));
  const ac = kirp((Math.max(0, t) + 0.5) % 3.8, 2.8);
  const p = poz(isk, x + yon * 2.5 * nefes, yon, {
    aci: yon * (0.085 + nefes * 0.035), cok: 2 + 2.4 * nefes,
    sy: 1 - nefes * 0.026, bakis: goz(yon * 0.6, [ac, ac]),
    ayaklar: isk.kalcalar.map((_, i) => durus(isk, i, x, yon)),
  });
  return kollar(isk, p, elHali('gard').map(([a, b], i) => [a + nefes * (i ? 0.025 : -0.03), b + nefes * 0.045]));
}

export function dogus(isk, x, yon, t) {
  const p = oran(t, 0.6, 0.95);
  const q = oran(t, 2.55, 3.05);
  const silk = Math.sin(q * Math.PI * 6) * yay(q);
  const kipir = Math.sin(p * Math.PI * 3) * (1 - p);
  const hop = yay(oran(t, 3.65, 3.98));
  const silkme = vurgu(t, 3.05, 3.3, 3.55);
  const sx = 1 + kipir * 0.16 + Math.abs(silk) * 0.1 - hop * 0.08;
  const ac = [gec(t, 0.95, 1.22), gec(t, 1.1, 1.45)];
  const pozum = poz(isk, x - yon * 4 * hop, yon, {
    aci: kipir * 0.12 + silk * 0.14 + silkme * yon * 0.12,
    sx, sy: 1 / sx, kalk: hop * 10, kat: hop * 0.7,
    cok: (1 - gec(t, 2.15, 2.55)) * (taban(isk) - isk.boy / 2) + 4 * vurgu(t, 2.05, 2.16, 2.4),
    bakis: goz(yon * silkme, ac, t <= 0.95 ? 'kapali' : 'acik'), bacakOran: gec(t, 1.45, 2.05),
    topla: gec(t, 0.6, 1.12), hal: 'dogus',
  });
  pozum.kolOran = gec(t, 1.55, 2.15);
  return kollar(isk, pozum, elHali('gard'));
}

// Gardda iki gövde arasında yaklaşık bir kol boyu boşluk kalır.
function yerler(konum, a, b) {
  const aw = a.en / 2, bw = b.en / 2;
  const bosluk = clamp((a.kolBoy + b.kolBoy) * .55, 34, 66);
  const orta = [-aw - bosluk / 2, bw + bosluk / 2];
  const sag = SAYFA - clamp(bw * 0.55 + 9, 13, 34);
  const sol = -SAYFA + clamp(aw * 0.55 + 9, 13, 34);
  const uc = konum >= 0 ? [sag - aw - bw - bosluk, sag] : [sol, sol + aw + bw + bosluk];
  return orta.map((x, i) => ara(x, uc[i], Math.min(1, Math.abs(konum) / 100)));
}

// Anahtar poz: açı, yatay/dikey ölçek, çömelme, sıçrama, bacakları toplama, kolların gevşekliği.
const HAREKET = {
  gard:    [0, 1, 1, 0, 0, 0, 0],
  yalan:   [.15, .98, 1.02, 2, 0, 0, 0],
  egil:    [-.24, 1.09, .91, 10, 0, 0, 0],
  yokla:   [.12, .98, 1.02, 2, 0, 0, 0],
  geril:   [-.20, 1.05, .95, 7, 0, 0, 0],
  siper:   [-.10, 1.10, .91, 9, 0, 0, 0],
  sapan:   [-.21, 1.05, .95, 9, 0, 0, 0],
  yumruk:  [.22, 1.05, .96, 0, 0, 0, 0],
  capraz:  [.26, 1.02, .98, 1, 0, 0, 0],
  aparkat: [-.20, .93, 1.08, 0, 8, .22, 0],
  inis:    [.27, .94, 1.07, 0, 16, .44, 0],
  omuz:    [.34, .98, .99, 0, 13, .42, 0],
  tekme:   [-.21, 1.07, .93, 12, 0, 0, 0],
  cok:     [.22, 1.15, .86, 17, 0, 0, 0],
  tut:     [.19, 1.04, .95, 11, 0, 0, 0],
  kaldir:  [-.14, .93, 1.08, 0, 0, 0, 0],
  it:      [.23, .95, 1.06, 1, 0, 0, 0],
  tepki:   [-.24, .93, 1.07, 3, 0, 0, .5],
  savrul:  [-.80, .95, 1.05, 0, 0, .5, 1],
  dus:     [-1.45, 1, 1, 0, 0, .64, 1],
  ezil:    [-1.45, 1.22, .82, 0, 0, .64, 1],
  otur:    [-.62, 1.15, .86, 0, 0, .64, .8],
  kalk:    [.22, 1.06, .93, 11, 0, 0, .2],
  sevin:   [-.08, .94, 1.07, 0, 9, .25, 0],
};

const ELLER = {
  gard:     [[.52, -.42], [-.13, -.39]],
  yalan:    [[.40, -.42], [.62, -.24]],
  egil:     [[.40, -.52], [.05, -.52]],
  yokla:    [[.44, -.40], [.29, -.29]],
  geril:    [[.08, -.52], [-.22, -.20]],
  siper:    [[.44, -.61], [-.09, -.55]],
  sapan:    [[.38, -.54], [.08, -.36]],
  yumruk:   [[.20, -.42], [.90, -.10]],
  capraz:   [[.90, -.10], [.22, -.48]],
  aparkat:  [[.27, -.42], [.42, -.85]],
  inis:     [[.14, -.38], [.58, .32]],
  omuz:     [[.36, -.25], [.17, -.25]],
  tekme:    [[.10, -.46], [-.28, -.17]],
  cok:      [[.45, -.30], [-.45, .10]],
  tut:      [[.52, .11], [.64, .21]],
  kaldir:   [[.05, -.90], [.22, -.93]],
  it:       [[.56, -.14], [.67, -.09]],
  tepki:    [[-.30, -.45], [-.05, .35]],
  savrul:   [[-.55, -.55], [.30, -.65]],
  dus:      [[-.55, -.30], [.45, .25]],
  ezil:     [[-.60, .10], [.55, .20]],
  otur:     [[-.34, .40], [.41, -.23]],
  kalk:     [[.46, .12], [.30, -.42]],
  sevin:    [[-.30, -.80], [.35, -.85]],
  sevinc:   [[-.43, -.72], [.46, -.79]],
};
const elHali = (hal) => ELLER[hal] ?? ELLER.gard;
const zeminde = (x) => Math.abs(x) > SAYFA ? MASA : 0;

function dunya(p, x, y) {
  const q = cevir(x * p.sx * p.yon, y * p.sy, p.aci);
  return { x: p.x + q.x, y: p.y + q.y };
}

function yerel(p, { x, y }) {
  const q = cevir(x - p.x, y - p.y, -p.aci);
  return [q.x / (p.sx * p.yon), q.y / p.sy];
}

// Gevşek kol gövdeyle birlikte dönmez, bükülü kalıp sallanır.
// Arka yumrukta gövde burulur: arka omuz öne gelir.
function omuzYeri(isk, p, i) {
  const bag = isk.omuzlar[i];
  return dunya(p, i ? bag.x : ara(bag.x, isk.omuzlar[1].x * .7, p.burgu), bag.y);
}

function kollar(isk, p, eller, hedefler = [], gevsek = 0, t = 0) {
  p.kol = isk.omuzlar.map((_, i) => {
    const omuz = omuzYeri(isk, p, i);
    const [x, y] = eller[i];
    const boy = isk.kolBoy * (1 - .24 * gevsek);
    const v = cevir(x * p.yon * boy, y * boy,
      p.aci * (1 - .65 * gevsek) + p.yon * gevsek * .55 * Math.sin(t * 13 + i * 2.6));
    const h = hedefler[i];
    const dogal = { x: omuz.x + v.x, y: omuz.y + v.y };
    const hedef = h ? { x: ara(dogal.x, h.x, h.u), y: ara(dogal.y, h.y, h.u) } : dogal;
    hedef.y = Math.min(zeminde(hedef.x) - isk.elBoy, hedef.y);
    const { diz: dirsek, bilek: el } = solveTwoBoneIK(omuz, hedef, isk.kolBoy * .53, isk.kolBoy * .47, p.yon);
    dirsek.y = Math.min(zeminde(dirsek.x), dirsek.y);
    el.y = Math.min(zeminde(el.x) - isk.elBoy, el.y);
    return { omuz, dirsek, el };
  });
  return p;
}

const saldiri = { on: 'yumruk', arka: 'capraz', aparkat: 'aparkat', inis: 'inis', omuz: 'omuz',
  tekme: 'tekme', supur: 'cok', tut: 'tut', bacakTut: 'tut', bacakKaldir: 'tut', asirt: 'tut', tokat: 'it',
  it: 'it', durt: 'yalan', yumruklar: 'yumruk', tekmeler: 'tekme', karsila: 'siper' };

// Önceki temaslar, ardından kartı sonuçlandıran temas. 0 seçili taraf, 1 rakip.
const SAHNELER = {
  atil: [
    ['uçan omuz', [1, 'tekme'], [0, 'arka'], [0, 'omuz']],
    ['sol sağ aparkat', [0, 'on'], [0, 'arka'], [0, 'aparkat']],
    ['süpürmenin üstünden', [1, 'tekme'], [0, 'on'], [0, 'inis']],
  ],
  celme: [
    ['gard altından süpürme', [1, 'on'], [0, 'arka'], [0, 'supur']],
    ['bacağı kaldır', [1, 'on'], [0, 'bacakTut'], [0, 'bacakKaldir']],
    ['çelme ve itiş', [0, 'on'], [0, 'tekme'], [0, 'it']],
  ],
  dur: [
    ['blok ve kontra', [0, 'karsila'], [1, 'arka'], [0, 'on']],
    ['omuz üstünden', [1, 'on'], [0, 'tut'], [0, 'asirt']],
    ['siper ve tokat', [1, 'on'], [0, 'karsila'], [0, 'tokat']],
  ],
  atilatil: [
    ['çarpışan yumruklar', [0, 'yumruklar'], [1, 'arka'], [0, 'on']],
    ['karşılıklı seri', [1, 'arka'], [0, 'yumruklar'], [0, 'aparkat']],
    ['direnip itme', [0, 'yumruklar'], [0, 'arka'], [0, 'it']],
  ],
  celmecelme: [
    ['çapraz süpürme', [0, 'tekme'], [1, 'on'], [0, 'tekmeler']],
    ['iki ayak birbirine', [1, 'tekme'], [0, 'tekme'], [0, 'tekmeler']],
    ['önce yokla sonra dolan', [1, 'on'], [0, 'arka'], [0, 'tekmeler']],
  ],
  durdur: [
    ['gard arası dürtme', [0, 'durt'], [1, 'durt'], [0, 'karsila']],
    ['siperin yanından', [1, 'durt'], [0, 'karsila'], [0, 'durt']],
    ['iki inatçı gard', [0, 'karsila'], [1, 'durt'], [0, 'durt']],
  ],
};

function anahtar(t, x, ad, ek = {}) {
  const [aci, sx, sy, cok, kalk, kat, gevsek] = HAREKET[ad];
  const burgu = ad === 'capraz' ? 1 : 0;
  const yat = ad === 'dus' || ad === 'ezil' ? 1 : ad === 'otur' ? 1 : 0;
  return { t, x, aci, sx, sy, cok, kalk, kat, gevsek, burgu, yat, eller: elHali(ad), ...ek };
}

function ornek(iz, t) {
  const i = iz.findIndex((p) => p.t >= t);
  if (i <= 0) return { ...(i === 0 ? iz[0] : iz.at(-1)), bas: iz[i === 0 ? 0 : iz.length - 1].x, u: 1 };
  const a = iz[i - 1], b = iz[i];
  const u = gec(t, a.t, b.t);
  const p = { x: ara(a.x, b.x, u), bas: a.x, son: b.x, u, sure: b.t - a.t };
  for (const k of ['aci', 'sx', 'sy', 'cok', 'kalk', 'kat', 'gevsek', 'burgu', 'yat']) p[k] = ara(a[k], b[k], u);
  p.eller = a.eller.map(([x, y], j) => [ara(x, b.eller[j][0], u), ara(y, b.eller[j][1], u)]);
  return p;
}

function govdePozu(isk, i, p, ek = {}) {
  const yon = i ? -1 : 1;
  return poz(isk, p.x, yon, {
    ...p, aci: p.aci * yon, ...ek,
    ayaklar: isk.kalcalar.map((_, j) => adimAyagi(isk, j, yon, p.bas ?? p.x, p.son ?? p.x, p.u ?? 1, .8, p.sure)),
  });
}

// Vuruş, oluştuğu karede derinin gerçek bir noktasını seçer; kol o noktayı
// rakibin yerel uzayında izler. Tutuş sırasında aynı nokta bırakılana dek taşınır.
function disNokta(isk, p, yon, y) {
  let secim, bedel = Infinity;
  for (const [x, py] of isk.iz) {
    const q = dunya(p, x, py);
    const puan = Math.abs(q.y - y) * 1.8 - q.x * yon;
    if (puan < bedel) {
      bedel = puan;
      secim = q;
    }
  }
  secim.x += yon * isk.kalinlik * .49;
  return secim;
}

// Temas noktasını seçer ve uzvu neredeyse açık tutacak yaklaşma mesafesini (fark) hesaplar.
function temasKur(iskeletler, pozlar, kim, hareket, nokta) {
  const diger = 1 - kim, isk = iskeletler[kim], rakip = iskeletler[diger];
  const yon = kim ? -1 : 1, p = pozlar[kim], q = pozlar[diger];
  const ayak = hareket === 'tekme' || hareket === 'tekmeler' || hareket === 'supur';
  const bacaga = hareket === 'bacakTut' || hareket === 'supur';
  const omuz = hareket === 'omuz';
  const kol = hareket === 'arka' ? 0 : 1;
  const kok = ayak ? p.bacak[1].kalca : omuzYeri(isk, p, kol);
  const y = ayak ? kok.y + isk.bacakBoy * .31
    : hareket === 'tut' || hareket === 'asirt' || hareket === 'bacakKaldir' ? kok.y + 8
    : hareket === 'aparkat' ? kok.y - 13 : kok.y;
  const uc = nokta ?? (bacaga ? { ...q.bacak[1].diz } : disNokta(rakip, q, -yon, y));
  const uzunluk = ayak ? isk.bacakBoy + altKalca(isk) - isk.kalcalar[1].y : isk.kolBoy;
  const dy = uc.y - kok.y;
  const erisim = Math.sqrt(Math.max(0, (uzunluk * .96) ** 2 - dy * dy));
  const fark = (uc.x - kok.x) * yon - (omuz ? 0 : erisim + (ayak ? isk.ayakBoy : isk.elBoy * .9));
  return { kim, diger, kol, bacaga, uzuv: omuz ? 'omuz' : ayak ? 'ayak' : 'el',
    havada: !!nokta, uc, fark };
}

// Kaldırılan rakibi, tutulan noktası vuranın elinde kalacak biçimde taşır.
function tasinan(isk, i, k, tutulan, el) {
  const p = govdePozu(isk, i, { ...k, x: 0, bas: 0, son: 0, cok: 0, kalk: 0 });
  const nokta = dunya(p, ...tutulan);
  return otele(p, el.x - nokta.x, el.y - nokta.y);
}

function otele(p, x, y) {
  p.x += x;
  p.y += y;
  for (const b of p.bacak) {
    for (const nokta of Object.values(b)) {
      nokta.x += x;
      nokta.y += y;
    }
  }
  return p;
}

// Atış: kaldır (bas → tepe), baş üstünde tut (tepe → birak), yere çal (birak → yere).
function atisAni(atis, iskeletler, t) {
  const { diger: i, tutulan, el0, el1, k0, aciTepe, bas, tepe, birak, yere, inis } = atis;
  const isk = iskeletler[i];
  const s = Math.min(t, birak);
  const u = gec(s, bas, tepe);
  const el = { x: ara(el0.x, el1.x, u), y: ara(el0.y, el1.y, u) - 12 * yay(u) };
  const aci = ara(k0.aci, aciTepe, u);
  const p = tasinan(isk, i, { ...k0, aci, kat: u, sx: ara(k0.sx, 1, u), sy: ara(k0.sy, 1, u) }, tutulan, el);
  if (t <= birak) return { pozu: p, el, gevsek: u };
  const w = oran(t, birak, yere);
  const son = govdePozu(isk, i, inis);
  const q = govdePozu(isk, i, { ...inis, aci: ara(aciTepe, inis.aci, w), kat: ara(1, inis.kat, w),
    sx: ara(1, inis.sx, w), sy: ara(1, inis.sy, w) });
  otele(q, ara(p.x, son.x, w) - q.x, ara(p.y, son.y, w * Math.sqrt(w)) - q.y);
  for (const b of q.bacak) for (const nokta of Object.values(b)) nokta.y = Math.min(0, nokta.y);
  return { pozu: q, el, gevsek: 1 };
}

function adimPlani(adim, bas, son, iskeletler, no, tekrarlar, dusuren, acilar) {
  const esit = adim.a === adim.b;
  const galip = adim.kazanan === 'a' ? 0 : adim.kazanan === 'b' ? 1 : -1;
  const imza = ({ guc: g, en, boy }) => g.agirlik * 1048576 + g.boy * 4096 + g.sivri * 16 + en + boy * .01;
  const fark = imza(iskeletler[0]) - imza(iskeletler[1]);
  const ilk = galip >= 0 ? galip : fark < 0 ? 1 : 0;
  const tur = esit ? adim.a + adim.b : ilk ? adim.b : adim.a;
  const cesit = SAHNELER[tur];
  const tohum = Math.floor((iskeletler[0].guc.hiz + iskeletler[1].guc.hiz) / 30);
  const adet = tekrarlar.get(tur) ?? 0;
  tekrarlar.set(tur, adet + 1);
  const [ad, ...darbeler] = cesit[(tohum + adet) % cesit.length];
  const olay = { atil: 'carpma', celme: 'celme', dur: 'blok', atilatil: 'carpma',
    celmecelme: 'celme', durdur: 'bakisma' }[tur];
  const sus = olay === 'bakisma';
  const simetrik = esit && !fark && galip < 0;
  const sinirda = (x) => clamp(x, -SAYFA + 11, SAYFA - 11);

  const izler = bas.map((x, i) => [anahtar(0, x, 'gard', { aci: acilar[i] })]);
  const temaslar = [], inisler = [];
  let atis = null;
  const agirlik = iskeletler[ilk].guc.agirlik;
  const zamanlar = [.62 - agirlik * .0004 + (no % 2) * .03, 1.2 + agirlik * .0004, 1.9];
  const bitisAcilari = acilar.slice();
  for (const [n, [rol, hareket]] of darbeler.entries()) {
    const t = zamanlar[n], sonDarbe = n === darbeler.length - 1;
    const kim = rol ? 1 - ilk : ilk;
    const havada = hareket === 'yumruklar' || hareket === 'tekmeler' || hareket === 'karsila';
    const ikili = havada || (esit && !fark && galip < 0);
    const tutus = hareket === 'tut' || hareket === 'bacakTut';
    const atar = hareket === 'asirt' || hareket === 'bacakKaldir';
    const don = sonDarbe ? .086 + agirlik * .00035 + (dusuren ? .017 : 0) : .074;
    const vurus = saldiri[hareket];
    const haller = iskeletler.map((_, i) => {
      if (hareket === 'karsila') return i === kim ? 'siper' : 'yumruk';
      if (ikili || kim === i) return vurus;
      if (hareket === 'tut') return 'siper';
      return sus ? 'egil' : atar ? 'gard' : 'tepki';
    });
    // Vuruşlar arasında ikisi de garda döner ve yer değiştirir (daire çizer gibi).
    const kayma = simetrik ? 0 : [0, 9, -7][n] * (ilk ? -1 : 1);
    const gard = bas.map((x, i) => sinirda(ara(x, son[i], n * .3) + kayma));
    const p = haller.map((hal, i) => anahtar(t, gard[i], hal, { aci: HAREKET[hal][0] + acilar[i] }));
    const pozlar = p.map((k, i) => govdePozu(iskeletler[i], i, k));
    const temas = [];
    if (havada) {
      const orta = { x: (pozlar[0].x + pozlar[1].x) / 2,
        y: hareket === 'tekmeler' ? -10 : Math.max(pozlar[0].y, pozlar[1].y) - 1 };
      for (const i of [kim, 1 - kim]) {
        temas.push(temasKur(iskeletler, pozlar, i, hareket, { ...orta }));
      }
    } else {
      for (const i of ikili ? [kim, 1 - kim] : [kim]) temas.push(temasKur(iskeletler, pozlar, i, hareket));
    }
    const farklar = temas.map((h) => h.fark * (ikili && !havada ? .5 : 1));
    for (const [j, h] of temas.entries()) {
      const i = h.kim;
      p[i].x = sinirda(p[i].x + (i ? -1 : 1) * farklar[j]);
      otele(pozlar[i], p[i].x - pozlar[i].x, 0);
    }
    // Omuzlar aynı boyda değilse kısa olan zıplayıp yetişir.
    for (let tekrar = 0; hareket === 'omuz' && tekrar < 3; tekrar++) {
      const omuz = dunya(pozlar[kim], iskeletler[kim].omuzlar[1].x, iskeletler[kim].omuzlar[1].y);
      const hedef = disNokta(iskeletler[1 - kim], pozlar[1 - kim], -pozlar[kim].yon, omuz.y);
      const yuksek = omuz.y - hedef.y;
      p[yuksek > 0 ? kim : 1 - kim].kalk += Math.abs(yuksek);
      for (const [i, k] of p.entries()) pozlar[i] = govdePozu(iskeletler[i], i, k);
      temas[0] = temasKur(iskeletler, pozlar, kim, hareket);
      p[kim].x = sinirda(p[kim].x + pozlar[kim].yon * temas[0].fark);
      otele(pozlar[kim], p[kim].x - pozlar[kim].x, 0);
    }
    for (const h of temas) {
      if (ikili && !havada) {
        h.uc = temasKur(iskeletler, pozlar, h.kim, hareket).uc;
      }
      h.yer = yerel(pozlar[h.diger], h.uc);
    }

    // Düşenin ineceği yer: atışta kendi yerine yakın, darbede geriye.
    const inisYeri = (i) => dusuren ? son[i]
      : sinirda(gard[i] - (i ? -1 : 1) * (atar ? 14 : 14 + iskeletler[i].guc.hiz * .16));
    for (const [i, iz] of izler.entries()) {
      const yon = i ? -1 : 1, isc = iskeletler[i];
      const vuran = ikili || i === kim;
      const temasX = p[i].x;
      const hazir = !vuran ? (sus ? 'egil' : 'siper') : hareket === 'tekme' || hareket === 'supur' ? 'sapan'
        : hareket === 'karsila' && i === kim ? 'siper' : 'geril';
      if (n === 0) {
        // Yalandan yumruk: biri uzanır, öteki sakınır.
        const yalanci = i === (no % 2 ? 1 - ilk : ilk);
        iz.push(anahtar(.18, sinirda(gard[i] + yon * (yalanci ? 9 : -8)), yalanci ? 'yalan' : 'egil',
          { aci: HAREKET[yalanci ? 'yalan' : 'egil'][0] + acilar[i] }));
      }
      iz.push(
        anahtar(t - .26, sinirda(gard[i] - yon * (vuran ? 5 : 0)), 'yokla', { aci: HAREKET.yokla[0] + acilar[i] }),
        anahtar(t - .09, ara(gard[i], temasX, .45), hazir, { aci: HAREKET[hazir][0] + acilar[i],
          kalk: p[i].kalk * .7 + (i === kim && hareket === 'inis' ? 14 : 0),
          burgu: vuran && hareket === 'arka' ? .6 : 0 }),
        p[i], { ...p[i], t: t + don },
      );
      if (!sonDarbe) {
        if (tutus) {
          iz.push({ ...p[i], t: t + don + .2 });
          continue;
        }
        const aldi = i !== kim && !simetrik;
        const geri = sinirda(gard[i] - yon * (aldi && !sus ? 9 : 0));
        const hal = aldi && !sus ? 'tepki' : 'yokla';
        iz.push(anahtar(t + don + .17, geri, hal, { aci: HAREKET[hal][0] + acilar[i] }));
        continue;
      }
      const maglup = !sus && (i === 1 - galip || tur === 'celmecelme');
      // Yassı çizim çeyrek tur dönerse dikilir; o yalnız hafifçe yalpalar.
      const yassi = isc.en > isc.boy * 1.65 ? .2 : 1;
      const an = (dt, x, hal, ek = {}) => anahtar(t + don + dt, x, hal,
        { ...ek, aci: (ek.aci ?? HAREKET[hal][0]) * yassi + acilar[i] });
      const sonra = (s, x, hal, ek = {}) => anahtar(s, x, hal, { aci: HAREKET[hal][0] + bitisAcilari[i], ...ek });
      if (!maglup) {
        // Yatan rakibin üstüne basmayacak kadar geri çekilir.
        const rakip = iskeletler[1 - i];
        const pay = isc.en / 2 + Math.max(rakip.en, rakip.boy) / 2 + 8;
        const cekil = sinirda(ara(temasX, son[i], .55) - yon * 8);
        const geri = sus || galip < 0 ? cekil
          : sinirda((i ? Math.max : Math.min)(cekil, inisYeri(1 - i) - yon * pay));
        if (atar) {
          iz.push(an(.38, temasX, 'kaldir'), an(.4, temasX, 'kaldir'),
            an(.6, sinirda(temasX - yon * 6), 'cok', { aci: .45 }), an(.86, geri, 'sevin'));
        } else {
          iz.push(an(.2, geri, sus || galip < 0 ? 'yokla' : 'yumruk'),
            an(.5, geri, sus ? 'egil' : 'sevin'), an(.76, sinirda(geri - yon * 5), 'yokla'));
        }
        iz.push(
          sonra(2.98, sinirda(son[i] + yon * 8), 'yalan'),
          sonra(3.18, sinirda(son[i] - yon * 5), 'egil'),
          sonra(ADIM_SURE, son[i], 'gard'),
        );
        continue;
      }
      const hafif = isc.guc.hiz / 100;
      const yuvarlak = isc.guc.yuvarlak > 74 && tur !== 'celmecelme';
      const dest = inisYeri(i);
      const yol = (u) => ara(temasX, dest, u);
      if (yuvarlak) bitisAcilari[i] = acilar[i] - TAM_TUR;
      let yere;
      if (tur === 'celmecelme') {
        iz.push(an(.2, yol(.7), 'otur', { kalk: 8 + hafif * 8 }), an(.4, dest, 'otur'));
        yere = .4;
      } else if (atar) {
        yere = .72;
        const inis = an(yere, dest, 'ezil');
        atis = { diger: i, tutulan: temas[0].yer, k0: p[i], inis: { ...inis, x: dest },
          aciTepe: acilar[i] + (hareket === 'asirt' ? 1.62 : 1.36),
          bas: t + don, tepe: t + don + .38, birak: t + don + .4, yere: t + don + yere };
        iz.push(inis);
      } else if (hareket === 'aparkat') {
        yere = .6;
        iz.push(an(.3, yol(.35), 'savrul', { aci: -.45, kalk: isc.boy * .6 + 16 }), an(yere, dest, 'ezil'));
      } else if (hareket === 'supur') {
        yere = .36;
        iz.push(an(.16, yol(.4), 'savrul', { aci: -1.55, kalk: 24, kat: 1 }),
          an(yere, dest, 'ezil', { aci: -1.6 }));
      } else {
        yere = .44;
        iz.push(an(.22, yol(.65), 'savrul', { kalk: 14 + hafif * 22 }), an(yere, dest, 'ezil'));
      }
      if (tur !== 'celmecelme') iz.push(an(yere + .11, dest, 'dus', { kalk: 8 }), an(yere + .21, dest, 'dus'));
      inisler.push({ t: t + don + yere, x: dest, kim: i });
      const yatan = tur === 'celmecelme' ? 'otur' : 'dus';
      iz.push(
        anahtar(2.98, dest, yatan, { aci: yuvarlak ? acilar[i] - 1.45 : HAREKET[yatan][0] * yassi + acilar[i] }),
        anahtar(3.18, ara(dest, son[i], .5), 'kalk',
          { aci: yuvarlak ? acilar[i] - 4.1 : HAREKET.kalk[0] + acilar[i] }),
        anahtar(ADIM_SURE, son[i], 'gard', { aci: bitisAcilari[i] }),
      );
    }
    temaslar.push({ t, don, temas, hareket, sonDarbe, uzun: hareket === 'tekme' || hareket === 'supur', guc: sonDarbe ? .85 + adim.itis / 65 : .46 });
  }
  if (atis) {
    const son = temaslar.at(-1), h = son.temas[0];
    const isk = iskeletler[h.kim];
    const kaldiran = izler[h.kim].filter((k) => k.t >= atis.tepe - .001 && k.t <= atis.birak + .001);
    // Küçük vuran, iri rakibi baş üstüne çıkarmak için zıplar.
    for (let tekrar = 0; tekrar < 3; tekrar++) {
      const vuran = govdePozu(isk, h.kim, ornek(izler[h.kim], atis.tepe));
      const omuz = dunya(vuran, isk.omuzlar[1].x, isk.omuzlar[1].y);
      atis.el1 = { x: omuz.x + vuran.yon * isk.kolBoy * .22, y: omuz.y - isk.kolBoy * .92 };
      const eksik = atis.el1.y + iskeletler[h.diger].boy * .62;
      if (eksik <= 0) break;
      for (const k of kaldiran) k.kalk += eksik;
    }
    const q = govdePozu(iskeletler[h.diger], h.diger, atis.k0);
    atis.el0 = dunya(q, ...atis.tutulan);
    atis.kim = h.kim;
  }
  return { bas, son, izler, temaslar, atis, inisler, olay, ad, bitisAcilari, dusuren };
}

function adimPozlari(plan, iskeletler, t) {
  const tutus = (h) => h === 'tut' || h === 'bacakTut';
  const etkin = plan.temaslar.find((k) => t >= k.t - (k.uzun ? .13 : .085) &&
    t <= k.t + k.don + (tutus(k.hareket) ? .32 : .16) && !(plan.atis && k.sonDarbe && t > plan.atis.bas));
  const dondu = etkin && t >= etkin.t - 1e-8 && t <= etkin.t + etkin.don;
  const ornekler = plan.izler.map((iz, i) => {
    const p = ornek(iz, dondu ? etkin.t : t);
    const hareket = dondu ? 0 : (1 - vurgu(t, .3, .62, 2.6)) * Math.sin(t * Math.PI * 6) * Math.sin(t / ADIM_SURE * Math.PI) ** 2;
    p.cok += hareket * (2.4 + iskeletler[i].guc.hiz * .03);
    return p;
  });
  const pozlar = ornekler.map((k, i) => govdePozu(iskeletler[i], i, k));
  const gevsek = ornekler.map((k) => k.gevsek);
  const elHedefleri = [[], []];
  const { atis } = plan;
  if (atis && t > atis.bas && t < atis.yere) {
    const anlik = atisAni(atis, iskeletler, t);
    pozlar[atis.diger] = anlik.pozu;
    pozlar[atis.diger].hal = 'dusuyor';
    pozlar[atis.diger].goz = goz(-pozlar[atis.kim].yon, [1, 1], 'saskin');
    pozlar[atis.kim].hal = 'atil';
    gevsek[atis.diger] = anlik.gevsek;
    const u = 1 - gec(t, atis.birak, atis.birak + .1);
    const yon = pozlar[atis.kim].yon, elBoy = iskeletler[atis.kim].elBoy;
    elHedefleri[atis.kim] = [
      { x: anlik.el.x - yon * elBoy * 1.6, y: anlik.el.y + 4, u },
      { x: anlik.el.x - yon * elBoy * .9, y: anlik.el.y, u },
    ];
  } else if (etkin) {
    const { t: an, don, temas, hareket } = etkin;
    const u = gec(t, an - (etkin.uzun ? .13 : .085), an) *
      (1 - gec(t, an + don + (tutus(hareket) ? .2 : 0), an + don + (tutus(hareket) ? .32 : .16)));
    for (const h of temas) {
      const p = pozlar[h.kim], q = pozlar[h.diger], isk = iskeletler[h.kim];
      const nokta = h.bacaga ? q.bacak[1].diz : dunya(q, ...h.yer);
      if (h.uzuv === 'ayak') {
        pozlar[h.kim] = govdePozu(isk, h.kim, ornekler[h.kim], { tekme: { ...nokta, u } });
      } else if (h.uzuv === 'el') {
        // Atışta tutuş, temas anından sonra da bırakılmaz.
        const sur = atis && etkin.sonDarbe && t >= an ? 1 : u;
        elHedefleri[h.kim][h.kol] = { x: nokta.x - p.yon * isk.elBoy * .9, y: nokta.y, u: sur };
        if (tutus(hareket) || hareket === 'asirt' || hareket === 'bacakKaldir' || hareket === 'it') {
          const arka = atis && etkin.sonDarbe;
          elHedefleri[h.kim][0] = { x: nokta.x - p.yon * isk.elBoy * (arka ? 1.6 : .88), y: nokta.y + (arka ? 4 : 5), u: arka ? sur : u * .86 };
        }
      }
      if (u > .25) {
        pozlar[h.kim].hal = plan.olay === 'bakisma' ? 'bakisma' : h.uzuv === 'ayak' ? 'celme' : hareket === 'karsila' ? 'dur' : 'atil';
        q.goz = goz(-p.yon, [1, 1], 'saskin');
      }
    }
  }
  return pozlar.map((p, i) => kollar(iskeletler[i], p, ornekler[i].eller, elHedefleri[i], gevsek[i], t));
}

export function hamleVitrini(isk, hamle, yon = 1, t = 0) {
  const hal = { atil: 'yumruk', celme: 'tekme', dur: 'siper', sevinc: 'gard' }[hamle] ?? 'gard';
  const p = anahtar(0, 0, hal);
  if (hamle === 'sevinc') p.kalk = 7;
  const pozum = govdePozu(isk, yon === 1 ? 0 : 1, p, {
    hal: hamle, tekme: hamle === 'celme' ? { x: 34 * yon, y: -10, u: 1 } : undefined,
    bakis: goz(yon, [1, 1], hamle === 'yatik' ? 'carpi' : 'acik'),
  });
  // Yatanı poster kendisi döndürür; kollar gövdeye yakın kalır, yazıya taşmaz.
  return kollar(isk, pozum, elHali(hamle === 'sevinc' ? 'sevinc' : hamle === 'yatik' ? 'egil' : hal));
}

const YAPRAK_BAS = 0.04;
const YAPRAK_SON = 1.22;

function yaprakAn(x, yon) {
  return ara(YAPRAK_BAS, YAPRAK_SON, clamp(0.5 + x * yon / (2 * SAYFA), 0, 1));
}

function finalPozu(isk, x, yon, t, galip, tur, sayfa, yonDis) {
  const supur = sayfa ? yaprakAn(x, yonDis) : 0;
  if (galip) {
    const hop = yay(oran(t, sayfa ? Math.max(0, supur - 0.24) : 1.52, sayfa ? supur + 0.33 : 2.12));
    const sevinc = yay(oran(t, 2.03, 2.57));
    const p = poz(isk, x, yon, {
      aci: tur + 0.14 * yon * (hop - sevinc), kalk: 19 * hop + 12 * sevinc,
      kat: 0.8 * Math.max(hop, sevinc), sx: 1 + 0.09 * (sevinc - hop),
      bakis: goz(yon * (1 - gec(t, 1.55, 2.2))), hal: 'sevinc',
    });
    const u = Math.max(hop, sevinc, gec(t, .3, .86) * .64);
    return kollar(isk, p, elHali('gard').map(([x, y], i) =>
      [ara(x, ELLER.sevinc[i][0], u), ara(y, ELLER.sevinc[i][1], u)]));
  }
  const kacisSon = sayfa ? x + yonDis * clamp((SAYFA - x * yonDis) * .42, 0, 22) : x;
  const cikis = sayfa ? yaprakAn(kacisSon, yonDis) : 0;
  const kacis = sayfa ? gec(t, .02, cikis) : 0;
  const cikisX = ara(x, kacisSon, kacis);
  const havalan = gec(t, cikis, cikis + 0.65);
  const inis = oran(t, cikis + 0.76, cikis + 1.38);
  const yat = gec(t, cikis + 0.29, cikis + 1.43);
  const ezil = vurgu(t, cikis + 1.32, cikis + 1.45, cikis + 1.72);
  const disX = yonDis * (SAYFA + Math.max(isk.en, isk.boy) / 2 + isk.bacakBoy * 0.58 + 6);
  const ayaklar = isk.kalcalar.map((_, i) => {
    const yerde = adimAyagi(isk, i, yon, x, kacisSon, kacis);
    return { x: ara(yerde.x, yonDis * (SAYFA - isk.ayakBoy), havalan), y: yerde.y };
  });
  const yatAci = yonDis * (isk.en > isk.boy * 1.65 ? Math.PI : Math.PI / 2);
  const aci = tur + yatAci * yat;
  const sx = 1 - 0.14 * ezil, sy = 1 + 0.16 * ezil;
  const p = poz(isk, ara(cikisX, disX, havalan), yon, {
    aci, zemin: MASA * inis * inis,
    cok: yat * (taban(isk) - yarilar(isk, aci, sx, sy).y), kalk: 9 * vurgu(t, cikis, cikis + 0.46, cikis + 1.17), kat: gec(t, cikis, cikis + 0.36),
    sx, sy, ayaklar,
    bakis: goz(yon * (1 - havalan), [1, 1], inis >= 1 ? 'carpi' : havalan > 0.38 ? 'saskin' : 'acik'),
    hal: inis >= 1 ? 'yatik' : 'dusuyor',
  });
  const dalga = Math.sin(t * 18) * (1 - inis) * Math.max(havalan, kacis * .75);
  return kollar(isk, p, elHali('gard').map(([a, b], i) => [
    ara(a, ELLER.dus[i][0], havalan), ara(b, ELLER.dus[i][1], havalan) + dalga * (i ? -.27 : .22),
  ]), [], havalan, t);
}

function kamera(pozlar, iskeletler, yakin) {
  const noktalar = pozlar.flatMap((p, i) => {
    const yari = yarilar(iskeletler[i], p.aci * p.yon, p.sx, p.sy);
    return [
      { x: p.x - yari.x, y: p.y - yari.y }, { x: p.x + yari.x, y: p.y + yari.y },
      ...p.bacak.flatMap(({ diz, bilek, uc }) => [diz, bilek, uc]),
      ...p.kol.flatMap(({ dirsek, el }) => [dirsek, el]),
    ];
  });
  const xs = noktalar.map((p) => p.x), ys = noktalar.map((p) => p.y);
  const sol = Math.min(...xs), sag = Math.max(...xs), ust = Math.min(...ys), alt = Math.max(...ys);
  return { x: (sol + sag) / 2, y: (ust + alt) / 2, en: Math.max(266 - 16 * yakin, sag - sol + 38, alt - ust + 38) };
}

export function raundKur(raunt, iskA, iskB) {
  const iskeletler = [iskA, iskB], olaylar = [], planlar = [];
  const sayfa = raunt.bitis === 'sayfa';
  const kazanan = raunt.kazanan === 'a' ? 0 : 1;
  const yonDis = kazanan === 0 ? 1 : -1;
  let bas = yerler(0, iskA, iskB);
  let tur = [0, 0];
  let zaman = 0;
  const tekrarlar = new Map();
  const olay = (t, tur, kim, x, y, guc, adim, ek = {}) => olaylar.push({ t, tur, kim, x, y, guc, adim, ...ek });
  for (const [i, adim] of raunt.adimlar.entries()) {
    const son = yerler(adim.konum, iskA, iskB);
    const dusuren = raunt.bitis === 'dustu' && i === raunt.adimlar.length - 1;
    const plan = adimPlani(adim, bas, son, iskeletler, i, tekrarlar, dusuren, tur);
    planlar.push(plan);
    olay(zaman + .10, 'kart', null, (bas[0] + bas[1]) / 2, -48, 0, i, { sahne: plan.ad });
    for (const k of plan.temaslar) {
      const p = adimPozlari(plan, iskeletler, k.t);
      for (const [j, h] of k.temas.entries()) {
        const temas = h.bacaga ? p[h.diger].bacak[1].diz : dunya(p[h.diger], ...h.yer);
        const once = adimPozlari(plan, iskeletler, k.t - .08)[h.kim];
        const izBas = h.uzuv === 'ayak' ? once.bacak[1].uc : h.uzuv === 'omuz' ? once.kol[1].omuz : once.kol[h.kol].el;
        olay(zaman + k.t, k.sonDarbe && j === 0 ? plan.olay : 'darbe', k.sonDarbe && j === 0 ? adim.kazanan : h.kim ? 'b' : 'a',
          temas.x, temas.y, k.guc, i, { sahne: plan.ad, uzuv: h.uzuv, vuran: h.kim, hedef: h.diger,
            kol: h.kol, yer: h.yer, bacaga: h.bacaga, havada: h.havada, izBas, don: k.don, hareket: k.hareket,
            ...(plan.atis && k.sonDarbe ? { tasima: plan.atis.yere - k.t } : {}) });
      }
    }
    for (const d of plan.inisler) {
      olay(zaman + d.t, 'darbe', d.kim ? 'b' : 'a', d.x, -4, plan.atis ? 1.5 : .9, i, { sahne: plan.ad });
    }
    tur = plan.bitisAcilari;
    zaman += ADIM_SURE;
    bas = son;
  }
  const kaybedenX = bas[1 - kazanan];
  const supur = sayfa ? yaprakAn(kaybedenX + yonDis * clamp((SAYFA - kaybedenX * yonDis) * .42, 0, 22), yonDis) : 0;
  const finalSure = raunt.kazanan ? Math.max(2.65, (sayfa ? supur : 0) + 1.9) : 0.65;
  const sure = zaman + finalSure;
  if (sayfa) olay(zaman, 'sayfa', raunt.kazanan, -yonDis * SAYFA, 0, 0, raunt.adimlar.length - 1);
  if (raunt.kazanan) olay(zaman + (sayfa ? supur : 0) + 1.38, 'dusus', kazanan ? 'a' : 'b', yonDis * SAYFA, MASA, 1.35, raunt.adimlar.length - 1);

  function an(t) {
    const s = clamp(t, 0, sure);
    const i = Math.floor(s / ADIM_SURE);
    let pozlar, yakin = 0, yaprak = null;
    if (s < zaman) {
      const plan = planlar[i];
      const yerel = s - i * ADIM_SURE;
      pozlar = adimPozlari(plan, iskeletler, yerel);
      const sonDarbe = plan.temaslar.at(-1);
      yakin = gec(yerel, sonDarbe.t - .27, sonDarbe.t) *
        (1 - gec(yerel, sonDarbe.t + sonDarbe.don, sonDarbe.t + .5)) * (plan.dusuren ? 1.6 : 1);

    } else {
      const yerel = s - zaman;
      pozlar = iskeletler.map((isk, j) => raunt.kazanan
        ? finalPozu(isk, bas[j], j ? -1 : 1, yerel, j === kazanan, tur[j] * (j ? -1 : 1), sayfa, yonDis)
        : kollar(isk, poz(isk, bas[j], j ? -1 : 1, { aci: tur[j] * (j ? -1 : 1), hal: 'bakisma' }), ELLER.gard));
      if (sayfa && yerel <= YAPRAK_SON) yaprak = { u: oran(yerel, YAPRAK_BAS, YAPRAK_SON), yon: yonDis };
    }
    const [a, b] = pozlar;
    return { a, b, kamera: kamera(pozlar, iskeletler, yakin), yaprak };
  }
  return { sure, an, olaylar };
}
