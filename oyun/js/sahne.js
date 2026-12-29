import { hamleVitrini, SAYFA, MASA } from './koreografi.js';
import { karakterSpriteBas, pastelSekilBoya, mumsuCizgiCiz, elCokgenNoktalari, RENKLER, tohumluUretec } from './pastel.js';
import { seyirciBellegiUnut, seyirciCiz, seyirciHazirla } from './seyirci.js';

const AZ_HAREKET = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pt(p) {
  if (!p) return { x: 0, y: 0 };
  if (Array.isArray(p)) return { x: p[0] || 0, y: p[1] || 0 };
  return { x: p.x || 0, y: p.y || 0 };
}

export function gozYerleriAl(isk) {
  const varsayilan = {
    sol: { x: -12, y: -16, rx: 6.2, ry: 7.4 },
    sag: { x: 12, y: -16, rx: 6.2, ry: 7.4 },
  };
  if (!isk) return varsayilan;

  const g = isk.gozler ?? isk.goz ?? null;
  if (Array.isArray(g) && g.length >= 2) {
    const a = pt(g[0]);
    const b = pt(g[1]);
    const rx = g[0]?.rx ?? 6.2;
    const ry = g[0]?.ry ?? rx * 1.22;
    return {
      sol: { x: a.x, y: a.y, rx, ry },
      sag: { x: b.x, y: b.y, rx, ry },
    };
  }
  return varsayilan;
}

/**
 * Yüz ifadesi: hal (hazirlan, atil, celme, dur, sersem, devril, dusuyor, sevinc, yatik)
 * aktif yüzü belirler; huy yalnız durgun (bekle, dogus, bakisma, toparlan) hâli belirler.
 */
export function yuzCiz(ctx, isk, poz, huy = 'boyasiz') {
  const yer = gozYerleriAl(isk);
  const olcek = Math.min(1, yer.sol.rx / 6.2);
  const gozBiriminde = ({ x, y, rx, ry }) => ({ x: x / olcek, y: y / olcek, rx: rx / olcek, ry: ry / olcek });
  const sol = gozBiriminde(yer.sol), sag = gozBiriminde(yer.sag);
  const goz = poz?.goz ?? { ac: [1, 1], bakX: 0, bakY: 0, tip: 'acik' };
  const ac = Array.isArray(goz.ac) ? goz.ac : [1, 1];
  const tip = goz.tip ?? 'acik';
  const hal = poz?.hal ?? 'bekle';
  const yon = poz?.yon ?? 1;
  // Gövde yon ile aynalandığı için yerel bakX = dünya bakX * yon
  const bakX = (goz.bakX ?? 0) * yon;
  const bakY = goz.bakY ?? 0;

  ctx.save();
  if (isk?.yuzSiniri?.length) {
    ctx.beginPath();
    ctx.moveTo(...isk.yuzSiniri[0]);
    for (const nokta of isk.yuzSiniri.slice(1)) ctx.lineTo(...nokta);
    ctx.closePath();
    ctx.clip();
  }
  ctx.scale(olcek, olcek);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Aşık huyunda, utangaçlıkta veya sevinçte pembe yanak allığı
  if (huy === 'asik' || hal === 'sevinc' || hal === 'utangac') {
    ctx.fillStyle = hal === 'utangac' ? 'rgba(234, 108, 156, 0.56)' : 'rgba(234, 108, 156, 0.36)';
    for (const g of [sol, sag]) {
      ctx.beginPath();
      ctx.ellipse(
        g.x + (g === sol ? -g.rx * 0.9 : g.rx * 0.9),
        g.y + g.ry * 1.15,
        g.rx * (hal === 'utangac' ? 1.05 : 0.85),
        g.rx * (hal === 'utangac' ? 0.58 : 0.45),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  // Gözler
  const gozler = [
    { g: sol, a: ac[0] ?? 1 },
    { g: sag, a: ac[1] ?? 1 },
  ];
  for (const { g, a } of gozler) {
    const rx = g.rx;
    const ry = g.ry;
    if (tip === 'carpi' || hal === 'yatik') {
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.4;
      const r = rx * 0.78;
      ctx.beginPath();
      ctx.moveTo(g.x - r, g.y - r);
      ctx.lineTo(g.x + r, g.y + r);
      ctx.moveTo(g.x + r, g.y - r);
      ctx.lineTo(g.x - r, g.y + r);
      ctx.stroke();
      continue;
    }
    if (tip === 'kapali' || a <= 0.08) {
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(g.x - rx * 0.85, g.y);
      ctx.quadraticCurveTo(g.x, g.y + ry * 0.35, g.x + rx * 0.85, g.y);
      ctx.stroke();
      continue;
    }
    if ((hal === 'sevinc' && tip !== 'saskin') || hal === 'utangac') {
      // Sevinçte ve utangaçlıkta gülen yay gözler ^ ^
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(g.x - rx * 0.85, g.y + ry * 0.15);
      ctx.quadraticCurveTo(g.x, g.y - ry * (hal === 'utangac' ? 0.48 : 0.72), g.x + rx * 0.85, g.y + ry * 0.15);
      ctx.stroke();
      continue;
    }

    const saskinMi = tip === 'saskin' || hal === 'dusuyor' || hal === 'devril' || hal === 'denge';
    const acikRy = Math.max(1.8, ry * Math.min(1, a) * (saskinMi && !isk?.yuzSiniri ? 1.12 : 1));
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, rx, acikRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bR = saskinMi ? rx * 0.28 : rx * 0.43;
    const bx = g.x + Math.max(-rx * 0.38, Math.min(rx * 0.38, bakX * rx * 0.45));
    const by = g.y + Math.max(-acikRy * 0.35, Math.min(acikRy * 0.35, bakY * acikRy * 0.45));
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1.4, bR), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx - bR * 0.28, by - bR * 0.28, Math.max(0.7, bR * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Kaşlar: aktif hâl öncelikli, durgun hâlde huy
  const kasY = Math.min(sol.y, sag.y) - Math.max(sol.ry, sag.ry) * 1.15;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.3;
  const rxOrt = (sol.rx + sag.rx) * 0.5;

  const saldiriHali = hal === 'atil' || hal === 'celme' || hal === 'hazirlan' || hal === 'dur';
  const saskinHali = tip === 'saskin' || hal === 'dusuyor' || hal === 'devril' || hal === 'denge' || hal === 'sersem';

  if (saldiriHali) {
    // Çatık kararlı kaşlar
    ctx.beginPath();
    ctx.moveTo(sol.x - rxOrt * 0.95, kasY - 3);
    ctx.lineTo(sol.x + rxOrt * 0.9, kasY + 3.2);
    ctx.moveTo(sag.x - rxOrt * 0.9, kasY + 3.2);
    ctx.lineTo(sag.x + rxOrt * 0.95, kasY - 3);
    ctx.stroke();
  } else if (saskinHali) {
    // Yüksek şaşkın yay kaşlar
    ctx.beginPath();
    ctx.moveTo(sol.x - rxOrt * 0.8, kasY - 2);
    ctx.quadraticCurveTo(sol.x, kasY - 7, sol.x + rxOrt * 0.8, kasY - 2);
    ctx.moveTo(sag.x - rxOrt * 0.8, kasY - 2);
    ctx.quadraticCurveTo(sag.x, kasY - 7, sag.x + rxOrt * 0.8, kasY - 2);
    ctx.stroke();
  } else if (hal === 'sevinc') {
    ctx.beginPath();
    ctx.moveTo(sol.x - rxOrt * 0.8, kasY - 1);
    ctx.quadraticCurveTo(sol.x, kasY - 5.5, sol.x + rxOrt * 0.8, kasY - 1);
    ctx.moveTo(sag.x - rxOrt * 0.8, kasY - 1);
    ctx.quadraticCurveTo(sag.x, kasY - 5.5, sag.x + rxOrt * 0.8, kasY - 1);
    ctx.stroke();
  } else if (hal !== 'yatik') {
    // Durgun hâl: huy belirler
    if (huy === 'kizgin') {
      ctx.beginPath();
      ctx.moveTo(sol.x - rxOrt * 0.9, kasY - 2.2);
      ctx.lineTo(sol.x + rxOrt * 0.85, kasY + 2.8);
      ctx.moveTo(sag.x - rxOrt * 0.85, kasY + 2.8);
      ctx.lineTo(sag.x + rxOrt * 0.9, kasY - 2.2);
      ctx.stroke();
    } else if (huy === 'dertli') {
      ctx.beginPath();
      ctx.moveTo(sol.x - rxOrt * 0.9, kasY + 2.5);
      ctx.lineTo(sol.x + rxOrt * 0.8, kasY - 2.5);
      ctx.moveTo(sag.x - rxOrt * 0.8, kasY - 2.5);
      ctx.lineTo(sag.x + rxOrt * 0.9, kasY + 2.5);
      ctx.stroke();
    } else if (huy === 'kiskanc') {
      ctx.beginPath();
      ctx.moveTo(sol.x - rxOrt * 0.85, kasY + 1);
      ctx.lineTo(sol.x + rxOrt * 0.8, kasY + 1);
      ctx.moveTo(sag.x - rxOrt * 0.8, kasY - 3);
      ctx.quadraticCurveTo(sag.x, kasY - 6, sag.x + rxOrt * 0.9, kasY - 1);
      ctx.stroke();
    } else if (huy === 'neseli' || huy === 'asik') {
      ctx.beginPath();
      ctx.moveTo(sol.x - rxOrt * 0.75, kasY);
      ctx.quadraticCurveTo(sol.x, kasY - 4, sol.x + rxOrt * 0.75, kasY);
      ctx.moveTo(sag.x - rxOrt * 0.75, kasY);
      ctx.quadraticCurveTo(sag.x, kasY - 4, sag.x + rxOrt * 0.75, kasY);
      ctx.stroke();
    } else if (huy === 'gizemli') {
      ctx.beginPath();
      ctx.moveTo(sol.x - rxOrt * 0.9, kasY + 1.5);
      ctx.lineTo(sol.x + rxOrt * 0.9, kasY + 1.5);
      ctx.moveTo(sag.x - rxOrt * 0.9, kasY + 1.5);
      ctx.lineTo(sag.x + rxOrt * 0.9, kasY + 1.5);
      ctx.stroke();
    }
  }

  // Ağız: hal'e göre canlı ifade, durgun hâlde huy
  const agizX = (sol.x + sag.x) * 0.5;
  const agizY = Math.max(sol.y, sag.y) + Math.max(sol.ry, sag.ry) * 1.48;
  const agizW = Math.max(6.2, Math.abs(sag.x - sol.x) * 0.52);

  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.1;

  if (hal === 'yatik' || tip === 'carpi') {
    // Yerde baygın: dalgalı ağız + dışarı sarkmış pembe dil!
    ctx.beginPath();
    ctx.moveTo(agizX - agizW, agizY);
    ctx.quadraticCurveTo(agizX - agizW * 0.35, agizY - 2.6, agizX, agizY + 0.5);
    ctx.quadraticCurveTo(agizX + agizW * 0.35, agizY + 3, agizX + agizW, agizY - 0.5);
    ctx.stroke();
    // Pembe dil dışarıda
    ctx.fillStyle = '#ea6c9c';
    ctx.beginPath();
    ctx.moveTo(agizX + agizW * 0.08, agizY + 1);
    ctx.quadraticCurveTo(agizX + agizW * 0.75, agizY + 2, agizX + agizW * 0.62, agizY + 8.5);
    ctx.quadraticCurveTo(agizX + agizW * 0.2, agizY + 9.5, agizX + agizW * 0.05, agizY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hal === 'sevinc' && tip !== 'saskin') {
    // Kocaman açık gülen ağız!
    ctx.fillStyle = '#e24640';
    ctx.beginPath();
    ctx.moveTo(agizX - agizW * 1.15, agizY - 1.5);
    ctx.lineTo(agizX + agizW * 1.15, agizY - 1.5);
    ctx.quadraticCurveTo(agizX, agizY + 11.5, agizX - agizW * 1.15, agizY - 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hal === 'utangac') {
    // Küçük utangaç dalgalı gülümseme
    ctx.beginPath();
    ctx.moveTo(agizX - agizW * 0.6, agizY + 0.5);
    ctx.quadraticCurveTo(agizX - agizW * 0.2, agizY + 4.5, agizX, agizY + 1.5);
    ctx.quadraticCurveTo(agizX + agizW * 0.2, agizY + 4.5, agizX + agizW * 0.6, agizY + 0.5);
    ctx.stroke();
  } else if (hal === 'atil' || hal === 'celme') {
    // Saldırırken bağırıyor!
    ctx.fillStyle = '#b52b26';
    ctx.beginPath();
    ctx.ellipse(agizX, agizY + 1.5, agizW * 0.82, agizW * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Üst beyaz diş şeridi
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(agizX - agizW * 0.55, agizY - agizW * 0.4, agizW * 1.1, agizW * 0.25);
  } else if (hal === 'hazirlan' || hal === 'dur') {
    // Dişini sıkar!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(agizX - agizW * 0.9, agizY - 2.8, agizW * 1.8, 5.8, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(agizX - agizW * 0.3, agizY - 2.6);
    ctx.lineTo(agizX - agizW * 0.3, agizY + 2.8);
    ctx.moveTo(agizX + agizW * 0.3, agizY - 2.6);
    ctx.lineTo(agizX + agizW * 0.3, agizY + 2.8);
    ctx.stroke();
  } else if (saskinHali) {
    // Şaşkın: ağzı açık "O"
    ctx.fillStyle = '#3b2525';
    ctx.beginPath();
    ctx.ellipse(agizX, agizY + 1.5, agizW * 0.48, agizW * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Durgun hâl: huya göre
    ctx.beginPath();
    if (huy === 'kizgin') {
      ctx.moveTo(agizX - agizW * 0.9, agizY + 2);
      ctx.quadraticCurveTo(agizX, agizY - 3.5, agizX + agizW * 0.9, agizY + 2);
    } else if (huy === 'neseli') {
      ctx.moveTo(agizX - agizW * 1.05, agizY - 1);
      ctx.quadraticCurveTo(agizX, agizY + 8, agizX + agizW * 1.05, agizY - 1);
    } else if (huy === 'dertli') {
      ctx.moveTo(agizX - agizW * 0.85, agizY + 3);
      ctx.quadraticCurveTo(agizX, agizY - 2.8, agizX + agizW * 0.85, agizY + 3);
    } else if (huy === 'kiskanc') {
      ctx.moveTo(agizX - agizW * 0.8, agizY + 1);
      ctx.quadraticCurveTo(agizX + agizW * 0.2, agizY + 2, agizX + agizW, agizY - 3);
    } else if (huy === 'asik') {
      ctx.moveTo(agizX - agizW * 0.75, agizY - 1);
      ctx.quadraticCurveTo(agizX, agizY + 5.5, agizX + agizW * 0.75, agizY - 1);
    } else if (huy === 'gizemli') {
      ctx.moveTo(agizX - agizW * 0.65, agizY + 1);
      ctx.lineTo(agizX + agizW * 0.65, agizY - 1);
    } else {
      ctx.moveTo(agizX - agizW * 0.75, agizY);
      ctx.quadraticCurveTo(agizX, agizY + 4.2, agizX + agizW * 0.75, agizY);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function bacaklariCiz(ctx, poz) {
  const bacaklar = poz?.bacak;
  const oran = poz?.bacakOran ?? 1;
  if (!Array.isArray(bacaklar) || bacaklar.length === 0 || oran <= 0.02) return;

  ctx.save();
  ctx.strokeStyle = '#1e1b18';
  ctx.fillStyle = '#1e1b18';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const b of bacaklar) {
    if (!b || !b.kalca) continue;
    const k = pt(b.kalca);
    const d = pt(b.diz ?? b.kalca);
    const bi = pt(b.bilek ?? b.diz ?? b.kalca);
    const u = pt(b.uc ?? b.bilek ?? b.kalca);

    const p1 = { x: k.x + (d.x - k.x) * Math.min(1, oran * 2), y: k.y + (d.y - k.y) * Math.min(1, oran * 2) };
    const altOran = Math.max(0, (oran - 0.35) / 0.65);
    const p2 = { x: p1.x + (bi.x - d.x) * altOran, y: p1.y + (bi.y - d.y) * altOran };
    const p3 = { x: p2.x + (u.x - bi.x) * altOran, y: p2.y + (u.y - bi.y) * altOran };

    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y);
    ctx.lineTo(p1.x, p1.y);
    if (altOran > 0.02) ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    if (altOran > 0.35) {
      const dx = p3.x - p2.x;
      const dy = p3.y - p2.y;
      const boy = Math.max(5.5, Math.hypot(dx, dy));
      const aci = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(p2.x + dx * 0.48, p2.y + dy * 0.48 - 1.2);
      ctx.rotate(aci);
      ctx.beginPath();
      ctx.ellipse(0, 0, boy * 0.62, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

// Eldiven rengi kimin vurduğunu belli eder: soldaki kırmızı, sağdaki mavi.
export function kolCiz(ctx, kol, yaricap, oran = 1, arka = false, yon = 1) {
  if (!kol || oran <= .02) return;
  const { omuz, dirsek, el } = kol;
  const u = Math.min(1, oran * 2), v = Math.max(0, (oran - .5) * 2);
  const dx = omuz.x + (dirsek.x - omuz.x) * u, dy = omuz.y + (dirsek.y - omuz.y) * u;
  const x = dx + (el.x - dirsek.x) * v, y = dy + (el.y - dirsek.y) * v;
  ctx.save();
  ctx.strokeStyle = '#25201c';
  ctx.lineWidth = arka ? 3.5 : 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(omuz.x, omuz.y);
  ctx.lineTo(dx, dy);
  ctx.lineTo(x, y);
  ctx.stroke();
  if (v > .02) {
    const r = yaricap * v;
    ctx.fillStyle = yon < 0 ? (arka ? '#679fce' : '#86bdea') : (arka ? '#d96a64' : '#f08a82');
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30, 27, 24, .45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x - r * .12, y + r * .15, r * .58, -.73, .77);
    ctx.stroke();
  }
  ctx.restore();
}

// Elle çizilmiş, telefonda uzaktan okunan kalın pastel huy işaretleri (emoji, parlama, gradyan yok).
function huyIsaretiCiz(ctx, isk, poz) {
  const isaret = poz?.isaret;
  if (!isaret) return;
  const u = Math.max(0, Math.min(1, poz.isaretU ?? 0.5));
  const faz = poz.isaretFaz ?? 0;
  const yon = poz.yon ?? 1;
  const en = isk?.en ?? 50;
  const boy = isk?.boy ?? 60;
  const basX = poz.x + yon * Math.max(14, en * 0.34);
  const basY = poz.y - boy * 0.52 - 10;
  const giris = Math.min(1, u / 0.16);
  const cikis = u > 0.80 ? Math.max(0, (1 - u) / 0.20) : 1;
  const zarf = giris * cikis;
  if (zarf <= 0.01) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isaret === 'kalp') {
    // Rakibe doğru süzülen büyük pembe pastel kalp; rakibe çarpınca pıt diye söner.
    const hedefX = poz.isaretHedefX ?? (basX + yon * 76);
    if (u < 0.80) {
      const p = u / 0.80;
      const kx = basX + (hedefX - basX) * p;
      const ky = basY - 6 - Math.sin(p * Math.PI) * 20;
      const s = 22 * (0.72 + Math.sin(p * Math.PI) * 0.34);
      ctx.globalAlpha = Math.min(1, p / 0.15) * 0.98;
      ctx.translate(kx, ky);
      ctx.rotate(yon * (0.14 - p * 0.22));
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.bezierCurveTo(-s * 1.18, s * 0.06, -s * 1.08, -s * 0.92, 0, -s * 0.30);
      ctx.bezierCurveTo(s * 1.08, -s * 0.92, s * 1.18, s * 0.06, 0, s * 0.72);
      ctx.closePath();
      ctx.lineWidth = 6.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#f39ebc';
      ctx.fill();
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = '#bf3e72';
      ctx.stroke();
    } else {
      // Rakibe çarpıp sönme (pıt!)
      const p = (u - 0.80) / 0.20;
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.translate(hedefX, basY - 6);
      ctx.strokeStyle = '#d84a82';
      ctx.lineWidth = 3.6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const r1 = 6 + p * 12;
        const r2 = 12 + p * 18;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
    }
  } else if (isaret === 'ter') {
    // Dertli: şakaktan aşağı damlayan büyük mavi pastel ter damlası.
    const dx = poz.x - yon * Math.max(15, en * 0.36);
    const dy = basY - 2 + u * 26;
    ctx.globalAlpha = zarf * 0.96;
    ctx.translate(dx, dy);
    ctx.beginPath();
    ctx.moveTo(0, -14.5);
    ctx.quadraticCurveTo(11.5, 3, 0, 14);
    ctx.quadraticCurveTo(-11.5, 3, 0, -14.5);
    ctx.closePath();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#a8d5f7';
    ctx.fill();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = '#245d9c';
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-3.5, 1.5);
    ctx.quadraticCurveTo(-4.5, 6, -1.5, 8.5);
    ctx.stroke();
  } else if (isaret === 'ofke') {
    // Kızgın: büyük kalın kırmızı pastel öfke damarı + buhar çizgileri.
    const atim = (0.9 + Math.abs(Math.sin(u * Math.PI * 4)) * 0.24) * (0.75 + 0.25 * giris);
    ctx.globalAlpha = zarf * 0.98;
    ctx.translate(basX, basY - 8);
    ctx.scale(yon * atim, atim);
    const parcalar = [
      [[-13, -4], [-4, -4], [-4, -13]],
      [[13, -4], [4, -4], [4, -13]],
      [[-13, 4], [-4, 4], [-4, 13]],
      [[13, 4], [4, 4], [4, 13]],
    ];
    for (const [lw, renk] of [[7.2, '#ffffff'], [4.2, '#d4332c']]) {
      ctx.strokeStyle = renk;
      ctx.lineWidth = lw;
      for (const [p0, p1, p2] of parcalar) {
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
        ctx.stroke();
      }
    }
  } else if (isaret === 'nota') {
    // Neşeli: zıplayan büyük sarı-altın pastel müzik notası.
    const hop = Math.abs(Math.sin(u * Math.PI * 3)) * 16;
    ctx.globalAlpha = zarf * 0.98;
    ctx.translate(basX + yon * 2, basY - 8 - hop);
    ctx.rotate(Math.sin(u * Math.PI * 4 + faz) * 0.22);
    // Beyaz dış çerçeve
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(-5, 10, 9.2, 6.8, -0.35, 0, Math.PI * 2);
    ctx.moveTo(3, 8.5);
    ctx.lineTo(3, -17);
    ctx.quadraticCurveTo(17, -14, 15, -3);
    ctx.stroke();
    // Pastel dolgu ve kalın mürekkep
    ctx.fillStyle = '#f2b224';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(-5, 10, 9.2, 6.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, 8.5);
    ctx.lineTo(3, -17);
    ctx.quadraticCurveTo(17, -14, 15, -3);
    ctx.stroke();
  } else if (isaret === 'soru') {
    // Kıskanç: kalın yeşil pastel soru işareti (?), hafif sallanır.
    const sal = Math.sin(u * Math.PI * 3) * 0.18;
    const olc = 0.82 + 0.24 * Math.sin(u * Math.PI);
    ctx.globalAlpha = zarf * 0.98;
    ctx.translate(basX + yon * 2, basY - 12);
    ctx.rotate(sal);
    ctx.scale(olc, olc);
    for (const [lw, renk] of [[7.6, '#ffffff'], [4.6, '#23783a']]) {
      ctx.strokeStyle = renk;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-7, -9);
      ctx.bezierCurveTo(-7, -19, 9, -19, 9, -9);
      ctx.bezierCurveTo(9, -2, 0, -1, 0, 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 13.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23783a';
    ctx.beginPath();
    ctx.arc(0, 13.5, 2.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (isaret === 'ucnokta') {
    // Gizemli: baş üstünde kalın pastel üç nokta (• • •), sırayla belirip zıplar.
    ctx.translate(poz.x, basY - 10);
    for (let i = -1; i <= 1; i++) {
      const sira = (i + 1) * 0.14;
      const g = Math.max(0, Math.min(1, (u - sira) / 0.18));
      const a = g * cikis;
      if (a <= 0.01) continue;
      const z = Math.sin(Math.max(0, u - sira) * Math.PI * 3) * 4;
      ctx.globalAlpha = a * 0.96;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(i * 15.5, -Math.abs(z), 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#262321';
      ctx.beginPath();
      ctx.arc(i * 15.5, -Math.abs(z), 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function karakterCiz(ctx, sprite, isk, poz, huy = 'boyasiz') {
  if (!sprite || !poz) return;

  const gizU = poz.gizemliFaz ?? 0;
  // Gizemli kaybolma anı: u ∈ [0.50, 0.94] arası kâğıda karışıp silikleşir.
  let gizAlfa = 1;
  if (gizU > 0.48 && gizU < 0.96) {
    const k = Math.sin(((gizU - 0.48) / 0.48) * Math.PI);
    gizAlfa = 1 - 0.80 * k;
  }

  if (Math.abs(poz.x) <= SAYFA + 10 && poz.y < 25) {
    const yukseklik = Math.max(0, -poz.y);
    const golgeEn = Math.max(14, 34 - yukseklik * 0.14);
    const golgeAlfa = Math.max(0.05, 0.16 - yukseklik * 0.0012) * gizAlfa;
    ctx.save();
    ctx.fillStyle = `rgba(30, 27, 24, ${golgeAlfa.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(poz.x, 1.5, golgeEn, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tx = poz.titreme?.x || 0;
  const ty = poz.titreme?.y || 0;
  ctx.save();
  if (tx || ty) ctx.translate(tx, ty);

  ctx.save();
  if (gizAlfa < 0.999) ctx.globalAlpha = gizAlfa;

  bacaklariCiz(ctx, poz);
  const burulu = poz.burgu > .5;
  if (!burulu) kolCiz(ctx, poz.kol?.[0], isk.elBoy, poz.kolOran, true, poz.yon);

  ctx.save();
  ctx.translate(poz.x, poz.y);
  ctx.rotate(poz.aci || 0);
  // Sol'un koreografi.js güncellemesi kalçaları yon ile aynalar; gövde de yon ile aynalanır!
  ctx.scale((poz.sx ?? 1) * (poz.yon ?? 1), poz.sy ?? 1);
  karakterSpriteBas(ctx, sprite, poz.topla ?? 1);
  // Gizemli gövdesinin arkasından kenardan bir göz atar (u ∈ [0.10, 0.56])
  if (gizU > 0.10 && gizU < 0.56) {
    const bak = Math.sin(((gizU - 0.10) / 0.46) * Math.PI);
    ctx.save();
    ctx.translate((isk?.en ?? 50) * 0.42 * bak, -4 * bak);
    yuzCiz(ctx, isk, poz, huy);
    ctx.restore();
  } else {
    yuzCiz(ctx, isk, poz, huy);
  }
  ctx.restore();
  if (burulu) kolCiz(ctx, poz.kol?.[0], isk.elBoy, poz.kolOran, false, poz.yon);
  kolCiz(ctx, poz.kol?.[1], isk.elBoy, poz.kolOran, false, poz.yon);
  ctx.restore();

  huyIsaretiCiz(ctx, isk, poz);
  ctx.restore();
}

// ==================== TEK SEFERLİK PASTEL SAHNE DOKUSU ====================
let _dunyaSprite = null;

/** Grafik belleği kaybolunca sahne dokusu yeniden pişirilsin. */
export function sahneBellegiUnut() {
  _dunyaSprite = null;
  seyirciBellegiUnut();
}

export function dunyaPastelHazirla() {
  if (_dunyaSprite) return _dunyaSprite;

  // Dünya kaplama alanı: x ∈ [-460, 460], y ∈ [-760, 380]
  const x0 = -460;
  const y0 = -760;
  const en = 920;
  const boy = 1140;
  const px = 2;

  // İki kat: arkası (gök, tepe) ve önü (masa, defter). Seyirci ikisinin arasında durur.
  const katKur = (ust, alt) => {
    const tuval = document.createElement('canvas');
    tuval.width = en * px;
    tuval.height = (alt - ust) * px;
    const c = tuval.getContext('2d');
    c.scale(px, px);
    c.translate(-x0, -ust);
    return { tuval, c, x0, y0: ust, en, boy: alt - ust };
  };
  const arka = katKur(y0, MASA);
  const on = katKur(-20, y0 + boy);
  let ctx = arka.c;

  // 1) Beyaz kâğıt zemin (çocuk resim defteri)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0, y0, en, boy);

  // Çok hafif defter çizgileri (arka planda kâğıt hissini tutar)
  ctx.strokeStyle = 'rgba(78, 134, 206, 0.10)';
  ctx.lineWidth = 1.2;
  for (let y = y0 + 24; y < MASA - 22; y += 26) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + en, y);
    ctx.stroke();
  }

  // 2) Pastel mavi gökyüzü karalaması (üst yarı, hafif soluk ki karakterler öne çıksın)
  pastelSekilBoya(
    ctx,
    (c) => {
      c.moveTo(x0, y0);
      c.lineTo(x0 + en, y0);
      c.lineTo(x0 + en, -70);
      c.quadraticCurveTo(180, -96, 0, -76);
      c.quadraticCurveTo(-190, -56, x0, -86);
      c.closePath();
    },
    'gok',
    {
      tohum: 301,
      alfa: 0.34,
      aci: -0.18,
      adim: 11,
      sinir: { x: x0, y: y0, w: en, h: 700 },
    },
  );

  // 3) Pastel sarı güneş (sağ üstte, çocuk çizimi ışınlarıyla)
  const gx = 128;
  const gy = -182;
  pastelSekilBoya(
    ctx,
    (c) => c.arc(gx, gy, 29, 0, Math.PI * 2),
    'gunes',
    {
      tohum: 302,
      alfa: 0.72,
      aci: -0.6,
      adim: 5,
      sinir: { x: gx - 34, y: gy - 34, w: 68, h: 68 },
      kenarCiz: true,
      kenarRenk: '#d9961b',
      kenarKalinlik: 2.5,
    },
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    mumsuCizgiCiz(
      ctx,
      [
        [gx + Math.cos(a) * 35, gy + Math.sin(a) * 35],
        [gx + Math.cos(a) * 51, gy + Math.sin(a) * 51],
      ],
      { kalinlik: 3.4, renk: '#e5a424', tohum: 320 + i, alfa: 0.65 },
    );
  }

  // 4) Pastel karalanmış kabarık beyaz bulutlar (mavi pastel dış hat)
  const bulutCiz = (bx, by, s, tohum) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(s, s);
    pastelSekilBoya(
      ctx,
      (c) => {
        c.moveTo(-40, 11);
        c.quadraticCurveTo(-48, -6, -26, -12);
        c.quadraticCurveTo(-18, -32, 4, -22);
        c.quadraticCurveTo(24, -29, 34, -8);
        c.quadraticCurveTo(48, -1, 38, 11);
        c.closePath();
      },
      'bulut',
      {
        tohum,
        alfa: 0.94,
        adim: 8,
        sinir: { x: -55, y: -40, w: 110, h: 60 },
        kenarCiz: true,
        kenarRenk: '#6ca4d6',
        kenarKalinlik: 2.8,
      },
    );
    ctx.restore();
  };
  bulutCiz(-114, -172, 1.08, 340);
  bulutCiz(14, -218, 0.82, 341);
  bulutCiz(255, -135, 0.92, 342);
  bulutCiz(-270, -138, 0.95, 343);

  // 5) Pastel yeşil tepeler (iki katman, elle karalanmış)
  pastelSekilBoya(
    ctx,
    (c) => {
      c.moveTo(x0, MASA - 20);
      c.quadraticCurveTo(-220, -102, -45, -32);
      c.quadraticCurveTo(135, -114, 340, -28);
      c.lineTo(x0 + en, -64);
      c.lineTo(x0 + en, MASA - 20);
      c.closePath();
    },
    'tepe',
    {
      tohum: 350,
      alfa: 0.44,
      aci: -0.45,
      adim: 9,
      sinir: { x: x0, y: -120, w: en, h: 190 },
      kenarCiz: true,
      kenarRenk: '#66a458',
      kenarKalinlik: 2.6,
    },
  );

  pastelSekilBoya(
    ctx,
    (c) => {
      c.moveTo(x0, MASA - 20);
      c.quadraticCurveTo(-140, -70, 20, MASA - 20);
      c.quadraticCurveTo(180, -76, x0 + en, MASA - 20);
      c.closePath();
    },
    'cimen',
    {
      tohum: 351,
      alfa: 0.36,
      aci: -0.35,
      adim: 8,
      sinir: { x: x0, y: -90, w: en, h: 150 },
    },
  );

  // Uzakta minik çocuk çizimi ev ve ağaç (pastel kalemle)
  const evX = -205;
  const evY = -44;
  pastelSekilBoya(
    ctx,
    (c) => c.rect(evX - 18, evY - 12, 36, 26),
    'acikSari',
    { tohum: 360, alfa: 0.72, adim: 5, sinir: { x: evX - 22, y: evY - 16, w: 44, h: 34 }, kenarCiz: true, kenarRenk: '#6f5a46', kenarKalinlik: 2 },
  );
  pastelSekilBoya(
    ctx,
    (c) => {
      c.moveTo(evX - 23, evY - 11);
      c.lineTo(evX, evY - 30);
      c.lineTo(evX + 23, evY - 11);
      c.closePath();
    },
    'kirmizi',
    { tohum: 361, alfa: 0.52, adim: 4.5, sinir: { x: evX - 26, y: evY - 34, w: 52, h: 28 }, kenarCiz: true, kenarRenk: '#8c332d', kenarKalinlik: 2 },
  );

  // Minik martılar
  for (const [kx, ky, ks] of [[-48, -148, 1], [66, -138, 0.85], [-160, -210, 0.75]]) {
    mumsuCizgiCiz(
      ctx,
      [[kx - 10 * ks, ky], [kx - 4 * ks, ky - 5 * ks], [kx, ky], [kx + 4 * ks, ky - 5 * ks], [kx + 10 * ks, ky]],
      { kalinlik: 2.2, renk: '#4f5d6e', tohum: 370 + kx, alfa: 0.45 },
    );
  }

  ctx = on.c;
  // 6) Ahşap okul sırası (pastel kahve tarama)
  const masaUst = MASA - 22;
  pastelSekilBoya(
    ctx,
    (c) => c.rect(x0, masaUst, en, 72),
    'masa',
    {
      tohum: 401,
      alfa: 0.92,
      aci: -0.06,
      adim: 7,
      sinir: { x: x0, y: masaUst, w: en, h: 72 },
      kenarCiz: true,
      kenarRenk: '#6b4725',
      kenarKalinlik: 2.8,
    },
  );
  // Ön masa kenarı
  pastelSekilBoya(
    ctx,
    (c) => c.rect(x0, MASA + 46, en, y0 + boy - (MASA + 46)),
    'masaKoyu',
    {
      tohum: 402,
      alfa: 0.95,
      aci: -0.04,
      adim: 9,
      sinir: { x: x0, y: MASA + 46, w: en, h: 280 },
      kenarCiz: true,
      kenarRenk: '#5e3c1e',
      kenarKalinlik: 2.6,
    },
  );

  // Masa üstü eşyaları: çay lekesi, silgi, sarı kalem (pastel dokulu)
  ctx.save();
  ctx.translate(SAYFA + 46, MASA + 16);
  ctx.scale(1, 0.55);
  ctx.strokeStyle = 'rgba(130, 68, 34, 0.30)';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0.2, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();

  // Okul silgisi (sol)
  ctx.save();
  ctx.translate(-SAYFA - 48, MASA + 12);
  ctx.rotate(-0.16);
  pastelSekilBoya(ctx, (c) => c.rect(-21, -7, 26, 14), 'kirmizi', { tohum: 410, alfa: 0.88, adim: 4, sinir: { x: -24, y: -10, w: 32, h: 20 }, kenarCiz: true });
  pastelSekilBoya(ctx, (c) => c.rect(5, -7, 15, 14), 'mavi', { tohum: 411, alfa: 0.88, adim: 4, sinir: { x: 3, y: -10, w: 20, h: 20 }, kenarCiz: true });
  ctx.restore();

  // Kurşun kalem (sağ)
  ctx.save();
  ctx.translate(SAYFA + 60, MASA - 2);
  ctx.rotate(0.14);
  pastelSekilBoya(ctx, (c) => c.rect(-24, -4.5, 58, 9), 'sari', { tohum: 412, alfa: 0.92, adim: 3.5, sinir: { x: -26, y: -7, w: 62, h: 14 }, kenarCiz: true });
  pastelSekilBoya(ctx, (c) => c.rect(34, -4.5, 9, 9), 'pembe', { tohum: 413, alfa: 0.9, adim: 3.5, sinir: { x: 32, y: -7, w: 14, h: 14 }, kenarCiz: true });
  ctx.fillStyle = '#e8cfa6';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-24, -4.5); ctx.lineTo(-38, 0); ctx.lineTo(-24, 4.5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1e1b18';
  ctx.beginPath();
  ctx.moveTo(-32, -1.8); ctx.lineTo(-38, 0); ctx.lineTo(-32, 1.8); ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 7) Defter (yandan görünüm — pastel dokulu kapak, elle çizilmiş yaprak yanları, spiral)
  const sol = -SAYFA;
  const sag = SAYFA;
  const defEn = SAYFA * 2;

  ctx.fillStyle = 'rgba(54, 34, 16, 0.22)';
  ctx.beginPath();
  ctx.roundRect(sol - 6, MASA - 6, defEn + 16, 16, 5);
  ctx.fill();

  // Mavi pastel karton alt kapak
  pastelSekilBoya(
    ctx,
    (c) => c.roundRect(sol - 4, MASA - 12, defEn + 8, 13, 3),
    'kapak',
    {
      tohum: 420,
      alfa: 0.96,
      aci: -0.1,
      adim: 4.5,
      sinir: { x: sol - 8, y: MASA - 15, w: defEn + 16, h: 20 },
      kenarCiz: true,
      kenarKalinlik: 2.5,
    },
  );

  // Yaprak bloğu (beyaz kâğıt + taneli el çizimi yaprak kenarları)
  const yaprakUst = 2;
  const yaprakBoy = MASA - 12 - yaprakUst;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sol, yaprakUst, defEn, yaprakBoy);
  pastelSekilBoya(
    ctx,
    (c) => c.rect(sol, yaprakUst, defEn, yaprakBoy),
    'acik',
    { tohum: 421, alfa: 0.26, aci: 0.02, adim: 6, sinir: { x: sol, y: yaprakUst, w: defEn, h: yaprakBoy } },
  );
  const rnd = tohumluUretec(422);
  for (let y = yaprakUst + 5; y < yaprakUst + yaprakBoy - 2; y += 5.4) {
    mumsuCizgiCiz(
      ctx,
      [
        [sol + 2, y + (rnd() - 0.5) * 0.9],
        [0, y + (rnd() - 0.5) * 1.1],
        [sag - 2, y + (rnd() - 0.5) * 0.9],
      ],
      { kalinlik: 1.2, renk: '#7d776e', tohum: 430 + y, alfa: 0.36 },
    );
  }
  mumsuCizgiCiz(
    ctx,
    elCokgenNoktalari(
      [[sol, yaprakUst], [sag, yaprakUst], [sag, yaprakUst + yaprakBoy], [sol, yaprakUst + yaprakBoy], [sol, yaprakUst]],
      18,
      0.8,
      440,
    ),
    { kalinlik: 2.5, renk: '#1e1b18', tohum: 440, alfa: 0.92 },
  );

  // Üst defter yüzeyi (y=0)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sol + 8, -11);
  ctx.lineTo(sag - 8, -11);
  ctx.lineTo(sag, 3);
  ctx.lineTo(sol, 3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(78, 134, 206, 0.36)';
  ctx.lineWidth = 1.3;
  for (let x = sol + 24; x < sag - 16; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x + 2, -10);
    ctx.lineTo(x, 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(222, 92, 100, 0.48)';
  ctx.beginPath();
  ctx.moveTo(sol + 38, -10);
  ctx.lineTo(sol + 34, 2);
  ctx.stroke();

  mumsuCizgiCiz(
    ctx,
    elCokgenNoktalari(
      [[sol + 8, -11], [sag - 8, -11], [sag, 3], [sol, 3], [sol + 8, -11]],
      16,
      0.6,
      441,
    ),
    { kalinlik: 2.4, renk: '#1e1b18', tohum: 441, alfa: 0.94 },
  );

  // Ortadaki tel spiral halkaları
  ctx.strokeStyle = '#24211e';
  ctx.lineWidth = 2.4;
  for (let x = -18; x <= 18; x += 9) {
    ctx.beginPath();
    ctx.arc(x, 1, 5.4, -Math.PI * 0.85, Math.PI * 0.72);
    ctx.stroke();
  }

  seyirciHazirla();
  _dunyaSprite = { arka, on };
  return _dunyaSprite;
}

/**
 * İçi dolu, mavi çizgili, kıvrılan büyük defter yaprağı çevrilmesi (yaprak = { u: 0..1, yon }).
 */
function cevrilenYaprakCiz(ctx, yaprak) {
  if (!yaprak || yaprak.u <= 0.005) return;
  const u = Math.max(0, Math.min(1, yaprak.u));
  const yon = yaprak.yon >= 0 ? 1 : -1;
  const basX = yon > 0 ? -SAYFA : SAYFA;
  const bitX = yon > 0 ? SAYFA : -SAYFA;
  const sinU = Math.sin(u * Math.PI);

  // Yaprak tabanı defter üstünde basX -> ucX'e süpürür, gövdesi yukarı kavisli büyük bir beyaz sayfa olur
  const ucX = basX + (bitX - basX) * u;
  const sayfaBoy = 138 * (0.35 + 0.65 * Math.sin(Math.min(1, u * 1.15) * Math.PI));
  const tepeY = -sayfaBoy;
  const kivrimX = ucX - yon * (36 * sinU);
  const arkaX = basX + (ucX - basX) * 0.35;

  ctx.save();

  // Alt sayfa gölgesi (defter üstünde)
  ctx.fillStyle = `rgba(30, 27, 24, ${(0.18 * sinU).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(basX, 2);
  ctx.lineTo(ucX, 2);
  ctx.lineTo(ucX - yon * 22, -10);
  ctx.lineTo(basX, -10);
  ctx.closePath();
  ctx.fill();

  // Büyük kıvrılan beyaz defter sayfası
  const sayfa = new Path2D();
  sayfa.moveTo(basX, 1);
  sayfa.quadraticCurveTo(arkaX, -18 * sinU, ucX, 0);
  sayfa.quadraticCurveTo(ucX + yon * 14 * sinU, tepeY * 0.55, kivrimX, tepeY);
  sayfa.quadraticCurveTo((basX + kivrimX) * 0.5, tepeY - 22 * sinU, basX + yon * 10, tepeY * 0.72);
  sayfa.quadraticCurveTo(basX, tepeY * 0.35, basX, 1);
  sayfa.closePath();

  // Kâğıdın içi tamamen dolu beyaz + hafif kâğıt kıvrım gölgesi
  ctx.fillStyle = '#ffffff';
  ctx.fill(sayfa);

  ctx.save();
  ctx.clip(sayfa);
  // Kıvrım iç tarafında hafif kâğıt gölgesi
  const g = ctx.createLinearGradient(basX, 0, ucX, tepeY);
  g.addColorStop(0, 'rgba(218, 226, 236, 0.35)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  g.addColorStop(1, 'rgba(220, 226, 234, 0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(-SAYFA - 60, tepeY - 40, SAYFA * 2 + 120, Math.abs(tepeY) + 60);

  // Kıvrılan mavi defter çizgileri
  ctx.strokeStyle = 'rgba(78, 134, 206, 0.44)';
  ctx.lineWidth = 1.6;
  for (let k = 0.14; k <= 0.9; k += 0.13) {
    const yL = tepeY * k;
    ctx.beginPath();
    ctx.moveTo(basX - 10, yL + 8 * sinU);
    ctx.quadraticCurveTo((basX + ucX) * 0.5, yL - 12 * sinU, ucX + yon * 30, yL + 4);
    ctx.stroke();
  }

  // Kırmızı defter kenar çizgisi
  ctx.strokeStyle = 'rgba(222, 92, 100, 0.46)';
  ctx.lineWidth = 1.8;
  const kenarX = basX + (ucX - basX) * 0.22;
  ctx.beginPath();
  ctx.moveTo(kenarX, 4);
  ctx.quadraticCurveTo(kenarX - yon * 14 * sinU, tepeY * 0.5, kenarX - yon * 8 * sinU, tepeY - 12);
  ctx.stroke();
  ctx.restore();

  // Dış kalın mürekkep kenarı
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.stroke(sayfa);

  ctx.restore();
}

const HUY_LAF_RENK = {
  kizgin: '#b52b26',
  neseli: '#a66a06',
  dertli: '#245894',
  kiskanc: '#1f6b34',
  asik: '#b53268',
  gizemli: '#262321',
  boyasiz: '#1e1b18',
};

const SES_SOZLERI = {
  carpma: ['PAT!', 'GÜM!', 'KÜT!'],
  celme: ['HOP!', 'ŞAP!', 'FIRT!'],
  blok: ['TAK!', 'DUR!', 'TINK!'],
  dusus: ['GÜM!', 'EYVAH!', 'PAT!'],
  sayfa: ['VUP!', 'FIRT!'],
};

/**
 * Hamle seçimi ekranı için: oyuncunun KENDİ karakterini Atıl / Çelme / Dur yaparken minik tuvale çizer!
 */
export function hamlePozuCiz(tuval, karakter, hamle) {
  if (!tuval || !karakter) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = tuval.getBoundingClientRect();
  const w = Math.max(80, Math.round(rect.width || 110));
  const h = Math.max(64, Math.round(rect.height || 86));
  tuval.width = Math.round(w * dpr);
  tuval.height = Math.round(h * dpr);
  const ctx = tuval.getContext('2d');

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const isk = karakter.isk;
  const olcek = Math.min(w / 174, h / 140);
  ctx.translate(w * .41, h * .88);
  ctx.scale(olcek, olcek);
  karakterCiz(ctx, karakter.sprite, isk, hamleVitrini(isk, hamle), karakter.huy);
  ctx.restore();
}

/**
 * Canlı dövüş ve tanışma sahnesi.
 */
export function sahneKur(tuval) {
  const ctx = tuval.getContext('2d');
  let cssW = 390;
  let cssH = 844;
  let dpr = 1;

  let parcaciklar = [];
  let sozler = [];
  let sarsinti = 0;
  let efektTohum = 1;
  const heyecan = { a: 0, b: 0 };

  function boyutla() {
    const rect = tuval.getBoundingClientRect();
    cssW = Math.max(1, Math.round(rect.width || window.innerWidth));
    cssH = Math.max(1, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    tuval.width = Math.round(cssW * dpr);
    tuval.height = Math.round(cssH * dpr);
  }

  function efektTemizle() {
    parcaciklar = [];
    sozler = [];
    sarsinti = 0;
    heyecan.a = heyecan.b = 0;
  }

  function olayEkle(olay) {
    if (!olay) return;
    const tur = olay.tur;
    if (!['carpma', 'celme', 'blok', 'darbe', 'bakisma', 'dusus', 'sayfa'].includes(tur)) return;

    const r = tohumluUretec(++efektTohum * 997 + Math.round((olay.t || 0) * 100));
    const ox = olay.x ?? 0;
    const oy = olay.y ?? -35;
    const guc = Math.max(0.5, Math.min(1.8, olay.guc ?? 1));

    // Vuran tarafın seyircisi coşar, öbür taraf irkilir; düşüşte kazananınki uzun sürer.
    const taraf = olay.vuran === 0 || olay.vuran === 1 ? 'ab'[olay.vuran] : tur === 'dusus' ? (olay.kim === 'a' ? 'b' : 'a') : null;
    const cosku = tur === 'dusus' ? 1.9 : tur === 'darbe' || tur === 'bakisma' ? 0.4 : 1;
    for (const k of ['a', 'b']) heyecan[k] = Math.max(heyecan[k], !taraf || k === taraf ? cosku : cosku * 0.2);

    const havuz = SES_SOZLERI[tur];
    if (havuz) {
      sozler = sozler.filter((s) => s.yas < 0.2);
      const yazi = havuz[Math.floor(r() * havuz.length)];
      const renkler = tur === 'blok' ? '#3882d4' : tur === 'celme' ? '#41a659' : '#e24640';
      sozler.push({
        yazi,
        x: ox + (r() - 0.5) * 14,
        y: oy - 48,
        aci: (r() - 0.5) * 0.28,
        renk: renkler,
        yas: 0,
        omur: 0.72,
      });
    }

    const kucuk = tur === 'darbe' || tur === 'bakisma';
    if (olay.izBas && Math.hypot(ox - olay.izBas.x, oy - olay.izBas.y) > 3) {
      const belirleyici = !!olay.sonDarbe && !kucuk;
      const izRenk = tur === 'celme' ? '#41a659'
        : olay.vuran === 0 ? '#d96a64'
        : olay.vuran === 1 ? '#5b93c4'
        : '#b8684e';
      parcaciklar.push({
        tip: 'iz', x: ox, y: oy, bas: olay.izBas, renk: izRenk,
        vx: 0, vy: 0, yas: 0, omur: belirleyici ? .30 : .18,
        boy: belirleyici ? 4.2 : kucuk ? 1.8 : 2.8, belirleyici,
      });
    }
    const renkAdlari = Object.keys(RENKLER);
    const adet = kucuk ? 2 : tur === 'dusus' ? 14 : tur === 'carpma' ? 10 : 7;
    for (let i = 0; i < adet; i++) {
      const a = (i / adet) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const hiz = (35 + r() * 85) * guc;
      parcaciklar.push({
        tip: kucuk || i % 3 === 0 ? 'yildiz' : 'toz',
        x: ox + (r() - 0.5) * 12,
        y: kucuk || i % 3 === 0 ? oy : (tur === 'dusus' ? MASA : 0) - r() * 4,
        vx: Math.cos(a) * hiz,
        vy: Math.sin(a) * hiz - 28,
        boy: kucuk ? 3 + r() * 1.5 : (i % 3 === 0 ? 5.5 : 4.5) + r() * 4.5,
        renk: i % 3 === 0 ? '#f4c030' : RENKLER[renkAdlari[Math.floor(r() * renkAdlari.length)]].hex,
        yas: 0,
        omur: 0.45 + r() * 0.35,
      });
    }

    if (!kucuk && !AZ_HAREKET()) {
      const siddet = tur === 'dusus' ? 7 : tur === 'carpma' ? 5.5 : tur === 'blok' ? 3.5 : 2.5;
      sarsinti = Math.max(sarsinti, siddet * guc);
    }
  }

  function efektGuncelle(dt) {
    for (const k of ['a', 'b']) heyecan[k] = Math.max(0, heyecan[k] - dt * 0.9);
    if (sarsinti > 0) sarsinti = Math.max(0, sarsinti - dt * 26);

    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      p.yas += dt;
      if (p.yas >= p.omur) {
        parcaciklar.splice(i, 1);
        continue;
      }
      if (p.tip === 'iz') continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;
      p.vx *= 0.96;
    }

    for (let i = sozler.length - 1; i >= 0; i--) {
      const s = sozler[i];
      s.yas += dt;
      s.y -= 18 * dt;
      if (s.yas >= s.omur) sozler.splice(i, 1);
    }
  }

  function efektleriCiz() {
    for (const p of parcaciklar) {
      const k = 1 - p.yas / p.omur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      ctx.translate(p.x, p.y);
      if (p.tip === 'iz') {
        // Kısa, pastel, elle çizilmiş yumruk/tekme hız izi (parlama ve gradyan yok)
        const dx = p.bas.x - p.x, dy = p.bas.y - p.y;
        const seritler = p.belirleyici ? [-7.5, -2.5, 2.5, 7.5] : [-3.5, 0, 3.5];
        const kavis = p.belirleyici ? -7 : -3;
        ctx.lineCap = 'round';
        for (let s = 0; s < seritler.length; s++) {
          const d = seritler[s];
          const kal = p.boy * (s === 1 || s === 2 ? 1 : 0.68);
          ctx.strokeStyle = p.renk;
          ctx.lineWidth = kal;
          ctx.beginPath();
          ctx.moveTo(dx * (0.96 - Math.abs(d) * 0.018), dy * 0.96 + d);
          ctx.quadraticCurveTo(dx * 0.44, dy * 0.46 + d * 1.35 + kavis, -dx * 0.06, d * 0.6);
          ctx.stroke();
          // Pastel boya dişi hissi için ince kâğıt kesintisi
          if (p.belirleyici) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.lineWidth = Math.max(0.9, kal * 0.30);
            ctx.setLineDash([4, 7]);
            ctx.beginPath();
            ctx.moveTo(dx * 0.86, dy * 0.86 + d);
            ctx.quadraticCurveTo(dx * 0.44, dy * 0.46 + d * 1.35 + kavis, 0, d * 0.6);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      } else if (p.tip === 'yildiz') {
        ctx.fillStyle = p.renk;
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const r1 = p.boy * (0.6 + k * 0.5);
        const r2 = r1 * 0.42;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? r1 : r2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.renk;
        ctx.beginPath();
        ctx.arc(0, 0, p.boy * (0.5 + (1 - k) * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const s of sozler) {
      const u = s.yas / s.omur;
      const olcek = u < 0.18 ? 0.65 + (u / 0.18) * 0.5 : 1.15 - (u - 0.18) * 0.25;
      const alfa = u > 0.72 ? (1 - u) / 0.28 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alfa);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.aci);
      ctx.scale(olcek, olcek);
      ctx.font = '800 24px "Shantell Sans", cursive, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(s.yazi, 0, 0);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1e1b18';
      ctx.strokeText(s.yazi, 0, 0);
      ctx.fillStyle = s.renk;
      ctx.fillText(s.yazi, 0, 0);
      ctx.restore();
    }
  }

  function laflariCiz(kisiler, kam, olcek, ekranMerkezX, ekranMerkezY, titX, titY) {
    const ekranNokta = (wx, wy) => ({
      x: ekranMerkezX + titX + (wx - (kam.x ?? 0)) * olcek,
      y: ekranMerkezY + titY + (wy - (kam.y ?? -10)) * olcek,
    });

    for (const k of kisiler) {
      const laf = k?.poz?.laf;
      if (!laf || !laf.metin) continue;
      const u = Math.max(0, Math.min(1, laf.u ?? 0.5));
      const giris = Math.min(1, u / 0.14);
      const cikis = u > 0.82 ? Math.max(0, (1 - u) / 0.18) : 1;
      const alfa = giris * cikis;
      if (alfa <= 0.01) continue;

      const poz = k.poz;
      const boy = k.isk?.boy ?? 60;
      const yon = poz.yon ?? 1;
      const bas = ekranNokta(poz.x, poz.y - boy * 0.54);

      const fontBoy = Math.round(Math.max(13, Math.min(22, cssW * 0.052)));
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = alfa;
      ctx.font = `700 ${fontBoy}px "Shantell Sans", cursive, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const metinW = ctx.measureText(laf.metin).width;
      const kenarPay = 16;
      const ustSinir = cssH > 420 ? 118 : 26;

      // Yazıyı konuşanın baş üstüne yerleştir; işaret ve yüzle çakışmasın, ekran dışına taşmasın.
      let lx = bas.x - yon * Math.min(22, cssW * 0.05);
      lx = Math.max(metinW / 2 + kenarPay, Math.min(cssW - metinW / 2 - kenarPay, lx));
      let ly = bas.y - fontBoy * 2.7 - 20;

      // Aktif darbe yazısı (KÜT! vb.) varsa üst üste binmesin.
      for (const s of sozler) {
        if (s.yas >= s.omur * 0.92) continue;
        const sp = ekranNokta(s.x, s.y);
        if (Math.abs(lx - sp.x) < metinW * 0.65 + 48 && Math.abs(ly - sp.y) < fontBoy * 1.9) {
          ly = Math.min(ly, sp.y - fontBoy * 2.0);
        }
      }
      // Yüzü kapatmasın ve üst HUD/ekran dışına taşmasın.
      const altSinir = Math.max(ustSinir, bas.y - fontBoy * 1.35 - 8);
      ly = Math.max(ustSinir, Math.min(altSinir, ly));

      // Kuyruklu, elle çizilmiş mürekkep çizgisi (baloncuk kutusu / yuvarlak kart yok).
      const cizgiY = ly + fontBoy * 0.62;
      const yari = Math.min(metinW * 0.44, cssW * 0.34);
      const kuyrukBasX = Math.max(lx - yari * 0.55, Math.min(lx + yari * 0.55, bas.x));
      const hedefX = Math.max(12, Math.min(cssW - 12, bas.x + yon * 4));
      const hedefY = Math.max(cizgiY + 6, Math.min(cssH - 16, bas.y - 6));
      const ortaX = (kuyrukBasX + hedefX) * 0.5 - yon * 7;
      const ortaY = (cizgiY + hedefY) * 0.52;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const [lw, renk] of [[5.2, '#ffffff'], [2.4, '#1e1b18']]) {
        ctx.strokeStyle = renk;
        ctx.lineWidth = lw;
        ctx.beginPath();
        // Yazının altında hafif eğri el çizimi çizgi
        ctx.moveTo(lx - yari, cizgiY + 1);
        ctx.quadraticCurveTo(lx, cizgiY - 2, lx + yari, cizgiY + 0.5);
        // Konuşana inen kıvrık kuyruk çizgisi
        ctx.moveTo(kuyrukBasX, cizgiY);
        ctx.quadraticCurveTo(ortaX, ortaY, hedefX, hedefY);
        ctx.stroke();
      }

      // Elle yazılmış laf (beyaz kontur + koyu pastel mürekkep, kutusuz)
      const pop = giris < 1 ? 0.84 + 0.16 * giris : 1;
      ctx.translate(lx, ly);
      ctx.rotate(yon * -0.035);
      ctx.scale(pop, pop);
      ctx.lineWidth = 5.4;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(laf.metin, 0, 0);
      ctx.fillStyle = HUY_LAF_RENK[laf.huy] ?? '#1e1b18';
      ctx.fillText(laf.metin, 0, 0);
      ctx.restore();
    }
  }

  function ciz(durum, dt = 0) {
    if (dt > 0) efektGuncelle(dt);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const kam = durum?.kamera ?? { x: 0, y: -20, en: 380 };
    const dikeyMi = cssH > cssW * 1.15;
    const hedefEn = Math.max(260, kam.en ?? 380);
    const olcekX = cssW / hedefEn;
    const olcekY = cssH / (dikeyMi ? 420 : 275);
    const olcek = Math.min(olcekX, olcekY);

    const ekranMerkezX = cssW * 0.5;
    const ekranMerkezY = dikeyMi ? cssH * 0.64 : cssH * 0.58;

    const titX = sarsinti > 0.2 ? Math.sin(performance.now() * 0.09) * sarsinti : 0;
    const titY = sarsinti > 0.2 ? Math.cos(performance.now() * 0.11) * sarsinti * 0.7 : 0;
    const defterZiplama = ((durum?.a?.poz?.defterZiplama || 0) + (durum?.b?.poz?.defterZiplama || 0)) * (AZ_HAREKET() ? 0 : 1);

    ctx.translate(ekranMerkezX + titX, ekranMerkezY + titY + defterZiplama * olcek);
    ctx.scale(olcek, olcek);
    ctx.translate(-(kam.x ?? 0), -(kam.y ?? -10));

    // Tek seferde pişirilmiş pastel dünya (gök, güneş, bulutlar, tepeler, masa, defter)
    const dunya = dunyaPastelHazirla();
    const katCiz = (k) => ctx.drawImage(k.tuval, k.x0, k.y0, k.en, k.boy);
    const yariEn = cssW / olcek / 2;
    const izleyici = {
      zaman: performance.now() / 1000,
      heyecan: { a: Math.min(1, heyecan.a), b: Math.min(1, heyecan.b) },
      bakX: ((durum?.a?.poz?.x ?? 0) + (durum?.b?.poz?.x ?? 0)) / 2,
      sakin: AZ_HAREKET(),
      solSinir: (kam.x ?? 0) - yariEn,
      sagSinir: (kam.x ?? 0) + yariEn,
    };
    katCiz(dunya.arka);
    seyirciCiz(ctx, false, izleyici);
    katCiz(dunya.on);

    // Çevrilen büyük beyaz çizgili yaprak (karakterlerin arkasında veya süpürürken)
    cevrilenYaprakCiz(ctx, durum?.yaprak ?? null);

    // Düşen arkada, ayaktaki önde
    const kisiler = [durum?.a, durum?.b].filter(Boolean);
    kisiler.sort((p1, p2) => (p2.poz?.y ?? 0) - (p1.poz?.y ?? 0));
    for (const k of kisiler) {
      karakterCiz(ctx, k.sprite, k.isk, k.poz, k.huy);
    }

    seyirciCiz(ctx, true, izleyici);
    efektleriCiz();
    ctx.restore();

    laflariCiz(kisiler, kam, olcek, ekranMerkezX, ekranMerkezY + defterZiplama * olcek, titX, titY);
  }

  return { boyutla, ciz, olayEkle, efektTemizle };
}
