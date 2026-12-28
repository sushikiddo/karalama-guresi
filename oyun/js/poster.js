import { karakterSpriteBas, pastelSekilBoya, mumsuCizgiCiz, elCokgenNoktalari } from './pastel.js';
import { kolCiz, yuzCiz } from './sahne.js';
import { hamleVitrini } from './koreografi.js';

function cizgiliKagitArkaPlan(ctx, en, boy) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, en, boy);

  // Defter yatay mavi çizgileri
  ctx.strokeStyle = 'rgba(78, 134, 206, 0.22)';
  ctx.lineWidth = 2.5;
  for (let y = 96; y < boy - 40; y += 54) {
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(en - 42, y);
    ctx.stroke();
  }

  // Sol kırmızı defter kenar çizgisi
  ctx.strokeStyle = 'rgba(222, 92, 100, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(118, 42);
  ctx.lineTo(118, boy - 42);
  ctx.stroke();

  // Elle çizilmiş mumsu çerçeve (düz kenarlı, hafif el titremeli)
  mumsuCizgiCiz(
    ctx,
    elCokgenNoktalari([[38, 38], [en - 38, 38], [en - 38, boy - 38], [38, boy - 38], [38, 38]], 48, 2.4, 901),
    { kalinlik: 6.5, renk: '#1e1b18', tohum: 901, alfa: 0.92 },
  );

  // Köşe maskeleme bantları
  const bantlar = [
    [58, 48, -0.35],
    [en - 58, 48, 0.35],
    [58, boy - 48, 0.35],
    [en - 58, boy - 48, -0.35],
  ];
  for (let i = 0; i < bantlar.length; i++) {
    const [x, y, a] = bantlar[i];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    pastelSekilBoya(
      ctx,
      (c) => c.rect(-52, -16, 104, 32),
      'acik',
      { tohum: 910 + i, alfa: 0.88, adim: 5, sinir: { x: -56, y: -20, w: 112, h: 40 }, kenarCiz: true, kenarRenk: 'rgba(30,27,24,0.35)', kenarKalinlik: 1.8 },
    );
    ctx.restore();
  }
}

function koseIsinlariCiz(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r1 = i % 2 === 0 ? 185 : 210;
    const r2 = i % 2 === 0 ? 315 : 280;
    mumsuCizgiCiz(
      ctx,
      [[Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a) * r2, Math.sin(a) * r2]],
      { kalinlik: 9, renk: '#f4c030', tohum: 920 + i, alfa: 0.52 },
    );
  }
  ctx.restore();
}

function sersemYildizlarCiz(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const yildiz = (sx, sy, r, renk) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = renk;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.42;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  yildiz(-56, -86, 18, '#f4c030');
  yildiz(12, -102, 14, '#e24640');
  yildiz(64, -74, 16, '#3882d4');
  ctx.restore();
}

function posterKarakterCiz(ctx, sprite, isk, huy, { x, y, olcek, aci, hal, gozTip, bakX = 0, taraf }) {
  if (!sprite) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aci);
  ctx.scale(olcek, olcek);

  const kollar = hamleVitrini(isk, hal === 'yatik' ? 'yatik' : 'sevinc');
  const posterKolu = (i) => {
    ctx.save();
    ctx.translate(-kollar.x, -kollar.y);
    ctx.rotate(-kollar.aci);
    kolCiz(ctx, kollar.kol[i], isk.elBoy, 1, i === 0, taraf === 'a' ? 1 : -1);
    ctx.restore();
  };
  posterKolu(0);

  // Bacaklar (iskeletin gerçek kalçalarından çıkar)
  ctx.strokeStyle = '#1e1b18';
  ctx.fillStyle = '#1e1b18';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const kalcalar = isk?.kalcalar ?? [{ x: -14, y: 24 }, { x: 14, y: 24 }];
  const bacakBoy = isk?.bacakBoy ?? 24;
  for (let i = 0; i < kalcalar.length; i++) {
    const k = kalcalar[i];
    const ucY = k.y + bacakBoy * (hal === 'yatik' ? 0.72 : 0.85);
    const egim = hal === 'yatik' ? (i === 0 ? -9 : 11) : 0;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y);
    ctx.lineTo(k.x + egim, ucY);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(k.x + egim + 4, ucY, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  karakterSpriteBas(ctx, sprite, 1);
  yuzCiz(
    ctx,
    isk,
    {
      yon: 1,
      hal,
      goz: {
        ac: [1, 1],
        bakX,
        bakY: hal === 'yatik' ? 0 : -0.1,
        tip: gozTip,
      },
    },
    huy,
  );
  posterKolu(1);
  ctx.restore();
}

function satirSigdir(ctx, metin, maxEn, basFont) {
  let boy = basFont;
  while (boy > 28) {
    ctx.font = `800 ${boy}px "Shantell Sans", cursive, sans-serif`;
    if (ctx.measureText(metin).width <= maxEn) return boy;
    boy -= 4;
  }
  return boy;
}

/**
 * 1080x1350 güreş afişi: beyaz çizgili defter kâğıdı, pastel başlık lekesi,
 * sevinçli büyük kazanan, altta daha büyük ve komik (dili dışarıda, yıldızlı) kaybeden,
 * iri okunaklı maç özeti + belirleyici sebep cümlesi.
 */
export function posterUret({
  kazananTaraf,
  a,
  b,
  skor,
  rauntlar = [],
}) {
  const W = 1080;
  const H = 1350;
  const tuval = document.createElement('canvas');
  tuval.width = W;
  tuval.height = H;
  const ctx = tuval.getContext('2d');

  const kazanan = kazananTaraf === 'a' ? a : b;
  const kaybeden = kazananTaraf === 'a' ? b : a;
  const skorKazanan = kazananTaraf === 'a' ? skor.a : skor.b;
  const skorKaybeden = kazananTaraf === 'a' ? skor.b : skor.a;

  cizgiliKagitArkaPlan(ctx, W, H);

  // Üst pastel kırmızı başlık lekesi
  pastelSekilBoya(
    ctx,
    (c) => {
      c.moveTo(148, 86);
      c.quadraticCurveTo(W / 2, 74, W - 148, 88);
      c.quadraticCurveTo(W - 134, 130, W - 150, 174);
      c.quadraticCurveTo(W / 2, 184, 150, 172);
      c.quadraticCurveTo(134, 128, 148, 86);
      c.closePath();
    },
    'kirmizi',
    { tohum: 930, alfa: 0.92, adim: 7, sinir: { x: 120, y: 68, w: W - 240, h: 124 } },
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KARALAMA GÜREŞİ', W / 2, 131);

  // Sarı pastel "DEFTERİN ŞAMPİYONU" şeridi
  ctx.save();
  ctx.translate(W / 2, 224);
  ctx.rotate(-0.018);
  pastelSekilBoya(
    ctx,
    (c) => c.roundRect(-245, -30, 490, 62, 18),
    'sari',
    { tohum: 931, alfa: 0.92, adim: 6, sinir: { x: -250, y: -35, w: 500, h: 72 } },
  );
  ctx.fillStyle = '#1e1b18';
  ctx.font = '800 34px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEFTERİN ŞAMPİYONU', 0, 2);
  ctx.restore();

  // Kazananın arkasında pastel güneş ışınları
  koseIsinlariCiz(ctx, W * 0.5, 515);

  // Kazanan büyük ve sevinçli!
  posterKarakterCiz(ctx, kazanan.sprite, kazanan.isk, kazanan.huy, {
    x: W * 0.5,
    y: 515,
    olcek: 3.45,
    aci: -0.05,
    hal: 'sevinc',
    taraf: kazananTaraf,
    gozTip: 'acik',
    bakX: 0.2,
  });

  // Kazananın adı kocaman el yazısıyla
  ctx.save();
  const adBoy = satirSigdir(ctx, kazanan.ad, W - 160, 74);
  ctx.font = `800 ${adBoy}px "Shantell Sans", cursive, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(kazanan.ad, W / 2, 760);
  ctx.fillStyle = '#1e1b18';
  ctx.fillText(kazanan.ad, W / 2, 760);
  ctx.restore();

  // Skor (sol altta sarı pastel leke üstünde)
  ctx.save();
  ctx.translate(278, 935);
  ctx.rotate(-0.05);
  pastelSekilBoya(
    ctx,
    (c) => c.roundRect(-175, -78, 350, 156, 26),
    'acikSari',
    { tohum: 932, alfa: 0.92, adim: 6, sinir: { x: -180, y: -82, w: 360, h: 164 } },
  );
  ctx.fillStyle = '#1e1b18';
  ctx.font = '800 88px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${skorKazanan} — ${skorKaybeden}`, 0, -10);
  ctx.font = '700 28px "Shantell Sans", cursive, sans-serif';
  ctx.fillStyle = '#4a433c';
  ctx.fillText(`rakip: ${kaybeden.ad}`, 0, 50);
  ctx.restore();

  // Kaybeden altta DAHA BÜYÜK ve KOMİK: yamuk yatmış, çarpı gözlü, dili dışarıda, yıldızlı!
  ctx.save();
  ctx.fillStyle = 'rgba(30, 27, 24, 0.13)';
  ctx.beginPath();
  ctx.ellipse(755, 1028, 170, 26, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  posterKarakterCiz(ctx, kaybeden.sprite, kaybeden.isk, kaybeden.huy, {
    x: 750,
    y: 928,
    olcek: 2.55,
    aci: 1.24,
    hal: 'yatik',
    taraf: kazananTaraf === 'a' ? 'b' : 'a',
    gozTip: 'carpi',
    bakX: 0,
  });
  sersemYildizlarCiz(ctx, 745, 920);

  // Maç özeti: büyük, okunaklı, her rauntta belirleyici sebep cümlesiyle!
  ctx.save();
  pastelSekilBoya(
    ctx,
    (c) => c.roundRect(76, 1068, W - 152, 222, 22),
    'acik',
    { tohum: 933, alfa: 0.62, adim: 8, sinir: { x: 70, y: 1062, w: W - 140, h: 234 }, kenarCiz: true, kenarRenk: 'rgba(30,27,24,0.45)', kenarKalinlik: 2.8 },
  );

  ctx.fillStyle = '#1e1b18';
  ctx.font = '800 34px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Maç özeti', 106, 1086);

  const gosterilecek = rauntlar.slice(-3);
  ctx.font = '700 28px "Shantell Sans", cursive, sans-serif';
  ctx.fillStyle = '#26221e';
  gosterilecek.forEach((r, idx) => {
    const bitisSoz =
      r.bitis === 'dustu'
        ? 'masaya düştü'
        : r.bitis === 'sayfa'
          ? 'sayfa süpürdü'
          : 'berabere';
    const kazAd = r.kazanan === 'a' ? a.ad : r.kazanan === 'b' ? b.ad : 'Kimse';
    const sebepEk = r.sebep ? ` · ${r.sebep}` : '';
    const satir = `${r.no}. Raunt: ${kazAd} — ${bitisSoz}${sebepEk}`;
    ctx.fillText(satir, 106, 1138 + idx * 46, W - 212);
  });
  ctx.restore();

  const dataUrl = tuval.toDataURL('image/png');
  const blobPromise = new Promise((resolve) => tuval.toBlob(resolve, 'image/png'));
  return { tuval, dataUrl, blobPromise };
}
