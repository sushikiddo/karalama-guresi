// Hazır 5 karakter: elle çizilmiş hissi, göz/bacak yok (oyun takar), boyalı, mürekkep <= 8.
// Sayfa birimi: kısa kenar 250; koordinatlar 0.1 hassasiyetinde.

function yuv(n) {
  return Math.round(n * 10) / 10;
}

// Hafif el titremesiyle kapalı veya açık eğri üretici (belirli tohumlu)
function elCizgisi(noktalar, titreme = 1.1, tohum = 1) {
  let s = tohum >>> 0 || 1;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s / 4294967296) - 0.5;
  };
  const kapali =
    noktalar.length > 2 &&
    noktalar[0][0] === noktalar[noktalar.length - 1][0] &&
    noktalar[0][1] === noktalar[noktalar.length - 1][1];
  const cikti = noktalar.map(([x, y], i) => {
    const k = (i === 0 || i === noktalar.length - 1) ? 0 : 1;
    return [yuv(x + rnd() * titreme * k), yuv(y + rnd() * titreme * k)];
  });
  if (kapali) cikti[cikti.length - 1] = [...cikti[0]];
  return cikti;
}

function elips(cx, cy, rx, ry, adim = 18, tohum = 1, titreme = 1.4) {
  const pts = [];
  for (let i = 0; i <= adim; i++) {
    const a = (i / adim) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  pts[pts.length - 1] = [...pts[0]];
  return elCizgisi(pts, titreme, tohum);
}

// 1. Terlik Nene: topuzlu, geniş etekli teyze + öne fırlamaya hazır kocaman terlik (kırmızı kızgın)
const terlikNeneResim = {
  cizgiler: [
    // Gövde (tombul etek + omuz)
    elCizgisi([
      [92, 86], [108, 78], [134, 79], [149, 89],
      [158, 118], [168, 162], [160, 184], [125, 189],
      [84, 185], [75, 162], [83, 120], [92, 86],
    ], 1.6, 11),
    // Topuz (başın tepesinde yuvarlak topuz)
    elips(118, 63, 17, 14, 14, 12, 1.1),
    // Topuz tokası / şişi (sivri uç!)
    elCizgisi([[96, 56], [142, 69]], 0.8, 13),
    // Havaya kalkmış kocaman terlik (sağda öne uzanır)
    elCizgisi([
      [152, 118], [184, 108], [202, 116], [198, 131],
      [172, 137], [150, 132], [152, 118],
    ], 1.2, 14),
    // Terlik bandı
    elCizgisi([[165, 113], [169, 134]], 0.7, 15),
  ],
  boyalar: [
    { x: 120, y: 138, renk: 'kirmizi', n: 1 },
    { x: 118, y: 63, renk: 'siyah', n: 2 },
    { x: 178, y: 123, renk: 'sari', n: 4 },
  ],
};

// 2. Demli: ince belli Türk çay bardağı, klasik tabağı ve minik çay kaşığı
const demliResim = {
  cizgiler: [
    // İnce belli çay bardağı dış hat (kapalı)
    elCizgisi([
      [91, 66], [125, 63], [159, 66],
      [154, 88], [143, 112], [146, 134], [156, 156],
      [148, 170], [125, 174], [102, 170], [94, 156],
      [104, 134], [107, 112], [96, 88], [91, 66],
    ], 1.2, 21),
    // Çay yüzeyi çizgisi (bardak duvarına iyice değsin, sızmasın)
    elCizgisi([[91, 84], [125, 88], [158, 84]], 0.8, 22),
    // Çay tabağı (altında geniş yay)
    elCizgisi([
      [74, 172], [104, 168], [146, 168], [176, 172],
      [164, 186], [125, 191], [86, 186], [74, 172],
    ], 1.2, 23),
    // Bardaktan çıkan çay kaşığı sapı
    elCizgisi([[140, 84], [155, 53], [163, 55], [146, 85]], 0.7, 24),
  ],
  boyalar: [
    { x: 125, y: 130, renk: 'kirmizi', n: 2 },
    { x: 125, y: 179, renk: 'mavi', n: 3 },
  ],
};

// 3. Kıvırcık Patlıcan: tombiş kıvrık patlıcan + yeşil yapraklı başlık + kıvırcık yan tutam
const patlicanResim = {
  cizgiler: [
    // Patlıcan gövdesi (altta tombul, üstte kıvrık)
    elCizgisi([
      [112, 74], [136, 73], [150, 96], [160, 128],
      [163, 160], [148, 184], [118, 190], [89, 178],
      [81, 150], [92, 118], [104, 92], [112, 74],
    ], 1.5, 31),
    // Yeşil yapraklı taç (kapalı şapka)
    elCizgisi([
      [96, 82], [105, 62], [121, 56], [142, 62],
      [152, 82], [138, 76], [125, 88], [112, 76], [96, 82],
    ], 1.1, 32),
    // Kıvırcık sap tepede
    elCizgisi([[122, 56], [128, 44], [140, 44], [142, 53], [134, 56]], 0.7, 33),
    // Kıvırcık bıyık / bukle solda
    elCizgisi([[86, 118], [72, 113], [70, 125], [81, 129]], 0.7, 34),
  ],
  boyalar: [
    { x: 124, y: 140, renk: 'siyah', n: 1 },
    { x: 124, y: 69, renk: 'yesil', n: 2 },
  ],
};

// 4. Tek Çorap: yalnız, yamalı, lastik ağızlı çorap
const tekCorapResim = {
  cizgiler: [
    // Çorap dış hat (L biçimli, burun sağa uzanır)
    elCizgisi([
      [86, 62], [132, 62], [134, 122], [168, 134],
      [186, 152], [180, 174], [154, 182], [104, 176],
      [82, 158], [84, 112], [86, 62],
    ], 1.5, 41),
    // Üst lastik çizgisi (manşet — duvarlara iyice değer)
    elCizgisi([[82, 85], [136, 85]], 0.8, 42),
    // Burun bölmesi
    elCizgisi([[155, 128], [145, 183]], 0.8, 43),
    // Kare yama (ortada belirgin)
    elCizgisi([
      [96, 116], [120, 114], [122, 138], [98, 140], [96, 116],
    ], 0.9, 44),
    // Yama dikiş çizgileri (3 kısa dikiş)
    elCizgisi([[103, 112], [103, 119]], 0.4, 45),
    elCizgisi([[114, 136], [114, 143]], 0.4, 46),
  ],
  boyalar: [
    { x: 112, y: 158, renk: 'pembe', n: 3 },
    { x: 108, y: 73, renk: 'sari', n: 2 },
    { x: 168, y: 155, renk: 'mavi', n: 3 },
    { x: 109, y: 127, renk: 'yesil', n: 4 },
  ],
};

// 5. Simit Rıza: delikli halka simit, susam taneleri ve pala bıyık!
const simitRizaResim = {
  cizgiler: [
    // Dış halka
    elips(125, 124, 62, 60, 20, 51, 1.8),
    // İç delik
    elips(125, 124, 24, 23, 14, 52, 1.1),
    // Pala bıyık (simidin alt yarısında gururla kıvrılır)
    elCizgisi([
      [84, 146], [96, 156], [112, 152], [125, 147],
      [138, 152], [154, 156], [166, 146],
    ], 0.8, 53),
    // Susamlar (kısa çizgiler, mürekkep bütçesine sığar)
    [[96, 86], [102, 91]],
    [[124, 75], [131, 77]],
    [[151, 86], [156, 92]],
    [[169, 116], [171, 123]],
    [[79, 117], [81, 124]],
    [[112, 171], [119, 173]],
    [[136, 171], [143, 169]],
  ],
  boyalar: [
    { x: 125, y: 88, renk: 'sari', n: 2 },
  ],
};

export const KADRO = [
  {
    id: 'terlik-nene',
    ad: 'Terlik Nene',
    tanitim: 'Önce atar, sonra sorar.',
    egilim: { atil: 6, celme: 2, dur: 2 },
    resim: terlikNeneResim,
    ekler: [
      // Ek 1: öne uzanan oklava
      elCizgisi([[156, 148], [214, 140], [216, 147], [158, 155]], 0.8, 101),
      // Ek 2: topuzdan fırlayan sivri firkete
      elCizgisi([[130, 55], [168, 34], [162, 54]], 0.7, 102),
    ],
  },
  {
    id: 'demli',
    ad: 'Demli',
    tanitim: 'Sıcakken yanaşma, önce bekler.',
    egilim: { atil: 2, celme: 2, dur: 6 },
    resim: demliResim,
    ekler: [
      // Ek 1: kıvrılan buhar bulutu
      elCizgisi([[116, 60], [108, 45], [122, 34], [114, 22]], 0.7, 201),
      // Ek 2: tabak altına küp şeker desteği
      elCizgisi([[164, 166], [184, 166], [184, 184], [164, 184], [164, 166]], 0.6, 202),
    ],
  },
  {
    id: 'kivircik-patlican',
    ad: 'Kıvırcık Patlıcan',
    tanitim: 'Kıvrılır, alttan çelmeyi takar.',
    egilim: { atil: 2, celme: 6, dur: 2 },
    resim: patlicanResim,
    ekler: [
      // Ek 1: sağdan çıkan kıvrık çelme dalı
      elCizgisi([[158, 152], [188, 164], [196, 150], [182, 144]], 0.8, 301),
      // Ek 2: sivri yaprak dikeni
      elCizgisi([[146, 70], [184, 58], [154, 86]], 0.7, 302),
    ],
  },
  {
    id: 'tek-corap',
    ad: 'Tek Çorap',
    tanitim: 'Eşini ararken önüne gelene dalar.',
    egilim: { atil: 5, celme: 4, dur: 1 },
    resim: tekCorapResim,
    ekler: [
      // Ek 1: burunda sivri çengelli iğne
      elCizgisi([[182, 154], [214, 150], [188, 168]], 0.7, 401),
      // Ek 2: topuğa kocaman ağır yama
      elCizgisi([[68, 142], [90, 142], [90, 174], [68, 174], [68, 142]], 0.7, 402),
    ],
  },
  {
    id: 'simit-riza',
    ad: 'Simit Rıza',
    tanitim: 'Bıyığını burar, pusuda bekler.',
    egilim: { atil: 2, celme: 3, dur: 5 },
    resim: simitRizaResim,
    ekler: [
      // Ek 1: sağa uzanan ekstra bıyık ucu
      elCizgisi([[164, 147], [198, 134], [182, 156]], 0.7, 501),
      // Ek 2: başa küçük kasket siperi
      elCizgisi([[96, 68], [134, 56], [176, 66], [148, 72]], 0.7, 502),
    ],
  },
];

export function resimKopyala(resim) {
  return {
    cizgiler: (resim.cizgiler ?? []).map((c) => c.map((p) => [p[0], p[1]])),
    boyalar: (resim.boyalar ?? []).map((b) => ({ ...b })),
  };
}
