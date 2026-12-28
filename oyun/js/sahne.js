import { SAYFA, MASA } from './koreografi.js';
import { karakterSpriteBas, pastelSekilBoya, mumsuCizgiCiz, elCokgenNoktalari, RENKLER, tohumluUretec } from './pastel.js';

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
  const { sol, sag } = gozYerleriAl(isk);
  const goz = poz?.goz ?? { ac: [1, 1], bakX: 0, bakY: 0, tip: 'acik' };
  const ac = Array.isArray(goz.ac) ? goz.ac : [1, 1];
  const tip = goz.tip ?? 'acik';
  const hal = poz?.hal ?? 'bekle';
  const yon = poz?.yon ?? 1;
  // Gövde yon ile aynalandığı için yerel bakX = dünya bakX * yon
  const bakX = (goz.bakX ?? 0) * yon;
  const bakY = goz.bakY ?? 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Aşık huyunda veya sevinçte pembe yanak allığı
  if (huy === 'asik' || hal === 'sevinc') {
    ctx.fillStyle = 'rgba(234, 108, 156, 0.36)';
    for (const g of [sol, sag]) {
      ctx.beginPath();
      ctx.ellipse(
        g.x + (g === sol ? -g.rx * 0.9 : g.rx * 0.9),
        g.y + g.ry * 1.15,
        g.rx * 0.85,
        g.rx * 0.45,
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
    const rx = Math.max(3.6, Math.min(9.5, g.rx));
    const ry = Math.max(4.2, Math.min(11.5, g.ry));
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
    if (hal === 'sevinc') {
      // Sevinçte gülen yay gözler ^ ^
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(g.x - rx * 0.85, g.y + ry * 0.15);
      ctx.quadraticCurveTo(g.x, g.y - ry * 0.72, g.x + rx * 0.85, g.y + ry * 0.15);
      ctx.stroke();
      continue;
    }

    const saskinMi = tip === 'saskin' || hal === 'dusuyor' || hal === 'devril' || hal === 'denge';
    const acikRy = Math.max(1.8, ry * Math.min(1.2, a) * (saskinMi ? 1.18 : 1));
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
  } else if (hal === 'sevinc') {
    // Kocaman açık gülen ağız!
    ctx.fillStyle = '#e24640';
    ctx.beginPath();
    ctx.moveTo(agizX - agizW * 1.15, agizY - 1.5);
    ctx.lineTo(agizX + agizW * 1.15, agizY - 1.5);
    ctx.quadraticCurveTo(agizX, agizY + 11.5, agizX - agizW * 1.15, agizY - 1.5);
    ctx.closePath();
    ctx.fill();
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

export function karakterCiz(ctx, sprite, isk, poz, huy = 'boyasiz') {
  if (!sprite || !poz) return;

  if (Math.abs(poz.x) <= SAYFA + 10 && poz.y < 25) {
    const yukseklik = Math.max(0, -poz.y);
    const golgeEn = Math.max(14, 34 - yukseklik * 0.14);
    const golgeAlfa = Math.max(0.05, 0.16 - yukseklik * 0.0012);
    ctx.save();
    ctx.fillStyle = `rgba(30, 27, 24, ${golgeAlfa.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(poz.x, 1.5, golgeEn, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  bacaklariCiz(ctx, poz);

  ctx.save();
  ctx.translate(poz.x, poz.y);
  ctx.rotate(poz.aci || 0);
  // Sol'un koreografi.js güncellemesi kalçaları yon ile aynalar; gövde de yon ile aynalanır!
  ctx.scale((poz.sx ?? 1) * (poz.yon ?? 1), poz.sy ?? 1);
  karakterSpriteBas(ctx, sprite, poz.topla ?? 1);
  yuzCiz(ctx, isk, poz, huy);
  ctx.restore();
}

// ==================== TEK SEFERLİK PASTEL SAHNE DOKUSU ====================
let _dunyaSprite = null;

/** Grafik belleği kaybolunca sahne dokusu yeniden pişirilsin. */
export function sahneBellegiUnut() {
  _dunyaSprite = null;
}

export function dunyaPastelHazirla() {
  if (_dunyaSprite) return _dunyaSprite;

  // Dünya kaplama alanı: x ∈ [-460, 460], y ∈ [-760, 380]
  const x0 = -460;
  const y0 = -760;
  const en = 920;
  const boy = 1140;
  const px = 2;

  const tuval = document.createElement('canvas');
  tuval.width = en * px;
  tuval.height = boy * px;
  const ctx = tuval.getContext('2d');
  ctx.scale(px, px);
  ctx.translate(-x0, -y0);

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

  _dunyaSprite = { tuval, x0, y0, en, boy };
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
  const k0 = isk.kalcalar?.[0] ?? { x: -12, y: 24 };
  const k1 = isk.kalcalar?.[1] ?? { x: 12, y: 24 };
  const bacakBoy = isk.bacakBoy ?? 24;
  const zeminY = h * 0.83;
  const olcek = Math.min(w / 145, h / 120);

  ctx.translate(w * 0.5, zeminY);
  ctx.scale(olcek, olcek);

  // El çizimi minik zemin çizgisi
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.35)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, 2);
  ctx.quadraticCurveTo(0, 4, 48, 1);
  ctx.stroke();

  let poz;
  if (hamle === 'atil') {
    // Öne eğilmiş, koşan / kafa atan hareketli poz + hız çizgileri!
    const y = -(isk.boy * 0.5 + bacakBoy * 0.52);
    poz = {
      x: 8, y, aci: 0.24, sx: 1.06, sy: 0.95, yon: 1, topla: 1, bacakOran: 1, hal: 'atil',
      goz: { ac: [1, 1], bakX: 1, bakY: 0, tip: 'acik' },
      bacak: [
        { kalca: { x: 8 + k0.x - 4, y: y + k0.y }, diz: { x: -16, y: y + k0.y + 12 }, bilek: { x: -28, y: -4 }, uc: { x: -20, y: -4 } },
        { kalca: { x: 8 + k1.x, y: y + k1.y }, diz: { x: 24, y: y + k1.y + 10 }, bilek: { x: 18, y: 0 }, uc: { x: 26, y: 0 } },
      ],
    };
    // Arkasında hız çizgileri
    ctx.strokeStyle = '#e24640';
    ctx.lineWidth = 2.8;
    for (const [lx, ly, len] of [[-54, y - 16, 20], [-60, y, 26], [-52, y + 16, 18]]) {
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + len, ly);
      ctx.stroke();
    }
  } else if (hamle === 'celme') {
    // Çömelip ön ayağını öne uzatmış çelme pozu + süpürme yayı!
    const y = -(isk.boy * 0.5 + bacakBoy * 0.34);
    poz = {
      x: -6, y, aci: -0.18, sx: 1.05, sy: 0.92, yon: 1, topla: 1, bacakOran: 1, hal: 'celme',
      goz: { ac: [1, 1], bakX: 1, bakY: 0.2, tip: 'acik' },
      bacak: [
        { kalca: { x: -6 + k0.x, y: y + k0.y }, diz: { x: -22, y: y + k0.y + 8 }, bilek: { x: -16, y: 0 }, uc: { x: -8, y: 0 } },
        { kalca: { x: -6 + k1.x, y: y + k1.y }, diz: { x: 18, y: -6 }, bilek: { x: 42, y: -12 }, uc: { x: 50, y: -16 } },
      ],
    };
    ctx.strokeStyle = '#41a659';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(16, -2, 34, -0.45, 0.12);
    ctx.stroke();
  } else {
    // Dur: ayaklarını iki yana sağlam açmış, dişini sıkmış, dayanıklı poz!
    const y = -(isk.boy * 0.5 + bacakBoy * 0.48);
    poz = {
      x: 0, y, aci: -0.06, sx: 1.09, sy: 0.92, yon: 1, topla: 1, bacakOran: 1, hal: 'dur',
      goz: { ac: [1, 1], bakX: 0.9, bakY: 0, tip: 'acik' },
      bacak: [
        { kalca: { x: k0.x, y: y + k0.y }, diz: { x: k0.x - 10, y: y + k0.y + 12 }, bilek: { x: k0.x - 14, y: 0 }, uc: { x: k0.x - 6, y: 0 } },
        { kalca: { x: k1.x, y: y + k1.y }, diz: { x: k1.x + 10, y: y + k1.y + 12 }, bilek: { x: k1.x + 14, y: 0 }, uc: { x: k1.x + 22, y: 0 } },
      ],
    };
    // Önünde sağlam duruş kavis çizgileri
    ctx.strokeStyle = '#3882d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(38, y, 22, -0.75, 0.75);
    ctx.stroke();
  }

  karakterCiz(ctx, karakter.sprite, isk, poz, karakter.huy);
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
    const guc = Math.max(0.5, Math.min(1.8, olay.guc ?? 1));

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
        renk: i % 3 === 0 ? '#f4c030' : RENKLER[renkAdlari[Math.floor(r() * renkAdlari.length)]].hex,
        yas: 0,
        omur: 0.45 + r() * 0.35,
      });
    }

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

    ctx.translate(ekranMerkezX + titX, ekranMerkezY + titY);
    ctx.scale(olcek, olcek);
    ctx.translate(-(kam.x ?? 0), -(kam.y ?? -10));

    // Tek seferde pişirilmiş pastel dünya (gök, güneş, bulutlar, tepeler, masa, defter)
    const dunya = dunyaPastelHazirla();
    ctx.drawImage(dunya.tuval, dunya.x0, dunya.y0, dunya.en, dunya.boy);

    // Çevrilen büyük beyaz çizgili yaprak (karakterlerin arkasında veya süpürürken)
    cevrilenYaprakCiz(ctx, durum?.yaprak ?? null);

    // Düşen arkada, ayaktaki önde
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
