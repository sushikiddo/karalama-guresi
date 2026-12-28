import { KALEM, olcu } from './sekil.js';
import { dolgu } from './boya.js';

export const RENKLER = {
  kirmizi: { hex: '#df3f3a', rgb: [223, 63, 58], koyu: '#b62a26', ad: 'Kırmızı' },
  sari:    { hex: '#efb829', rgb: [239, 184, 41], koyu: '#c99212', ad: 'Sarı' },
  mavi:    { hex: '#3278c8', rgb: [50, 120, 200], koyu: '#21579a', ad: 'Mavi' },
  yesil:   { hex: '#3d9b54', rgb: [61, 155, 84], koyu: '#28723a', ad: 'Yeşil' },
  pembe:   { hex: '#e36494', rgb: [227, 100, 148], koyu: '#bd3f71', ad: 'Pembe' },
  siyah:   { hex: '#2c2927', rgb: [44, 41, 39], koyu: '#171514', ad: 'Siyah' },
};

export function tohumluUretec(tohum) {
  let s = (tohum >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resimTohumu(resim) {
  let h = 2166136261 >>> 0;
  const cizgiler = resim?.cizgiler ?? [];
  for (let i = 0; i < cizgiler.length; i++) {
    const c = cizgiler[i];
    h = Math.imul(h ^ c.length, 16777619) >>> 0;
    const adim = Math.max(1, Math.floor(c.length / 6));
    for (let j = 0; j < c.length; j += adim) {
      const p = c[j];
      h = Math.imul(h ^ Math.round(p[0] * 10), 16777619) >>> 0;
      h = Math.imul(h ^ Math.round(p[1] * 10), 16777619) >>> 0;
    }
  }
  const boyalar = resim?.boyalar ?? [];
  for (let i = 0; i < boyalar.length; i++) {
    const b = boyalar[i];
    h = Math.imul(h ^ Math.round(b.x * 10) ^ Math.round(b.y * 10), 16777619) >>> 0;
  }
  return h || 1337;
}

let _disTuval = null;
function kagitDisiAl() {
  if (_disTuval) return _disTuval;
  const b = 96;
  const c = document.createElement('canvas');
  c.width = b;
  c.height = b;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(b, b);
  const d = img.data;
  const r = tohumluUretec(48271);
  // Kâğıt dişi: küçük beyazımsı boşluklar ve hafif lifler
  for (let y = 0; y < b; y++) {
    for (let x = 0; x < b; x++) {
      const idx = (y * b + x) * 4;
      const g = r();
      const lif = ((x * 3 + y * 5) % 11 === 0) ? 0.14 : 0;
      const deger = g + lif;
      d[idx] = 251;
      d[idx + 1] = 248;
      d[idx + 2] = 240;
      d[idx + 3] = deger > 0.84 ? Math.floor((deger - 0.84) * 900) : 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  _disTuval = c;
  return c;
}

function yumusakYol(ctx, noktalar, dx = 0, dy = 0) {
  if (!noktalar || noktalar.length === 0) return;
  if (noktalar.length === 1) {
    const [x, y] = noktalar[0];
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx + 0.01, y + dy + 0.01);
    return;
  }
  ctx.moveTo(noktalar[0][0] + dx, noktalar[0][1] + dy);
  if (noktalar.length === 2) {
    ctx.lineTo(noktalar[1][0] + dx, noktalar[1][1] + dy);
    return;
  }
  for (let i = 1; i < noktalar.length - 1; i++) {
    const x1 = noktalar[i][0] + dx;
    const y1 = noktalar[i][1] + dy;
    const mx = (x1 + noktalar[i + 1][0] + dx) * 0.5;
    const my = (y1 + noktalar[i + 1][1] + dy) * 0.5;
    ctx.quadraticCurveTo(x1, y1, mx, my);
  }
  const son = noktalar[noktalar.length - 1];
  ctx.lineTo(son[0] + dx, son[1] + dy);
}

/**
 * Mumsu pastel kalem çizgisi.
 * canli=true iken hızlı çizilir (canlı parmak çizimi); false iken zengin taneli katmanlarla.
 */
export function mumsuCizgiCiz(ctx, noktalar, {
  kalinlik = KALEM,
  renk = '#1e1b18',
  tohum = 1,
  canli = false,
} = {}) {
  if (!noktalar || noktalar.length === 0) return;
  const r = tohumluUretec(tohum);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = renk;

  if (noktalar.length === 1) {
    const [x, y] = noktalar[0];
    ctx.fillStyle = renk;
    ctx.beginPath();
    ctx.arc(x, y, kalinlik * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Ana mumsu katman
  ctx.globalAlpha = 0.94;
  ctx.lineWidth = kalinlik;
  ctx.beginPath();
  yumusakYol(ctx, noktalar);
  ctx.stroke();

  if (!canli) {
    // İkinci hafif kayık mum katmanı (düzensiz kenar hissi)
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = kalinlik * 1.14;
    ctx.beginPath();
    yumusakYol(ctx, noktalar, (r() - 0.5) * kalinlik * 0.24, (r() - 0.5) * kalinlik * 0.24);
    ctx.stroke();

    // Kâğıt dişini gösteren çok ince kuru kırpıntılar
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#fbf8f0';
    for (let i = 1; i < noktalar.length; i++) {
      const a = noktalar[i - 1];
      const b = noktalar[i];
      const mes = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const adet = Math.min(8, Math.floor(mes / Math.max(2, kalinlik * 0.6)));
      for (let k = 0; k < adet; k++) {
        if (r() > 0.45) continue;
        const t = r();
        const px = a[0] + (b[0] - a[0]) * t + (r() - 0.5) * kalinlik * 0.72;
        const py = a[1] + (b[1] - a[1]) * t + (r() - 0.5) * kalinlik * 0.72;
        const rr = kalinlik * (0.08 + r() * 0.12);
        ctx.fillRect(px - rr * 0.5, py - rr * 0.5, rr, rr);
      }
    }
  }
  ctx.restore();
}

/**
 * boya.js -> dolgu(resim, i) sonucunu taneli, yönlü taramalı pastel boya olarak çizer.
 */
export function pastelDolguCiz(ctx, alan, renkAdi, tohum = 1) {
  if (!alan || !alan.maske || alan.en <= 0 || alan.boy <= 0) return;
  const bilgi = RENKLER[renkAdi] ?? RENKLER.sari;
  const [R, G, B] = bilgi.rgb;
  const { x0, y0, hucre, en, boy, maske } = alan;

  // 1) Maske tuvali (hücre çözünürlüğünde; kenarlarda hafif kâğıt dişi tırtığı)
  const mTuval = document.createElement('canvas');
  mTuval.width = en;
  mTuval.height = boy;
  const mCtx = mTuval.getContext('2d');
  const img = mCtx.createImageData(en, boy);
  const d = img.data;
  const rnd = tohumluUretec(tohum * 131 + en * 17 + boy * 31);

  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      const idx = y * en + x;
      if (!maske[idx]) continue;

      // Kenar mı kontrol et
      const kenar =
        x === 0 || y === 0 || x === en - 1 || y === boy - 1 ||
        !maske[idx - 1] || !maske[idx + 1] || !maske[idx - en] || !maske[idx + en];

      // Kâğıt dişi + yönlü pastel tarama dalgası (sabit tohumlu, titremez)
      const g = rnd();
      const tarama = Math.sin((x * 0.55 + y * 0.85) * 1.15) * 0.5 + 0.5;
      if (kenar && g < 0.24) continue; // Kenarda hafif düzensizlik

      // Pastel pigment yoğunluğu
      const bosluk = g > 0.88 - tarama * 0.08;
      const alfa = bosluk
        ? Math.floor(95 + g * 80)
        : Math.floor(190 + tarama * 48 + g * 16);

      // Hafif koyu/açık mum dalgalanması
      const ton = (tarama - 0.5) * 20 + (g - 0.5) * 14;
      const p = idx * 4;
      d[p] = Math.max(0, Math.min(255, Math.round(R + ton)));
      d[p + 1] = Math.max(0, Math.min(255, Math.round(G + ton)));
      d[p + 2] = Math.max(0, Math.min(255, Math.round(B + ton)));
      d[p + 3] = Math.min(242, alfa);
    }
  }
  mCtx.putImageData(img, 0, 0);

  // 2) Yönlü pastel kalem tarama dokusu ekle (maske içinde)
  mCtx.save();
  mCtx.globalCompositeOperation = 'source-atop';
  mCtx.strokeStyle = bilgi.koyu;
  mCtx.lineCap = 'round';
  const aci = -0.58 + (rnd() - 0.5) * 0.16;
  const cos = Math.cos(aci);
  const sin = Math.sin(aci);
  const cap = Math.hypot(en, boy);
  const adim = Math.max(2.2, cap / 34);
  for (let s = -cap; s < cap; s += adim) {
    const kay = (rnd() - 0.5) * 1.4;
    mCtx.globalAlpha = 0.09 + rnd() * 0.16;
    mCtx.lineWidth = Math.max(1, adim * (0.35 + rnd() * 0.35));
    const cx = en * 0.5 - sin * (s + kay);
    const cy = boy * 0.5 + cos * (s + kay);
    mCtx.beginPath();
    mCtx.moveTo(cx - cos * cap, cy - sin * cap);
    mCtx.lineTo(cx + cos * cap, cy + sin * cap);
    mCtx.stroke();
  }
  // Kâğıt dişi delikleri (beyaz kâğıdın alttan görünmesi)
  const dis = mCtx.createPattern(kagitDisiAl(), 'repeat');
  if (dis) {
    mCtx.globalAlpha = 0.42;
    mCtx.fillStyle = dis;
    mCtx.fillRect(0, 0, en, boy);
  }
  mCtx.restore();

  // 3) Hedef tuvale dünya/sayfa koordinatlarında bas
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mTuval, x0, y0, en * hucre, boy * hucre);
  ctx.restore();
}

/**
 * iskelet.js'in döndürdüğü kaymalar dizisini okur: topla=0 toplu, topla=1 ayrı konum.
 */
function kaydirmaAl(isk, idx) {
  const liste = isk?.kaymalar ?? null;
  if (!Array.isArray(liste) || !liste[idx]) return { x: 0, y: 0 };
  const k = liste[idx];
  return { x: k.x || 0, y: k.y || 0 };
}

/**
 * Karakteri bir kez ekran dışı tuvale (isk.cizgiler uzayında, merkez 0,0) pişirir.
 * Sonra sahne her karede bu hazır sprite'ı dönüştürerek basar (titreme yok, 60 fps).
 */
export function karakterSpriteHazirla(resim, isk, { olcekPx = 3 } = {}) {
  const m = olcu(resim);
  const S = Math.max(isk?.S || m.S || 100, 1);
  const birim = isk?.olcek || (100 / S);
  const cx = isk?.cx ?? m.cx;
  const cy = isk?.cy ?? m.cy;
  const tohum = resimTohumu(resim);
  const kalin = isk?.kalinlik || Math.max(2.2, KALEM * birim);

  const cizgiler = isk?.cizgiler ?? (resim?.cizgiler ?? []).map((s) =>
    s.map(([px, py]) => [(px - cx) * birim, (py - cy) * birim]),
  );

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const s of cizgiler) {
    for (const [lx, ly] of s) {
      if (lx < minX) minX = lx;
      if (lx > maxX) maxX = lx;
      if (ly < minY) minY = ly;
      if (ly > maxY) maxY = ly;
    }
  }
  if (!Number.isFinite(minX)) {
    minX = -20; maxX = 20; minY = -20; maxY = 20;
  }

  const pay = Math.max(12, kalin * 2.2);
  const x0 = Math.floor(minX - pay);
  const y0 = Math.floor(minY - pay);
  const en = Math.max(24, Math.ceil(maxX - minX + pay * 2));
  const boy = Math.max(24, Math.ceil(maxY - minY + pay * 2));

  const tuval = document.createElement('canvas');
  tuval.width = Math.ceil(en * olcekPx);
  tuval.height = Math.ceil(boy * olcekPx);
  const ctx = tuval.getContext('2d');
  ctx.scale(olcekPx, olcekPx);
  ctx.translate(-x0, -y0);

  // Boya dolguları (toplanmış hâl: isk.cizgiler uzayına hizalı)
  const boyalar = resim?.boyalar ?? [];
  const dolgular = [];
  for (let i = 0; i < boyalar.length; i++) {
    const alan = dolgu(resim, i);
    if (!alan) continue;
    dolgular.push({ alan, renk: boyalar[i].renk, i });
    const k = kaydirmaAl(isk, Math.max(0, (boyalar[i].n ?? 1) - 1));
    const yerAlan = {
      ...alan,
      x0: (alan.x0 - cx) * birim - k.x,
      y0: (alan.y0 - cy) * birim - k.y,
      hucre: alan.hucre * birim,
    };
    pastelDolguCiz(ctx, yerAlan, boyalar[i].renk, tohum + i * 97);
  }

  // Mumsu çizgiler (isk.cizgiler zaten toplanmış ve 0,0 merkezli)
  for (let i = 0; i < cizgiler.length; i++) {
    mumsuCizgiCiz(ctx, cizgiler[i], {
      kalinlik: kalin,
      renk: '#1e1b18',
      tohum: tohum + i * 53 + 7,
      canli: false,
    });
  }

  // Ayrık parça var mı (doğuşta topla > 0 iken parçalar birleşir)
  let ayrikParcaVar = false;
  for (let i = 0; i < cizgiler.length; i++) {
    const k = kaydirmaAl(isk, i);
    if (Math.abs(k.x) > 0.5 || Math.abs(k.y) > 0.5) {
      ayrikParcaVar = true;
      break;
    }
  }

  return {
    tuval,
    x0,
    y0,
    en,
    boy,
    olcekPx,
    tohum,
    resim,
    isk,
    cizgiler,
    cx,
    cy,
    birim,
    kalin,
    dolgular,
    ayrikParcaVar,
  };
}

/**
 * Hazır karakter sprite'ını çizer; topla=0 toplu hâldir, topla>0 iken ayrık parçalar kaymış hâlde çizilir.
 */
export function karakterSpriteBas(ctx, sprite, topla = 0) {
  if (!sprite) return;
  if (topla <= 0.01 || !sprite.ayrikParcaVar) {
    ctx.drawImage(sprite.tuval, sprite.x0, sprite.y0, sprite.en, sprite.boy);
    return;
  }
  const { resim, isk, cizgiler, cx, cy, birim, kalin, tohum, dolgular } = sprite;
  for (const { alan, renk, i } of dolgular) {
    const b = resim.boyalar[i];
    const k = kaydirmaAl(isk, Math.max(0, (b.n ?? 1) - 1));
    const yerAlan = {
      ...alan,
      x0: (alan.x0 - cx) * birim - k.x * (1 - topla),
      y0: (alan.y0 - cy) * birim - k.y * (1 - topla),
      hucre: alan.hucre * birim,
    };
    pastelDolguCiz(ctx, yerAlan, renk, tohum + i * 97);
  }
  for (let i = 0; i < cizgiler.length; i++) {
    const k = kaydirmaAl(isk, i);
    const yerNoktalar = cizgiler[i].map(([lx, ly]) => [
      lx + k.x * topla,
      ly + k.y * topla,
    ]);
    mumsuCizgiCiz(ctx, yerNoktalar, {
      kalinlik: kalin,
      renk: '#1e1b18',
      tohum: tohum + i * 53 + 7,
      canli: true,
    });
  }
}

/**
 * Bir resmi çizim ekranı için (sayfa biriminde, boyalı ve mumsu) çizer.
 */
export function resimSayfadaCiz(ctx, resim, { canliSonIndex = -1, dolguOnbellek = null } = {}) {
  const tohum = resimTohumu(resim);
  const boyalar = resim?.boyalar ?? [];
  for (let i = 0; i < boyalar.length; i++) {
    const b = boyalar[i];
    let alan = dolguOnbellek?.get(b);
    if (alan === undefined) {
      alan = dolgu(resim, i);
      if (dolguOnbellek) dolguOnbellek.set(b, alan);
    }
    if (alan) pastelDolguCiz(ctx, alan, b.renk, tohum + i * 97);
  }
  const cizgiler = resim?.cizgiler ?? [];
  for (let i = 0; i < cizgiler.length; i++) {
    mumsuCizgiCiz(ctx, cizgiler[i], {
      kalinlik: KALEM,
      renk: '#1e1b18',
      tohum: tohum + i * 53 + 7,
      canli: i === canliSonIndex,
    });
  }
}
