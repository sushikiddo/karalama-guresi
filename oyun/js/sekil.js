export const KALEM = 6;

export function olcu(resim) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const cizgi of resim.cizgiler) {
    for (const [x, y] of cizgi) {
      minX = Math.min(x, minX);
      minY = Math.min(y, minY);
      maxX = Math.max(x, maxX);
      maxY = Math.max(y, maxY);
    }
  }
  if (minX === Infinity) minX = minY = maxX = maxY = 0;
  return {
    minX, minY, maxX, maxY,
    cx: (minX + maxX) / 2, cy: (minY + maxY) / 2,
    S: Math.max(maxX - minX, maxY - minY, 100),
  };
}

export function disKabuk(noktalar) {
  const yari = (sirali) => {
    const kenar = [];
    for (const p of sirali) {
      while (kenar.length >= 2) {
        const [ax, ay] = kenar[kenar.length - 2];
        const [bx, by] = kenar[kenar.length - 1];
        if ((bx - ax) * (p[1] - ay) > (by - ay) * (p[0] - ax)) break;
        kenar.pop();
      }
      kenar.push(p);
    }
    return kenar.slice(0, -1);
  };
  if (noktalar.length < 2) return noktalar.slice();
  const sirali = noktalar.slice().sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  return [...yari(sirali), ...yari(sirali.reverse())];
}

function izVar(x, y, cizgiler, sinir) {
  for (const cizgi of cizgiler) {
    for (let i = 0; i < cizgi.length; i++) {
      const [ax, ay] = cizgi[Math.max(0, i - 1)];
      const [bx, by] = cizgi[i];
      const dx = bx - ax, dy = by - ay, kare = dx * dx + dy * dy;
      const px = x - ax, py = y - ay;
      const u = kare ? Math.min(1, Math.max(0, (px * dx + py * dy) / kare)) : 0;
      const ex = px - dx * u, ey = py - dy * u;
      if (ex * ex + ey * ey <= sinir) return true;
    }
  }
  return false;
}

const puan = (x) => Math.round(Math.max(0, Math.min(100, x)));

export function ozellikler(resim) {
  const { minX, minY, maxX, maxY, S } = olcu(resim);
  const en = (maxX - minX) * 100 / S;
  const yukseklik = (maxY - minY) * 100 / S;
  const kenar = disKabuk(resim.cizgiler.flat());
  let ikiAlan = 0, cevre = 0, sivri = 0, izBoyu = 0;
  for (let i = 0; i < kenar.length; i++) {
    const [x, y] = kenar[i];
    const [bx, by] = kenar[(i + 1) % kenar.length];
    ikiAlan += (x - minX) * (by - minY) - (y - minY) * (bx - minX);
    const dx = bx - x, dy = by - y;
    const sonraki = Math.sqrt(dx * dx + dy * dy);
    cevre += sonraki;
    if (kenar.length < 3) continue;
    const adet = Math.max(1, Math.round(sonraki * 20 / S));
    const r = Math.max(KALEM, S * 0.035);
    for (let j = 0; j < adet; j++) {
      const u = (j + 0.5) / adet;
      if (izVar(x + dx * u, y + dy * u, resim.cizgiler, r * r)) izBoyu += sonraki / adet;
    }
    const [ax, ay] = kenar[(i + kenar.length - 1) % kenar.length];
    const ux = ax - x, uy = ay - y;
    const onceki = Math.sqrt(ux * ux + uy * uy);
    const kosinus = (ux * dx + uy * dy) / (onceki * sonraki);
    sivri = Math.max(sivri, kosinus * 125 * Math.min(1, Math.min(onceki, sonraki) * 5 / S));
  }
  // Ayrık noktaların arasındaki boşluk, kapalı bir gövde kadar ağır sayılmaz.
  const doluluk = cevre ? Math.min(1, izBoyu / cevre) : 0;
  const alan = Math.abs(ikiAlan) * doluluk * doluluk / 2;
  const agirlik = puan(10 + en * 0.35 + Math.sqrt(alan) * 55 / S);
  return {
    agirlik, boy: puan(yukseklik),
    sivri: puan(sivri),
    yuvarlak: cevre ? puan((12.566370614359172 * alan / (cevre * cevre) - 0.45) * 182) : 0,
    hiz: 100 - agirlik,
  };
}
