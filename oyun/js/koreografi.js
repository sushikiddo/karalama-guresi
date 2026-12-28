import { solveTwoBoneIK } from './iskelet.js';

export const SAYFA = 150;
export const MASA = 70;
export const DOGUS_SURE = 4.1;

export const ADIM_SURE = 3.8;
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
  tekme, bakis = goz(yon), bacakOran = 1, topla = 1, hal = 'bekle',
} = {}) {
  const yari = yarilar(isk, aci * yon, sx, sy);
  const baglar = isk.kalcalar.map((k) => ({
    ...cevir(k.x * sx * yon, k.y * sy, aci),
    uzunluk: isk.bacakBoy + altKalca(isk) - k.y,
  }));
  const dizPayi = Math.max(...baglar.map((bag) => bag.y + bag.uzunluk * 0.52));
  const y = Math.min(zemin - taban(isk) + cok - kalk, zemin - yari.y - kalk,
    zemin - ara(dizPayi, yari.y, kat));
  const bacak = baglar.map((bag, i) => {
    const kalca = { x: x + bag.x, y: y + bag.y };
    const { uzunluk } = bag;
    const havada = cevir((i ? 1 : -1) * uzunluk * 0.26, uzunluk * 0.3, aci);
    const hedef = {
      x: ara(ayaklar[i].x, kalca.x + havada.x, kat),
      y: Math.min(zemin, ara(ayaklar[i].y, kalca.y + havada.y, kat)),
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
  return { x, y: y - tasma, aci, sx, sy, yon, goz: bakis, bacak, bacakOran, topla, hal };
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

function yerler(konum, a, b) {
  const aw = a.en / 2, bw = b.en / 2;
  const orta = [-aw - 36, bw + 36];
  const sag = SAYFA - clamp(bw * 0.55 + 9, 13, 34);
  const sol = -SAYFA + clamp(aw * 0.55 + 9, 13, 34);
  const uc = konum >= 0 ? [sag - aw - bw - 61, sag] : [sol, sol + aw + bw + 61];
  return orta.map((x, i) => ara(x, uc[i], Math.min(1, Math.abs(konum) / 100)));
}

// Anahtar poz: açı, yatay/dikey ölçek, çömelme, sıçrama, bacakları toplama.
const HAREKET = {
  gard:       [0, 1, 1, 0, 0, 0],
  yokla:      [.12, .97, 1.02, 2, 0, 0],
  geril:      [-.19, 1.04, .92, 7, 0, 0],
  siper:      [-.10, 1.12, .77, 12, 0, 0],
  sapan:      [-.21, 1.04, .83, 10, 0, 0],
  yumruk:     [.20, 1.06, .98, 0, 0, 0],
  aparkat:    [-.20, .93, 1.13, 0, 8, .22],
  inis:       [.27, .94, 1.08, 0, 16, .44],
  omuz:       [.34, .96, .90, 0, 13, .42],
  tekme:      [-.21, 1.09, .75, 12, 0, 0],
  tut:        [.19, 1.02, .85, 11, 0, 0],
  kaldir:     [-.24, .91, 1.15, 0, 0, 0],
  it:         [.23, .95, 1.08, 1, 0, 0],
  tepki:      [-.18, .84, 1.04, 4, 0, 0],
  dus:        [-.89, .90, .92, 2, 0, .64],
  otur:       [-.32, 1.16, .73, 23, 0, .56],
  kalk:       [.22, 1.08, .83, 11, 0, 0],
};

const ELLER = {
  gard:     [[.52, -.42], [-.13, -.39]],
  yokla:    [[.44, -.40], [.29, -.29]],
  geril:    [[.08, -.52], [-.13, -.20]],
  siper:    [[.44, -.61], [-.09, -.55]],
  sapan:    [[.38, -.54], [.08, -.36]],
  yumruk:   [[.27, -.42], [.76, -.13]],
  aparkat:  [[.27, -.42], [.48, -.76]],
  inis:     [[.14, -.38], [.58, .32]],
  omuz:     [[.36, -.25], [.17, -.25]],
  tekme:    [[.10, -.46], [-.28, -.17]],
  tut:      [[.52, .11], [.64, .21]],
  kaldir:   [[.55, -.50], [.55, -.43]],
  it:       [[.56, -.14], [.67, -.09]],
  tepki:    [[-.23, -.30], [.25, .29]],
  dus:      [[-.52, -.47], [.42, .31]],
  otur:     [[-.34, .40], [.41, -.23]],
  kalk:     [[.46, .12], [.30, -.42]],
  sevinc:   [[-.43, -.72], [.46, -.79]],
};
const elHali = (hal) => ELLER[hal] ?? ELLER.gard;

function dunya(p, x, y) {
  const q = cevir(x * p.sx * p.yon, y * p.sy, p.aci);
  return { x: p.x + q.x, y: p.y + q.y };
}

function yerel(p, { x, y }) {
  const q = cevir(x - p.x, y - p.y, -p.aci);
  return [q.x / (p.sx * p.yon), q.y / p.sy];
}

function kollar(isk, p, eller, hedefler = []) {
  p.kol = isk.omuzlar.map((bag, i) => {
    const omuz = dunya(p, bag.x, bag.y);
    const [x, y] = eller[i];
    const v = cevir(x * p.yon * isk.kolBoy, y * isk.kolBoy, p.aci);
    const h = hedefler[i];
    const zemin = Math.abs(p.x) > SAYFA ? MASA : 0;
    const dogal = { x: omuz.x + v.x, y: Math.min(zemin - isk.elBoy, omuz.y + v.y) };
    const hedef = h ? { x: ara(dogal.x, h.x, h.u), y: ara(dogal.y, h.y, h.u) } : dogal;
    const { diz: dirsek, bilek: el } = solveTwoBoneIK(omuz, hedef, isk.kolBoy * .53, isk.kolBoy * .47, p.yon);
    return { omuz, dirsek, el };
  });
  return p;
}

const saldiri = { on: 'yumruk', arka: 'yumruk', aparkat: 'aparkat', inis: 'inis', omuz: 'omuz',
  tekme: 'tekme', tut: 'tut', bacakTut: 'tut', bacakKaldir: 'kaldir', asirt: 'kaldir', tokat: 'it', it: 'it', durt: 'yokla',
  yumruklar: 'yumruk', tekmeler: 'tekme', karsila: 'siper' };

// Önceki temaslar, ardından kartı sonuçlandıran temas. 0 seçili taraf, 1 rakip.
const SAHNELER = {
  atil: [
    ['uçan omuz', [1, 'tekme'], [0, 'arka'], [0, 'omuz']],
    ['sol sağ aparkat', [0, 'on'], [0, 'arka'], [0, 'aparkat']],
    ['süpürmenin üstünden', [1, 'tekme'], [0, 'on'], [0, 'inis']],
  ],
  celme: [
    ['gard altından süpürme', [1, 'on'], [0, 'arka'], [0, 'tekme']],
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
  const [aci, sx, sy, cok, kalk, kat] = HAREKET[ad];
  return { t, x, aci, sx, sy, cok, kalk, kat, eller: elHali(ad), ...ek };
}

function ornek(iz, t) {
  const i = iz.findIndex((p) => p.t >= t);
  if (i <= 0) return { ...(i === 0 ? iz[0] : iz.at(-1)), bas: iz[i === 0 ? 0 : iz.length - 1].x, u: 1 };
  const a = iz[i - 1], b = iz[i];
  const u = gec(t, a.t, b.t);
  const p = { x: ara(a.x, b.x, u), bas: a.x, son: b.x, u, sure: b.t - a.t };
  for (const k of ['aci', 'sx', 'sy', 'cok', 'kalk', 'kat']) p[k] = ara(a[k], b[k], u);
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

function temasKur(iskeletler, pozlar, kim, hareket, ikili) {
  const diger = 1 - kim, isk = iskeletler[kim], rakip = iskeletler[diger];
  const yon = kim ? -1 : 1, p = pozlar[kim], q = pozlar[diger];
  const ayak = hareket === 'tekme' || hareket === 'tekmeler';
  const bacaga = hareket === 'bacakTut' || hareket === 'bacakKaldir';
  const omuz = hareket === 'omuz';
  const kol = hareket === 'arka' ? 0 : 1;
  const kok = ayak ? p.bacak[1].kalca : dunya(p, isk.omuzlar[kol].x, isk.omuzlar[kol].y);
  const y = ayak ? kok.y + isk.bacakBoy * .31
    : hareket === 'tut' || hareket === 'asirt' ? kok.y + 8
    : hareket === 'aparkat' ? kok.y - 13 : kok.y;
  const uc = bacaga ? { ...q.bacak[1].diz } : disNokta(rakip, q, -yon, y);
  const uzunluk = ayak ? isk.bacakBoy + altKalca(isk) - isk.kalcalar[1].y : isk.kolBoy;
  const dy = uc.y - kok.y;
  const pay = omuz ? 0 : ayak ? isk.ayakBoy : -isk.elBoy;
  const erisim = Math.sqrt(Math.max(0, (uzunluk - .6) ** 2 - dy * dy));
  let mesafe = (uc.x - kok.x) * yon;
  const ek = omuz ? mesafe : Math.max(0, mesafe - erisim - pay + 2);
  if (!ikili) {
    const fark = omuz ? ek : Math.max(0, ek);
    p.x += yon * fark * .62;
    q.x -= yon * fark * .38;
    uc.x -= yon * fark * .38;
    mesafe -= fark;
  }
  return { kim, diger, kol, bacaga, uzuv: omuz ? 'omuz' : ayak ? 'ayak' : 'el',
    karsi: hareket === 'karsila' || hareket === 'yumruklar', ikili, uc, yer: yerel(q, uc) };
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

  const izler = bas.map((x, i) => [anahtar(0, x, 'gard', { aci: acilar[i] })]);
  const temaslar = [];
  const agirlik = iskeletler[ilk].guc.agirlik;
  const zamanlar = [.94 - agirlik * .001 + (no % 2) * .04, 1.56 + agirlik * .0008, 2.24];
  const bitisAcilari = acilar.slice();
  let onceki = bas;
  for (const [n, [rol, hareket]] of darbeler.entries()) {
    const t = zamanlar[n], sonDarbe = n === darbeler.length - 1;
    const kim = rol ? 1 - ilk : ilk;
    const ikili = hareket === 'yumruklar' || hareket === 'tekmeler' || hareket === 'karsila' || (esit && !fark && galip < 0);
    const sus = olay === 'bakisma';
    const tutus = hareket === 'tut' || hareket === 'bacakTut';
    const don = sonDarbe ? .086 + agirlik * .00035 + (dusuren ? .017 : 0) : .074;
    const vurus = saldiri[hareket];
    const haller = iskeletler.map((_, i) => {
      if (hareket === 'karsila') return i === kim ? 'siper' : 'yumruk';
      if (ikili || kim === i) return vurus;
      if (hareket === 'tut') return 'siper';
      if (hareket === 'kaldir') return 'tepki';
      return sus ? 'yokla' : 'tepki';
    });
    const p = haller.map((hal, i) => anahtar(t, 0, hal, { aci: HAREKET[hal][0] + acilar[i] }));
    if (hareket === 'asirt' || hareket === 'bacakKaldir') {
      p[1 - kim].kalk = hareket === 'asirt' ? 22 : 15;
      p[1 - kim].aci -= hareket === 'asirt' ? .36 : .18;
    }
    if (hareket === 'arka') {
      for (const [i, k] of p.entries()) {
        if (ikili || i === kim) k.sx *= clamp(1 - iskeletler[i].en * .006, .49, 1);
      }
    }
    for (let tur = 0; hareket === 'omuz' && tur < 3; tur++) {
      const v = govdePozu(iskeletler[kim], kim, p[kim]);
      const q = govdePozu(iskeletler[1 - kim], 1 - kim, p[1 - kim]);
      const omuz = dunya(v, iskeletler[kim].omuzlar[1].x, iskeletler[kim].omuzlar[1].y);
      const hedef = disNokta(iskeletler[1 - kim], q, -v.yon, omuz.y);
      const fark = omuz.y - hedef.y;
      p[fark > 0 ? kim : 1 - kim].kalk += Math.abs(fark);
    }
    const sifir = p.map((k, i) => govdePozu(iskeletler[i], i, k));
    const en = sifir.map((k, i) => yarilar(iskeletler[i], k.aci * k.yon, k.sx, k.sy).x);
    const aralik = hareket === 'omuz' || hareket === 'arka' ? 2 : hareket === 'tekme' || hareket === 'tekmeler' ? 8 : 16;
    const simetrik = esit && !fark && galip < 0;
    const merkez = (bas[0] + bas[1]) / 2 + (n - 1) * (sus ? 3 : 5) * (simetrik ? 0 : ilk ? -1 : 1);
    p[0].x = clamp(merkez - (en[0] + en[1] + aralik) / 2, -SAYFA + 11, SAYFA - 12);
    p[1].x = p[0].x + en[0] + en[1] + aralik;
    if (p[1].x > SAYFA - 11) {
      p[0].x -= p[1].x - SAYFA + 11;
      p[1].x = SAYFA - 11;
    }
    const pozlar = p.map((k, i) => govdePozu(iskeletler[i], i, k));
    const temas = [temasKur(iskeletler, pozlar, kim, hareket, ikili)];
    if (ikili) {
      temas.push(temasKur(iskeletler, pozlar, 1 - kim, hareket, true));
      const [a, b] = temas;
      if (hareket === 'yumruklar' || hareket === 'karsila' || hareket === 'tekmeler') {
        const pa = pozlar[kim], pb = pozlar[1 - kim];
        const y = hareket === 'tekmeler' ? -10 : Math.max(pa.y, pb.y) - 1;
        const x = (pa.x + pb.x + (kim ? -1 : 1) * (en[kim] - en[1 - kim])) / 2;
        for (const h of [a, b]) {
          h.uc = { x, y };
          h.yer = yerel(pozlar[h.diger], h.uc);
          h.havada = true;
        }
      }
    }
    for (const [i, k] of p.entries()) k.x = pozlar[i].x;

    for (const [i, iz] of izler.entries()) {
      const yon = i ? -1 : 1, isc = iskeletler[i];
      const geri = i === kim && hareket === 'omuz' ? 33 : ikili || i === kim ? 8 : 4;
      const temasX = p[i].x;
      const geriX = clamp(temasX - yon * geri, -SAYFA + 11, SAYFA - 11);
      const hazir = ikili || i === kim ? (hareket === 'tekme' ? 'sapan' : 'geril') : 'siper';
      if (n === 0) iz.push(anahtar(.24, clamp(onceki[i] - yon * 6, -138, 138), 'yokla', { aci: acilar[i] }));
      iz.push(
        anahtar(t - .25, n === 0 ? geriX : ara(onceki[i], geriX, .78), 'yokla',
          { aci: HAREKET.yokla[0] + acilar[i], kalk: p[i].kalk * .26 }),
        anahtar(t - .085, ara(geriX, temasX, .76), hazir, { aci: HAREKET[hazir][0] + acilar[i], kalk: p[i].kalk * .77 + (i === kim && hareket === 'inis' ? 11 : 0), sx: Math.min(HAREKET[hazir][1], p[i].sx * 1.065) }),
        p[i], { ...p[i], t: t + don },
      );
      if (!sonDarbe) {
        if (tutus) {
          iz.push({ ...p[i], t: t + don + .245 });
          continue;
        }
        const aldi = i !== kim && !simetrik;
        const geriSek = clamp(temasX - yon * (sus ? 4 : aldi ? 11 : 6), -138, 138);
        iz.push(anahtar(t + don + .16, geriSek, aldi ? 'tepki' : 'yokla',
          { aci: HAREKET[aldi ? 'tepki' : 'yokla'][0] + acilar[i] }));
        continue;
      }
      const maglup = i === 1 - galip || tur === 'celmecelme';
      const hafif = isc.guc.hiz / 100;
      const yuvarlak = maglup && !sus && isc.guc.yuvarlak > 74 && tur !== 'celmecelme';
      const disari = dusuren && maglup ? son[i] : clamp(son[i] - yon * (maglup ? 11 + hafif * 13 : 3), -138, 138);
      if (yuvarlak) bitisAcilari[i] = acilar[i] - TAM_TUR;
      const yerde = maglup ? (tur === 'celmecelme' ? 'otur' : 'dus') : 'yokla';
      const yereAci = acilar[i] + (maglup ? (yuvarlak ? -4.7 : tur === 'celmecelme' ? -.34 : -1.3) : .07);
      const yuksel = t + don + (dusuren ? .34 : .23);
      iz.push(
        anahtar(yuksel, ara(temasX, disari, .72), maglup ? 'dus' : 'yokla',
          { aci: ara(p[i].aci, yereAci, .54), kalk: maglup ? 12 + hafif * 25 : 4 }),
        anahtar(3.04, disari, yerde, { aci: yereAci }),
        anahtar(3.20, disari, maglup ? 'kalk' : 'gard',
          { aci: yuvarlak ? bitisAcilari[i] : ara(yereAci, bitisAcilari[i], .48), kalk: maglup ? 5 : 0 }),
        anahtar(ADIM_SURE, son[i], 'gard', { aci: bitisAcilari[i] }),
      );
    }
    onceki = p.map((k) => k.x);
    temaslar.push({ t, don, temas, hareket, sonDarbe, guc: sonDarbe ? .85 + adim.itis / 65 : .46 });
  }
  for (const [j, a] of izler[0].entries()) {
    const b = izler[1][j];
    if (j === 0 || j === izler[0].length - 1 ||
        temaslar.some((k) => a.t >= k.t - .0001 && a.t <= k.t + k.don + .001)) continue;
    const aw = yarilar(iskeletler[0], a.aci, a.sx, a.sy).x;
    const bw = yarilar(iskeletler[1], b.aci, b.sx, b.sy).x;
    const pay = Math.max(0, aw + bw + 11 - (b.x - a.x)) / 2;
    a.x -= pay;
    b.x += pay;
  }
  return { bas, son, izler, temaslar, olay, ad, bitisAcilari, dusuren };
}

function adimPozlari(plan, iskeletler, t) {
  const tutus = (h) => h === 'tut' || h === 'bacakTut';
  const etkin = plan.temaslar.find((k) => t >= k.t - (k.hareket === 'tekme' ? .13 : .085) &&
    t <= k.t + k.don + (tutus(k.hareket) ? .40 : .18));
  const dondu = etkin && t >= etkin.t - 1e-8 && t <= etkin.t + etkin.don;
  const ornekler = plan.izler.map((iz, i) => {
    const p = ornek(iz, dondu ? etkin.t : t);
    const hareket = dondu ? 0 : (1 - vurgu(t, .45, .93, 2.85)) * Math.sin(t * Math.PI * 6) * Math.sin(t / ADIM_SURE * Math.PI) ** 2;
    p.cok += hareket * (1.6 + iskeletler[i].guc.hiz * .023);
    return p;
  });
  const pozlar = ornekler.map((k, i) => govdePozu(iskeletler[i], i, k));
  const elHedefleri = [[], []];
  if (etkin) {
    const { t: an, don, temas, hareket } = etkin;
    const u = gec(t, an - (hareket === 'tekme' ? .13 : .085), an) *
      (1 - gec(t, an + don + (tutus(hareket) ? .27 : 0), an + don + (tutus(hareket) ? .40 : .18)));
    for (const h of temas) {
      const p = pozlar[h.kim], q = pozlar[h.diger], isk = iskeletler[h.kim];
      const nokta = h.bacaga ? q.bacak[1].diz : dunya(q, ...h.yer);
      if (h.uzuv === 'ayak') {
        pozlar[h.kim] = govdePozu(isk, h.kim, ornekler[h.kim], { tekme: { ...nokta, u } });
      } else if (h.uzuv === 'el') {
        elHedefleri[h.kim][h.kol] = { x: nokta.x - p.yon * isk.elBoy * .9, y: nokta.y, u };
        if (tutus(hareket) || h.bacaga || hareket === 'asirt' || hareket === 'it') {
          elHedefleri[h.kim][0] = { x: nokta.x - p.yon * isk.elBoy * .88, y: nokta.y + 5, u: u * .86 };
        }
      }
      if (u > .25) {
        p.hal = plan.olay === 'bakisma' ? 'bakisma' : h.uzuv === 'ayak' ? 'celme' : hareket === 'karsila' ? 'dur' : 'atil';
        q.goz = goz(-p.yon, [1, 1], 'saskin');
      }
    }
  }
  return pozlar.map((p, i) => kollar(iskeletler[i], p, ornekler[i].eller, elHedefleri[i]));
}

export function hamleVitrini(isk, hamle, yon = 1, t = 0) {
  const hal = { atil: 'yumruk', celme: 'tekme', dur: 'siper', sevinc: 'gard', yatik: 'dus' }[hamle] ?? 'gard';
  const p = anahtar(0, 0, hal);
  if (hamle === 'sevinc') p.kalk = 7;
  const pozum = govdePozu(isk, yon === 1 ? 0 : 1, p, {
    hal: hamle, tekme: hamle === 'celme' ? { x: 34 * yon, y: -10, u: 1 } : undefined,
    bakis: goz(yon, [1, 1], hamle === 'yatik' ? 'carpi' : 'acik'),
  });
  return kollar(isk, pozum, elHali(hamle === 'sevinc' ? 'sevinc' : hal));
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
  ]));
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
            kol: h.kol, yer: h.yer, bacaga: h.bacaga, havada: h.havada, izBas, don: k.don, hareket: k.hareket });
      }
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
        (1 - gec(yerel, sonDarbe.t + sonDarbe.don, sonDarbe.t + .67)) * (plan.dusuren ? 1.6 : 1);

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
