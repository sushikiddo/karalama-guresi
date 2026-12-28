import { dolgu } from './boya.js';
import { olcu, ozellikler } from './sekil.js';

const renkler = {
  kirmizi: ['kizgin', 'Kızgın'], sari: ['neseli', 'Neşeli'], mavi: ['dertli', 'Dertli'],
  yesil: ['kiskanc', 'Kıskanç'], pembe: ['asik', 'Âşık'], siyah: ['gizemli', 'Gizemli'],
};
const adlar = {
  nokta: ['Nohut', 'Mercimek', 'Benek', 'Pirinç', 'Susam'],
  cizgi: ['Çöp Şiş', 'Çubuk Kraker', 'Kibrit', 'Cetvel', 'Çöpçü'],
  uzun: ['Makarna', 'Fasulye', 'Zürafa', 'Pırasa', 'Baston'],
  yuvarlak: ['Patates', 'Köfte', 'Lokma', 'Mandarin', 'Leblebi', 'Turşu Fıçısı'],
  sivri: ['Raptiye', 'Diken', 'Çatal', 'Kirpi', 'Tırtık', 'Üçgen Peynir'],
  genis: ['Gözleme', 'Minder', 'Tost', 'Pankek', 'Yassı Somun'],
  daginik: ['Kırıntı', 'Kuruyemiş', 'Döküntü', 'Patlamış Mısır', 'Çorap Sepeti'],
  serbest: ['Turşu', 'Yamuk', 'Höşmerim', 'Börek', 'Yastık', 'Ponpon'],
};

function baskinRenk(resim) {
  const sayim = new Map();
  const ustte = new Set();
  for (let i = resim.boyalar.length - 1; i >= 0; i--) {
    const { renk } = resim.boyalar[i];
    if (!Object.hasOwn(renkler, renk)) continue;
    const alan = dolgu(resim, i);
    if (!alan) continue;
    const { x0, y0, hucre, en, boy, maske } = alan;
    let adet = 0;
    for (let y = 0; y < boy; y++) {
      for (let x = 0; x < en; x++) {
        if (!maske[y * en + x]) continue;
        const kod = (x0 + (x + 0.5) * hucre) + ':' + (y0 + (y + 0.5) * hucre);
        if (ustte.has(kod)) continue;
        ustte.add(kod);
        adet += hucre * hucre;
      }
    }
    sayim.set(renk, (sayim.get(renk) ?? 0) + adet);
  }
  let baskin, enCok = 0;
  for (const [renk, adet] of sayim) {
    if (adet > enCok) {
      baskin = renk;
      enCok = adet;
    }
  }
  return baskin;
}

export function adTak(resim) {
  const { minX, minY, maxX, maxY, S } = olcu(resim);
  const { sivri, yuvarlak } = ozellikler(resim);
  const en = maxX - minX, boy = maxY - minY;
  const dolu = resim.cizgiler.filter((cizgi) => cizgi.length);
  const sert = Math.min(en, boy) / S;
  const tur = en + boy < 3 ? 'nokta'
    : dolu.length > 1 && dolu.every((cizgi) => cizgi.length < 5) ? 'daginik'
    : boy > en * 2.5 && boy > 25 ? 'uzun'
    : sert < 0.12 ? 'cizgi'
    : yuvarlak > 74 ? 'yuvarlak'
    : sivri > 40 ? 'sivri'
    : en > boy * 1.35 ? 'genis' : 'serbest';
  const secenekler = adlar[tur];
  let tohum = 7;
  for (const cizgi of dolu) {
    for (const [x, y] of cizgi) {
      const karisim = tohum * 31 + Math.round((x - minX) * 1000 / S) * 17 + Math.round((y - minY) * 1000 / S);
      tohum = karisim - Math.floor(karisim / 104729) * 104729;
    }
  }
  const isim = secenekler[tohum - Math.floor(tohum / secenekler.length) * secenekler.length];
  const boya = baskinRenk(resim);
  return boya ? { ad: renkler[boya][1] + ' ' + isim, huy: renkler[boya][0] }
    : { ad: isim, huy: 'boyasiz' };
}
