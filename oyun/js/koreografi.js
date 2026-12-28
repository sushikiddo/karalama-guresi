import { solveTwoBoneIK } from './iskelet.js';

export const SAYFA = 150;
export const MASA = 70;
export const DOGUS_SURE = 4.1;

const ADIM = 3;
const VUR = 1.38;
const SEK = VUR + 0.1;
const DURUL = 2.86;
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
  const ayak = x + (isk.kalcalar[i].x * 0.9 + (i ? 1 : -1) * isk.ayakBoy * 0.48);
  return { x: zemin === MASA ? ayak : clamp(ayak, -SAYFA + isk.ayakBoy, SAYFA - isk.ayakBoy), y: zemin };
}

function adimAyagi(isk, i, yon, bas, son, u, yukselis = 1) {
  if (bas === son) return durus(isk, i, bas, yon);
  const adet = Math.max(1, Math.ceil(Math.abs(son - bas) / (isk.bacakBoy * 0.8)));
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
  bakis = goz(yon), bacakOran = 1, topla = 1, hal = 'bekle',
} = {}) {
  const yari = yarilar(isk, aci, sx, sy);
  const baglar = isk.kalcalar.map((k) => ({
    ...cevir(k.x * sx, k.y * sy, aci),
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
    const eklemler = solveTwoBoneIK(kalca, hedef, uzunluk * 0.52, uzunluk * 0.48, -yon);
    const ucY = ayaklar[i].ucY ?? 0;
    const parmak = cevir(yon * Math.sqrt(isk.ayakBoy * isk.ayakBoy - ucY * ucY), ucY, aci * kat);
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
  return poz(isk, x, yon, { cok: 1.1 * nefes, sy: 1 - nefes * 0.018, bakis: goz(yon * 0.6, [ac, ac]) });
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
  return poz(isk, x - yon * 4 * hop, yon, {
    aci: kipir * 0.12 + silk * 0.14 + silkme * yon * 0.12,
    sx, sy: 1 / sx, kalk: hop * 10, kat: hop * 0.7,
    cok: (1 - gec(t, 2.15, 2.55)) * (taban(isk) - isk.boy / 2) + 4 * vurgu(t, 2.05, 2.16, 2.4),
    bakis: goz(yon * silkme, ac, t <= 0.95 ? 'kapali' : 'acik'), bacakOran: gec(t, 1.45, 2.05),
    topla: gec(t, 0.6, 1.12), hal: 'dogus',
  });
}

function yerler(konum, a, b) {
  const aw = a.en / 2, bw = b.en / 2;
  const orta = [-aw - 36, bw + 36];
  const sag = SAYFA - clamp(bw * 0.55 + 9, 13, 34);
  const sol = -SAYFA + clamp(aw * 0.55 + 9, 13, 34);
  const uc = konum >= 0 ? [sag - aw - bw - 61, sag] : [sol, sol + aw + bw + 61];
  return orta.map((x, i) => ara(x, uc[i], Math.min(1, Math.abs(konum) / 100)));
}

function adimPlani(adim, bas, son, iskeletler) {
  const hamle = [adim.a, adim.b];
  if (adim.a === 'dur' && adim.b === 'dur') return { bas, son, temas: bas, hamle, olay: 'bakisma' };
  const galip = adim.kazanan === 'a' ? 0 : adim.kazanan === 'b' ? 1 : -1;
  const es = hamle[0] === hamle[1];
  const olay = { atil: 'carpma', celme: 'celme', dur: 'blok' }[galip >= 0 ? hamle[galip] : hamle[0]];
  const geri = bas.map((x, i) => {
    const yon = i ? -1 : 1;
    const sinir = SAYFA - iskeletler[i].en / 2 - 2;
    const pay = hamle[i] === 'atil' ? 21 : hamle[i] === 'celme' ? 8 : 0;
    return x - yon * clamp(sinir + x * yon, 0, pay);
  });
  const vuruslar = iskeletler.map((isk, i) => vurusHali({ hamle, olay, galip, es }, isk, i));
  const enler = vuruslar.map(({ aci, sx, sy }, i) => yarilar(iskeletler[i], (i ? -1 : 1) * aci, sx, sy).x);
  const temasPayi = olay === 'celme' ? (iskeletler[0].en + iskeletler[1].en) / 2 + 5 : enler[0] + enler[1] + 1;
  const mesafe = Math.max(0, geri[1] - geri[0] - temasPayi);
  const pay = hamle[0] === 'dur' ? 0 : hamle[1] === 'dur' ? 1 : es ? 0.5 : hamle[0] === 'atil' ? 0.77 : 0.23;
  const temas = [geri[0] + mesafe * pay, geri[1] - mesafe * (1 - pay)];
  const sekis = son.map((x, i) => {
    const yon = i ? -1 : 1, yenildi = galip === 1 - i;
    const dis = yenildi ? (olay === 'blok' ? 32 : 21) : es ? 14 : 0;
    const hedef = x - yon * dis;
    return yon * Math.max(-SAYFA + 12, Math.min(x * yon, hedef * yon));
  });
  const itis = es && olay === 'carpma' ? (galip === 0 ? 8 : galip === 1 ? -8 : 0) : 0;
  return { bas, son, geri, temas, sekis, hamle, olay, galip, es, vuruslar, itis };
}

function vurusHali(plan, isk, i) {
  const { hamle, olay, galip, es } = plan;
  const atil = hamle[i] === 'atil', celme = hamle[i] === 'celme';
  const blok = olay === 'blok', yenildi = galip === 1 - i;
  if (atil) return {
    aci: yenildi && blok ? 0.29 : 0.23,
    sx: yenildi && blok ? 0.63 : es ? 0.77 : 0.83, sy: yenildi && blok ? 1.22 : 1.12,
    cok: 3, kalk: (yenildi && blok ? 0.08 : 0.25) * Math.max(0, 65 - isk.boy),
  };
  if (celme) return { aci: -0.18, sx: 1.13, sy: 0.75, cok: 12, kalk: 0 };
  return { aci: -0.11, sx: 1.16, sy: yenildi ? 0.78 : 0.72, cok: 15, kalk: 0 };
}

function adimPozu(plan, isk, i, t, tur) {
  const yon = i ? -1 : 1;
  const { bas, geri, temas, sekis, son, hamle, olay, galip, es } = plan;
  if (olay === 'bakisma') {
    const ac = kirp(t, i ? 1.62 : 1.31);
    return poz(isk, bas[i], yon, { aci: tur, bakis: goz(yon * 0.85, [ac, ac]), hal: 'bakisma' });
  }

  // Vuruş ve donma aynı zaman örneğini kullanır, ayaklar da o karede kalır.
  const an = t >= VUR && t <= SEK ? VUR : t;
  const atil = hamle[i] === 'atil', celme = hamle[i] === 'celme';
  const yenildi = galip === 1 - i, hafif = isk.guc.hiz / 100;
  const kosBas = atil ? 0.57 + 0.16 * hafif : 0.5;
  const geriGit = gec(an, 0.08, kosBas);
  const kos = gec(an, kosBas, VUR);
  const sekBit = yenildi ? 2.10 + (1 - hafif) * 0.19 : 2.23;
  const kafaKafaya = es && olay === 'carpma';
  const ayril = kafaKafaya ? SEK + 0.2 : SEK;
  const uc = gec(t, ayril, sekBit);
  const dur = gec(t, sekBit, DURUL);
  const air = oran(t, ayril, sekBit);
  const tekme = es && celme;
  const takla = yenildi && olay === 'celme' && !es;
  const yuvarlak = isk.guc.yuvarlak >= 74;
  const don = takla && (isk.guc.boy < 76 || yuvarlak);
  const ucus = don ? gec(t, SEK + 0.07, yuvarlak ? 2.18 : 2.39) : 0;
  const yat = takla && !don ? vurgu(t, SEK, 2.1, 2.82) : 0;
  const carp = gec(an, 1.16, VUR) * (1 - gec(t, ayril, kafaKafaya ? 1.88 : 1.84));
  const hazir = vurgu(an, 0.08, kosBas, atil ? 1.05 : 1.28);
  const hamleIt = (atil || celme) ? Math.sin(Math.PI * kos) : 0;
  const yaylan = atil ? vurgu(an, kosBas, kosBas + 0.19, 1.3) : 0;
  const havalan = yenildi || (es && (atil || celme)) ? yay(air) : 0;
  const sallan = vurgu(t, SEK, 1.85, DURUL) * Math.sin((t - SEK) * (7 + 4 * hafif));
  const kenar = clamp((Math.abs(son[i]) - 97) / 29, 0, 1);
  const sendele = kenar * vurgu(t, 2.39, 2.73, ADIM);
  const vurus = plan.vuruslar[i];
  const aci = tur + yon * (vurus.aci * carp - (atil ? 0.26 : 0.12) * hazir +
    (atil ? 0.22 : 0.10) * hamleIt - (yenildi ? 0.34 : es ? 0.20 : 0.09) * sallan -
    yat * 1.46 - ucus * TAM_TUR - sendele * 0.15);
  const sx = 1 + (vurus.sx - 1) * carp + hazir * (atil ? 0.19 : 0.17) - yaylan * 0.15;
  const sy = 1 + (vurus.sy - 1) * carp - hazir * (atil ? 0.22 : 0.24) + yaylan * 0.18;
  const sicra = havalan * (yenildi ? 19 + hafif * 23 : tekme ? 14 : 9);
  const kat = Math.max(havalan * (yenildi ? 0.92 : 0.49), yat, Math.sin(Math.PI * ucus));
  const cok = hazir * (celme ? 14 : atil ? 9 : 13) + vurus.cok * carp;
  const kalk = sicra + vurus.kalk * carp + yaylan * (5 + 12 * hafif);
  const etap = an < kosBas ? [bas[i], geri[i], geriGit, 0.75]
    : t <= SEK ? [geri[i], temas[i], kos, atil ? 1.06 : 0.68]
    : t < ayril ? [temas[i], temas[i] + plan.itis, gec(t, SEK, ayril), 0.35]
    : t < sekBit ? [temas[i] + plan.itis, sekis[i], uc, 0.95] : [sekis[i], son[i], dur, 0.72];
  const x = ara(etap[0], etap[1], etap[2]);
  const ayaklar = isk.kalcalar.map((_, j) => adimAyagi(isk, j, yon, ...etap));
  if (celme) {
    const ayak = ayaklar[yon > 0 ? 1 : 0];
    const uzat = carp * (tekme ? 1 : 0.94);
    ayak.x += yon * isk.bacakBoy * 0.94 * uzat;
    ayak.y -= 10 * uzat;
  }
  if (sendele > 0) {
    const topuk = ayaklar[yon > 0 ? 0 : 1];
    const kalkis = isk.ayakBoy * 0.53 * sendele;
    topuk.x += yon * (isk.ayakBoy - Math.sqrt(isk.ayakBoy ** 2 - kalkis ** 2));
    topuk.y -= kalkis;
    topuk.ucY = kalkis;
  }
  const bakis = goz(yon, [1, 1], (yenildi || tekme) && havalan > 0.38
    ? (olay === 'blok' ? 'carpi' : 'saskin') : 'acik');
  return poz(isk, x, yon, {
    aci, sx, sy, kalk, cok, kat, ayaklar, bakis,
    hal: sendele > 0.18 ? 'denge' : t < VUR ? 'hazirlan' : yenildi ? (takla ? 'devril' : 'sersem') : hamle[i],
  });
}

function donusFarki(plan, i, isk) {
  return plan.olay === 'celme' && !plan.es && plan.galip === 1 - i && (isk.guc.boy < 76 || isk.guc.yuvarlak >= 74)
    ? (i ? 1 : -1) * TAM_TUR : 0;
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
    return poz(isk, x, yon, {
      aci: tur + 0.14 * yon * (hop - sevinc), kalk: 19 * hop + 12 * sevinc,
      kat: 0.8 * Math.max(hop, sevinc), sx: 1 + 0.09 * (sevinc - hop),
      bakis: goz(yon * (1 - gec(t, 1.55, 2.2))), hal: 'sevinc',
    });
  }
  const cikis = sayfa ? supur : 0;
  const havalan = gec(t, cikis, cikis + 0.65);
  const inis = oran(t, cikis + 0.76, cikis + 1.38);
  const yat = gec(t, cikis + 0.29, cikis + 1.43);
  const ezil = vurgu(t, cikis + 1.32, cikis + 1.45, cikis + 1.72);
  const disX = yonDis * (SAYFA + Math.max(isk.en, isk.boy) / 2 + isk.bacakBoy * 0.58 + 6);
  const ayaklar = isk.kalcalar.map((_, i) => {
    const yerde = durus(isk, i, x, yon);
    return { x: ara(yerde.x, yonDis * (SAYFA - isk.ayakBoy), havalan), y: 0 };
  });
  const yatAci = yonDis * (isk.en > isk.boy * 1.65 ? Math.PI : Math.PI / 2);
  const aci = tur + yatAci * yat;
  const sx = 1 - 0.14 * ezil, sy = 1 + 0.16 * ezil;
  return poz(isk, ara(x, disX, havalan), yon, {
    aci, zemin: MASA * inis * inis,
    cok: yat * (taban(isk) - yarilar(isk, aci, sx, sy).y), kalk: 9 * vurgu(t, cikis, cikis + 0.46, cikis + 1.17), kat: gec(t, cikis, cikis + 0.36),
    sx, sy, ayaklar,
    bakis: goz(yon * (1 - havalan), [1, 1], inis >= 1 ? 'carpi' : havalan > 0.38 ? 'saskin' : 'acik'),
    hal: inis >= 1 ? 'yatik' : 'dusuyor',
  });
}

function kamera(pozlar, iskeletler, yakin) {
  const noktalar = pozlar.flatMap((p, i) => {
    const yari = yarilar(iskeletler[i], p.aci, p.sx, p.sy);
    return [
      { x: p.x - yari.x, y: p.y - yari.y }, { x: p.x + yari.x, y: p.y + yari.y },
      ...p.bacak.flatMap(({ diz, bilek, uc }) => [diz, bilek, uc]),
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
  const olay = (t, tur, kim, x, y, guc, adim) => olaylar.push({ t, tur, kim, x, y, guc, adim });
  for (const [i, adim] of raunt.adimlar.entries()) {
    const son = yerler(adim.konum, iskA, iskB);
    const plan = adimPlani(adim, bas, son, iskeletler);
    planlar.push({ plan, tur });
    olay(zaman + 0.12, 'kart', null, (bas[0] + bas[1]) / 2, -48, 0, i);
    const temasX = (plan.temas[0] + iskA.en / 2 + plan.temas[1] - iskB.en / 2) / 2;
    olay(zaman + VUR, plan.olay, adim.kazanan, temasX, -16, adim.itis / 30, i);
    tur = tur.map((aci, j) => aci + donusFarki(plan, j, iskeletler[j]));
    zaman += ADIM;
    bas = son;
  }
  const supur = yaprakAn(bas[1 - kazanan], yonDis);
  const finalSure = raunt.kazanan ? Math.max(2.65, (sayfa ? supur : 0) + 1.9) : 0.65;
  const sure = zaman + finalSure;
  if (sayfa) olay(zaman, 'sayfa', raunt.kazanan, -yonDis * SAYFA, 0, 0, raunt.adimlar.length - 1);
  if (raunt.kazanan) olay(zaman + (sayfa ? supur : 0) + 1.38, 'dusus', kazanan ? 'a' : 'b', yonDis * SAYFA, MASA, 1.35, raunt.adimlar.length - 1);

  function an(t) {
    const s = clamp(t, 0, sure);
    const i = Math.floor(s / ADIM);
    let pozlar, yakin = 0, yaprak = null;
    if (s < zaman) {
      const { plan, tur: acilar } = planlar[i];
      const yerel = s - i * ADIM;
      pozlar = iskeletler.map((isk, j) => adimPozu(plan, isk, j, yerel, acilar[j]));
      if (plan.olay !== 'bakisma') yakin = gec(yerel, 1.02, VUR) * (1 - gec(yerel, SEK, 2.02));
    } else {
      const yerel = s - zaman;
      pozlar = iskeletler.map((isk, j) => raunt.kazanan
        ? finalPozu(isk, bas[j], j ? -1 : 1, yerel, j === kazanan, tur[j], sayfa, yonDis)
        : poz(isk, bas[j], j ? -1 : 1, { aci: tur[j], hal: 'bakisma' }));
      if (sayfa && yerel <= YAPRAK_SON) yaprak = { u: oran(yerel, YAPRAK_BAS, YAPRAK_SON), yon: yonDis };
    }
    const [a, b] = pozlar;
    return { a, b, kamera: kamera(pozlar, iskeletler, yakin), yaprak };
  }
  return { sure, an, olaylar };
}
