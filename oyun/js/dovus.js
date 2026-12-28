export const HAMLELER = Object.freeze(['atil', 'celme', 'dur']);

export function yener(a, b) {
  if (a === b) return 0;
  return HAMLELER[(HAMLELER.indexOf(a) + 1) % 3] === b ? 1 : -1;
}

const temiz = {
  atil: [43, 41, 45, [
    [true, 'sivri', 3, 'Sivri ucu sert itti'],
    [true, 'hiz', 3, 'Hız alıp sert vurdu'],
    [false, 'agirlik', -5, 'Ağır gövde darbeyi emdi'],
  ]],
  celme: [38, 37, 40, [
    [true, 'boy', 2, 'Uzun bacağıyla çeldi'],
    [false, 'boy', 4, 'Uzun boylu, kolay devrildi'],
    [false, 'yuvarlak', -4, 'Yuvarlandı, hemen kalktı'],
  ]],
  dur: [35, 34, 36, [
    [true, 'agirlik', 4, 'Ağır gövde yerinden oynamadı'],
    [false, 'sivri', -3, 'Sivri uç sekmeyi azalttı'],
  ]],
};
const esHamle = {
  atil: (guc) => guc.agirlik + guc.sivri,
  celme: (guc) => guc.boy * 2,
  dur: () => 0,
};

function darbe(hamle, guclu, rakip) {
  // Hamlelerin itiş aralıkları ayrık kalır. Böylece şekil, bir galibiyetle
  // bir yenilginin birbirini götürdüğü raundu tek başına sahiplenemez.
  const [taban, alt, ust, etkiler] = temiz[hamle];
  let puan = taban * 100, enBuyuk = 129;
  let sebep = { atil: 'Atılıp yapıştırdı', celme: 'Ayağını takıp devirdi', dur: 'Ayaklarını dikip geri sektirdi' }[hamle];
  for (const [saldiran, ozellik, katsayi, anlatim] of etkiler) {
    const sapma = (saldiran ? guclu : rakip)[ozellik] - 50;
    const etki = sapma * katsayi;
    puan += etki;
    if (sapma > 0 && Math.abs(etki) > enBuyuk) {
      enBuyuk = Math.abs(etki);
      sebep = anlatim;
    }
  }
  return { itis: Math.max(alt, Math.min(ust, Math.round(puan / 100))), sebep };
}

export function raunt(gucA, gucB, hamA, hamB) {
  const adimlar = [];
  let konum = 0;
  for (let i = 0; i < 3; i++) {
    const a = hamA[i], b = hamB[i];
    const fark = yener(a, b);
    let itis, yon, sebep;
    if (fark) {
      yon = fark;
      ({ itis, sebep } = yon > 0 ? darbe(a, gucA, gucB) : darbe(b, gucB, gucA));
    } else {
      const ortakFark = esHamle[a](gucA) - esHamle[b](gucB);
      itis = Math.round(Math.abs(ortakFark) / 28);
      yon = ortakFark > 0 ? 1 : -1;
      if (!itis) sebep = a === 'dur' ? 'Öylece bakıştılar' : 'İkisi de yerinde kaldı';
      else if (a === 'celme') sebep = 'Uzun bacak biraz itti';
      else if ((gucA.agirlik - gucB.agirlik) * yon >= (gucA.sivri - gucB.sivri) * yon) sebep = 'Ağır basıp biraz itti';
      else sebep = 'Sivri ucu biraz itti';
    }
    konum += yon * itis;
    adimlar.push({ a, b, kazanan: itis ? (yon > 0 ? 'a' : 'b') : null, itis, konum, sebep });
    if (Math.abs(konum) > 100) break;
  }
  const kazanan = konum === 0 ? null : konum > 0 ? 'a' : 'b';
  return { adimlar, kazanan, bitis: Math.abs(konum) > 100 ? 'dustu' : kazanan ? 'sayfa' : 'berabere' };
}

export function botHamle(tohum, egilim = {}) {
  const mod = 2147483647;
  let durum = Math.floor(tohum);
  durum -= Math.floor(durum / (mod - 1)) * (mod - 1);
  durum += 1;
  const agirliklar = HAMLELER.map((hamle) => Math.max(0, egilim[hamle] ?? 1));
  const toplam = agirliklar.reduce((a, b) => a + b);
  return [0, 1, 2].map(() => {
    durum *= 48271;
    durum -= Math.floor(durum / mod) * mod;
    const secim = durum / mod;
    if (!toplam) return HAMLELER[Math.floor(secim * 3)];
    return secim * toplam < agirliklar[0] ? 'atil' : secim * toplam < agirliklar[0] + agirliklar[1] ? 'celme' : 'dur';
  });
}
