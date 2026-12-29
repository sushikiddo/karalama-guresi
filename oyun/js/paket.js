// Sürüm, 8 bayt maç kimliği, iki çizim, rauntlar, bekleyen pay, 4 bayt sağlama.
import { adTak } from './ad.js';
import { dolgu } from './boya.js';
import { HAMLELER, raunt } from './dovus.js';
import { KADRO, resimKopyala } from './kadro.js';
import { ekle, HAK, kullanilan } from './murekkep.js';
import { olcu, ozellikler } from './sekil.js';

const SURUM = 1;
const PAKET_SINIRI = 3800;
const RESIM_BAYT = 800;
const EK_BAYT = 400;
const CIZGI_SINIRI = 96;
const BOYA_SINIRI = 12;
const KOORDINAT_SINIRI = 2048;
const IZGARALAR = [1, 2, 10];
const RENKLER = ['kirmizi', 'sari', 'mavi', 'yesil', 'pembe', 'siyah'];
const DIGER = { a: 'b', b: 'a' };
const HAMLE_SAYISI = 27; // Üç konum, konum başına üç hamle.

function dogrula(kosul) {
  if (!kosul) throw new Error('Geçersiz maç dökümü');
}

function koordinatMi(n) {
  return Number.isFinite(n) && Math.abs(n) <= KOORDINAT_SINIRI;
}

function noktaMi(p) {
  return Array.isArray(p) && p.length === 2 && p.every(koordinatMi);
}

function cizgiMi(cizgi, sinir) {
  return Array.isArray(cizgi) && cizgi.length > 0 && cizgi.length <= sinir && cizgi.every(noktaMi);
}

function resimMi(resim, noktaSiniri) {
  if (!Array.isArray(resim?.cizgiler) || resim.cizgiler.length < 1
      || resim.cizgiler.length > CIZGI_SINIRI || !Array.isArray(resim.boyalar)
      || resim.boyalar.length > BOYA_SINIRI) return false;
  let noktalar = 0;
  for (const cizgi of resim.cizgiler) {
    if (!cizgiMi(cizgi, noktaSiniri - noktalar)) return false;
    noktalar += cizgi.length;
  }
  return resim.boyalar.every((b) => b && koordinatMi(b.x) && koordinatMi(b.y)
    && RENKLER.includes(b.renk) && Number.isInteger(b.n) && b.n > 0 && b.n <= resim.cizgiler.length);
}

function ekGecerli(cizgi, resim) {
  return cizgiMi(cizgi, EK_BAYT / 2)
    && ekle(cizgi.slice(0, -1), cizgi.at(-1), resim, { ekBoy: olcu(resim).S });
}

function hamleMi(hamle) {
  return Array.isArray(hamle) && hamle.length === 3 && hamle.every((h) => HAMLELER.includes(h));
}

function oyuncu(cizim) {
  const kadro = Number.isInteger(cizim) ? KADRO[cizim] : null;
  if (!kadro) {
    dogrula(resimMi(cizim, RESIM_BAYT / 2) && kullanilan(cizim) <= HAK
      && cizim.boyalar.every((_, i) => dolgu(cizim, i)));
  }
  const resim = kadro ? resimKopyala(kadro.resim) : cizim;
  const { ad, huy } = adTak(resim);
  return { resim, kadroId: kadro?.id ?? null, ad: kadro?.ad ?? ad, huy, guc: ozellikler(resim) };
}

export function macCozumle(mac, { taslak = false } = {}) {
  try {
    dogrula(typeof mac.id === 'string' && /^[0-9a-f]{16}$/.test(mac.id)
      && Array.isArray(mac.rauntlar) && mac.rauntlar.length <= PAKET_SINIRI / 2);
    const adet = mac.rauntlar.length;
    dogrula((mac.b === null) === (adet === 0));
    const a = oyuncu(mac.a);
    const b = mac.b === null ? null : oyuncu(mac.b);
    const kisiler = { a, b };
    const skor = { a: 0, b: 0 };
    const rauntlar = [];
    let kaybeden = null;
    let kazanan = null;

    for (const kayit of mac.rauntlar) {
      dogrula(!kazanan && hamleMi(kayit.a) && hamleMi(kayit.b));
      if (kaybeden) {
        const kisi = kisiler[kaybeden];
        dogrula(ekGecerli(kayit.ek, kisi.resim));
        const resim = { ...kisi.resim, cizgiler: [...kisi.resim.cizgiler, kayit.ek] };
        // Ek çizgi gücü değiştirir. İlk resmin adı ve boyası aynı kalır.
        kisiler[kaybeden] = { ...kisi, resim, guc: ozellikler(resim) };
      } else {
        dogrula(kayit.ek === null);
      }
      const sonuc = raunt(kisiler.a.guc, kisiler.b.guc, kayit.a, kayit.b);
      rauntlar.push({ ...kisiler, sonuc });
      if (sonuc.kazanan && ++skor[sonuc.kazanan] === 2) kazanan = sonuc.kazanan;
      kaybeden = !kazanan && sonuc.kazanan ? DIGER[sonuc.kazanan] : null;
    }

    const yollayan = adet % 2 ? 'b' : 'a';
    if (kazanan || (taslak && adet > 0 && mac.bekleyen === null)) {
      dogrula(mac.bekleyen === null);
    } else {
      const bekleyen = mac.bekleyen;
      dogrula(bekleyen?.taraf === yollayan && hamleMi(bekleyen.hamle));
      dogrula(kaybeden === yollayan
        ? ekGecerli(bekleyen.ek, kisiler[yollayan].resim)
        : bekleyen.ek === null);
    }
    return { ...kisiler, skor, rauntlar, kaybeden, kazanan, yollayan };
  } catch {
    return null;
  }
}

// Koordinat farkları değişken boylu tamsayıdır; küçük adımlar genellikle bir bayta sığar.
function sayiYaz(baytlar, n) {
  while (n >= 128) {
    baytlar.push((n & 127) | 128);
    n >>>= 7;
  }
  baytlar.push(n);
}

function sayiOku(oku, sinir) {
  let n = 0;
  for (let kaydir = 0; kaydir <= 14; kaydir += 7) {
    const b = oku();
    n += (b & 127) << kaydir;
    if (b < 128) {
      dogrula(n <= sinir && (kaydir === 0 || b > 0));
      return n;
    }
  }
  dogrula(false);
}

function farkYaz(baytlar, n) {
  sayiYaz(baytlar, n < 0 ? -n * 2 - 1 : n * 2);
}

function farkOku(oku) {
  const n = sayiOku(oku, KOORDINAT_SINIRI * 40);
  return n % 2 ? -(n + 1) / 2 : n / 2;
}

function izgaraSec(cizgiler, boyalar = []) {
  const uyar = (n, kat) => Math.round(n * kat) / kat === n;
  const kat = IZGARALAR.find((k) => cizgiler.every((c) => c.every(([x, y]) => uyar(x, k) && uyar(y, k)))
    && boyalar.every(({ x, y }) => uyar(x, k) && uyar(y, k)));
  dogrula(kat);
  return kat;
}

function cizgiYaz(baytlar, cizgi, kat) {
  sayiYaz(baytlar, cizgi.length);
  let x = 0, y = 0;
  for (const [px, py] of cizgi) {
    const nx = Math.round(px * kat), ny = Math.round(py * kat);
    farkYaz(baytlar, nx - x);
    farkYaz(baytlar, ny - y);
    x = nx;
    y = ny;
  }
}

function cizgiOku(oku, kat, sinir) {
  const adet = sayiOku(oku, sinir);
  dogrula(adet > 0);
  let x = 0, y = 0;
  return Array.from({ length: adet }, () => {
    x += farkOku(oku);
    y += farkOku(oku);
    dogrula(Math.abs(x) <= KOORDINAT_SINIRI * kat && Math.abs(y) <= KOORDINAT_SINIRI * kat);
    return [x / kat, y / kat];
  });
}

function resimYaz(baytlar, cizim) {
  if (cizim === null || Number.isInteger(cizim)) {
    baytlar.push(cizim === null ? 0 : cizim + 1);
    return;
  }
  const bas = baytlar.length;
  const { cizgiler, boyalar } = cizim;
  const kat = izgaraSec(cizgiler, boyalar);
  baytlar.push(6 + IZGARALAR.indexOf(kat), cizgiler.length, boyalar.length);
  for (const cizgi of cizgiler) cizgiYaz(baytlar, cizgi, kat);
  for (const { x, y, renk, n } of boyalar) {
    baytlar.push(n, RENKLER.indexOf(renk));
    farkYaz(baytlar, Math.round(x * kat));
    farkYaz(baytlar, Math.round(y * kat));
  }
  dogrula(baytlar.length - bas <= RESIM_BAYT);
}

function resimOku(oku, konum) {
  const bas = konum();
  const kod = oku();
  if (kod <= 5) return kod === 0 ? null : kod - 1;
  const kat = IZGARALAR[kod - 6];
  const cizgiAdet = oku(), boyaAdet = oku();
  dogrula(kat && cizgiAdet > 0 && cizgiAdet <= CIZGI_SINIRI && boyaAdet <= BOYA_SINIRI);
  let kalan = RESIM_BAYT / 2;
  const cizgiler = Array.from({ length: cizgiAdet }, () => {
    const cizgi = cizgiOku(oku, kat, kalan);
    kalan -= cizgi.length;
    return cizgi;
  });
  const boyalar = Array.from({ length: boyaAdet }, () => {
    const n = oku(), renk = RENKLER[oku()];
    const x = farkOku(oku) / kat, y = farkOku(oku) / kat;
    dogrula(n > 0 && n <= cizgiAdet && renk && koordinatMi(x) && koordinatMi(y));
    return { x, y, renk, n };
  });
  dogrula(konum() - bas <= RESIM_BAYT);
  return { cizgiler, boyalar };
}

function ekYaz(baytlar, cizgi) {
  const bas = baytlar.length;
  const kat = izgaraSec([cizgi]);
  baytlar.push(IZGARALAR.indexOf(kat));
  cizgiYaz(baytlar, cizgi, kat);
  dogrula(baytlar.length - bas <= EK_BAYT);
}

function ekOku(oku, konum) {
  const bas = konum();
  const kat = IZGARALAR[oku()];
  dogrula(kat);
  const cizgi = cizgiOku(oku, kat, EK_BAYT / 2);
  dogrula(konum() - bas <= EK_BAYT);
  return cizgi;
}

function hamleKodu(hamle) {
  return hamle.reduce((kod, h) => kod * 3 + HAMLELER.indexOf(h), 0);
}

function hamleAc(kod) {
  return [Math.floor(kod / 9), Math.floor(kod / 3) % 3, kod % 3].map((i) => HAMLELER[i]);
}

function karistir(id, sira, mod, kod, yon = 1) {
  const kaydir = (parseInt(id.slice(0, 8), 16) + sira * 31 + 17) % mod;
  return (kod + yon * kaydir + mod) % mod;
}

// Sağlama, kopyalama hatalarını pahalı çizim ve raunt hesaplarından önce yakalar.
function saglama(baytlar, son = baytlar.length) {
  let toplam = 2166136261;
  for (let i = 0; i < son; i++) toplam = Math.imul(toplam ^ baytlar[i], 16777619);
  return toplam >>> 0;
}

function base64(baytlar) {
  return btoa(String.fromCharCode(...baytlar)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function paketle(mac, { taslak = false } = {}) {
  if (!macCozumle(mac, { taslak })) return null;
  try {
    const baytlar = [SURUM];
    for (let i = 0; i < mac.id.length; i += 2) baytlar.push(parseInt(mac.id.slice(i, i + 2), 16));
    resimYaz(baytlar, mac.a);
    resimYaz(baytlar, mac.b);
    sayiYaz(baytlar, mac.rauntlar.length);
    const mod = HAMLE_SAYISI * HAMLE_SAYISI;
    for (const [i, { a, b, ek }] of mac.rauntlar.entries()) {
      const kod = karistir(mac.id, i, mod, hamleKodu(a) * HAMLE_SAYISI + hamleKodu(b));
      const deger = kod * 2 + Number(ek !== null);
      baytlar.push(deger & 255, deger >>> 8);
      if (ek !== null) ekYaz(baytlar, ek);
    }
    if (mac.bekleyen) {
      const { hamle, ek } = mac.bekleyen;
      const kod = karistir(mac.id, mac.rauntlar.length, HAMLE_SAYISI, hamleKodu(hamle));
      baytlar.push(1 + kod * 2 + Number(ek !== null));
      if (ek !== null) ekYaz(baytlar, ek);
    } else {
      baytlar.push(0);
    }
    const kontrol = saglama(baytlar);
    for (let kaydir = 0; kaydir < 32; kaydir += 8) baytlar.push((kontrol >>> kaydir) & 255);
    const metin = base64(baytlar);
    return metin.length <= PAKET_SINIRI ? metin : null;
  } catch {
    return null;
  }
}

export function coz(metin, { taslak = false } = {}) {
  if (typeof metin !== 'string' || metin.length < 20 || metin.length > PAKET_SINIRI
      || !/^[A-Za-z0-9_-]+$/.test(metin)) return null;
  try {
    const baytlar = Uint8Array.from(atob(metin.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    const son = baytlar.length - 4;
    const kontrol = new DataView(baytlar.buffer).getUint32(son, true);
    dogrula(baytlar[0] === SURUM && kontrol === saglama(baytlar, son) && base64(baytlar) === metin);
    let i = 1;
    const konum = () => i;
    const oku = () => {
      dogrula(i < son);
      return baytlar[i++];
    };
    const id = Array.from({ length: 8 }, () => oku().toString(16).padStart(2, '0')).join('');
    const a = resimOku(oku, konum);
    const b = resimOku(oku, konum);
    const adet = sayiOku(oku, Math.floor((son - i - 1) / 2));
    const mod = HAMLE_SAYISI * HAMLE_SAYISI;
    const rauntlar = Array.from({ length: adet }, (_, sira) => {
      const deger = oku() + 256 * oku();
      dogrula(deger < mod * 2);
      const kod = karistir(id, sira, mod, deger >>> 1, -1);
      const ek = deger % 2 ? ekOku(oku, konum) : null;
      return { a: hamleAc(Math.floor(kod / HAMLE_SAYISI)), b: hamleAc(kod % HAMLE_SAYISI), ek };
    });
    const deger = oku() - 1;
    dogrula(deger < HAMLE_SAYISI * 2);
    const bekleyen = deger < 0 ? null : {
      taraf: adet % 2 ? 'b' : 'a',
      hamle: hamleAc(karistir(id, adet, HAMLE_SAYISI, deger >>> 1, -1)),
      ek: deger % 2 ? ekOku(oku, konum) : null,
    };
    const mac = { id, a, b, rauntlar, bekleyen };
    return i === son && macCozumle(mac, { taslak }) ? mac : null;
  } catch {
    return null;
  }
}

// Ramer–Douglas–Peucker: her parça en fazla tolerans kadar yer değiştirir.
function noktalarSade(cizgi, tolerans) {
  const tut = new Set([0, cizgi.length - 1]);
  const kalan = [[0, cizgi.length - 1]];
  while (kalan.length) {
    const [bas, son] = kalan.pop();
    const [x, y] = cizgi[bas];
    const dx = cizgi[son][0] - x, dy = cizgi[son][1] - y;
    const kare = dx * dx + dy * dy;
    let enUzak = tolerans * tolerans, secim = bas;
    for (let i = bas + 1; i < son; i++) {
      const px = cizgi[i][0] - x, py = cizgi[i][1] - y;
      const t = kare ? Math.min(1, Math.max(0, (px * dx + py * dy) / kare)) : 0;
      const ex = px - t * dx, ey = py - t * dy;
      const uzak = ex * ex + ey * ey;
      if (uzak > enUzak) {
        enUzak = uzak;
        secim = i;
      }
    }
    if (secim !== bas) {
      tut.add(secim);
      kalan.push([bas, secim], [secim, son]);
    }
  }
  return cizgi.filter((_, i) => tut.has(i));
}

function yuvarla(n, kat) {
  return Math.round(n * kat) / kat || 0;
}

function cizgiSade(cizgi, kat, tolerans) {
  const yeni = noktalarSade(cizgi, tolerans).map(([x, y]) => [yuvarla(x, kat), yuvarla(y, kat)]);
  return yeni.filter(([x, y], i) => i === 0 || x !== yeni[i - 1][0] || y !== yeni[i - 1][1]);
}

function ortusme(once, sonra) {
  let dolu = 0, ortak = 0;
  const { x0, y0, hucre, en, boy, maske } = once;
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      if (!maske[y * en + x]) continue;
      dolu++;
      const nx = Math.floor((x0 + (x + 0.5) * hucre - sonra.x0) / sonra.hucre);
      const ny = Math.floor((y0 + (y + 0.5) * hucre - sonra.y0) / sonra.hucre);
      if (nx >= 0 && nx < sonra.en && ny >= 0 && ny < sonra.boy && sonra.maske[ny * sonra.en + nx]) ortak++;
    }
  }
  return dolu > 0 && ortak / dolu >= 0.9;
}

const SADELESTIRME = [[1, 0.9], [2, 0.5], [10, 0.2], [10, 0]];

export function sadelestir(resim) {
  if (!resimMi(resim, 8192)) return null;
  const dolgular = resim.boyalar.map((_, i) => dolgu(resim, i));
  if (dolgular.some((d) => !d)) return null;
  for (const [kat, tolerans] of SADELESTIRME) {
    const cizgiler = resim.cizgiler.map((c) => cizgiSade(c, kat, tolerans));
    const boyalar = resim.boyalar.map(({ x, y, renk, n }) => ({ x: yuvarla(x, kat), y: yuvarla(y, kat), renk, n }));
    const sade = { cizgiler, boyalar };
    if (!resimMi(sade, RESIM_BAYT / 2) || kullanilan(sade) > HAK) continue;
    try {
      resimYaz([], sade);
    } catch {
      continue;
    }
    if (dolgular.every((once, i) => {
      const sonra = dolgu(sade, i);
      return sonra && ortusme(once, sonra) && ortusme(sonra, once);
    })) return sade;
  }
  return null;
}

export function ekSadelestir(cizgi, resim) {
  if (!cizgiMi(cizgi, 8192)) return null;
  for (const [kat, tolerans] of SADELESTIRME) {
    const sade = cizgiSade(cizgi, kat, tolerans);
    if (!ekGecerli(sade, resim)) continue;
    try {
      ekYaz([], sade);
      return sade;
    } catch {
      // Bir sonraki ızgarayı dene.
    }
  }
  return null;
}
