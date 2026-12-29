import { ozellikler } from './sekil.js';
import { raunt, botHamle } from './dovus.js';
import { adTak } from './ad.js';
import { iskelet } from './iskelet.js';
import { dogus, DOGUS_SURE, bekle, raundKur } from './koreografi.js';
import { KADRO, resimKopyala } from './kadro.js';
import { karakterSpriteHazirla, pastelArayuzLekeleriKur, pastelBellegiUnut } from './pastel.js';
import { cizimKur } from './cizim.js';
import { olaySesi, savurSesi, SAVUR_ONCE, sesDurumu, sesKur, sesSahnesi } from './ses.js';
import { sahneKur, karakterCiz, hamlePozuCiz, sahneBellegiUnut, dunyaPastelHazirla } from './sahne.js';
import { posterUret } from './poster.js';
import { sadelestir, ekSadelestir, paketle, coz, macCozumle } from './paket.js';
import { kayitOku, kayitYaz, surenMaclar } from './kayit.js';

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

/**
 * Elle çizilmiş çentik (çizik) skoru: 0 -> soluk boş çizgi, 1 -> bir kırmızı çizik, 2 -> iki çizik.
 */
function centikBas(el, sayi) {
  const n = Math.max(0, Math.min(2, sayi | 0));
  const cizik1 = n >= 1
    ? '<path d="M11 4 L8 22" stroke="#e24640" stroke-width="3.6" stroke-linecap="round"/>'
    : '<path d="M11 6 L9 20" stroke="#1e1b18" stroke-opacity="0.16" stroke-width="2.4" stroke-dasharray="3 4" stroke-linecap="round"/>';
  const cizik2 = n >= 2
    ? '<path d="M23 3 L20 22" stroke="#e24640" stroke-width="3.6" stroke-linecap="round"/>'
    : '<path d="M23 6 L21 20" stroke="#1e1b18" stroke-opacity="0.16" stroke-width="2.4" stroke-dasharray="3 4" stroke-linecap="round"/>';
  el.innerHTML = `<svg viewBox="0 0 32 26" aria-hidden="true">${cizik1}${cizik2}</svg>`;
  el.setAttribute('aria-label', `${n} puan`);
}

function belirleyiciSebepBul(sonuc) {
  const adimlar = sonuc?.adimlar ?? [];
  if (adimlar.length === 0) return '';
  let secilen = adimlar[adimlar.length - 1];
  for (const ad of adimlar) {
    if (ad.kazanan === sonuc.kazanan && (ad.itis ?? 0) >= (secilen.itis ?? 0)) {
      secilen = ad;
    }
  }
  return secilen?.sebep || '';
}

// ==================== PASTEL ARAYÜZ LEKELERİNİ BİR KEZ ÜRET ====================
pastelArayuzLekeleriKur();

// ==================== DOM BAĞLANTILARI ====================
const appEl = document.getElementById('uygulama');
const ekranlar = {
  giris: document.getElementById('ekran-giris'),
  cizim: document.getElementById('ekran-cizim'),
  perde: document.getElementById('ekran-perde'),
  tanisma: document.getElementById('ekran-tanisma'),
  hamle: document.getElementById('ekran-hamle'),
  dovus: document.getElementById('ekran-dovus'),
  poster: document.getElementById('ekran-poster'),
  not: document.getElementById('ekran-not'),
  bekle: document.getElementById('ekran-bekle'),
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
const hamleKarakterTuval = document.getElementById('hamle-karakter-tuval');
const hamlePozTuvalleri = Array.from(document.querySelectorAll('.hamle-poz-tuval'));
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

const rauntKatman = document.getElementById('raunt-katman');
const rauntBaslik = document.getElementById('raunt-baslik');
const rauntSebep = document.getElementById('raunt-sebep');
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
  mod: 'tek',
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
let sonSahneKaresi = null;

const tanismaSahne = sahneKur(tanismaTuval);
const dovusSahne = sahneKur(dovusTuval);
const cizimDenetleyici = cizimKur(ekranlar.cizim, {
  onBitti: (sonuc) => {
    const fn = cizimSonrasi;
    const hata = fn?.(sonuc);
    if (!hata && cizimSonrasi === fn) cizimSonrasi = null;
    return hata;
  },
});

function donguDurdur() {
  if (aktifRaf !== null) {
    cancelAnimationFrame(aktifRaf);
    aktifRaf = null;
  }
}

function ekranAc(ad) {
  if (durum.ekran === 'cizim' && ad !== 'cizim') cizimDenetleyici.kapat();
  donguDurdur();
  durum.ekran = ad;
  appEl.dataset.ekran = ad;
  // 'raunt' sahne üstü katman olduğu için 'dovus' ekranı açık kalır
  const gorunen = ad === 'raunt' ? 'dovus' : ad;
  for (const [k, el] of Object.entries(ekranlar)) {
    el.hidden = k !== gorunen;
  }
  rauntKatman.hidden = ad !== 'raunt';
  sesSahnesi(ad === 'dovus');
}

// ==================== 1. GİRİŞ CANLI KARALAMA ====================
let girisMaskot = null;
function girisBaslat() {
  ekranAc('giris');
  linkKayitlariGoster();
  const sec = KADRO[Math.floor(Math.random() * KADRO.length)];
  girisMaskot = karakterDerle({ resim: sec.resim, kadroId: sec.id, degisti: false, kadro: sec });

  const ctx = girisTuval.getContext('2d', { willReadFrequently: true });
  const bas = performance.now();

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

    const zeminY = h * 0.8;
    const olcek = Math.min(w, h) / 165;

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

// ==================== 5. HAMLE SEÇİMİ (yaşayan karakter + 3 poz) ====================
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

function hamlePozlariniCiz(kisi) {
  for (const t of hamlePozTuvalleri) {
    hamlePozuCiz(t, kisi, t.dataset.poz);
  }
}

function hamleSecimiAc(taraf) {
  hamleTaraf = taraf;
  secilenHamleler = [];
  ekranAc('hamle');

  const kisi = taraf === 'a' ? durum.a : durum.b;
  hamleRaunt.textContent = `${durum.rauntNo}. Raunt · ${durum.skor.a} - ${durum.skor.b}`;
  hamleKim.textContent =
    durum.mod !== 'iki'
      ? `${kisi.ad} — 3 hamleni seç`
      : `${taraf === 'a' ? '1.' : '2.'} Oyuncu (${kisi.ad})`;

  if (durum.mod === 'tek' && durum.b?.tanitim) {
    hamleIpucu.textContent = `${durum.b.ad}: "${durum.b.tanitim}"`;
    hamleIpucu.hidden = false;
  } else {
    hamleIpucu.hidden = true;
  }

  hamleYuvalariniGuncelle();

  // 3 hamle düğmesindeki poz çizimlerini seçen oyuncunun kendi karakteriyle çiz
  requestAnimationFrame(() => hamlePozlariniCiz(kisi));

  // Üstte seçen oyuncunun kendi karakteri yaşasın
  const ctx = hamleKarakterTuval.getContext('2d', { willReadFrequently: true });
  const bas = performance.now();
  function canliKare(simdi) {
    const rect = hamleKarakterTuval.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || 120));
    const h = Math.max(1, Math.round(rect.height || 120));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (hamleKarakterTuval.width !== Math.round(w * dpr) || hamleKarakterTuval.height !== Math.round(h * dpr)) {
      hamleKarakterTuval.width = Math.round(w * dpr);
      hamleKarakterTuval.height = Math.round(h * dpr);
    }
    const t = AZ_HAREKET() ? 0 : ((simdi - bas) / 1000) * hiz;
    const poz = bekle(kisi.isk, 0, 1, t, kisi.huy);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const zeminY = h * 0.84;
    const olcek = Math.min(w / 185, h / 145); // öndeki yumruk sağa taşar, ona yer kalsın
    ctx.strokeStyle = 'rgba(30, 27, 24, 0.35)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.04, zeminY);
    ctx.quadraticCurveTo(w * 0.37, zeminY + 2, w * 0.7, zeminY - 1);
    ctx.stroke();

    ctx.translate(w * 0.37, zeminY);
    ctx.scale(olcek, olcek);
    karakterCiz(ctx, kisi.sprite, kisi.isk, poz, kisi.huy);
    ctx.restore();

    if (durum.ekran === 'hamle') {
      aktifRaf = requestAnimationFrame(canliKare);
    }
  }
  aktifRaf = requestAnimationFrame(canliKare);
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
  if (durum.mod === 'link') {
    linkHamleOnayla([...secilenHamleler]);
    return;
  }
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
function dovusBaslat(sonuc = raunt(durum.a.guc, durum.b.guc, durum.hamA, durum.hamB)) {
  ekranAc('dovus');
  dovusSahne.boyutla();
  dovusSahne.efektTemizle();

  hudAdA.textContent = durum.a.ad;
  hudAdB.textContent = durum.b.ad;
  centikBas(hudPuanA, durum.skor.a);
  centikBas(hudPuanB, durum.skor.b);
  hudRaunt.textContent = `${durum.rauntNo}. Raunt`;
  kartAlani.hidden = true;
  kartSebep.hidden = true;

  durum.sonRaunt = sonuc;
  const { a, b } = durum;
  const kor = raundKur(sonuc, a.isk, b.isk, { huyA: a.huy, huyB: b.huy });
  const olaylar = [...(kor.olaylar ?? [])].sort((x, y) => (x.t ?? 0) - (y.t ?? 0));

  durum.dovusT = 0;
  durum.dovusSure = Math.max(0.5, kor.sure ?? 3);

  let olayIdx = 0;
  let savurIdx = 0;
  let oncekiZaman = performance.now();

  function kare(simdi) {
    const gercekDt = Math.min(0.05, Math.max(0, (simdi - oncekiZaman) / 1000));
    oncekiZaman = simdi;
    durum.dovusT += gercekDt * hiz;

    while (savurIdx < olaylar.length && (olaylar[savurIdx].t ?? 0) - SAVUR_ONCE <= durum.dovusT) savurSesi(olaylar[savurIdx++]);
    while (olayIdx < olaylar.length && (olaylar[olayIdx].t ?? 0) <= durum.dovusT) {
      const ol = olaylar[olayIdx++];
      const adim = typeof ol.adim === 'number' ? sonuc.adimlar[ol.adim] : ol.adim;

      if (ol.tur === 'kart') {
        if (adim) {
          kartA.textContent = HAMLE_AD[adim.a] ?? adim.a;
          kartB.textContent = HAMLE_AD[adim.b] ?? adim.b;
          kartA.classList.remove('kazandi', 'yenildi');
          kartB.classList.remove('kazandi', 'yenildi');
          kartSebep.hidden = true;
          kartAlani.hidden = false;
        }
      } else {
        // Vuruş / bakışma anında kazanan hamleyi vurgula ve sebep yazısını göster (okunacak kadar kalır!)
        if (['carpma', 'celme', 'blok', 'bakisma'].includes(ol.tur) && adim) {
          kartA.classList.toggle('kazandi', adim.kazanan === 'a');
          kartA.classList.toggle('yenildi', adim.kazanan === 'b');
          kartB.classList.toggle('kazandi', adim.kazanan === 'b');
          kartB.classList.toggle('yenildi', adim.kazanan === 'a');
          if (adim.sebep) {
            kartSebep.textContent = adim.sebep;
            kartSebep.hidden = false;
          }
        }
        dovusSahne.olayEkle(ol);
        olaySesi(ol);
      }
    }

    const t = Math.min(durum.dovusT, durum.dovusSure);
    const frame = kor.an(t);
    sonSahneKaresi = {
      a: { sprite: durum.a.sprite, isk: durum.a.isk, poz: frame.a, huy: durum.a.huy },
      b: { sprite: durum.b.sprite, isk: durum.b.isk, poz: frame.b, huy: durum.b.huy },
      kamera: frame.kamera,
      yaprak: frame.yaprak,
    };
    dovusSahne.ciz(sonSahneKaresi, gercekDt * hiz);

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

// ==================== 7. SAHNE ÜSTÜNDE RAUNT SONU & EK ÇİZGİ ====================
function rauntBitir(sonuc) {
  if (sonuc.kazanan === 'a') durum.skor.a += 1;
  else if (sonuc.kazanan === 'b') durum.skor.b += 1;

  durum.rauntGecmisi.push({
    no: durum.rauntNo,
    kazanan: sonuc.kazanan,
    bitis: sonuc.bitis,
    sebep: belirleyiciSebepBul(sonuc),
  });

  if (durum.skor.a >= 2 || durum.skor.b >= 2) {
    durum.kazanan = durum.skor.a >= 2 ? 'a' : 'b';
    posterAc();
    return;
  }

  // Sahnede kal: kaybeden masada yatarken üstte el yazısı sonuç + çentik skor!
  ekranAc('raunt');
  kartAlani.hidden = true;
  centikBas(hudPuanA, durum.skor.a);
  centikBas(hudPuanB, durum.skor.b);

  if (sonSahneKaresi) {
    dovusSahne.boyutla();
    dovusSahne.ciz(sonSahneKaresi, 0);
  }

  rauntEkNot.hidden = true;

  if (!sonuc.kazanan) {
    rauntBaslik.textContent = 'Berabere!';
    rauntSebep.textContent = 'İkisi de yıkılmadı, tekrar kapışalım.';
    btnRauntDevam.textContent = 'Tekrar hamle seç';
    rauntSonrasi = () => {
      if (durum.mod === 'link') {
        linkSiradakiSecim();
      } else if (durum.mod === 'iki') {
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
      ? `${kay.ad} masaya yuvarlandı!`
      : `Sayfa çevrildi, ${kay.ad} süpürüldü!`;

  durum.rauntNo += 1;

  if (durum.mod === 'link') {
    const ekGerek = kayTaraf === linkTaraf;
    rauntEkNot.textContent = `${kay.ad} bir çizgi ekleyecek.`;
    rauntEkNot.hidden = false;
    btnRauntDevam.textContent = ekGerek ? 'Bir çizgi ekle' : 'Yeni raunt';
    rauntSonrasi = linkSiradakiSecim;
    return;
  }

  if (durum.mod === 'tek' && kayTaraf === 'b') {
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
  btnLinkSonuc.hidden = durum.mod !== 'link' || linkCozum.yollayan !== linkTaraf;
  const { dataUrl, blobPromise } = posterUret({
    kazananTaraf: durum.kazanan,
    a: durum.a,
    b: durum.b,
    skor: durum.skor,
    rauntlar: durum.rauntGecmisi.filter((r) => r.kazanan),
  });

  posterResim.src = dataUrl;
  btnIndir.href = dataUrl;
  sonPosterBlob = await blobPromise;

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
    // İptal edildi
  }
});

btnBirDaha.addEventListener('click', () => {
  girisBaslat();
});

window.addEventListener('resize', () => {
  if (durum.ekran === 'tanisma') tanismaSahne.boyutla();
  if (durum.ekran === 'dovus' || durum.ekran === 'raunt') {
    dovusSahne.boyutla();
    if (durum.ekran === 'raunt' && sonSahneKaresi) dovusSahne.ciz(sonSahneKaresi, 0);
  }
  if (durum.ekran === 'hamle') {
    const kisi = hamleTaraf === 'a' ? durum.a : durum.b;
    if (kisi) hamlePozlariniCiz(kisi);
  }
});

// Telefon grafik belleğini boşaltırsa önceden boyanmış her şey silinir: geri gelince yeniden boya.
let bellekZamanlayici = null;
window.addEventListener('contextrestored', () => {
  clearTimeout(bellekZamanlayici);
  bellekZamanlayici = setTimeout(() => {
    pastelBellegiUnut();
    sahneBellegiUnut();
    for (const k of new Set([girisMaskot, durum.a, durum.b, sonSahneKaresi?.a, sonSahneKaresi?.b])) {
      if (k?.resim) k.sprite = karakterSpriteHazirla(k.resim, k.isk);
      else if (k?.sprite) k.sprite = karakterSpriteHazirla(k.sprite.resim, k.isk);
    }
    window.dispatchEvent(new Event('resize'));
  }, 60);
}, true);

window.__oyun = {
  get ekran() { return durum.ekran; },
  get ses() { return sesDurumu(); },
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

// ==================== 9. BAĞLANTIYLA OYUN ====================
const linkEl = (id) => document.getElementById(id);
const btnLinkSonuc = linkEl('btn-link-sonuc');
const btnLinkYolla = linkEl('btn-link-yolla');
const linkMetin = linkEl('link-metin');
const linkPaylasDurum = linkEl('link-paylas-durum');
const linkSec = linkEl('link-kayit-sec');
const linkKagit = linkEl('link-kagit');
const btnLinkAc = linkEl('btn-link-ac');
const btnLinkOku = linkEl('btn-link-oku');

let linkMac = null;
let linkCozum = null;
let linkTaraf = null;
let linkTemelPaket = null;
let linkCizim = null;
let linkEk = null;
let linkGiden = null;
let linkUyariZamanlayici;

function digerTaraf(taraf) {
  return taraf === 'a' ? 'b' : 'a';
}

function linkUyar(metin) {
  const el = linkEl('link-uyari');
  el.textContent = metin;
  el.hidden = false;
  clearTimeout(linkUyariZamanlayici);
  linkUyariZamanlayici = setTimeout(() => { el.hidden = true; }, 5000);
}

function linkKarakter(cizim) {
  const kadro = KADRO[cizim];
  return kadro
    ? karakterDerle({ resim: kadro.resim, kadro, degisti: false })
    : karakterDerle({ resim: cizim });
}

function linkKarakterKur(kisi) {
  if (!kisi) return null;
  const isk = iskelet(kisi.resim);
  return { ...kisi, isk, sprite: karakterSpriteHazirla(kisi.resim, isk) };
}

function linkKayitlariGoster() {
  const kayitlar = surenMaclar();
  linkEl('link-kayitlar').hidden = kayitlar.length === 0;
  linkSec.hidden = kayitlar.length < 2;
  linkSec.replaceChildren(...kayitlar.map(({ mac }) => {
    const ad = (cizim) => KADRO[cizim]?.ad ?? (cizim ? adTak(cizim).ad : 'Arkadaşın');
    return new Option(`${ad(mac.a)} / ${ad(mac.b)}`, mac.id);
  }));
}

function linkKarakterOynat(tuval, kisi, dogacak) {
  const ekran = durum.ekran;
  const ctx = tuval.getContext('2d');
  const bas = performance.now();
  function kare(simdi) {
    if (durum.ekran !== ekran) return;
    const { width, height } = tuval.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (tuval.width !== w || tuval.height !== h) {
      tuval.width = w;
      tuval.height = h;
    }
    const t = AZ_HAREKET() ? DOGUS_SURE : (simdi - bas) / 1000 * hiz;
    const poz = dogacak && t < DOGUS_SURE
      ? dogus(kisi.isk, 0, 1, t)
      : bekle(kisi.isk, 0, 1, dogacak ? t - DOGUS_SURE : t, kisi.huy);
    const olcek = Math.min(w, h) / 145;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(olcek, 0, 0, olcek, w / 2, h * 0.84);
    karakterCiz(ctx, kisi.sprite, kisi.isk, poz, kisi.huy);
    aktifRaf = requestAnimationFrame(kare);
  }
  aktifRaf = requestAnimationFrame(kare);
}

function linkDurumuKur(sonRauntOynatilacak = false) {
  const { a, b, skor, kazanan, rauntlar } = linkCozum;
  durum.mod = 'link';
  durum.a = linkKarakterKur(a);
  durum.b = linkKarakterKur(b);
  durum.skor = { ...skor };
  durum.kazanan = sonRauntOynatilacak ? null : kazanan;
  const son = rauntlar.at(-1)?.sonuc;
  if (sonRauntOynatilacak && son?.kazanan) durum.skor[son.kazanan]--;
  durum.rauntNo = durum.skor.a + durum.skor.b + 1;
  let no = 1;
  const gecmis = sonRauntOynatilacak ? rauntlar.slice(0, -1) : rauntlar;
  durum.rauntGecmisi = gecmis.map(({ sonuc }) => ({
    no: sonuc.kazanan ? no++ : no,
    kazanan: sonuc.kazanan,
    bitis: sonuc.bitis,
    sebep: belirleyiciSebepBul(sonuc),
  }));
}

function linkRauntOynat() {
  linkDurumuKur(true);
  const son = linkMac.rauntlar.at(-1);
  durum.hamA = son.a;
  durum.hamB = son.b;
  dovusBaslat(linkCozum.rauntlar.at(-1).sonuc);
}

function linkNotAc() {
  const kisi = durum[digerTaraf(linkTaraf)];
  linkKagit.classList.remove('acik');
  linkEl('link-not-icerik').hidden = true;
  btnLinkAc.hidden = false;
  linkEl('link-not-ad').textContent = kisi.ad;
  linkEl('link-not-davet').hidden = linkMac.b !== null;
  btnLinkOku.textContent = linkMac.b === null ? 'Karalamanı çiz' : 'Raundu izle';
  ekranAc('not');
  btnLinkAc.focus();
}

btnLinkAc.addEventListener('click', () => {
  linkKagit.classList.add('acik');
  btnLinkAc.hidden = true;
  linkEl('link-not-icerik').hidden = false;
  btnLinkOku.focus();
  linkKarakterOynat(linkEl('link-not-tuval'), durum[digerTaraf(linkTaraf)], true);
});

btnLinkOku.addEventListener('click', () => {
  if (linkMac.b === null) linkCizimAc();
  else linkRauntOynat();
});

function linkCizimAc(ekMi = false) {
  const kisi = durum[linkTaraf];
  ekranAc('cizim');
  cizimSonrasi = ({ resim, kadroId, degisti }) => {
    if (ekMi) {
      linkEk = ekSadelestir(resim.cizgiler.at(-1), kisi.resim);
      if (!linkEk) return 'Bu çizgi kâğıda sığmadı. Geri alıp daha sade çiz.';
    } else {
      const kadro = degisti ? -1 : KADRO.findIndex((k) => k.id === kadroId);
      linkCizim = kadro >= 0 ? kadro : sadelestir(resim);
      if (linkCizim === null) return 'Karalama kâğıda sığmadı. Biraz sadeleştir.';
      durum[linkTaraf] = linkKarakter(linkCizim);
    }
    hamleSecimiAc(linkTaraf);
  };
  cizimDenetleyici.ac(ekMi ? {
    etiket: `${kisi.ad} — 1 çizgi ekle`,
    baslangicResim: kisi.resim,
    ekCizgi: true,
    kadroId: kisi.kadroId,
  } : { etiket: 'Karakterini çiz' });
}

function linkSiradakiSecim() {
  linkEk = null;
  if (linkCozum.kaybeden === linkTaraf) linkCizimAc(true);
  else hamleSecimiAc(linkTaraf);
}

function linkHamleOnayla(hamle) {
  const sonKayit = kayitOku(linkMac.id);
  if (sonKayit && sonKayit.paket !== linkTemelPaket) {
    linkKaydiAc(sonKayit);
    return;
  }

  const yeni = { ...linkMac, [linkTaraf]: linkCizim ?? linkMac[linkTaraf] };
  const gelen = linkMac.bekleyen;
  if (gelen) {
    yeni.rauntlar = [...linkMac.rauntlar, {
      [linkTaraf]: hamle,
      [gelen.taraf]: gelen.hamle,
      ek: linkEk ?? gelen.ek,
    }];
    yeni.bekleyen = null;
    const cozum = macCozumle(yeni, { taslak: true });
    if (!cozum) {
      linkUyar('Bu raundu açamadık.');
      return;
    }
    if (!linkKaydet(yeni, { taslak: !cozum.kazanan })) return;
    linkMac = yeni;
    linkCozum = cozum;
    linkCizim = null;
    linkEk = null;
    linkRauntOynat();
    return;
  }

  yeni.bekleyen = { taraf: linkTaraf, hamle, ek: linkEk };
  const paket = linkKaydet(yeni);
  if (paket) {
    linkKaydiAc({ mac: yeni, taraf: linkTaraf, paket });
    linkYolla();
  }
}

function linkKaydet(mac, { taslak = false } = {}) {
  const paket = paketle(mac, { taslak });
  if (!paket) {
    linkUyar('Maç bu kâğıda sığmadı.');
    return null;
  }
  if (kayitYaz(mac, linkTaraf, paket, { taslak })) {
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  }
  linkTemelPaket = paket;
  return paket;
}

function linkKaydiAc({ mac, taraf, paket, taslak = false }) {
  linkMac = mac;
  linkTaraf = taraf;
  linkTemelPaket = paket;
  linkCizim = null;
  linkEk = null;
  linkCozum = macCozumle(mac, { taslak });
  if (taslak) {
    linkRauntOynat();
    return;
  }
  linkDurumuKur();
  if (linkCozum.yollayan === taraf) linkBekleAc(paket);
  else linkNotAc();
}

function linkBekleAc(paket) {
  let kisi = durum[linkTaraf];
  const ek = linkMac.bekleyen?.ek;
  if (ek) {
    const resim = { ...kisi.resim, cizgiler: [...kisi.resim.cizgiler, ek] };
    kisi = linkKarakterKur({ ...kisi, resim });
  }
  linkGiden = new URL(location.href);
  linkGiden.hash = paket;
  linkEl('link-bekle-baslik').textContent = linkCozum.kazanan ? 'Maç bitti' : 'Sıra arkadaşında';
  linkEl('link-bekle-ad').textContent = linkCozum.kazanan ? kisi.ad : `${kisi.ad} burada bekliyor.`;
  linkEl('btn-bekle-giris').textContent = linkCozum.kazanan ? 'Afişe dön' : 'Girişe dön';
  btnLinkYolla.textContent = 'Tekrar yolla';
  linkMetin.hidden = true;
  linkPaylasDurum.hidden = true;
  ekranAc('bekle');
  btnLinkYolla.focus({ preventScroll: true });
  linkKarakterOynat(linkEl('link-bekle-tuval'), kisi, false);
}

async function linkYolla() {
  const giden = linkGiden;
  const selam = linkCozum.kazanan ? 'Karalama Güreşi bitti, afişe bak!'
    : linkMac.b === null ? 'Sana bir karalama yolladım, kapışalım mı?'
    : 'Karalama Güreşi’nde sıra sende!';
  const metin = selam + '\n' + giden.href;
  const aktif = () => durum.ekran === 'bekle' && linkGiden === giden;
  let kopyalandi = false;
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ text: metin });
      return;
    }
  } catch (hata) {
    if (hata.name === 'AbortError') return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(metin);
      kopyalandi = true;
    }
  } catch {
    // Düz HTTP ve paylaşım izinleri nedeniyle eski yöntemi de dene.
  }
  if (!aktif()) return;
  if (!kopyalandi) {
    linkMetin.value = metin;
    linkMetin.hidden = false;
    linkMetin.focus({ preventScroll: true });
    linkMetin.select();
    linkMetin.setSelectionRange(0, metin.length);
    try {
      kopyalandi = document.execCommand('copy');
    } catch {
      // Seçili metin elle kopyalanabilir.
    }
    if (kopyalandi) {
      linkMetin.hidden = true;
      btnLinkYolla.focus({ preventScroll: true });
    }
  }
  linkPaylasDurum.textContent = kopyalandi ? 'Kopyalandı. Sohbete yapıştırıp yolla.' : 'İletiyi kopyalayıp arkadaşına yolla.';
  linkPaylasDurum.hidden = false;
}

const ayniVeri = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function linkDevamiMi(eski, yeni) {
  return ayniVeri(eski.a, yeni.a) && (eski.b === null || ayniVeri(eski.b, yeni.b))
    && eski.rauntlar.every((r, i) => ayniVeri([r.a, r.b, r.ek],
      [yeni.rauntlar[i].a, yeni.rauntlar[i].b, yeni.rauntlar[i].ek]))
    && eski.bekleyen !== null
    && ayniVeri(eski.bekleyen.hamle, yeni.rauntlar[eski.rauntlar.length][eski.bekleyen.taraf])
    && (eski.bekleyen.ek === null || ayniVeri(eski.bekleyen.ek, yeni.rauntlar[eski.rauntlar.length].ek));
}

function linkOku() {
  const paket = location.hash.slice(1);
  if (!paket) return;
  const mac = coz(paket);
  if (!mac) {
    linkUyar('Bu kâğıt açılamadı. Arkadaşından tekrar iste.');
    return;
  }
  linkEl('link-uyari').hidden = true;
  const eski = kayitOku(mac.id);
  const yollayan = mac.rauntlar.length % 2 === 0 ? 'a' : 'b';
  const taraf = eski?.taraf ?? digerTaraf(yollayan);
  let etkin = { mac, taraf, paket };
  if (eski) {
    if (mac.rauntlar.length <= eski.mac.rauntlar.length) etkin = eski;
    else if (yollayan === taraf || !linkDevamiMi(eski.mac, mac)) {
      linkUyar('Bu kâğıt eldeki maçın devamı değil.');
      return;
    }
  }
  if (kayitYaz(etkin.mac, taraf, etkin.paket, { taslak: etkin.taslak })) {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  if (etkin.paket === linkTemelPaket && durum.mod === 'link' &&
      durum.ekran !== 'giris' && eski && yollayan !== taraf && linkMac.id === mac.id &&
      etkin.mac.rauntlar.length === mac.rauntlar.length) return;
  linkKaydiAc(etkin);
}

linkEl('btn-link').addEventListener('click', () => {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join('');
  linkTaraf = 'a';
  linkMac = { id, a: null, b: null, rauntlar: [], bekleyen: null };
  linkCozum = null;
  linkTemelPaket = null;
  linkCizim = null;
  linkEk = null;
  durum.mod = 'link';
  durum.skor = { a: 0, b: 0 };
  durum.rauntNo = 1;
  durum.a = null;
  durum.b = null;
  durum.hamA = [];
  durum.hamB = [];
  durum.kazanan = null;
  durum.rauntGecmisi = [];
  linkCizimAc();
});

linkEl('btn-link-devam').addEventListener('click', () => {
  const kayit = kayitOku(linkSec.value);
  if (kayit) linkKaydiAc(kayit);
});
linkEl('btn-not-giris').addEventListener('click', girisBaslat);
linkEl('btn-bekle-giris').addEventListener('click', () => {
  if (linkCozum.kazanan) posterAc();
  else girisBaslat();
});
btnLinkYolla.addEventListener('click', linkYolla);
btnLinkSonuc.addEventListener('click', () => {
  linkBekleAc(linkTemelPaket);
  linkYolla();
});
window.addEventListener('hashchange', linkOku);

sesKur({ btnMuzik: document.getElementById('btn-muzik'), btnEfekt: document.getElementById('btn-efekt') });
girisBaslat();
linkOku();
// Sahne dokusu ağırdır: dövüşün ilk karesini bekletmesin diye girişte hazırlanır.
setTimeout(dunyaPastelHazirla, 500);
