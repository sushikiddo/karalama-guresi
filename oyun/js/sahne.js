import { SAYFA, MASA } from './koreografi.js';
import { karakterSpriteBas, RENKLER, tohumluUretec } from './pastel.js';

const AZ_HAREKET = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pt(p) {
  if (!p) return { x: 0, y: 0 };
  if (Array.isArray(p)) return { x: p[0] || 0, y: p[1] || 0 };
  return { x: p.x || 0, y: p.y || 0 };
}

/**
 * iskelet.js farklı alan adları döndürebilir; göz yerlerini karakter biriminde güvenle okur.
 */
export function gozYerleriAl(isk) {
  const varsayilan = {
    sol: { x: -12, y: -16, rx: 6.2, ry: 7.4 },
    sag: { x: 12, y: -16, rx: 6.2, ry: 7.4 },
  };
  if (!isk) return varsayilan;

  const g = isk.gozler ?? isk.goz ?? null;
  if (g) {
    if (Array.isArray(g) && g.length >= 2) {
      const a = pt(g[0]);
      const b = pt(g[1]);
      const rx = g[0]?.rx ?? isk.gozRx ?? isk.gozYaricap ?? 6.2;
      const ry = g[0]?.ry ?? rx * 1.2;
      return {
        sol: { x: a.x, y: a.y, rx, ry },
        sag: { x: b.x, y: b.y, rx, ry },
      };
    }
    if (g.sol && g.sag) {
      const rx = g.rx ?? g.sol.rx ?? 6.2;
      const ry = g.ry ?? g.sol.ry ?? rx * 1.2;
      return {
        sol: { x: pt(g.sol).x, y: pt(g.sol).y, rx, ry },
        sag: { x: pt(g.sag).x, y: pt(g.sag).y, rx, ry },
      };
    }
  }
  if (isk.solGoz && isk.sagGoz) {
    const a = pt(isk.solGoz);
    const b = pt(isk.sagGoz);
    const rx = isk.solGoz.rx ?? isk.gozRx ?? 6.2;
    const ry = isk.solGoz.ry ?? rx * 1.2;
    return {
      sol: { x: a.x, y: a.y, rx, ry },
      sag: { x: b.x, y: b.y, rx, ry },
    };
  }
  if (isk.leftEyeLocal && isk.rightEyeLocal) {
    const a = isk.leftEyeLocal;
    const b = isk.rightEyeLocal;
    return {
      sol: { x: a.x, y: a.y, rx: a.rx ?? 6.2, ry: a.ry ?? 7.4 },
      sag: { x: b.x, y: b.y, rx: b.rx ?? 6.2, ry: b.ry ?? 7.4 },
    };
  }
  return varsayilan;
}

/**
 * Yüz (gözler + huya göre kaş ve ağız) karakter yerel koordinatlarında çizilir.
 */
export function yuzCiz(ctx, isk, poz, huy = 'boyasiz') {
  const { sol, sag } = gozYerleriAl(isk);
  const goz = poz?.goz ?? { ac: [1, 1], bakX: 0, bakY: 0, tip: 'acik' };
  const ac = Array.isArray(goz.ac) ? goz.ac : [1, 1];
  const tip = goz.tip ?? 'acik';
  const bakX = goz.bakX ?? 0;
  const bakY = goz.bakY ?? 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Aşık huyunda pembe yanak allığı
  if (huy === 'asik') {
    ctx.fillStyle = 'rgba(227, 100, 148, 0.35)';
    for (const g of [sol, sag]) {
      ctx.beginPath();
      ctx.ellipse(g.x + (g === sol ? -g.rx * 0.9 : g.rx * 0.9), g.y + g.ry * 1.15, g.rx * 0.85, g.rx * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Gözler
  const gozler = [
    { g: sol, a: ac[0] ?? 1 },
    { g: sag, a: ac[1] ?? 1 },
  ];
  for (const { g, a } of gozler) {
    const rx = Math.max(3.6, Math.min(9.5, g.rx));
    const ry = Math.max(4.2, Math.min(11.5, g.ry));
    if (tip === 'carpi') {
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

    const acikRy = Math.max(1.8, ry * Math.min(1.2, a) * (tip === 'saskin' ? 1.16 : 1));
    ctx.fillStyle = '#fbf8f0';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, rx, acikRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Göz bebeği
    const bR = tip === 'saskin' ? rx * 0.28 : rx * 0.42;
    const bx = g.x + Math.max(-rx * 0.38, Math.min(rx * 0.38, bakX * rx * 0.45));
    const by = g.y + Math.max(-acikRy * 0.35, Math.min(acikRy * 0.35, bakY * acikRy * 0.45));
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1.4, bR), 0, Math.PI * 2);
    ctx.fill();

    // Minik parıltı noktası
    ctx.fillStyle = '#fbf8f0';
    ctx.beginPath();
    ctx.arc(bx - bR * 0.28, by - bR * 0.28, Math.max(0.7, bR * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Huya göre kaşlar
  const kasY = Math.min(sol.y, sag.y) - Math.max(sol.ry, sag.ry) * 1.15;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.2;
  const rxOrt = (sol.rx + sag.rx) * 0.5;

  if (huy === 'kizgin') {
    ctx.beginPath();
    ctx.moveTo(sol.x - rxOrt * 0.9, kasY - 2.5);
    ctx.lineTo(sol.x + rxOrt * 0.85, kasY + 3);
    ctx.moveTo(sag.x - rxOrt * 0.85, kasY + 3);
    ctx.lineTo(sag.x + rxOrt * 0.9, kasY - 2.5);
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

  // Ağız (gözlerin biraz altında)
  const agizX = (sol.x + sag.x) * 0.5;
  const agizY = Math.max(sol.y, sag.y) + Math.max(sol.ry, sag.ry) * 1.45;
  const agizW = Math.max(6, Math.abs(sag.x - sol.x) * 0.48);

  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  if (tip === 'carpi') {
    // Sersem dalgalı ağız
    ctx.moveTo(agizX - agizW, agizY);
    ctx.quadraticCurveTo(agizX - agizW * 0.4, agizY - 3, agizX, agizY);
    ctx.quadraticCurveTo(agizX + agizW * 0.4, agizY + 3, agizX + agizW, agizY);
    ctx.stroke();
  } else if (tip === 'saskin') {
    ctx.ellipse(agizX, agizY + 1, agizW * 0.45, agizW * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (huy === 'kizgin') {
    ctx.moveTo(agizX - agizW, agizY + 2);
    ctx.quadraticCurveTo(agizX, agizY - 4.5, agizX + agizW, agizY + 2);
    ctx.stroke();
  } else if (huy === 'neseli') {
    ctx.moveTo(agizX - agizW * 1.05, agizY - 1);
    ctx.quadraticCurveTo(agizX, agizY + 8, agizX + agizW * 1.05, agizY - 1);
    ctx.stroke();
  } else if (huy === 'dertli') {
    ctx.moveTo(agizX - agizW * 0.85, agizY + 3);
    ctx.quadraticCurveTo(agizX, agizY - 3, agizX + agizW * 0.85, agizY + 3);
    ctx.stroke();
  } else if (huy === 'kiskanc') {
    ctx.moveTo(agizX - agizW * 0.8, agizY + 1);
    ctx.quadraticCurveTo(agizX + agizW * 0.2, agizY + 2, agizX + agizW, agizY - 3);
    ctx.stroke();
  } else if (huy === 'asik') {
    ctx.moveTo(agizX - agizW * 0.75, agizY - 1);
    ctx.quadraticCurveTo(agizX, agizY + 5, agizX + agizW * 0.75, agizY - 1);
    ctx.stroke();
  } else if (huy === 'gizemli') {
    ctx.moveTo(agizX - agizW * 0.65, agizY + 1);
    ctx.lineTo(agizX + agizW * 0.65, agizY - 1);
    ctx.stroke();
  } else {
    ctx.moveTo(agizX - agizW * 0.7, agizY);
    ctx.quadraticCurveTo(agizX, agizY + 3.8, agizX + agizW * 0.7, agizY);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Elle çizilmiş bacaklar ve minik pabuçlar (dünya koordinatlarında).
 */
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

    // bacakOran 0..1 iken kalçadan aşağı doğru uzar
    const p1 = { x: k.x + (d.x - k.x) * Math.min(1, oran * 2), y: k.y + (d.y - k.y) * Math.min(1, oran * 2) };
    const altOran = Math.max(0, (oran - 0.35) / 0.65);
    const p2 = { x: p1.x + (bi.x - d.x) * altOran, y: p1.y + (bi.y - d.y) * altOran };
    const p3 = { x: p2.x + (u.x - bi.x) * altOran, y: p2.y + (u.y - bi.y) * altOran };

    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y);
    ctx.lineTo(p1.x, p1.y);
    if (altOran > 0.02) {
      ctx.lineTo(p2.x, p2.y);
    }
    ctx.stroke();

    // Pabuç (bilek -> uc)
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

/**
 * Tek bir karakteri (gölge + bacaklar + gövde sprite + yüz) dünya koordinatında çizer.
 */
export function karakterCiz(ctx, sprite, isk, poz, huy = 'boyasiz') {
  if (!sprite || !poz) return;

  // Defter üstü zemin gölgesi (karakter defter üzerindeyken)
  if (Math.abs(poz.x) <= SAYFA + 10 && poz.y < 25) {
    const yukseklik = Math.max(0, -poz.y);
    const golgeEn = Math.max(14, 34 - yukseklik * 0.14);
    const golgeAlfa = Math.max(0.05, 0.18 - yukseklik * 0.0012);
    ctx.save();
    ctx.fillStyle = `rgba(30, 27, 24, ${golgeAlfa.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(poz.x, 1.5, golgeEn, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bacaklar gövdenin arkasında
  bacaklariCiz(ctx, poz);

  // Gövde sprite + yüz (kalçalar yon ile aynalanmadığı için gövde de aynalanmaz)
  ctx.save();
  ctx.translate(poz.x, poz.y);
  ctx.rotate(poz.aci || 0);
  ctx.scale(poz.sx ?? 1, poz.sy ?? 1);
  karakterSpriteBas(ctx, sprite, poz.topla ?? 0);
  yuzCiz(ctx, isk, poz, huy);
  ctx.restore();
}

/**
 * Arkadaki çocuk duvar resmi (dik telefonun üst yarısını sıcak ve sade doldurur, rol çalmaz).
 */
function duvarResmiCiz(ctx, sol, sag, ust, alt) {
  // Sıcak krem duvar kâğıdı
  ctx.fillStyle = '#f2eadc';
  ctx.fillRect(sol, ust, sag - sol, alt - ust);

  // Çok hafif dikey pastel duvar çizgisi dokusu
  ctx.save();
  ctx.strokeStyle = 'rgba(182, 165, 138, 0.14)';
  ctx.lineWidth = 1.5;
  const bas = Math.floor(sol / 42) * 42;
  for (let x = bas; x < sag; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, ust);
    ctx.lineTo(x, alt);
    ctx.stroke();
  }

  // Duvar süpürgeliği çizgisi (masa arkasında)
  ctx.fillStyle = '#e7dcc8';
  ctx.fillRect(sol, MASA - 36, sag - sol, 40);
  ctx.strokeStyle = 'rgba(110, 92, 68, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sol, MASA - 36);
  ctx.lineTo(sag, MASA - 36);
  ctx.stroke();

  // Pastel güneş (sağ üstte, soluk sıcak sarı)
  const gx = 128;
  const gy = Math.min(-155, ust + 75);
  ctx.strokeStyle = 'rgba(239, 184, 41, 0.36)';
  ctx.fillStyle = 'rgba(239, 184, 41, 0.24)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(gx, gy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(gx + Math.cos(a) * 30, gy + Math.sin(a) * 30);
    ctx.lineTo(gx + Math.cos(a) * 42, gy + Math.sin(a) * 42);
    ctx.stroke();
  }

  // İki kabarık pastel bulut (sol ve orta-üst)
  const bulut = (bx, by, s) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(251, 248, 240, 0.72)';
    ctx.strokeStyle = 'rgba(82, 138, 204, 0.28)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-36, 10);
    ctx.quadraticCurveTo(-44, -6, -24, -10);
    ctx.quadraticCurveTo(-16, -28, 4, -20);
    ctx.quadraticCurveTo(22, -26, 30, -8);
    ctx.quadraticCurveTo(44, -2, 36, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  bulut(-105, Math.min(-148, ust + 92), 1.05);
  bulut(18, Math.min(-182, ust + 62), 0.78);

  // Soluk pastel tepeler ve minik çocuk evi / ağacı (ufukta defterin arkasında)
  ctx.fillStyle = 'rgba(61, 155, 84, 0.12)';
  ctx.strokeStyle = 'rgba(61, 155, 84, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(sol, MASA - 36);
  ctx.quadraticCurveTo(-130, -95, -20, MASA - 36);
  ctx.quadraticCurveTo(95, -108, sag, MASA - 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // İki minik martı çizgisi
  ctx.strokeStyle = 'rgba(44, 41, 39, 0.22)';
  ctx.lineWidth = 2;
  for (const [kx, ky, ks] of [[-46, Math.min(-130, ust + 115), 1], [62, Math.min(-122, ust + 122), 0.8]]) {
    ctx.beginPath();
    ctx.moveTo(kx - 10 * ks, ky);
    ctx.quadraticCurveTo(kx - 4 * ks, ky - 6 * ks, kx, ky);
    ctx.quadraticCurveTo(kx + 4 * ks, ky - 6 * ks, kx + 10 * ks, ky);
    ctx.stroke();
  }

  // Duvara bantlanmış minik karalama yıldız notu (sol tarafta)
  const nx = -152;
  const ny = Math.min(-88, ust + 150);
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate(-0.08);
  ctx.fillStyle = 'rgba(255, 249, 223, 0.85)';
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.28)';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-20, -18, 40, 36);
  ctx.strokeRect(-20, -18, 40, 36);
  // Bant
  ctx.fillStyle = 'rgba(223, 207, 174, 0.72)';
  ctx.fillRect(-9, -23, 18, 8);
  // İçinde minik pembe çiçek / yıldız
  ctx.strokeStyle = 'rgba(227, 100, 148, 0.45)';
  ctx.beginPath();
  ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
  ctx.moveTo(0, -7); ctx.lineTo(0, 7);
  ctx.moveTo(-5, -5); ctx.lineTo(5, 5);
  ctx.moveTo(5, -5); ctx.lineTo(-5, 5);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Okul sırası (ahşap masa) + silgi + kalem + çay lekesi.
 */
function masaCiz(ctx, sol, sag, alt) {
  ctx.save();
  const masaUst = MASA - 22;

  // Ahşap masa üst yüzeyi
  ctx.fillStyle = '#cda06c';
  ctx.fillRect(sol, masaUst, sag - sol, alt - masaUst);

  // Masa üst kenar çizgisi
  ctx.strokeStyle = '#6c4927';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sol, masaUst);
  ctx.lineTo(sag, masaUst);
  ctx.stroke();

  // Ahşap damar çizgileri (sabit, titremesiz)
  ctx.strokeStyle = 'rgba(108, 73, 39, 0.16)';
  ctx.lineWidth = 1.8;
  for (let y = masaUst + 14; y < alt; y += 19) {
    ctx.beginPath();
    ctx.moveTo(sol, y);
    ctx.bezierCurveTo(sol * 0.3, y + 3, sag * 0.3, y - 3, sag, y + 1);
    ctx.stroke();
  }

  // Ön masa kalınlık kenarı
  const onKenarY = MASA + 46;
  if (alt > onKenarY) {
    ctx.fillStyle = '#ad7c49';
    ctx.fillRect(sol, onKenarY, sag - sol, alt - onKenarY);
    ctx.strokeStyle = '#6c4927';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sol, onKenarY);
    ctx.lineTo(sag, onKenarY);
    ctx.stroke();
  }

  // 1) Çay bardağı lekesi (sağ alt köşede masada)
  ctx.save();
  ctx.translate(SAYFA + 44, MASA + 16);
  ctx.scale(1, 0.55);
  ctx.strokeStyle = 'rgba(130, 68, 34, 0.28)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0.2, Math.PI * 1.92);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(2, -1, 19, 1.1, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();

  // 2) Kırmızı-mavi okul silgisi (sol tarafta masada)
  ctx.save();
  ctx.translate(-SAYFA - 46, MASA + 12);
  ctx.rotate(-0.18);
  ctx.fillStyle = 'rgba(30, 27, 24, 0.15)';
  ctx.fillRect(-19, 6, 40, 9);
  ctx.fillStyle = '#df5c54';
  ctx.fillRect(-20, -6, 25, 13);
  ctx.fillStyle = '#4a83c4';
  ctx.fillRect(5, -6, 14, 13);
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2;
  ctx.strokeRect(-20, -6, 39, 13);
  ctx.beginPath();
  ctx.moveTo(5, -6);
  ctx.lineTo(5, 7);
  ctx.stroke();
  ctx.restore();

  // 3) Sarı kurşun kalem (sağda masada)
  ctx.save();
  ctx.translate(SAYFA + 58, MASA - 2);
  ctx.rotate(0.14);
  ctx.fillStyle = '#efb829';
  ctx.fillRect(-24, -4, 58, 8);
  ctx.fillStyle = '#e59ba8';
  ctx.fillRect(34, -4, 8, 8);
  ctx.fillStyle = '#e8cfa6';
  ctx.beginPath();
  ctx.moveTo(-24, -4);
  ctx.lineTo(-37, 0);
  ctx.lineTo(-24, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1e1b18';
  ctx.beginPath();
  ctx.moveTo(-32, -1.6);
  ctx.lineTo(-37, 0);
  ctx.lineTo(-32, 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-24, -4, 66, 8);
  ctx.beginPath();
  ctx.moveTo(-24, -4); ctx.lineTo(-37, 0); ctx.lineTo(-24, 4);
  ctx.moveTo(34, -4); ctx.lineTo(34, 4);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Yandan görünen kalın spiralli okul defteri (üst yüzeyi y=0, tabanı y=MASA, x∈[-SAYFA, SAYFA]).
 */
function defterCiz(ctx, yaprak) {
  ctx.save();
  const sol = -SAYFA;
  const sag = SAYFA;
  const en = SAYFA * 2;
  const tabanY = MASA;

  // Defterin masaya düşen gölgesi
  ctx.fillStyle = 'rgba(54, 34, 16, 0.24)';
  ctx.beginPath();
  ctx.roundRect(sol - 6, tabanY - 6, en + 16, 16, 5);
  ctx.fill();

  // Alt kapak (kalın karton kapak - lacivert/koyu mavi defter kapağı)
  ctx.fillStyle = '#2d5382';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(sol - 4, tabanY - 12, en + 8, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Yandan görünen yaprak bloğu (y=2 .. tabanY-10)
  const yaprakUst = 2;
  const yaprakBoy = tabanY - 12 - yaprakUst;
  ctx.fillStyle = '#f6f0e2';
  ctx.fillRect(sol, yaprakUst, en, yaprakBoy);

  // Yaprak katman çizgileri
  ctx.strokeStyle = 'rgba(92, 82, 68, 0.26)';
  ctx.lineWidth = 1.1;
  for (let y = yaprakUst + 5; y < yaprakUst + yaprakBoy - 2; y += 5.5) {
    ctx.beginPath();
    ctx.moveTo(sol + 2, y);
    ctx.lineTo(sag - 2, y);
    ctx.stroke();
  }

  // Yaprak bloğu kenar çerçevesi
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(sol, yaprakUst, en, yaprakBoy);

  // Üst defter sayfası perspektif şeridi (karakterlerin bastığı y=0 yüzeyi)
  ctx.fillStyle = '#fbf8f0';
  ctx.beginPath();
  ctx.moveTo(sol + 8, -11);
  ctx.lineTo(sag - 8, -11);
  ctx.lineTo(sag, 3);
  ctx.lineTo(sol, 3);
  ctx.closePath();
  ctx.fill();

  // Üst sayfa mavi defter çizgileri ve kırmızı kenar
  ctx.strokeStyle = 'rgba(82, 138, 204, 0.34)';
  ctx.lineWidth = 1.2;
  for (let x = sol + 26; x < sag - 18; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x + 2, -10);
    ctx.lineTo(x, 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(216, 94, 102, 0.45)';
  ctx.beginPath();
  ctx.moveTo(sol + 38, -10);
  ctx.lineTo(sol + 34, 2);
  ctx.stroke();

  // Üst sayfa mürekkep kenarı
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sol + 8, -11);
  ctx.lineTo(sag - 8, -11);
  ctx.lineTo(sag, 3);
  ctx.lineTo(sol, 3);
  ctx.closePath();
  ctx.stroke();

  // Ortadaki tel spiral halkaları (ön kenarda)
  ctx.strokeStyle = '#2f2d2a';
  ctx.lineWidth = 2.2;
  for (let x = -18; x <= 18; x += 9) {
    ctx.beginPath();
    ctx.arc(x, 1, 5.2, -Math.PI * 0.85, Math.PI * 0.72);
    ctx.stroke();
  }

  // Çevrilen sayfa (yaprak = { u: 0..1, yon })
  if (yaprak && yaprak.u > 0.005) {
    const u = Math.max(0, Math.min(1, yaprak.u));
    const yon = yaprak.yon >= 0 ? 1 : -1;
    // yon > 0: soldan (-SAYFA) sağa (+SAYFA) çevrilir; yon < 0: sağdan sola
    const basX = yon > 0 ? sol : sag;
    const ucX = basX + yon * en * u;
    const kalkis = Math.sin(u * Math.PI) * 105;
    const tepeX = (basX + ucX) * 0.5;
    const tepeY = -kalkis;

    ctx.save();
    // Çevrilen sayfanın gölgesi
    ctx.fillStyle = `rgba(30, 27, 24, ${(0.18 * Math.sin(u * Math.PI)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(basX, 2);
    ctx.lineTo(ucX, 2);
    ctx.lineTo(ucX - yon * 18, -8);
    ctx.lineTo(basX, -8);
    ctx.closePath();
    ctx.fill();

    // Kalkan yaprak yüzeyi
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(basX, 1);
    ctx.quadraticCurveTo(tepeX, tepeY, ucX, -Math.sin(u * Math.PI) * 18);
    ctx.lineTo(ucX - yon * 8, -Math.sin(u * Math.PI) * 18 - 10);
    ctx.quadraticCurveTo(tepeX, tepeY - 12, basX + yon * 6, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kalkan yaprağın üstündeki mavi çizgiler
    ctx.strokeStyle = 'rgba(82, 138, 204, 0.34)';
    ctx.lineWidth = 1.3;
    for (let k = 0.25; k <= 0.75; k += 0.25) {
      const lx = basX + (ucX - basX) * k;
      const ly = -Math.sin(u * Math.PI) * (58 * Math.sin(k * Math.PI));
      ctx.beginPath();
      ctx.moveTo(lx, ly - 8);
      ctx.lineTo(lx - yon * 3, ly + 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

const SES_SOZLERI = {
  carpma: ['PAT!', 'GÜM!', 'KÜT!'],
  celme: ['HOP!', 'ŞAP!', 'FIRT!'],
  blok: ['TAK!', 'DUR!', 'TINK!'],
  dusus: ['GÜM!', 'EYVAH!', 'PAT!'],
  sayfa: ['VUP!', 'FIRT!'],
};

/**
 * Canlı dövüş ve tanışma sahnesi.
 */
export function sahneKur(tuval) {
  const ctx = tuval.getContext('2d');
  let cssW = 390;
  let cssH = 844;
  let dpr = 1;

  // Efekt parçacıkları (pastel toz, yıldız, el yazısı ses balonları, kamera sarsıntısı)
  let parcaciklar = [];
  let sozler = [];
  let sarsinti = 0;
  let efektTohum = 1;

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
  }

  function olayEkle(olay) {
    if (!olay) return;
    const tur = olay.tur;
    if (!['carpma', 'celme', 'blok', 'dusus', 'sayfa'].includes(tur)) return;

    const r = tohumluUretec(++efektTohum * 997 + Math.round((olay.t || 0) * 100));
    const ox = olay.x ?? 0;
    const oy = olay.y ?? -35;
    const guc = Math.max(0.5, Math.min(1.6, ((olay.guc ?? 30) / 34)));

    // Ses yazısı (önceki sesle üst üste binmesin, dövüşün biraz üstünde çıksın)
    const havuz = SES_SOZLERI[tur];
    if (havuz) {
      sozler = sozler.slice(-1);
      if (sozler.length === 1 && sozler[0].yas > 0.25) sozler = [];
      const yazi = havuz[Math.floor(r() * havuz.length)];
      const renkler = tur === 'blok' ? '#3278c8' : tur === 'celme' ? '#3d9b54' : '#df3f3a';
      sozler.push({
        yazi,
        x: ox + (r() - 0.5) * 16,
        y: oy - 48,
        aci: (r() - 0.5) * 0.28,
        renk: renkler,
        yas: 0,
        omur: 0.72,
      });
    }

    // Pastel toz ve yıldız parçacıkları
    const renkAdlari = Object.keys(RENKLER);
    const adet = tur === 'dusus' ? 14 : tur === 'carpma' ? 12 : 8;
    for (let i = 0; i < adet; i++) {
      const a = (i / adet) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const hiz = (35 + r() * 85) * guc;
      parcaciklar.push({
        tip: i % 3 === 0 ? 'yildiz' : 'toz',
        x: ox + (r() - 0.5) * 12,
        y: oy + (r() - 0.5) * 12,
        vx: Math.cos(a) * hiz,
        vy: Math.sin(a) * hiz - 28,
        boy: (i % 3 === 0 ? 5.5 : 4.5) + r() * 4.5,
        renk: i % 3 === 0 ? '#efb829' : RENKLER[renkAdlari[Math.floor(r() * renkAdlari.length)]].hex,
        yas: 0,
        omur: 0.45 + r() * 0.35,
      });
    }

    // Kısa kamera sarsıntısı (prefers-reduced-motion'da kapalı)
    if (!AZ_HAREKET()) {
      const siddet = tur === 'dusus' ? 7 : tur === 'carpma' ? 5.5 : tur === 'blok' ? 3.5 : 2.5;
      sarsinti = Math.max(sarsinti, siddet * guc);
    }
  }

  function efektGuncelle(dt) {
    if (sarsinti > 0) sarsinti = Math.max(0, sarsinti - dt * 26);

    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      p.yas += dt;
      if (p.yas >= p.omur) {
        parcaciklar.splice(i, 1);
        continue;
      }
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
      if (p.tip === 'yildiz') {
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
      ctx.font = '800 22px "Shantell Sans", cursive, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#fbf8f0';
      ctx.strokeText(s.yazi, 0, 0);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1e1b18';
      ctx.strokeText(s.yazi, 0, 0);
      ctx.fillStyle = s.renk;
      ctx.fillText(s.yazi, 0, 0);
      ctx.restore();
    }
  }

  /**
   * Sahneyi tek karede çizer.
   * durum: { a: {sprite, isk, poz, huy}, b: {sprite, isk, poz, huy}, kamera, yaprak }
   */
  function ciz(durum, dt = 0) {
    if (dt > 0) efektGuncelle(dt);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const kam = durum?.kamera ?? { x: 0, y: -20, en: 380 };
    const dikeyMi = cssH > cssW * 1.15;
    const hedefEn = Math.max(260, kam.en ?? 380);
    // Yatay dar ekranlarda dikey sığmayı da koru
    const olcekX = cssW / hedefEn;
    const olcekY = cssH / (dikeyMi ? 420 : 275);
    const olcek = Math.min(olcekX, olcekY);

    // Defteri dikey telefonda alt-ortaya biraz daha dengeli oturt (üstte HUD/duvar resmi rahat nefes alır)
    const ekranMerkezX = cssW * 0.5;
    const ekranMerkezY = dikeyMi ? cssH * 0.58 : cssH * 0.55;

    const titX = sarsinti > 0.2 ? Math.sin(performance.now() * 0.09) * sarsinti : 0;
    const titY = sarsinti > 0.2 ? Math.cos(performance.now() * 0.11) * sarsinti * 0.7 : 0;

    ctx.translate(ekranMerkezX + titX, ekranMerkezY + titY);
    ctx.scale(olcek, olcek);
    ctx.translate(-(kam.x ?? 0), -(kam.y ?? -10));

    // Görünür dünya sınırları
    const sol = (kam.x ?? 0) - ekranMerkezX / olcek - 40;
    const sag = (kam.x ?? 0) + (cssW - ekranMerkezX) / olcek + 40;
    const ust = (kam.y ?? -10) - ekranMerkezY / olcek - 40;
    const alt = (kam.y ?? -10) + (cssH - ekranMerkezY) / olcek + 40;

    duvarResmiCiz(ctx, sol, sag, ust, alt);
    masaCiz(ctx, sol, sag, alt);
    defterCiz(ctx, durum?.yaprak ?? null);

    // Düşen arkada, ayaktaki önde çizilsin
    const kisiler = [durum?.a, durum?.b].filter(Boolean);
    kisiler.sort((p1, p2) => (p2.poz?.y ?? 0) - (p1.poz?.y ?? 0));
    for (const k of kisiler) {
      karakterCiz(ctx, k.sprite, k.isk, k.poz, k.huy);
    }

    efektleriCiz();
    ctx.restore();
  }

  return { boyutla, ciz, olayEkle, efektTemizle };
}
