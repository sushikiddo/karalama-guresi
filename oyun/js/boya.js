import { KALEM, olcu } from './sekil.js';

const YARICAP = KALEM / 2;
const BOSLUK = 7;

function duvarlariCiz(cizgiler, x0, y0, hucre, en, duvar) {
  for (const cizgi of cizgiler) {
    for (let i = 0; i < cizgi.length; i++) {
      const [ax, ay] = cizgi[Math.max(0, i - 1)];
      const [bx, by] = cizgi[i];
      const dx = bx - ax, dy = by - ay;
      const kare = dx * dx + dy * dy;
      const adim = Math.max(1, Math.ceil(Math.sqrt(kare) / 8));
      for (let j = 0; j < adim; j++) {
        const u = j / adim, v = (j + 1) / adim;
        const us = (ax + dx * u - x0) / hucre - 0.5;
        const vs = (ax + dx * v - x0) / hucre - 0.5;
        const ut = (ay + dy * u - y0) / hucre - 0.5;
        const vt = (ay + dy * v - y0) / hucre - 0.5;
        const r = YARICAP / hucre;
        for (let y = Math.ceil(Math.min(ut, vt) - r); y <= Math.floor(Math.max(ut, vt) + r); y++) {
          const py = y0 + (y + 0.5) * hucre - ay;
          for (let x = Math.ceil(Math.min(us, vs) - r); x <= Math.floor(Math.max(us, vs) + r); x++) {
            const px = x0 + (x + 0.5) * hucre - ax;
            const t = kare ? Math.max(0, Math.min(1, (px * dx + py * dy) / kare)) : 0;
            const ex = px - t * dx, ey = py - t * dy;
            if (ex * ex + ey * ey <= YARICAP * YARICAP) duvar[y * en + x] = 1;
          }
        }
      }
    }
  }
  return duvar;
}

// İki geçişli ızgara uzaklığı. 3 ve 4, yatay/dikey ve çapraz adım bedelleri.
function uzaklik(maske, en, hedef, engel) {
  const d = new Uint16Array(maske.length);
  for (let i = 0; i < d.length; i++) d[i] = maske[i] === hedef ? 0 : 30000;
  for (let satir = en; satir < d.length - en; satir += en) {
    for (let i = satir + 1; i < satir + en - 1; i++) {
      if (d[i] && !engel?.[i]) d[i] = Math.min(d[i], d[i - 1] + 3, d[i - en] + 3, d[i - en - 1] + 4, d[i - en + 1] + 4);
    }
  }
  for (let satir = d.length - 2 * en; satir >= en; satir -= en) {
    for (let i = satir + en - 2; i > satir; i--) {
      if (d[i] && !engel?.[i]) d[i] = Math.min(d[i], d[i + 1] + 3, d[i + en] + 3, d[i + en - 1] + 4, d[i + en + 1] + 4);
    }
  }
  return d;
}

function tara(duvar, en, bas, disari = false) {
  if (duvar[bas]) return null;
  const maske = new Uint8Array(duvar.length);
  const sira = new Int32Array(duvar.length);
  let son = 1;
  sira[0] = bas;
  maske[bas] = 1;
  for (let i = 0; i < son; i++) {
    const p = sira[i];
    const sutun = p % en;
    if (!disari && (p < en || p >= duvar.length - en || sutun === 0 || sutun === en - 1)) return null;
    for (let yon = 0; yon < 4; yon++) {
      const q = yon === 0 ? (sutun > 0 ? p - 1 : -1)
        : yon === 1 ? (sutun < en - 1 ? p + 1 : -1)
        : yon === 2 ? p - en : p + en;
      if (q < 0 || q >= duvar.length || duvar[q] || maske[q]) continue;
      maske[q] = 1;
      sira[son++] = q;
    }
  }
  return maske;
}

function ucKopruleri(cizgiler) {
  const uclar = cizgiler.filter((s) => s.length > 1).flatMap((s) => [s[0], s.at(-1)]);
  const kopruler = [];
  for (let i = 0; i < uclar.length; i++) {
    const [x, y] = uclar[i];
    for (let j = i + 1; j < uclar.length; j++) {
      const dx = uclar[j][0] - x, dy = uclar[j][1] - y;
      const kare = dx * dx + dy * dy;
      if (kare > KALEM * KALEM && kare <= (KALEM + 2 * BOSLUK) ** 2) kopruler.push([uclar[i], uclar[j]]);
    }
  }
  return kopruler;
}

function bolge(cizgiler, x, y) {
  const { minX, minY, maxX, maxY } = olcu({ cizgiler });
  if (x < minX || x > maxX || y < minY || y > maxY) return null;
  const hucre = Math.max(1, Math.ceil((maxX - minX) / 520), Math.ceil((maxY - minY) / 520));
  const pay = YARICAP + BOSLUK + hucre * 3;
  const x0 = Math.floor((minX - pay) / hucre) * hucre;
  const y0 = Math.floor((minY - pay) / hucre) * hucre;
  const en = Math.ceil((maxX + pay - x0) / hucre);
  const boy = Math.ceil((maxY + pay - y0) / hucre);
  const bas = Math.floor((y - y0) / hucre) * en + Math.floor((x - x0) / hucre);
  const duvar = duvarlariCiz(cizgiler, x0, y0, hucre, en, new Uint8Array(en * boy));
  if (duvar[bas]) return null;
  let maske = tara(duvar, en, bas);
  if (!maske) {
    const yaricap = 3 * BOSLUK / hucre;
    const kalin = Uint8Array.from(uzaklik(duvar, en, 1), (d) => d <= yaricap ? 1 : 0);
    maske = tara(kalin, en, bas);
    if (maske) {
      const dis = uzaklik(tara(kalin, en, 0, true), en, 1, duvar);
      maske = Uint8Array.from(uzaklik(maske, en, 1, duvar), (d, i) =>
        !duvar[i] && d <= yaricap && d <= dis[i] ? 1 : 0);
    } else if (kalin[bas]) {
      // Sadece gediği kapat: kalın duvar, açık çizilmiş küçücük bir gözü tümden yutabilir.
      const kopruler = ucKopruleri(cizgiler);
      if (kopruler.length) maske = tara(duvarlariCiz(kopruler, x0, y0, hucre, en, duvar.slice()), en, bas);
    }
  }
  if (!maske) return null;
  // Bir hücrelik bindirme mürekkebin altında kalır, gerçek duvarın ötesine geçmez.
  const sonuc = maske.slice();
  for (let i = en; i < maske.length - en; i++) {
    if (duvar[i] && (maske[i - 1] || maske[i + 1] || maske[i - en] || maske[i + en])) sonuc[i] = 1;
  }
  return { x0, y0, hucre, en, boy, maske: sonuc };
}

export function dolgu(resim, i) {
  const boya = resim.boyalar[i];
  if (!boya) return null;
  return bolge(resim.cizgiler.slice(0, boya.n), boya.x, boya.y);
}

export function boyaDene(resim, x, y, renk) {
  const nokta = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  return bolge(resim.cizgiler, nokta.x, nokta.y)
    ? { ...nokta, renk, n: resim.cizgiler.length } : null;
}
