import { KALEM, olcu } from './sekil.js';
import { dolgu } from './boya.js';

export const RENKLER = {
  kirmizi: { hex: '#e24640', rgb: [226, 70, 64], koyu: '#b52b26', ad: 'Kırmızı' },
  sari:    { hex: '#f4c030', rgb: [244, 192, 48], koyu: '#c99310', ad: 'Sarı' },
  mavi:    { hex: '#3882d4', rgb: [56, 130, 212], koyu: '#21589c', ad: 'Mavi' },
  yesil:   { hex: '#41a659', rgb: [65, 166, 89], koyu: '#26753a', ad: 'Yeşil' },
  pembe:   { hex: '#ea6c9c', rgb: [234, 108, 156], koyu: '#bf3e72', ad: 'Pembe' },
  siyah:   { hex: '#2e2b29', rgb: [46, 43, 41], koyu: '#171514', ad: 'Siyah' },
};

const EKSTRA_RENK = {
  gok:     { hex: '#8ec5f0', rgb: [142, 197, 240], koyu: '#5ea1da' },
  bulut:   { hex: '#ffffff', rgb: [255, 255, 255], koyu: '#8eb8e0' },
  cimen:   { hex: '#86cb7c', rgb: [134, 203, 124], koyu: '#4e9c4a' },
  tepe:    { hex: '#a8d994', rgb: [168, 217, 148], koyu: '#6aa95e' },
  gunes:   { hex: '#f9d24a', rgb: [249, 210, 74], koyu: '#e2981e' },
  masa:    { hex: '#d3a068', rgb: [211, 160, 104], koyu: '#9f6c38' },
  masaKoyu:{ hex: '#b68149', rgb: [182, 129, 73], koyu: '#7d4f23' },
  kapak:   { hex: '#3e6da3', rgb: [62, 109, 163], koyu: '#264770' },
  acik:    { hex: '#ece6da', rgb: [236, 230, 218], koyu: '#bcb29f' },
  acikSari:{ hex: '#fde99b', rgb: [253, 233, 155], koyu: '#d8b448' },
  acikMavi:{ hex: '#d8ecfc', rgb: [216, 236, 252], koyu: '#87b7e3' },
  acikKirm:{ hex: '#fbd8d5', rgb: [251, 216, 213], koyu: '#e28f88' },
  acikYes: { hex: '#d8f1dc', rgb: [216, 241, 220], koyu: '#8bc996' },
};

export function renkBilgi(ad) {
  return RENKLER[ad] ?? EKSTRA_RENK[ad] ?? RENKLER.sari;
}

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
let _boyaliMaskeler = new WeakMap(); // maske -> { anahtar, tuval }: aynı dolgu her karede yeniden boyanmaz

/** Tarayıcı grafik belleğini kaybederse pişmiş dokular da silinir; yeniden üretilsinler. */
export function pastelBellegiUnut() {
  _disTuval = null;
  _boyaliMaskeler = new WeakMap();
}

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
  // Beyaz kâğıt dişi: mumsu pastelin arasından görünen minik beyaz lif boşlukları
  for (let y = 0; y < b; y++) {
    for (let x = 0; x < b; x++) {
      const idx = (y * b + x) * 4;
      const g = r();
      const lif = ((x * 3 + y * 5) % 11 === 0) ? 0.14 : 0;
      const deger = g + lif;
      d[idx] = 255;
      d[idx + 1] = 255;
      d[idx + 2] = 255;
      d[idx + 3] = deger > 0.80 ? Math.min(255, Math.floor((deger - 0.80) * 1050)) : 0;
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
 * Düz kenarlı elle çizilmiş çokgen/dikdörtgen (köşeleri ovalleştirmez, hafif el titremesi verir).
 */
export function elCokgenNoktalari(koseler, adimBoy = 24, titreme = 1.1, tohum = 1) {
  const rnd = tohumluUretec(tohum);
  const sonuc = [];
  for (let i = 0; i < koseler.length - 1; i++) {
    const [ax, ay] = koseler[i];
    const [bx, by] = koseler[i + 1];
    const mes = Math.hypot(bx - ax, by - ay);
    const n = Math.max(2, Math.ceil(mes / adimBoy));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const w = k === 0 ? 0 : titreme;
      sonuc.push([
        ax + (bx - ax) * t + (rnd() - 0.5) * w,
        ay + (by - ay) * t + (rnd() - 0.5) * w,
      ]);
    }
  }
  const son = koseler[koseler.length - 1];
  sonuc.push([son[0], son[1]]);
  return sonuc;
}

/**
 * Mumsu pastel kalem çizgisi.
 */
export function mumsuCizgiCiz(ctx, noktalar, {
  kalinlik = KALEM,
  renk = '#1e1b18',
  tohum = 1,
  canli = false,
  alfa = 0.94,
} = {}) {
  if (!noktalar || noktalar.length === 0) return;
  const r = tohumluUretec(tohum);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = renk;

  if (noktalar.length === 1) {
    const [x, y] = noktalar[0];
    ctx.globalAlpha = alfa;
    ctx.fillStyle = renk;
    ctx.beginPath();
    ctx.arc(x, y, kalinlik * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.globalAlpha = alfa;
  ctx.lineWidth = kalinlik;
  ctx.beginPath();
  yumusakYol(ctx, noktalar);
  ctx.stroke();

  if (!canli) {
    ctx.globalAlpha = alfa * 0.38;
    ctx.lineWidth = kalinlik * 1.15;
    ctx.beginPath();
    yumusakYol(ctx, noktalar, (r() - 0.5) * kalinlik * 0.26, (r() - 0.5) * kalinlik * 0.26);
    ctx.stroke();

    ctx.globalAlpha = 0.30;
    ctx.fillStyle = '#ffffff';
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
        const rr = kalinlik * (0.08 + r() * 0.13);
        ctx.fillRect(px - rr * 0.5, py - rr * 0.5, rr, rr);
      }
    }
  }
  ctx.restore();
}

/**
 * Herhangi bir kapalı poligonu / şekli gerçek taneli pastel karalamayla boyar.
 * Sahne arka planı (gök, tepe, güneş, bulut, masa, defter) ve afiş için bir kez pişirilerek kullanılır.
 */
export function pastelSekilBoya(ctx, yolFn, renkAdi, {
  tohum = 1,
  alfa = 0.88,
  aci = -0.52,
  adim = 6,
  sinir = null, // {x, y, w, h}
  kenarCiz = false,
  kenarRenk = '#1e1b18',
  kenarKalinlik = 2.2,
} = {}) {
  const bilgi = renkBilgi(renkAdi);
  const rnd = tohumluUretec(tohum);
  const kutu = sinir ?? { x: -400, y: -400, w: 800, h: 800 };

  ctx.save();
  ctx.beginPath();
  yolFn(ctx);
  ctx.clip();

  // 1) Alt yumuşak mum tabanı
  ctx.globalAlpha = alfa * 0.78;
  ctx.fillStyle = bilgi.hex;
  ctx.fillRect(kutu.x, kutu.y, kutu.w, kutu.h);

  // 2) Yönlü karalama şeritleri (elle boyanmış gibi kat kat pastel darbesi)
  const cos = Math.cos(aci);
  const sin = Math.sin(aci);
  const cx = kutu.x + kutu.w * 0.5;
  const cy = kutu.y + kutu.h * 0.5;
  const cap = Math.hypot(kutu.w, kutu.h) * 0.65;
  ctx.lineCap = 'round';
  for (let s = -cap; s < cap; s += adim) {
    const kay = (rnd() - 0.5) * adim * 0.6;
    ctx.strokeStyle = rnd() > 0.42 ? bilgi.hex : bilgi.koyu;
    ctx.globalAlpha = alfa * (0.14 + rnd() * 0.24);
    ctx.lineWidth = adim * (0.55 + rnd() * 0.65);
    const ox = cx - sin * (s + kay);
    const oy = cy + cos * (s + kay);
    const j1 = (rnd() - 0.5) * adim;
    const j2 = (rnd() - 0.5) * adim;
    ctx.beginPath();
    ctx.moveTo(ox - cos * cap, oy - sin * cap + j1);
    ctx.lineTo(ox + cos * cap, oy + sin * cap + j2);
    ctx.stroke();
  }

  // 3) Kâğıt dişi (beyaz kâğıdın alttan pürüzlü görünmesi)
  const dis = ctx.createPattern(kagitDisiAl(), 'repeat');
  if (dis) {
    ctx.globalAlpha = 0.56;
    ctx.fillStyle = dis;
    ctx.fillRect(kutu.x, kutu.y, kutu.w, kutu.h);
  }
  ctx.restore();

  // İstenirse elle çizilmiş eğri mum kenar
  if (kenarCiz) {
    ctx.save();
    ctx.strokeStyle = kenarRenk;
    ctx.lineWidth = kenarKalinlik;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    yolFn(ctx);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Düğmeler ve vurgular için bir kez üretilen düzensiz kenarlı pastel karalama lekesi (dataURL).
 */
export function pastelLekeUret({
  renk = 'sari',
  en = 280,
  boy = 88,
  tohum = 11,
  alfa = 0.9,
  kenarCiz = false,
  kesikli = false,
} = {}) {
  const tuval = document.createElement('canvas');
  tuval.width = en;
  tuval.height = boy;
  const ctx = tuval.getContext('2d');
  const rnd = tohumluUretec(tohum);
  const bilgi = renkBilgi(renk);

  const payX = 11;
  const payY = 9;
  const noktalar = [];
  const xSol = payX;
  const xSag = en - payX;
  const yUst = payY;
  const yAlt = boy - payY;

  // Düzensiz, el yapımı pastel boya lekesi çevresi
  const ustAdim = 10;
  for (let i = 0; i <= ustAdim; i++) {
    const t = i / ustAdim;
    const x = xSol + (xSag - xSol) * t + (rnd() - 0.5) * 4;
    const kavis = Math.sin(t * Math.PI) * -2.2;
    noktalar.push([x, yUst + kavis + (rnd() - 0.5) * 5.2]);
  }
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    noktalar.push([xSag + (rnd() - 0.5) * 6.5, yUst + (yAlt - yUst) * t]);
  }
  for (let i = ustAdim; i >= 0; i--) {
    const t = i / ustAdim;
    const x = xSol + (xSag - xSol) * t + (rnd() - 0.5) * 4;
    const kavis = Math.sin(t * Math.PI) * 2.2;
    noktalar.push([x, yAlt + kavis + (rnd() - 0.5) * 5.2]);
  }
  for (let i = 3; i >= 1; i--) {
    const t = i / 4;
    noktalar.push([xSol + (rnd() - 0.5) * 6.5, yUst + (yAlt - yUst) * t]);
  }
  noktalar.push([...noktalar[0]]);

  if (!kesikli) {
    // Altına kâğıt: sahnenin üstündeki düğmeden arkadaki seyirci görünmesin.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    yumusakYol(ctx, noktalar);
    ctx.closePath();
    ctx.fill();
    pastelSekilBoya(
      ctx,
      (c) => {
        yumusakYol(c, noktalar);
        c.closePath();
      },
      renk,
      {
        tohum: tohum + 37,
        alfa,
        aci: -0.22 + (rnd() - 0.5) * 0.14,
        adim: 5.5,
        sinir: { x: 0, y: 0, w: en, h: boy },
      },
    );

    // Kenarlarda dışarı taşan birkaç yumuşak pastel tarama ucu
    ctx.save();
    ctx.strokeStyle = bilgi.hex;
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const y = yUst + 4 + rnd() * (yAlt - yUst - 8);
      const x1 = xSol - 4 + rnd() * 14;
      const x2 = xSag + 4 - rnd() * 14;
      ctx.globalAlpha = 0.22 + rnd() * 0.22;
      ctx.lineWidth = 4 + rnd() * 5;
      ctx.beginPath();
      ctx.moveTo(x1, y + (rnd() - 0.5) * 4);
      ctx.lineTo(x2, y + (rnd() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (kenarCiz || kesikli) {
    ctx.save();
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = kesikli ? 2.6 : 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (kesikli) ctx.setLineDash([8, 7]);
    ctx.globalAlpha = kesikli ? 0.65 : 0.72;
    ctx.beginPath();
    yumusakYol(ctx, noktalar);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  return tuval.toDataURL('image/png');
}

let _lekelerKuruldu = false;
/**
 * Arayüz düğmeleri için pastel boya lekelerini uygulama açılışında bir kez üretip CSS değişkenlerine yazar.
 */
export function pastelArayuzLekeleriKur() {
  if (_lekelerKuruldu || typeof document === 'undefined') return;
  _lekelerKuruldu = true;
  const r = document.documentElement.style;
  const set = (ad, opts) => r.setProperty(ad, `url("${pastelLekeUret(opts)}")`);
  set('--leke-sari', { renk: 'sari', en: 300, boy: 96, tohum: 101, alfa: 0.92 });
  set('--leke-acik', { renk: 'acik', en: 300, boy: 96, tohum: 202, alfa: 0.85, kenarCiz: true });
  set('--leke-mavi', { renk: 'acikMavi', en: 220, boy: 230, tohum: 303, alfa: 0.92 });
  set('--leke-kirmizi', { renk: 'acikKirm', en: 220, boy: 230, tohum: 404, alfa: 0.92 });
  set('--leke-yesil', { renk: 'acikYes', en: 220, boy: 230, tohum: 505, alfa: 0.92 });
  set('--leke-yuva', { renk: 'acik', en: 160, boy: 86, tohum: 606, kesikli: true });
  set('--leke-yuva-dolu', { renk: 'acikSari', en: 160, boy: 86, tohum: 707, alfa: 0.94, kenarCiz: true });
  set('--leke-kare', { renk: 'acik', en: 96, boy: 96, tohum: 808, alfa: 0.78, kenarCiz: true });
  set('--leke-kare-sari', { renk: 'sari', en: 96, boy: 96, tohum: 909, alfa: 0.9 });
}

/**
 * boya.js -> dolgu(resim, i) sonucunu taneli, yönlü taramalı pastel boya olarak çizer.
 */
export function pastelDolguCiz(ctx, alan, renkAdi, tohum = 1) {
  if (!alan || !alan.maske || alan.en <= 0 || alan.boy <= 0) return;
  const { x0, y0, hucre, en, boy, maske } = alan;
  const anahtar = `${renkAdi}:${tohum}`;
  let boyali = _boyaliMaskeler.get(maske);
  if (boyali?.anahtar !== anahtar) {
    boyali = { anahtar, tuval: maskeBoya(alan, renkAdi, tohum) };
    _boyaliMaskeler.set(maske, boyali);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(boyali.tuval, x0, y0, en * hucre, boy * hucre);
  ctx.restore();
}

function maskeBoya({ en, boy, maske }, renkAdi, tohum) {
  const bilgi = renkBilgi(renkAdi);
  const [R, G, B] = bilgi.rgb;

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

      const kenar =
        x === 0 || y === 0 || x === en - 1 || y === boy - 1 ||
        !maske[idx - 1] || !maske[idx + 1] || !maske[idx - en] || !maske[idx + en];

      const g = rnd();
      const tarama = Math.sin((x * 0.55 + y * 0.85) * 1.15) * 0.5 + 0.5;
      if (kenar && g < 0.24) continue;

      const bosluk = g > 0.87 - tarama * 0.08;
      const alfa = bosluk
        ? Math.floor(92 + g * 80)
        : Math.floor(194 + tarama * 46 + g * 15);

      const ton = (tarama - 0.5) * 20 + (g - 0.5) * 14;
      const p = idx * 4;
      // Kâğıt beyazıyla karıştırılıp opak yazılır; yoksa karakterin içinden arka plan görünür.
      const a = Math.min(242, alfa) / 255;
      d[p] = Math.round((R + ton) * a + 255 * (1 - a));
      d[p + 1] = Math.round((G + ton) * a + 255 * (1 - a));
      d[p + 2] = Math.round((B + ton) * a + 255 * (1 - a));
      d[p + 3] = 255;
    }
  }
  mCtx.putImageData(img, 0, 0);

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
  const dis = mCtx.createPattern(kagitDisiAl(), 'repeat');
  if (dis) {
    mCtx.globalAlpha = 0.44;
    mCtx.fillStyle = dis;
    mCtx.fillRect(0, 0, en, boy);
  }
  mCtx.restore();
  return mTuval;
}

function cizgiKaydirmaAl(isk, idx) {
  const liste = isk?.kaydirmalar ?? isk?.kaymalar ?? null;
  if (!Array.isArray(liste) || !liste[idx]) return { x: 0, y: 0 };
  return { x: liste[idx].x || 0, y: liste[idx].y || 0 };
}

function boyaKaydirmaAl(isk, boyaIdx, boya) {
  // Sol'un eklediği boyaKaymalar (boyalar ile aynı sırada) öncelikli; yoksa eski yola düşer
  if (Array.isArray(isk?.boyaKaymalar) && isk.boyaKaymalar[boyaIdx]) {
    const k = isk.boyaKaymalar[boyaIdx];
    return { x: k.x || 0, y: k.y || 0 };
  }
  return cizgiKaydirmaAl(isk, Math.max(0, (boya?.n ?? 1) - 1));
}

/**
 * Karakteri bir kez ekran dışı tuvale (isk.cizgiler uzayında, merkez 0,0) pişirir.
 * topla=1: toplanmış hâl (isk.cizgiler), topla=0: ilk çizildiği ayrık hâl.
 */
export function karakterSpriteHazirla(resim, isk, { olcekPx = 3 } = {}) {
  const m = olcu(resim);
  const S = Math.max(isk?.S || m.S || 100, 1);
  const birim = isk?.olcek || (100 / S);
  // Ham çizim merkezi (olcu(resim).cx/cy), isk.kaydirmalar/boyaKaymalar bunun üzerinden toplanmış merkeze taşır
  const hamCx = m.cx;
  const hamCy = m.cy;
  const tohum = resimTohumu(resim);
  const kalin = isk?.kalinlik || Math.max(2.2, KALEM * birim);

  const cizgiler = isk?.cizgiler ?? (resim?.cizgiler ?? []).map((s) =>
    s.map(([px, py]) => [(px - hamCx) * birim, (py - hamCy) * birim]),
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

  const boyalar = resim?.boyalar ?? [];
  const dolgular = [];
  for (let i = 0; i < boyalar.length; i++) {
    const alan = dolgu(resim, i);
    if (!alan) continue;
    dolgular.push({ alan, renk: boyalar[i].renk, i });
    const k = boyaKaydirmaAl(isk, i, boyalar[i]);
    const yerAlan = {
      ...alan,
      x0: (alan.x0 - hamCx) * birim + k.x,
      y0: (alan.y0 - hamCy) * birim + k.y,
      hucre: alan.hucre * birim,
    };
    pastelDolguCiz(ctx, yerAlan, boyalar[i].renk, tohum + i * 97);
  }

  for (let i = 0; i < cizgiler.length; i++) {
    mumsuCizgiCiz(ctx, cizgiler[i], {
      kalinlik: kalin,
      renk: '#1e1b18',
      tohum: tohum + i * 53 + 7,
      canli: false,
    });
  }

  let ayrikParcaVar = false;
  for (let i = 0; i < cizgiler.length; i++) {
    const k = cizgiKaydirmaAl(isk, i);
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
    hamCx,
    hamCy,
    birim,
    kalin,
    dolgular,
    ayrikParcaVar,
  };
}

/**
 * Hazır karakter sprite'ını çizer; topla=1 toplanmış (hazır sprite), topla<1 doğuşta parçalar birleşir.
 */
export function karakterSpriteBas(ctx, sprite, topla = 1) {
  if (!sprite) return;
  if (topla >= 0.99 || !sprite.ayrikParcaVar) {
    ctx.drawImage(sprite.tuval, sprite.x0, sprite.y0, sprite.en, sprite.boy);
    return;
  }
  const { resim, isk, cizgiler, hamCx, hamCy, birim, kalin, tohum, dolgular } = sprite;
  const geri = 1 - topla;
  for (const { alan, renk, i } of dolgular) {
    const b = resim.boyalar[i];
    const k = boyaKaydirmaAl(isk, i, b);
    const yerAlan = {
      ...alan,
      x0: (alan.x0 - hamCx) * birim + k.x * topla,
      y0: (alan.y0 - hamCy) * birim + k.y * topla,
      hucre: alan.hucre * birim,
    };
    pastelDolguCiz(ctx, yerAlan, renk, tohum + i * 97);
  }
  for (let i = 0; i < cizgiler.length; i++) {
    const k = cizgiKaydirmaAl(isk, i);
    const yerNoktalar = cizgiler[i].map(([lx, ly]) => [
      lx - k.x * geri,
      ly - k.y * geri,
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
