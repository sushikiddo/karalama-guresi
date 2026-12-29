import { mumsuCizgiCiz, pastelSekilBoya, tohumluUretec } from './pastel.js';

// Defterin arkasında ve masanın önünde toplanan karalama seyirciler. Yalnız görüntüdür.
// Soldakiler kırmızıyı (a), sağdakiler maviyi (b) tutar.
const PX = 2.4;
const EN = 60;
const BOY = 112;
const BAS_Y = 40; // karakter kutusunda kafanın ortası
const BOYALAR = ['sari', 'yesil', 'pembe', 'mavi', 'kirmizi'];
const SACLAR = ['masaKoyu', 'siyah', 'sari', 'masa', 'kirmizi'];
const CIZGI = '#3b3733';

let _tipler = null;

export function seyirciBellegiUnut() {
  _tipler = null;
}

function halka(cx, cy, rx, ry, r) {
  const n = 16;
  const bas = r() * 6;
  const noktalar = [];
  for (let i = 0; i <= n; i++) {
    const a = bas + (i / n) * Math.PI * 2;
    const k = 0.94 + r() * 0.12;
    noktalar.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  noktalar[n] = noktalar[0];
  return noktalar;
}

function yol(c, noktalar) {
  noktalar.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
}

/** Bir seyirci: `sevinc` eller havada, `arka` ensesinden görünür (ön sıra). Gözbebekleri sonra çizilir. */
function seyirciPisir(tohum, sevinc, arka) {
  const tuval = document.createElement('canvas');
  tuval.width = Math.round(EN * PX);
  tuval.height = Math.round(BOY * PX);
  const c = tuval.getContext('2d');
  c.scale(PX, PX);
  c.lineCap = c.lineJoin = 'round';
  const r = tohumluUretec(tohum * 7919 + 13);
  const cx = EN / 2;
  const rx = 10.5 + r() * 3;
  const ry = 11 + r() * 3.5;
  const renk = BOYALAR[tohum % BOYALAR.length];
  const cizgi = (n, kalinlik = 2.2) => mumsuCizgiCiz(c, n, { kalinlik, renk: CIZGI, tohum: tohum * 31 + Math.round(n[0][0] * 7), alfa: 0.95 });

  const omuzY = BAS_Y + ry - 2;
  const kollar = [-1, 1].map((yon) => {
    const ex = cx + yon * (sevinc ? 17 + r() * 5 : 18);
    const ey = sevinc ? 11 + r() * 8 : omuzY + 22 + r() * 5;
    return { ex, ey, noktalar: [[cx + yon * 10, omuzY + 5], [cx + yon * (sevinc ? 19 : 20), omuzY + (sevinc ? -4 : 12)], [ex, ey]] };
  });

  const govde = [[cx - 15, BOY + 4], [cx - 14, omuzY + 9], [cx - 7, omuzY], [cx + 7, omuzY], [cx + 14, omuzY + 9], [cx + 15, BOY + 4]];
  c.fillStyle = '#ffffff';
  c.beginPath(); yol(c, govde); c.fill();
  pastelSekilBoya(c, (k) => { yol(k, govde); k.closePath(); }, renk, {
    tohum: tohum + 900, alfa: 0.62, adim: 4, sinir: { x: 0, y: omuzY - 2, w: EN, h: BOY - omuzY + 6 },
  });
  cizgi(govde);
  for (const k of kollar) {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(...k.noktalar[0]); c.quadraticCurveTo(...k.noktalar[1], ...k.noktalar[2]); c.stroke();
    cizgi(k.noktalar, 2.4);
    const el = halka(k.ex, k.ey, 4.2, 4.2, r);
    c.fillStyle = '#ffffff';
    c.beginPath(); yol(c, el); c.fill();
    cizgi(el, 1.9);
  }

  const kafa = halka(cx, BAS_Y, rx, ry, r);
  c.fillStyle = arka ? '#efe3cf' : '#ffffff';
  c.beginPath(); yol(c, kafa); c.fill();
  cizgi(kafa, 2.4);

  const tepe = BAS_Y - ry;
  const sac = tohum % 5;
  if (sac === 0) for (let x = -8; x <= 8; x += 4) cizgi([[cx + x, tepe + 2], [cx + x * 1.4, tepe - 7 - r() * 3]], 2);
  if (sac === 1) for (let i = 0; i < 7; i++) cizgi(halka(cx - 9 + i * 3, tepe + 1 + Math.abs(i - 3), 3.6, 3.6, r), 1.7);
  if (sac === 2) cizgi([[cx - rx, BAS_Y - 4], [cx - 4, tepe - 4], [cx + rx, BAS_Y - 7]], 4.6);
  if (sac === 3) {
    const kulah = [[cx - 9, tepe + 4], [cx + 1, tepe - 13], [cx + 10, tepe + 4], [cx - 9, tepe + 4]];
    pastelSekilBoya(c, (k) => { yol(k, kulah); k.closePath(); }, BOYALAR[(tohum + 2) % 5], { tohum: tohum + 950, alfa: 0.9, adim: 3, sinir: { x: cx - 12, y: tepe - 15, w: 26, h: 22 } });
    cizgi(kulah, 2);
  }
  if (sac === 4) for (const yon of [-1, 1]) cizgi(halka(cx + yon * (rx + 1), tepe + 5, 4.6, 4.6, r), 2);

  if (arka) {
    // Arkadan saç görünür
    pastelSekilBoya(c, (k) => { yol(k, kafa); k.closePath(); }, SACLAR[tohum % SACLAR.length], {
      tohum: tohum + 970, alfa: 0.92, aci: -1.2, adim: 3.4, sinir: { x: cx - 16, y: tepe - 3, w: 32, h: ry * 2 + 6 }, kenarCiz: true, kenarRenk: CIZGI, kenarKalinlik: 2.2,
    });
  } else {
    c.fillStyle = CIZGI;
    if (sevinc) {
      c.beginPath(); c.ellipse(cx, BAS_Y + 6, 3.6, 4.2, 0, 0, Math.PI * 2); c.fill();
    } else if (tohum % 3) cizgi([[cx - 4, BAS_Y + 5], [cx, BAS_Y + 7.4], [cx + 4, BAS_Y + 5]], 1.8);
    else { c.beginPath(); c.arc(cx, BAS_Y + 6, 1.9, 0, Math.PI * 2); c.fill(); }
  }
  if (!arka) {
    // Arka sıra soluk basılır ki dövüşçüler öne çıksın.
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(255, 255, 255, 0.4)';
    c.fillRect(0, 0, EN, BOY);
  }
  return tuval;
}

function tipler() {
  if (_tipler) return _tipler;
  const kur = (arka, n) => Array.from({ length: n }, (_, i) => [seyirciPisir(i + 1, false, arka), seyirciPisir(i + 1, true, arka)]);
  _tipler = { yuz: kur(false, 10), ense: kur(true, 5) };
  return _tipler;
}

/** Ağır çizimi önceden yap (ilk dövüş karesi beklemesin). */
export const seyirciHazirla = tipler;

function siraKur(tohum, bas, son, adim, y, olcek, tur, adet) {
  const r = tohumluUretec(tohum);
  const sira = [];
  let onceki = -1;
  for (let x = bas; x <= son; x += adim) {
    let tip = Math.floor(r() * adet);
    if (tip === onceki) tip = (tip + 1) % adet;
    onceki = tip;
    sira.push({ x: x + (r() - 0.5) * adim * 0.3, y: y + (r() - 0.5) * 6, olcek: olcek * (0.92 + r() * 0.16), tip, tur, faz: r() * 6.28, hiz: 0.8 + r() * 0.5 });
  }
  return sira;
}

// y: kafanın ortası (dünya birimi). Arka sıralar defterin ve masanın ardında durur.
const ARKA = [
  ...siraKur(71, -424, 424, 38, -47, 0.84, 'yuz', 10),
  ...siraKur(72, -405, 405, 40, -17, 0.96, 'yuz', 10),
];
const ON = [
  ...siraKur(73, -252, 252, 54, 160, 1.4, 'ense', 5),
  ...siraKur(74, -280, 280, 66, 226, 1.75, 'ense', 5),
];

/**
 * heyecan: { a, b } 0..1; a tarafı kırmızının, b tarafı mavinin seyircisi. bakX: seyircinin baktığı yer.
 */
export function seyirciCiz(ctx, on, { zaman, heyecan, bakX = 0, sakin = false, solSinir = -1e4, sagSinir = 1e4 }) {
  const hepsi = tipler();
  ctx.save();
  for (const s of on ? ON : ARKA) {
    const w = EN * s.olcek;
    if (s.x + w < solSinir || s.x - w > sagSinir) continue;
    const h = sakin ? 0 : s.x < 0 ? heyecan.a : heyecan.b;
    const zip = Math.abs(Math.sin(zaman * 9 * s.hiz + s.faz));
    const sevinc = h > 0.22 && zip > 0.3;
    const sallan = sakin ? 0 : Math.sin(zaman * 1.6 * s.hiz + s.faz) * 1.2;
    const x = s.x + sallan;
    const y = s.y - h * zip * 9;
    ctx.drawImage(hepsi[s.tur][s.tip][sevinc ? 1 : 0], x - w / 2, y - BAS_Y * s.olcek, w, BOY * s.olcek);
    if (s.tur === 'yuz') {
      const bx = Math.max(-1, Math.min(1, (bakX - s.x) / 70)) * 1.9;
      const kirp = !sakin && Math.sin(zaman * 0.9 + s.faz * 3) > 0.985;
      ctx.fillStyle = '#7c7975';
      for (const yon of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + (yon * 4.4 + bx) * s.olcek, y - 2.5 * s.olcek, 1.75 * s.olcek, (kirp ? 0.4 : 1.95) * s.olcek, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
