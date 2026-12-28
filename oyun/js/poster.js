import { karakterSpriteBas } from './pastel.js';
import { yuzCiz } from './sahne.js';

function cizgiliKagitArkaPlan(ctx, en, boy) {
  ctx.fillStyle = '#fbf8f0';
  ctx.fillRect(0, 0, en, boy);

  // Hafif defter yatay çizgileri
  ctx.strokeStyle = 'rgba(82, 138, 204, 0.22)';
  ctx.lineWidth = 2.5;
  for (let y = 96; y < boy - 40; y += 54) {
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(en - 42, y);
    ctx.stroke();
  }

  // Sol kırmızı defter kenar çizgisi
  ctx.strokeStyle = 'rgba(216, 94, 102, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(118, 42);
  ctx.lineTo(118, boy - 42);
  ctx.stroke();

  // Çift elle çizilmiş çerçeve
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 7;
  ctx.strokeRect(36, 36, en - 72, boy - 72);
  ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, en - 100, boy - 100);

  // Köşe maskeleme bantları
  const bantlar = [
    [56, 46, -0.35],
    [en - 56, 46, 0.35],
    [56, boy - 46, 0.35],
    [en - 56, boy - 46, -0.35],
  ];
  for (const [x, y, a] of bantlar) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(232, 214, 174, 0.85)';
    ctx.strokeStyle = 'rgba(30, 27, 24, 0.35)';
    ctx.lineWidth = 2;
    ctx.fillRect(-52, -16, 104, 32);
    ctx.strokeRect(-52, -16, 104, 32);
    ctx.restore();
  }
}

function koseIsinlariCiz(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(239, 184, 41, 0.45)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r1 = i % 2 === 0 ? 190 : 215;
    const r2 = i % 2 === 0 ? 310 : 285;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    ctx.stroke();
  }
  ctx.restore();
}

function posterKarakterCiz(ctx, sprite, isk, huy, { x, y, olcek, aci, gozTip, bakX = 0 }) {
  if (!sprite) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aci);
  ctx.scale(olcek, olcek);

  // Bacaklar (iskeletin gerçek kalçalarından çıkar)
  ctx.strokeStyle = '#1e1b18';
  ctx.fillStyle = '#1e1b18';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const kalcalar = isk?.kalcalar ?? [{ x: -14, y: 24 }, { x: 14, y: 24 }];
  const bacakBoy = isk?.bacakBoy ?? 24;
  for (const k of kalcalar) {
    const ucY = k.y + bacakBoy * 0.82;
    const egim = gozTip === 'carpi' ? 8 : 0;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y);
    ctx.lineTo(k.x + egim, ucY);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(k.x + egim + 4, ucY, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  karakterSpriteBas(ctx, sprite, 0);
  yuzCiz(
    ctx,
    isk,
    {
      yon: 1,
      goz: {
        ac: [1, 1],
        bakX,
        bakY: gozTip === 'carpi' ? 0 : -0.1,
        tip: gozTip,
      },
    },
    huy,
  );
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
 * 1080x1350 güreş afişi üretir; gerçek maç skorunu, kazananı, kaybedeni ve raunt özetini basar.
 */
export function posterUret({
  kazananTaraf, // 'a' | 'b'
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

  // Üst şerit: KARALAMA GÜREŞİ
  ctx.save();
  ctx.fillStyle = '#df3f3a';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(140, 82, W - 280, 92, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbf8f0';
  ctx.font = '800 50px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KARALAMA GÜREŞİ', W / 2, 130);
  ctx.restore();

  // "ŞAMPİYON" etiketi (metin genişliğine göre taşmayan şerit)
  ctx.save();
  ctx.translate(W / 2, 224);
  ctx.rotate(-0.02);
  ctx.font = '800 32px "Shantell Sans", cursive, sans-serif';
  const etiketYazi = 'DEFTERİN ŞAMPİYONU';
  const etiketEn = Math.max(410, Math.ceil(ctx.measureText(etiketYazi).width) + 56);
  ctx.fillStyle = '#efb829';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-etiketEn / 2, -30, etiketEn, 60, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e1b18';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(etiketYazi, 0, 2);
  ctx.restore();

  // Kazananın arkasında pastel güneş ışınları
  koseIsinlariCiz(ctx, W * 0.5, 550);

  // Kazanan büyük ve gururlu
  posterKarakterCiz(ctx, kazanan.sprite, kazanan.isk, kazanan.huy, {
    x: W * 0.5,
    y: 550,
    olcek: 3.6,
    aci: -0.05,
    gozTip: 'acik',
    bakX: 0.2,
  });

  // Kazananın adı büyük
  ctx.save();
  const adBoy = satirSigdir(ctx, kazanan.ad, W - 180, 72);
  ctx.font = `800 ${adBoy}px "Shantell Sans", cursive, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#fbf8f0';
  ctx.strokeText(kazanan.ad, W / 2, 810);
  ctx.fillStyle = '#1e1b18';
  ctx.fillText(kazanan.ad, W / 2, 810);
  ctx.restore();

  // Skor damgası (sol altta)
  ctx.save();
  ctx.translate(275, 975);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#fff3c7';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-165, -74, 330, 148, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e1b18';
  ctx.font = '800 84px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${skorKazanan} — ${skorKaybeden}`, 0, -4);
  ctx.font = '700 24px "Shantell Sans", cursive, sans-serif';
  ctx.fillStyle = '#564f47';
  ctx.fillText(`vs ${kaybeden.ad}`, 0, 50);
  ctx.restore();

  // Kaybeden altta küçük ve yamuk (çarpı gözlü!)
  ctx.save();
  // Kaybedenin altında çizgili masa gölgesi
  ctx.fillStyle = 'rgba(30, 27, 24, 0.14)';
  ctx.beginPath();
  ctx.ellipse(765, 1052, 132, 22, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  posterKarakterCiz(ctx, kaybeden.sprite, kaybeden.isk, kaybeden.huy, {
    x: 760,
    y: 965,
    olcek: 1.95,
    aci: 1.18,
    gozTip: 'carpi',
    bakX: 0,
  });

  // Raunt özeti kutusu (en altta)
  ctx.save();
  ctx.fillStyle = '#f6efe1';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(96, 1110, W - 192, 166, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e1b18';
  ctx.font = '800 28px "Shantell Sans", cursive, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Maç özeti', 128, 1130);

  const gosterilecek = rauntlar.slice(-3);
  ctx.font = '600 25px "Shantell Sans", cursive, sans-serif';
  ctx.fillStyle = '#3c3630';
  gosterilecek.forEach((r, idx) => {
    const bitisSoz =
      r.bitis === 'dustu'
        ? 'masaya düştü'
        : r.bitis === 'sayfa'
          ? 'sayfa süpürdü'
          : 'berabere';
    const kazAd = r.kazanan === 'a' ? a.ad : r.kazanan === 'b' ? b.ad : 'Kimse';
    const satir = `${r.no}. Raunt: ${kazAd} — ${bitisSoz}`;
    ctx.fillText(satir, 128, 1170 + idx * 33, W - 256);
  });
  ctx.restore();

  const dataUrl = tuval.toDataURL('image/png');
  const blobPromise = new Promise((resolve) => tuval.toBlob(resolve, 'image/png'));
  return { tuval, dataUrl, blobPromise };
}
