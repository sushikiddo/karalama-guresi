import { dolgu } from './boya.js';
import { disKabuk, KALEM, olcu, ozellikler } from './sekil.js';

const sinirla = (x, min, max) => Math.min(max, Math.max(min, x));

function drawingSurface(cizgiler, kalinlik) {
  const iz = [];
  for (const cizgi of cizgiler) {
    iz.push(cizgi[0]);
    for (let i = 1; i < cizgi.length; i++) {
      const [ax, ay] = cizgi[i - 1], [bx, by] = cizgi[i];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
      for (let j = 1; j <= n; j++) iz.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n]);
    }
  }
  const halkalar = cizgiler.filter((s) => s.length > 2 &&
    Math.hypot(s[0][0] - s.at(-1)[0], s[0][1] - s.at(-1)[1]) <= kalinlik + 4);
  function dolu(x, y) {
    return halkalar.some((halka) => {
      let ic = false;
      for (let i = 0, j = halka.length - 1; i < halka.length; j = i++) {
        const [ax, ay] = halka[j], [bx, by] = halka[i];
        if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) ic = !ic;
      }
      return ic;
    });
  }
  function yakin(x, y, bedel = (dx, dy) => dx * dx + dy * dy) {
    let secilen = iz[0], enAz = Infinity;
    for (const p of iz) {
      const deger = bedel(p[0] - x, p[1] - y);
      if (deger < enAz) {
        secilen = p;
        enAz = deger;
      }
    }
    return secilen;
  }
  return { iz, halkalar, dolu, yakin };
}

function aralik(a, b) {
  let d = Infinity, dx = 0, dy = 0;
  for (const [ax, ay] of a) {
    for (const [bx, by] of b) {
      const x = ax - bx, y = ay - by;
      const kare = x * x + y * y;
      if (kare < d) {
        d = kare;
        dx = x;
        dy = y;
      }
    }
  }
  return { d: Math.sqrt(d), dx, dy };
}

function gatherParts(cizgiler, kalinlik) {
  const yuzeyler = cizgiler.map((cizgi) => drawingSurface([cizgi], kalinlik));
  const ornekler = yuzeyler.map(({ iz }) => iz.filter((_, i) => i % Math.ceil(iz.length / 120) === 0));
  const kalan = new Set(cizgiler.keys());
  const parcalar = [];
  while (kalan.size) {
    const parca = [kalan.values().next().value];
    kalan.delete(parca[0]);
    for (const i of parca) {
      for (const j of kalan) {
        if (yuzeyler[i].dolu(...cizgiler[j][0]) || yuzeyler[j].dolu(...cizgiler[i][0]) ||
            aralik(ornekler[i], ornekler[j]).d <= kalinlik + 1) {
          parca.push(j);
          kalan.delete(j);
        }
      }
    }
    parcalar.push({
      uyeler: parca, iz: parca.flatMap((i) => ornekler[i]),
      boy: parca.reduce((n, i) => n + yuzeyler[i].iz.length, 0),
    });
  }
  parcalar.sort((a, b) => b.boy - a.boy);
  const kaymalar = cizgiler.map(() => ({ x: 0, y: 0 }));
  const govde = parcalar.shift().iz;
  while (parcalar.length) {
    let i = 0, yakin = aralik(govde, parcalar[0].iz);
    for (let j = 1; j < parcalar.length; j++) {
      const mesafe = aralik(govde, parcalar[j].iz);
      if (mesafe.d < yakin.d) {
        i = j;
        yakin = mesafe;
      }
    }
    const [parca] = parcalar.splice(i, 1);
    const oran = Math.max(0, yakin.d - kalinlik * 0.6) / Math.max(1, yakin.d);
    const x = yakin.dx * oran, y = yakin.dy * oran;
    for (const j of parca.uyeler) kaymalar[j] = { x: -x, y: -y };
    for (const [px, py] of parca.iz) govde.push([px + x, py + y]);
  }
  return kaymalar;
}

// Gözlerin oturacağı kapalı bölge: ortada duran küçük kafa, yoksa en büyük parça.
// Topuz, kulak, boynuz, anten ve ponpon (yana kaymış, çift ya da minik halkalar) kafa sayılmaz.
function kafaBul(yuzey, en, boy) {
  const halkalar = yuzey.halkalar.map((s) => ({ s, ...olcu({ cizgiler: [s] }) }))
    .map((k) => ({ ...k, w: k.maxX - k.minX, h: k.maxY - k.minY }))
    .sort((a, b) => b.w * b.h - a.w * a.h);
  const ana = halkalar[0] && halkalar[0].h >= boy * 0.35 && halkalar[0].w >= en * 0.3 ? halkalar[0] : null;
  const govdeEn = ana?.w ?? en, govdeX = ana?.cx ?? 0;
  const adaylar = halkalar.filter((k) => k !== ana && k.h >= 5 && k.minY < -boy * 0.23 && k.maxY < boy * 0.1);
  const kafa = adaylar
    .filter((k) => k.w >= govdeEn * 0.17 && Math.abs(k.cx - govdeX) < govdeEn * 0.22 &&
      !adaylar.some((o) => o !== k && o.w > k.w * 0.6 && o.w < k.w * 1.6 &&
        Math.abs(o.cy - k.cy) < k.h && Math.abs(o.cx - k.cx) > k.w * 0.7))
    .sort((a, b) => a.minY - b.minY)[0];
  return kafa ?? ana;
}

function seatEyes(yuzey, en, boy, kalinlik) {
  const kafa = kafaBul(yuzey, en, boy);
  const sinir = kafa?.s;
  const dolu = sinir ? drawingSurface([sinir], kalinlik).dolu : yuzey.dolu;
  const ust = kafa?.minY ?? -boy / 2, alt = kafa?.maxY ?? boy / 2;
  const sol = kafa?.minX ?? -en / 2, sag = kafa?.maxX ?? en / 2;
  const hedefY = ust + (alt - ust) * (sinir && alt - ust < boy * 0.6 ? 0.45 : 0.28);
  const cift = (x, y, rx, ry, ayrim) => [-1, 1].map((yon) => ({ x: x + yon * ayrim, y, rx, ry }));
  let enAz = Infinity, sonuc;
  for (let y = ust + 0.75; y < alt - 0.5; y += 0.75) {
    if (Math.abs(y - hedefY) > enAz) continue;
    for (let x = sol; x < sag; x += 0.75) {
      if (!dolu(x, y)) continue;
      const bas = x;
      while (x < sag && dolu(x, y)) x += 0.75;
      const genislik = x - bas - 0.25;
      const cx = (x + bas - 0.75) / 2;
      for (const pay of [0.65, 0.59, 0.55]) {
        const rx = Math.min(9.5, genislik * pay / 4.2);
        const ayrim = rx * 1.1;
        if (rx < 1.05) continue;
        let ry = Math.min(rx * 1.16, (alt - ust) * 0.19);
        const sigir = (r) => [-1, 1].every((yon) => {
          const gx = cx + yon * ayrim;
          return [[-rx, 0], [rx, 0], [0, -r], [0, r], [-rx * 0.7, -r * 0.7],
            [rx * 0.7, -r * 0.7], [-rx * 0.7, r * 0.7], [rx * 0.7, r * 0.7]]
            .every(([dx, dy]) => dolu(gx + dx, y + dy));
        });
        while (ry >= 1 && !sigir(ry)) ry -= 0.35;
        if (ry < 1) continue;
        const deger = Math.abs(y - hedefY) + Math.abs(cx - (sol + sag) / 2) * 0.18 +
          (0.65 - pay) * 5 + Math.max(0, rx * 0.72 - ry) * 3;
        if (deger < enAz) {
          enAz = deger;
          sonuc = { gozler: cift(cx, y, rx, ry, ayrim), yuzEn: genislik, yuzSiniri: sinir ?? null };
        }
        break;
      }
    }
  }
  if (sonuc) return sonuc;
  const [x, y] = yuzey.yakin(0, hedefY);
  const rx = sinirla(kalinlik * 0.4, 1.25, 2.75);
  return { gozler: cift(x, y - rx * 0.65, rx, rx * 1.05, rx * 1.08), yuzEn: rx * 6.4, yuzSiniri: null };
}

function analyzeScribble(cizgiler, kalinlik) {
  const { maxX, maxY, minX, minY } = olcu({ cizgiler });
  const en = maxX - minX + kalinlik, boy = maxY - minY + kalinlik;
  const yuzey = drawingSurface(cizgiler, kalinlik);
  const alt = yuzey.iz.filter(([, y]) => y >= maxY - Math.max((maxY - minY) * 0.24, 2));
  let sol = alt[0], sag = alt[0];
  for (const p of alt) {
    if (p[0] < sol[0]) sol = p;
    if (p[0] > sag[0]) sag = p;
  }
  const kalcalar = [sol, sag].map(([x, y], i) => {
    const hedefX = (sag[0] - sol[0] > en * 0.16 ? x * 0.78 : x + (i ? 1 : -1) * en * 0.24);
    if (yuzey.dolu(hedefX, y)) return { x: hedefX, y };
    const [px, py] = yuzey.yakin(hedefX, y, (dx, dy) => dx * dx + dy * dy * 5);
    return { x: px, y: py };
  });
  if (kalcalar[1].x - kalcalar[0].x < 1) {
    kalcalar[0].x -= kalinlik * 0.22;
    kalcalar[1].x += kalinlik * 0.22;
  }
  const bacakBoy = sinirla(boy * 0.52, 23, 31);
  const yuz = seatEyes(yuzey, en, boy, kalinlik);
  const omuzY = sinirla(yuz.gozler[0].y + boy * 0.29, -boy * 0.2, boy * 0.16);
  const omuzlar = [-1, 1].map((yon) => {
    const x = yon * (en - kalinlik) / 2;
    const [px, py] = yuzey.yakin(x, omuzY, (dx, dy) => dx * dx + dy * dy * 4);
    return { x: px + yon * kalinlik * 0.32, y: py };
  });
  const kolBoy = sinirla(30 + boy * 0.24 + en * 0.22, 32, 65);
  return { en, boy, kalcalar, ...yuz, omuzlar, kolBoy, elBoy: sinirla(6.5 + Math.min(en, boy) * 0.05, 6.8, 11),
    bacakBoy, ayakBoy: bacakBoy * 0.3, iz: yuzey.iz };
}

function boyaParcasi(alan, n, izler, kaymalar, olcek, cx, cy) {
  if (!alan) return { x: 0, y: 0 };
  const { x0, y0, hucre, en, boy, maske } = alan;
  const deger = (x, y) => x >= 0 && x < en && y >= 0 && y < boy && maske[y * en + x] !== 0;
  const puanlar = new Map();
  const r = Math.max(1, Math.ceil(KALEM / (2 * hucre)));
  for (let i = 0; i < n && i < izler.length; i++) {
    const k = kaymalar[i], anahtar = k.x + ':' + k.y;
    const puan = puanlar.get(anahtar) ?? { k, adet: 0 };
    for (const [x, y] of izler[i]) {
      const u = Math.floor((cx + x / olcek - x0) / hucre);
      const v = Math.floor((cy + y / olcek - y0) / hucre);
      const komsu = [deger(u - r, v), deger(u + r, v), deger(u, v - r), deger(u, v + r)];
      if (komsu.some(Boolean) && !komsu.every(Boolean)) puan.adet++;
    }
    puanlar.set(anahtar, puan);
  }
  let secilen = { k: { x: 0, y: 0 }, adet: 0 };
  for (const puan of puanlar.values()) {
    if (puan.adet > secilen.adet) secilen = puan;
  }
  return secilen.k;
}

export function iskelet(resim) {
  const { S, cx, cy } = olcu(resim);
  const olcek = 100 / S, kalinlik = KALEM * olcek;
  const duz = resim.cizgiler.map((s) => s.map(([x, y]) => [(x - cx) * olcek, (y - cy) * olcek]));
  const dolu = duz.filter((s) => s.length);
  const kaymalar = gatherParts(dolu.length ? dolu : [[[0, 0]]], kalinlik);
  let i = 0;
  const geriye = duz.map((s) => s.length ? kaymalar[i++] : { x: 0, y: 0 });
  const boyalar = resim.boyalar ?? [];
  const izler = boyalar.length ? duz.map((s) => drawingSurface(s.length ? [s] : [], kalinlik).iz) : [];
  const toplu = duz.map((s, j) => s.map(([x, y]) => [x - geriye[j].x, y - geriye[j].y]));
  const merkez = olcu({ cizgiler: toplu });
  const cizgiler = toplu.map((s) => s.map(([x, y]) => [x - merkez.cx, y - merkez.cy]));
  // Kayma, ilk çizim merkezinden toplanmış gövde uzayına uygulanan ötelemedir.
  const ileri = geriye.map(({ x, y }) => ({ x: -x - merkez.cx, y: -y - merkez.cy }));
  const boyaKaymalar = boyalar.map(({ n }, j) => boyaParcasi(dolgu(resim, j), n, izler, ileri, olcek, cx, cy));
  const anatomi = analyzeScribble(cizgiler.some((s) => s.length) ? cizgiler.filter((s) => s.length) : [[[0, 0]]], kalinlik);
  return {
    ...anatomi, S, olcek, kalinlik, cizgiler, disHat: disKabuk(cizgiler.flat()),
    kaymalar: ileri, boyaKaymalar,
    cx: cx + merkez.cx / olcek, cy: cy + merkez.cy / olcek, guc: ozellikler(resim),
  };
}

export function solveTwoBoneIK(kalca, hedef, ust, alt, yon = 1) {
  const dx = hedef.x - kalca.x, dy = hedef.y - kalca.y;
  const ham = Math.hypot(dx, dy);
  const erisim = sinirla(ham, Math.abs(ust - alt) + 0.1, ust + alt - 0.02);
  const ux = ham > 1e-5 ? dx / ham : 0, uy = ham > 1e-5 ? dy / ham : 1;
  const kosinus = sinirla((ust * ust + erisim * erisim - alt * alt) / (2 * ust * erisim), -1, 1);
  const sinus = Math.sqrt(1 - kosinus * kosinus) * yon;
  return {
    kalca,
    diz: { x: kalca.x + (ux * kosinus - uy * sinus) * ust, y: kalca.y + (uy * kosinus + ux * sinus) * ust },
    bilek: { x: kalca.x + ux * erisim, y: kalca.y + uy * erisim },
  };
}
