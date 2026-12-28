// Hazır 5 karakter: elle çizilmiş hissi, göz/bacak yok (oyun takar), boyalı, mürekkep <= 8.
// Sayfa birimi: kısa kenar 250; koordinatlar 0.1 hassasiyetinde.

function yuv(n) {
  return Math.round(n * 10) / 10;
}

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

// 1. Terlik Nene: başörtülü ve topuzlu nene + elinde havaya kalkmış kocaman belirgin terlik!
const terlikNeneResim = {
  cizgiler: [
    // Başörtüsü / yazma + tombul etek tek ana silüette (boyun düğümü belirgin)
    elCizgisi([
      [88, 70], [114, 62], [138, 70], [148, 96],
      [140, 120], [154, 152], [158, 186], [116, 192],
      [74, 186], [78, 150], [88, 120], [78, 96], [88, 70],
    ], 1.4, 11),
    // Başörtüsünün alt kenar bağı (yüzü ve gövdeyi ayırır, kapalı iki bölge)
    elCizgisi([[86, 120], [114, 128], [142, 120]], 0.8, 12),
    // Arkadan/tepeden fırlayan kocaman topuz (saç topuzu)
    elips(86, 62, 15, 13, 12, 13, 1.0),
    // Havaya kalkmış kocaman ev terliği — kavisli taban (sağda yüksekte, hemen seçilir!)
    elCizgisi([
      [152, 118], [176, 108], [202, 86], [214, 92],
      [212, 106], [184, 124], [154, 130], [152, 118],
    ], 1.1, 14),
    // Terliğin kalın açık burunlu üst kayışı (kemerli!)
    elCizgisi([
      [168, 109], [166, 86], [184, 78], [198, 90], [192, 100],
    ], 0.9, 15),
    // Önlük cebi / düğüm detayı (nene silüetini pekiştirir)
    elCizgisi([[104, 154], [128, 154], [126, 174], [106, 174], [104, 154]], 0.7, 16),
  ],
  boyalar: [
    { x: 116, y: 144, renk: 'kirmizi', n: 2 }, // Kırmızı etek/hırka
    { x: 114, y: 94, renk: 'pembe', n: 2 },    // Pembe başörtüsü
    { x: 85, y: 61, renk: 'siyah', n: 3 },     // Saç topuzu
    { x: 184, y: 112, renk: 'sari', n: 4 },    // Sarı terlik tabanı
    { x: 180, y: 92, renk: 'mavi', n: 5 },     // Mavi terlik bandı
  ],
};

// 2. Demli: ince belli Türk çay bardağı, klasik tabağı ve tepede çay kaşığı
const demliResim = {
  cizgiler: [
    // İnce belli çay bardağı (beli daha belirgin kıvrımlı)
    elCizgisi([
      [88, 66], [125, 62], [162, 66],
      [154, 90], [139, 114], [144, 138], [156, 158],
      [146, 172], [125, 175], [104, 172], [94, 158],
      [106, 138], [111, 114], [96, 90], [88, 66],
    ], 1.1, 21),
    // Çay yüzeyi çizgisi (duvarlara tam değer)
    elCizgisi([[89, 86], [125, 90], [160, 86]], 0.7, 22),
    // Çay tabağı
    elCizgisi([
      [72, 174], [104, 169], [146, 169], [178, 174],
      [164, 188], [125, 193], [86, 188], [72, 174],
    ], 1.1, 23),
    // Bardaktan çıkan minik çay kaşığı (sap + oval uç)
    elCizgisi([[140, 86], [156, 52], [166, 50], [167, 58], [147, 87]], 0.7, 24),
  ],
  boyalar: [
    { x: 125, y: 132, renk: 'kirmizi', n: 2 }, // Tavşan kanı çay
    { x: 125, y: 181, renk: 'mavi', n: 3 },    // Mavi tabak
  ],
};

// 3. Kıvırcık Patlıcan: tombul kıvrık patlıcan + sivri yeşil yaprak tacı + kıvırcık sap & yan bukle
const patlicanResim = {
  cizgiler: [
    // Kıvrık patlıcan gövdesi (altta tombul, üstte boynu incelen)
    elCizgisi([
      [110, 74], [138, 72], [148, 98], [162, 132],
      [166, 164], [146, 188], [112, 192], [84, 178],
      [78, 148], [94, 116], [104, 92], [110, 74],
    ], 1.4, 31),
    // Dişli yeşil yapraklı başlık
    elCizgisi([
      [94, 84], [104, 60], [122, 54], [144, 60],
      [154, 84], [138, 76], [124, 92], [110, 76], [94, 84],
    ], 1.1, 32),
    // Kıvırcık yaylı sap tepede
    elCizgisi([[122, 54], [126, 40], [140, 38], [144, 48], [134, 52]], 0.7, 33),
    // Solda kıvırcık bukle
    elCizgisi([[88, 118], [72, 110], [68, 124], [80, 130]], 0.7, 34),
  ],
  boyalar: [
    { x: 124, y: 144, renk: 'siyah', n: 1 },
    { x: 124, y: 69, renk: 'yesil', n: 2 },
  ],
};

// 4. Tek Çorap: yalnız, lastik ağızlı, kare yamalı çorap
const tekCorapResim = {
  cizgiler: [
    // Çorap dış hat
    elCizgisi([
      [84, 60], [132, 60], [134, 122], [168, 134],
      [188, 152], [182, 176], [154, 184], [102, 178],
      [80, 158], [82, 112], [84, 60],
    ], 1.4, 41),
    // Üst lastik çizgisi (duvara iyice değer)
    elCizgisi([[81, 84], [136, 84]], 0.7, 42),
    // Burun bölmesi
    elCizgisi([[156, 128], [146, 184]], 0.7, 43),
    // Kare yama
    elCizgisi([
      [96, 116], [120, 114], [122, 138], [98, 140], [96, 116],
    ], 0.9, 44),
    // Manşet lastik çizgileri + yama dikişleri
    [[98, 63], [98, 82]],
    [[116, 63], [116, 82]],
    [[103, 111], [103, 119]],
    [[114, 136], [114, 144]],
  ],
  boyalar: [
    { x: 112, y: 158, renk: 'pembe', n: 3 },
    { x: 108, y: 72, renk: 'sari', n: 2 },
    { x: 168, y: 156, renk: 'mavi', n: 3 },
    { x: 109, y: 127, renk: 'yesil', n: 4 },
  ],
};

// 5. Simit Rıza: delikli halka simit, susam taneleri ve kocaman kıvrık pala bıyık!
const simitRizaResim = {
  cizgiler: [
    // Dış simit halkası
    elips(125, 124, 62, 60, 20, 51, 1.9),
    // İç delik
    elips(125, 124, 23, 22, 14, 52, 1.1),
    // Gür pala bıyık (kıvrık uçlu, belirgin!)
    elCizgisi([
      [76, 142], [86, 158], [106, 158], [125, 148],
      [144, 158], [164, 158], [174, 142],
    ], 0.8, 53),
    // Susamlar
    [[94, 84], [101, 89]],
    [[122, 74], [130, 76]],
    [[150, 84], [156, 90]],
    [[170, 114], [172, 122]],
    [[78, 115], [80, 123]],
    [[110, 172], [118, 174]],
    [[134, 172], [142, 170]],
  ],
  boyalar: [
    { x: 125, y: 86, renk: 'sari', n: 2 },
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
      elCizgisi([[154, 154], [216, 144], [218, 152], [156, 162]], 0.8, 101),
      elCizgisi([[76, 52], [44, 34], [54, 58]], 0.7, 102),
    ],
  },
  {
    id: 'demli',
    ad: 'Demli',
    tanitim: 'Sıcakken yanaşma, önce bekler.',
    egilim: { atil: 2, celme: 2, dur: 6 },
    resim: demliResim,
    ekler: [
      elCizgisi([[116, 60], [108, 45], [122, 34], [114, 22]], 0.7, 201),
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
      elCizgisi([[158, 152], [188, 164], [196, 150], [182, 144]], 0.8, 301),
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
      elCizgisi([[182, 154], [214, 150], [188, 168]], 0.7, 401),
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
      elCizgisi([[168, 146], [204, 134], [186, 158]], 0.7, 501),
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
