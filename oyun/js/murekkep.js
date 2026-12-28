import { olcu } from './sekil.js';

export const HAK = 11;
export const EK_HAK = 2;

function uzunluk(cizgi, son) {
  let toplam = 0;
  for (let i = 1; i < cizgi.length; i++) {
    const dx = cizgi[i][0] - cizgi[i - 1][0];
    const dy = cizgi[i][1] - cizgi[i - 1][1];
    toplam += Math.sqrt(dx * dx + dy * dy);
  }
  if (son && cizgi.length) {
    const [x, y] = cizgi[cizgi.length - 1];
    const dx = son[0] - x, dy = son[1] - y;
    toplam += Math.sqrt(dx * dx + dy * dy);
  }
  return toplam;
}

export function kullanilan(resim) {
  return resim.cizgiler.reduce((toplam, cizgi) => toplam + uzunluk(cizgi), 0) / olcu(resim).S;
}

export function ekle(cizgi, nokta, resim, { ekBoy } = {}) {
  const yeni = nokta.map((x) => Math.round(x * 10) / 10 || 0);
  if (ekBoy === undefined) {
    const digerleri = resim.cizgiler.filter((diger) => diger !== cizgi);
    const toplam = digerleri.reduce((boy, diger) => boy + uzunluk(diger), uzunluk(cizgi, yeni));
    if (toplam > HAK * olcu({ cizgiler: [...digerleri, cizgi, [yeni]] }).S) return false;
  } else if (uzunluk(cizgi, yeni) > EK_HAK * ekBoy) {
    return false;
  }
  cizgi.push(yeni);
  return true;
}
