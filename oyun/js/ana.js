import { ozellikler } from './sekil.js';
import { raunt, botHamle } from './dovus.js';
import { adTak } from './ad.js';
import { iskelet } from './iskelet.js';
import { dogus, DOGUS_SURE, bekle, raundKur } from './koreografi.js';
import { KADRO, resimKopyala } from './kadro.js';
import { karakterSpriteHazirla } from './pastel.js';
import { cizimKur } from './cizim.js';
import { sahneKur, karakterCiz } from './sahne.js';
import { posterUret } from './poster.js';

const HAMLE_AD = {
  atil: 'Atıl',
  celme: 'Çelme',
  dur: 'Dur',
};

const AZ_HAREKET = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hizOku() {
  const p = new URLSearchParams(window.location.search);
  const n = Number(p.get('hiz'));
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.max(0.25, Math.min(20, n));
}

function gucSozleri(guc) {
  if (!guc) return 'dengeli';
  const adaylar = [
    { ad: 'sivri', puan: (guc.sivri - 42) * 1.35 },
    { ad: 'yuvarlak', puan: (guc.yuvarlak - 55) * 1.3 },
    { ad: 'ağır', puan: (guc.agirlik - 62) * 1.2 },
    { ad: 'hafif', puan: (44 - guc.agirlik) * 1.2 },
    { ad: 'hızlı', puan: (guc.hiz - 52) * 1.15 },
    { ad: 'uzun', puan: (guc.boy - 86) * 1.1 + (65 - guc.agirlik) * 0.45 },
    { ad: 'bodur', puan: (68 - guc.boy) * 1.2 },
  ].sort((x, y) => y.puan - x.puan);

  const sec = adaylar.filter((a) => a.puan >= 4).slice(0, 2).map((a) => a.ad);
  if (sec.length === 0) return 'dengeli, çevik';
  if (sec.length === 1) sec.push('inatçı');
  return sec.join(', ');
}

function karakterDerle({ resim, kadroId = null, degisti = true, kadro = null }) {
  const kopya = resimKopyala(resim);
  const guc = ozellikler(kopya);
  const takilan = adTak(kopya);
  const isk = iskelet(kopya);
  const sprite = karakterSpriteHazirla(kopya, isk);
  const kaynak = kadro ?? (kadroId ? KADRO.find((k) => k.id === kadroId) : null);
  const ad = kaynak && !degisti ? kaynak.ad : takilan.ad;
  return {
    resim: kopya,
    guc,
    ad,
    huy: takilan.huy,
    isk,
    sprite,
    kadroId: kaynak?.id ?? kadroId,
    degisti,
    tanitim: kaynak?.tanitim ?? '',
    egilim: kaynak?.egilim ?? null,
    ekler: kaynak?.ekler ?? [],
    ekSayac: 0,
  };
}

// ==================== DOM BAĞLANTILARI ====================
const appEl = document.getElementById('uygulama');
const ekranlar = {
  giris: document.getElementById('ekran-giris'),
  cizim: document.getElementById('ekran-cizim'),
  perde: document.getElementById('ekran-perde'),
  tanisma: document.getElementById('ekran-tanisma'),
  hamle: document.getElementById('ekran-hamle'),
  dovus: document.getElementById('ekran-dovus'),
  raunt: document.getElementById('ekran-raunt'),
  poster: document.getElementById('ekran-poster'),
};

const btnTek = document.getElementById('btn-tek');
const btnIki = document.getElementById('btn-iki');
const girisTuval = document.getElementById('giris-tuval');

const perdeBaslik = document.getElementById('perde-baslik');
const perdeAlt = document.getElementById('perde-alt');
const btnPerdeTamam = document.getElementById('btn-perde-tamam');

const tanismaTuval = document.getElementById('tanisma-tuval');
const tanismaAdA = document.getElementById('tanisma-ad-a');
const tanismaGucA = document.getElementById('tanisma-guc-a');
const tanismaNotA = document.getElementById('tanisma-not-a');
const tanismaAdB = document.getElementById('tanisma-ad-b');
const tanismaGucB = document.getElementById('tanisma-guc-b');
const tanismaNotB = document.getElementById('tanisma-not-b');
const btnTanismaDevam = document.getElementById('btn-tanisma-devam');

const hamleRaunt = document.getElementById('hamle-raunt');
const hamleKim = document.getElementById('hamle-kim');
const hamleIpucu = document.getElementById('hamle-ipucu');
const yuvaDugmeleri = [0, 1, 2].map((i) => document.getElementById(`yuva-${i}`));
const btnHamleGeri = document.getElementById('btn-hamle-geri');
const hamleKartlari = Array.from(document.querySelectorAll('.hamle-kart'));
const btnHamleTamam = document.getElementById('btn-hamle-tamam');

const dovusTuval = document.getElementById('dovus-tuval');
const hudAdA = document.getElementById('hud-ad-a');
const hudAdB = document.getElementById('hud-ad-b');
const hudPuanA = document.getElementById('hud-puan-a');
const hudPuanB = document.getElementById('hud-puan-b');
const hudRaunt = document.getElementById('hud-raunt');
const kartAlani = document.getElementById('kart-alani');
const kartA = document.getElementById('kart-a');
const kartB = document.getElementById('kart-b');
const kartSebep = document.getElementById('kart-sebep');

const rauntEtiket = document.getElementById('raunt-etiket');
const rauntBaslik = document.getElementById('raunt-baslik');
const rauntSebep = document.getElementById('raunt-sebep');
const rauntAdA = document.getElementById('raunt-ad-a');
const rauntAdB = document.getElementById('raunt-ad-b');
const rauntSayiA = document.getElementById('raunt-sayi-a');
const rauntSayiB = document.getElementById('raunt-sayi-b');
const rauntEkNot = document.getElementById('raunt-ek-not');
const btnRauntDevam = document.getElementById('btn-raunt-devam');

const posterResim = document.getElementById('poster-resim');
const posterIpucu = document.getElementById('poster-ipucu');
const btnPaylas = document.getElementById('btn-paylas');
const btnIndir = document.getElementById('btn-indir');
const btnBirDaha = document.getElementById('btn-bir-daha');

// ==================== DURUM ====================
const hiz = hizOku();
const durum = {
  ekran: 'giris',
  mod: 'tek', // 'tek' | 'iki'
  rauntNo: 1,
  skor: { a: 0, b: 0 },
  a: null,
  b: null,
  hamA: [],
  hamB: [],
  sonRaunt: null,
  rauntGecmisi: [],
  kazanan: null,
  dovusT: 0,
  dovusSure: 0,
  botTohum: (Date.now() & 0xffff) || 17,
};

let aktifRaf = null;
let perdeSonrasi = null;
let cizimSonrasi = null;
let rauntSonrasi = null;
let hamleTaraf = 'a';
let secilenHamleler = [];
let sonPosterBlob = null;

const tanismaSahne = sahneKur(tanismaTuval);
const dovusSahne = sahneKur(dovusTuval);
const cizimDenetleyici = cizimKur(ekranlar.cizim, {
  onBitti: (sonuc) => {
    const fn = cizimSonrasi;
    cizimSonrasi = null;
    fn?.(sonuc);
  },
});

function donguDurdur() {
  if (aktifRaf !== null) {
    cancelAnimationFrame(aktifRaf);
    aktifRaf = null;
  }
}

function ekranAc(ad) {
  donguDurdur();
  durum.ekran = ad;
  appEl.dataset.ekran = ad;
  for (const [k, el] of Object.entries(ekranlar)) {
    el.hidden = k !== ad;
  }
}

function puanNoktalariBas(el, sayi) {
  el.innerHTML = '';
  for (let i = 0; i < 2; i++) {
    const s = document.createElement('span');
    s.className = 'puan-nokta' + (i < sayi ? ' dolu' : '');
    el.appendChild(s);
  }
}

// ==================== 1. GİRİŞ CANLI KARALAMA ====================
let girisMaskot = null;
function girisBaslat() {
  ekranAc('giris');
  const sec = KADRO[Math.floor(Math.random() * KADRO.length)];
  girisMaskot = karakterDerle({ resim: sec.resim, kadroId: sec.id, degisti: false, kadro: sec });

  const ctx = girisTuval.getContext('2d');
  let bas = performance.now();

  function cizKare(simdi) {
    const rect = girisTuval.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || 240));
    const h = Math.max(1, Math.round(rect.height || 240));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (girisTuval.width !== Math.round(w * dpr) || girisTuval.height !== Math.round(h * dpr)) {
      girisTuval.width = Math.round(w * dpr);
      girisTuval.height = Math.round(h * dpr);
    }

    const t = AZ_HAREKET() ? 0 : ((simdi - bas) / 1000) * hiz;
    const poz = bekle(girisMaskot.isk, 0, 1, t, girisMaskot.huy);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Defter üstü zemin çizgisi
    const zeminY = h * 0.78;
    const olcek = Math.min(w, h) / 170;

    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.14, zeminY);
    ctx.quadraticCurveTo(w * 0.5, zeminY + 3, w * 0.86, zeminY - 1);
    ctx.stroke();

    ctx.translate(w * 0.5, zeminY);
    ctx.scale(olcek, olcek);
    karakterCiz(ctx, girisMaskot.sprite, girisMaskot.isk, poz, girisMaskot.huy);
    ctx.restore();

    if (durum.ekran === 'giris') {
      aktifRaf = requestAnimationFrame(cizKare);
    }
  }
  aktifRaf = requestAnimationFrame(cizKare);
}

// ==================== 2. PERDE ====================
function perdeAc(baslik, alt, sonrasi) {
  perdeBaslik.textContent = baslik;
  perdeAlt.textContent = alt;
  perdeSonrasi = sonrasi;
  ekranAc('perde');
}

btnPerdeTamam.addEventListener('click', () => {
  const fn = perdeSonrasi;
  perdeSonrasi = null;
  fn?.();
});

// ==================== 3. ÇİZİM AKIŞI ====================
function macBaslat(mod) {
  durum.mod = mod;
  durum.rauntNo = 1;
  durum.skor = { a: 0, b: 0 };
  durum.a = null;
  durum.b = null;
  durum.hamA = [];
  durum.hamB = [];
  durum.sonRaunt = null;
  durum.rauntGecmisi = [];
  durum.kazanan = null;

  ekranAc('cizim');
  cizimSonrasi = (sonucA) => {
    durum.a = karakterDerle(sonucA);
    if (durum.mod === 'tek') {
      // Oyuncunun seçtiği hazır karakterle aynı olmayan rastgele rakip seç
      const adaylar = KADRO.filter((k) => k.id !== durum.a.kadroId);
      const rakipKadro = adaylar[Math.floor(Math.random() * adaylar.length)] ?? KADRO[0];
      durum.b = karakterDerle({
        resim: rakipKadro.resim,
        kadroId: rakipKadro.id,
        degisti: false,
        kadro: rakipKadro,
      });
      tanismaAc();
    } else {
      perdeAc('Cihazı 2. oyuncuya ver', 'Sıra 2. oyuncunun çiziminde', () => {
        ekranAc('cizim');
        cizimSonrasi = (sonucB) => {
          durum.b = karakterDerle(sonucB);
          tanismaAc();
        };
        cizimDenetleyici.ac({ etiket: '2. Oyuncu çiziyor' });
      });
    }
  };
  cizimDenetleyici.ac({
    etiket: mod === 'tek' ? 'Karakterini çiz' : '1. Oyuncu çiziyor',
  });
}

btnTek.addEventListener('click', () => macBaslat('tek'));
btnIki.addEventListener('click', () => macBaslat('iki'));

// ==================== 4. TANIŞMA ====================
function tanismaAc() {
  ekranAc('tanisma');
  tanismaSahne.boyutla();
  tanismaSahne.efektTemizle();

  tanismaAdA.textContent = durum.a.ad;
  tanismaGucA.textContent = gucSozleri(durum.a.guc);
  tanismaNotA.hidden = true;

  tanismaAdB.textContent = durum.b.ad;
  tanismaGucB.textContent = gucSozleri(durum.b.guc);
  if (durum.mod === 'tek' && durum.b.tanitim) {
    tanismaNotB.textContent = durum.b.tanitim;
    tanismaNotB.hidden = false;
  } else {
    tanismaNotB.hidden = true;
  }

  const bas = performance.now();
  function kare(simdi) {
    const t = AZ_HAREKET() ? DOGUS_SURE : ((simdi - bas) / 1000) * hiz;
    const pozA = t < DOGUS_SURE
      ? dogus(durum.a.isk, -72, 1, t)
      : bekle(durum.a.isk, -72, 1, t - DOGUS_SURE, durum.a.huy);
    const pozB = t < DOGUS_SURE
      ? dogus(durum.b.isk, 72, -1, t)
      : bekle(durum.b.isk, 72, -1, t - DOGUS_SURE, durum.b.huy);

    tanismaSahne.ciz({
      a: { sprite: durum.a.sprite, isk: durum.a.isk, poz: pozA, huy: durum.a.huy },
      b: { sprite: durum.b.sprite, isk: durum.b.isk, poz: pozB, huy: durum.b.huy },
      kamera: { x: 0, y: -22, en: 380 },
      yaprak: null,
    });

    if (durum.ekran === 'tanisma') {
      aktifRaf = requestAnimationFrame(kare);
    }
  }
  aktifRaf = requestAnimationFrame(kare);
}

btnTanismaDevam.addEventListener('click', () => {
  if (durum.mod === 'iki') {
    perdeAc('Cihazı 1. oyuncuya ver', `${durum.a.ad} için 3 gizli hamle seç`, () => hamleSecimiAc('a'));
  } else {
    hamleSecimiAc('a');
  }
});

// ==================== 5. HAMLE SEÇİMİ ====================
function hamleYuvalariniGuncelle() {
  for (let i = 0; i < 3; i++) {
    const h = secilenHamleler[i];
    const yuva = yuvaDugmeleri[i];
    const icerik = yuva.querySelector('.yuva-icerik');
    icerik.textContent = h ? HAMLE_AD[h] : '?';
    yuva.classList.toggle('dolu', Boolean(h));
    yuva.classList.toggle('siradaki', i === secilenHamleler.length);
    yuva.setAttribute('aria-label', h ? `${i + 1}. hamle: ${HAMLE_AD[h]}` : `${i + 1}. hamle boş`);
  }
  btnHamleGeri.disabled = secilenHamleler.length === 0;
  btnHamleTamam.disabled = secilenHamleler.length < 3;
  for (const k of hamleKartlari) {
    k.disabled = secilenHamleler.length >= 3;
  }
}

function hamleSecimiAc(taraf) {
  hamleTaraf = taraf;
  secilenHamleler = [];
  ekranAc('hamle');

  hamleRaunt.textContent = `${durum.rauntNo}. Raunt (${durum.skor.a} - ${durum.skor.b})`;
  const kisi = taraf === 'a' ? durum.a : durum.b;
  hamleKim.textContent =
    durum.mod === 'tek'
      ? `${kisi.ad} — 3 hamleni seç`
      : `${taraf === 'a' ? '1.' : '2.'} Oyuncu (${kisi.ad})`;

  if (durum.mod === 'tek' && durum.b?.tanitim) {
    hamleIpucu.textContent = `${durum.b.ad}: "${durum.b.tanitim}"`;
    hamleIpucu.hidden = false;
  } else {
    hamleIpucu.hidden = true;
  }

  hamleYuvalariniGuncelle();
}

for (const kart of hamleKartlari) {
  kart.addEventListener('click', () => {
    if (secilenHamleler.length >= 3) return;
    secilenHamleler.push(kart.dataset.hamle);
    hamleYuvalariniGuncelle();
  });
}

btnHamleGeri.addEventListener('click', () => {
  if (secilenHamleler.length === 0) return;
  secilenHamleler.pop();
  hamleYuvalariniGuncelle();
});

yuvaDugmeleri.forEach((yuva, idx) => {
  yuva.addEventListener('click', () => {
    if (idx < secilenHamleler.length) {
      secilenHamleler.splice(idx);
      hamleYuvalariniGuncelle();
    }
  });
});

btnHamleTamam.addEventListener('click', () => {
  if (secilenHamleler.length < 3) return;
  if (hamleTaraf === 'a') {
    durum.hamA = [...secilenHamleler];
    if (durum.mod === 'tek') {
      durum.botTohum = (durum.botTohum + 7919) >>> 0;
      durum.hamB = botHamle(durum.botTohum, durum.b.egilim ?? { atil: 1, celme: 1, dur: 1 });
      dovusBaslat();
    } else {
      perdeAc('Cihazı 2. oyuncuya ver', `${durum.b.ad} için 3 gizli hamle seç`, () => hamleSecimiAc('b'));
    }
  } else {
    durum.hamB = [...secilenHamleler];
    dovusBaslat();
  }
});

// ==================== 6. DÖVÜŞ ====================
function dovusBaslat() {
  ekranAc('dovus');
  dovusSahne.boyutla();
  dovusSahne.efektTemizle();

  hudAdA.textContent = durum.a.ad;
  hudAdB.textContent = durum.b.ad;
  puanNoktalariBas(hudPuanA, durum.skor.a);
  puanNoktalariBas(hudPuanB, durum.skor.b);
  hudRaunt.textContent = `${durum.rauntNo}. Raunt`;
  kartAlani.hidden = true;

  const sonuc = raunt(durum.a.guc, durum.b.guc, durum.hamA, durum.hamB);
  durum.sonRaunt = sonuc;
  const kor = raundKur(sonuc, durum.a.isk, durum.b.isk);
  const olaylar = [...(kor.olaylar ?? [])].sort((x, y) => (x.t ?? 0) - (y.t ?? 0));

  durum.dovusT = 0;
  durum.dovusSure = Math.max(0.5, kor.sure ?? 3);

  let olayIdx = 0;
  let oncekiZaman = performance.now();

  function kare(simdi) {
    const gercekDt = Math.min(0.05, Math.max(0, (simdi - oncekiZaman) / 1000));
    oncekiZaman = simdi;
    durum.dovusT += gercekDt * hiz;

    while (olayIdx < olaylar.length && (olaylar[olayIdx].t ?? 0) <= durum.dovusT) {
      const ol = olaylar[olayIdx++];
      if (ol.tur === 'kart') {
        const adim = typeof ol.adim === 'number' ? sonuc.adimlar[ol.adim] : ol.adim;
        if (adim) {
          kartA.textContent = HAMLE_AD[adim.a] ?? adim.a;
          kartB.textContent = HAMLE_AD[adim.b] ?? adim.b;
          kartA.classList.toggle('kazandi', adim.kazanan === 'a');
          kartB.classList.toggle('kazandi', adim.kazanan === 'b');
          kartSebep.textContent = adim.sebep || '';
          kartSebep.hidden = !adim.sebep;
          kartAlani.hidden = false;
        }
      } else {
        dovusSahne.olayEkle(ol);
      }
    }

    const t = Math.min(durum.dovusT, durum.dovusSure);
    const frame = kor.an(t);
    dovusSahne.ciz(
      {
        a: { sprite: durum.a.sprite, isk: durum.a.isk, poz: frame.a, huy: durum.a.huy },
        b: { sprite: durum.b.sprite, isk: durum.b.isk, poz: frame.b, huy: durum.b.huy },
        kamera: frame.kamera,
        yaprak: frame.yaprak,
      },
      gercekDt * hiz,
    );

    if (durum.dovusT >= durum.dovusSure + 0.45) {
      rauntBitir(sonuc);
      return;
    }
    if (durum.ekran === 'dovus') {
      aktifRaf = requestAnimationFrame(kare);
    }
  }
  aktifRaf = requestAnimationFrame(kare);
}

// ==================== 7. RAUNT SONU & EK ÇİZGİ ====================
function rauntBitir(sonuc) {
  if (sonuc.kazanan === 'a') durum.skor.a += 1;
  else if (sonuc.kazanan === 'b') durum.skor.b += 1;

  durum.rauntGecmisi.push({
    no: durum.rauntNo,
    kazanan: sonuc.kazanan,
    bitis: sonuc.bitis,
  });

  // İki raunt alan olunca maç biter ve afiş açılır
  if (durum.skor.a >= 2 || durum.skor.b >= 2) {
    durum.kazanan = durum.skor.a >= 2 ? 'a' : 'b';
    posterAc();
    return;
  }

  ekranAc('raunt');
  rauntEtiket.textContent = `${durum.rauntNo}. Raunt bitti`;
  rauntAdA.textContent = durum.a.ad;
  rauntAdB.textContent = durum.b.ad;
  rauntSayiA.textContent = String(durum.skor.a);
  rauntSayiB.textContent = String(durum.skor.b);
  rauntEkNot.hidden = true;

  if (!sonuc.kazanan) {
    rauntBaslik.textContent = 'Berabere!';
    rauntSebep.textContent = 'İkisi de yıkılmadı, raunt tekrar oynanır.';
    btnRauntDevam.textContent = 'Tekrar hamle seç';
    rauntSonrasi = () => {
      if (durum.mod === 'iki') {
        perdeAc('Cihazı 1. oyuncuya ver', `${durum.a.ad} için yeni hamle seç`, () => hamleSecimiAc('a'));
      } else {
        hamleSecimiAc('a');
      }
    };
    return;
  }

  const kaz = sonuc.kazanan === 'a' ? durum.a : durum.b;
  const kayTaraf = sonuc.kazanan === 'a' ? 'b' : 'a';
  const kay = kayTaraf === 'a' ? durum.a : durum.b;

  rauntBaslik.textContent = `${kaz.ad} raundu aldı!`;
  rauntSebep.textContent =
    sonuc.bitis === 'dustu'
      ? `${kay.ad} defterden masaya yuvarlandı.`
      : `Sayfa çevrildi, ${kay.ad} süpürüldü!`;

  durum.rauntNo += 1;

  if (durum.mod === 'tek' && kayTaraf === 'b') {
    // Bot kaybetti: kadrodaki hazır ek çizgiyi uygula
    const ekCizgi = durum.b.ekler[durum.b.ekSayac % Math.max(1, durum.b.ekler.length)];
    if (ekCizgi) {
      const yeniResim = resimKopyala(durum.b.resim);
      yeniResim.cizgiler.push(ekCizgi.map((p) => [p[0], p[1]]));
      const oncekiEkSayac = durum.b.ekSayac + 1;
      const kaynak = KADRO.find((k) => k.id === durum.b.kadroId);
      durum.b = karakterDerle({
        resim: yeniResim,
        kadroId: durum.b.kadroId,
        degisti: false,
        kadro: kaynak,
      });
      durum.b.ekSayac = oncekiEkSayac;
      rauntEkNot.textContent = `${durum.b.ad} hırslandı, çizimine bir çizgi ekledi!`;
      rauntEkNot.hidden = false;
    }
    btnRauntDevam.textContent = 'Yeni raunt';
    rauntSonrasi = () => hamleSecimiAc('a');
    return;
  }

  // İnsan oyuncu kaybetti: çizimine bir çizgi ekler
  rauntEkNot.textContent = `${kay.ad} geri dönmek için bir çizgi ekleyecek.`;
  rauntEkNot.hidden = false;
  btnRauntDevam.textContent = 'Bir çizgi ekle';
  rauntSonrasi = () => {
    const ekCizimAc = () => {
      ekranAc('cizim');
      cizimSonrasi = (sonucEk) => {
        const guncel = karakterDerle(sonucEk);
        if (kayTaraf === 'a') {
          guncel.ad = durum.a.ad;
          durum.a = guncel;
        } else {
          guncel.ad = durum.b.ad;
          durum.b = guncel;
        }
        if (durum.mod === 'iki') {
          perdeAc('Cihazı 1. oyuncuya ver', `${durum.a.ad} için gizli hamle seç`, () => hamleSecimiAc('a'));
        } else {
          hamleSecimiAc('a');
        }
      };
      cizimDenetleyici.ac({
        etiket: `${kay.ad} — 1 çizgi ekle`,
        baslangicResim: kay.resim,
        ekCizgi: true,
        kadroId: kay.kadroId,
      });
    };

    if (durum.mod === 'iki') {
      perdeAc(
        `Cihazı ${kayTaraf === 'a' ? '1.' : '2.'} oyuncuya ver`,
        `${kay.ad} çizimine bir çizgi ekleyecek`,
        ekCizimAc,
      );
    } else {
      ekCizimAc();
    }
  };
}

btnRauntDevam.addEventListener('click', () => {
  const fn = rauntSonrasi;
  rauntSonrasi = null;
  fn?.();
});

// ==================== 8. POSTER ====================
async function posterAc() {
  ekranAc('poster');
  const { dataUrl, blobPromise } = posterUret({
    kazananTaraf: durum.kazanan,
    a: durum.a,
    b: durum.b,
    skor: durum.skor,
    rauntlar: durum.rauntGecmisi,
  });

  posterResim.src = dataUrl;
  btnIndir.href = dataUrl;
  sonPosterBlob = await blobPromise;

  // Paylaşım desteği kontrolü (HTTPS mobil tarayıcılarda çalışır; yerel http'de indirme + basılı tut)
  let paylasVar = false;
  if (sonPosterBlob && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
    try {
      const dosya = new File([sonPosterBlob], 'karalama-guresi.png', { type: 'image/png' });
      paylasVar = navigator.canShare({ files: [dosya] });
    } catch {
      paylasVar = false;
    }
  }
  btnPaylas.hidden = !paylasVar;
  btnIndir.hidden = paylasVar;
  posterIpucu.hidden = paylasVar;
}

btnPaylas.addEventListener('click', async () => {
  if (!sonPosterBlob) return;
  try {
    const dosya = new File([sonPosterBlob], 'karalama-guresi.png', { type: 'image/png' });
    await navigator.share({
      title: 'Karalama Güreşi',
      files: [dosya],
    });
  } catch {
    // Kullanıcı iptal etti
  }
});

btnBirDaha.addEventListener('click', () => {
  girisBaslat();
});

window.addEventListener('resize', () => {
  if (durum.ekran === 'tanisma') tanismaSahne.boyutla();
  if (durum.ekran === 'dovus') dovusSahne.boyutla();
});

// Hata ayıklama ve test erişimi
window.__oyun = {
  get ekran() { return durum.ekran; },
  get mod() { return durum.mod; },
  get rauntNo() { return durum.rauntNo; },
  get skor() { return { ...durum.skor }; },
  get kazanan() { return durum.kazanan; },
  get hiz() { return hiz; },
  get dovusT() { return durum.dovusT; },
  get dovusSure() { return durum.dovusSure; },
  get a() { return durum.a ? { ad: durum.a.ad, huy: durum.a.huy, guc: durum.a.guc, cizgiSayisi: durum.a.resim.cizgiler.length } : null; },
  get b() { return durum.b ? { ad: durum.b.ad, huy: durum.b.huy, guc: durum.b.guc, cizgiSayisi: durum.b.resim.cizgiler.length } : null; },
  get hamA() { return [...durum.hamA]; },
  get hamB() { return [...durum.hamB]; },
  get rauntGecmisi() { return [...durum.rauntGecmisi]; },
};

// Başlat
girisBaslat();
