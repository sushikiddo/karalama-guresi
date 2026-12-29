import { olcu } from './sekil.js';
import { HAK, EK_HAK, kullanilan, ekle } from './murekkep.js';
import { boyaDene } from './boya.js';
import { KADRO, resimKopyala } from './kadro.js';
import { resimSayfadaCiz } from './pastel.js';

function yuv(n) {
  return Math.round(n * 10) / 10;
}

function cizgiUzunlugu(cizgi) {
  let top = 0;
  for (let i = 1; i < cizgi.length; i++) {
    top += Math.hypot(cizgi[i][0] - cizgi[i - 1][0], cizgi[i][1] - cizgi[i - 1][1]);
  }
  return top;
}

/**
 * Tam ekran çizim ekranı denetleyicisi.
 */
export function cizimKur(el, { onBitti }) {
  const tuval = el.querySelector('#cizim-tuval');
  const ctx = tuval.getContext('2d');
  const kimEl = el.querySelector('#cizim-kim');
  const murekkepKutu = el.querySelector('#murekkep-kutu');
  const murekkepDolgu = el.querySelector('#murekkep-dolgu');
  const murekkepYazi = el.querySelector('#murekkep-yazi');
  const uyariEl = el.querySelector('#cizim-uyari');
  const btnHazir = el.querySelector('#btn-cizim-hazir');
  const btnKalem = el.querySelector('#btn-kalem');
  const boyaPaleti = el.querySelector('#boya-paleti');
  const boyaDugmeleri = Array.from(boyaPaleti.querySelectorAll('.boya-dugme'));
  const btnGeriAl = el.querySelector('#btn-geri-al');
  const btnTemizle = el.querySelector('#btn-temizle');
  const btnHazirVer = el.querySelector('#btn-hazir-ver');
  const notEl = el.querySelector('#cizim-not');
  const btnNot = el.querySelector('#btn-cizim-not');

  let acik = false;
  let ekMod = false;
  let ekBoy = 100;
  let tabanCizgiSayisi = 0;

  let resim = { cizgiler: [], boyalar: [] };
  let gecmis = [];
  let hazirKadroId = null;
  let hazirDegisti = false;
  let kadroSira = 0;

  let arac = 'kalem'; // 'kalem' | renk adı
  let kalemGoruldu = false;
  let aktifPointerId = null;
  let aktifPointerTipi = null;
  let aktifCizgi = null;
  let cizimOncesiKopya = null;
  let sonNokta = null;
  let kuruUyarildi = false;

  let cssW = 390;
  let cssH = 844;
  let dpr = 1;
  let gorunum = { olcek: 1, x0: 0, y0: 0 };
  let uyariZamanlayici = null;
  let rafBekliyor = false;

  const dolguOnbellek = new WeakMap();

  function uyariGoster(metin, sure = 2100) {
    uyariEl.textContent = metin;
    uyariEl.hidden = false;
    clearTimeout(uyariZamanlayici);
    uyariZamanlayici = setTimeout(() => {
      uyariEl.hidden = true;
    }, sure);
  }

  /** "Ne çizeyim?" notu boş sayfada durur, ilk dokunuşta çekilir. */
  function notGoster(acikMi) {
    notEl.hidden = !acikMi;
    btnNot.setAttribute('aria-expanded', String(acikMi));
  }

  function gorunumHesapla() {
    if (!ekMod || resim.cizgiler.length === 0) {
      const kisa = Math.max(120, Math.min(cssW, cssH));
      const olcek = kisa / 250;
      gorunum = {
        olcek,
        x0: cssW * 0.5 - 125 * olcek,
        y0: cssH * 0.5 - 125 * olcek,
      };
      return;
    }
    const m = olcu({
      cizgiler: resim.cizgiler.slice(0, Math.max(1, tabanCizgiSayisi)),
      boyalar: resim.boyalar,
    });
    const en = Math.max(m.maxX - m.minX, 60);
    const boy = Math.max(m.maxY - m.minY, 60);
    const ustPay = 82;
    const altPay = 104;
    const uygunW = Math.max(140, cssW - 44);
    const uygunH = Math.max(140, cssH - ustPay - altPay);
    const olcek = Math.min((uygunW * 0.68) / en, (uygunH * 0.68) / boy);
    const ortaY = ustPay + uygunH * 0.5;
    gorunum = {
      olcek,
      x0: cssW * 0.5 - m.cx * olcek,
      y0: ortaY - m.cy * olcek,
    };
  }

  function ekrandanSayfaya(clientX, clientY) {
    const rect = tuval.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return [
      yuv((sx - gorunum.x0) / gorunum.olcek),
      yuv((sy - gorunum.y0) / gorunum.olcek),
    ];
  }

  function boyutla() {
    if (!acik) return;
    const rect = tuval.getBoundingClientRect();
    cssW = Math.max(1, Math.round(rect.width || window.innerWidth));
    cssH = Math.max(1, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    tuval.width = Math.round(cssW * dpr);
    tuval.height = Math.round(cssH * dpr);
    gorunumHesapla();
    ciz();
  }

  function murekkepGuncelle() {
    let oran = 1;
    if (ekMod) {
      const ekCizgi = resim.cizgiler[tabanCizgiSayisi];
      const sinir = Math.max(1, EK_HAK * ekBoy);
      const harcanan = ekCizgi ? cizgiUzunlugu(ekCizgi) : 0;
      oran = Math.max(0, 1 - harcanan / sinir);
    } else {
      const kull = resim.cizgiler.length ? kullanilan(resim) : 0;
      oran = Math.max(0, 1 - kull / HAK);
    }
    const dolguEn = Math.max(0, Math.min(80, Math.round(oran * 80)));
    murekkepDolgu.setAttribute('width', String(dolguEn));
    murekkepKutu.classList.toggle('az', oran < 0.22 && oran > 0.01);
    murekkepKutu.classList.toggle('bitti', oran <= 0.01);
    if (oran <= 0.01) murekkepYazi.textContent = 'Kurudu';
    else if (oran < 0.25) murekkepYazi.textContent = 'Azaldı';
    else murekkepYazi.textContent = ekMod ? 'Ek hak' : 'Dolu';

    btnGeriAl.disabled = gecmis.length === 0;
  }

  function ciz() {
    rafBekliyor = false;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    ctx.translate(gorunum.x0, gorunum.y0);
    ctx.scale(gorunum.olcek, gorunum.olcek);

    const canliSonIndex = aktifCizgi ? resim.cizgiler.length - 1 : -1;
    resimSayfadaCiz(ctx, resim, { canliSonIndex, dolguOnbellek });

    ctx.restore();
    murekkepGuncelle();
  }

  function cizPlanla() {
    if (rafBekliyor) return;
    rafBekliyor = true;
    requestAnimationFrame(ciz);
  }

  function aracSec(yeniArac) {
    arac = yeniArac;
    const kalemMi = arac === 'kalem';
    btnKalem.classList.toggle('secili', kalemMi);
    btnKalem.setAttribute('aria-pressed', String(kalemMi));
    for (const d of boyaDugmeleri) {
      const sec = d.dataset.renk === arac;
      d.classList.toggle('secili', sec);
      d.setAttribute('aria-pressed', String(sec));
    }
    tuval.style.cursor = kalemMi ? 'crosshair' : 'pointer';
  }

  /**
   * Hızlı çizgide mürekkep bitince çizgiyi havada kesmek yerine sınıra kadar ikili aramayla uzatır.
   */
  function siniraKadarUzat(hedef, secenek) {
    if (!sonNokta || !aktifCizgi) return false;
    let lo = 0;
    let hi = 1;
    let enIyi = null;
    for (let k = 0; k < 7; k++) {
      const mid = (lo + hi) * 0.5;
      const aday = [
        yuv(sonNokta[0] + (hedef[0] - sonNokta[0]) * mid),
        yuv(sonNokta[1] + (hedef[1] - sonNokta[1]) * mid),
      ];
      const deneme = [...aktifCizgi];
      const denemeResim = {
        cizgiler: resim.cizgiler.map((c) => (c === aktifCizgi ? deneme : c)),
        boyalar: resim.boyalar,
      };
      if (ekle(deneme, aday, denemeResim, secenek)) {
        enIyi = aday;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    if (enIyi && Math.hypot(enIyi[0] - sonNokta[0], enIyi[1] - sonNokta[1]) >= 0.4) {
      if (ekle(aktifCizgi, enIyi, resim, secenek)) {
        sonNokta = enIyi;
        return true;
      }
    }
    return false;
  }

  function noktaIsle(p) {
    if (!aktifCizgi) return;
    if (sonNokta) {
      const mes = Math.hypot(p[0] - sonNokta[0], p[1] - sonNokta[1]);
      if (mes < 1.1) return;
    }
    const secenek = ekMod ? { ekBoy } : {};
    const ok = ekle(aktifCizgi, p, resim, secenek);
    if (ok) {
      sonNokta = p;
    } else {
      siniraKadarUzat(p, secenek);
      if (!kuruUyarildi) {
        kuruUyarildi = true;
        uyariGoster('Kalem kurudu! Yine de hazır diyebilirsin.');
      }
    }
  }

  function avucCizgisiniSil() {
    if (aktifPointerId === null) return;
    aktifPointerId = null;
    aktifPointerTipi = null;
    aktifCizgi = null;
    sonNokta = null;
    if (cizimOncesiKopya) {
      resim = cizimOncesiKopya.resim;
      hazirKadroId = cizimOncesiKopya.hazirKadroId;
      hazirDegisti = cizimOncesiKopya.hazirDegisti;
    }
    cizimOncesiKopya = null;
  }

  function cizgiBitir(iptal = false) {
    if (aktifPointerId === null) return;
    const c = aktifCizgi;
    aktifPointerId = null;
    aktifPointerTipi = null;
    aktifCizgi = null;
    sonNokta = null;

    if (c && c.length > 0) {
      if (cizimOncesiKopya) gecmis.push(cizimOncesiKopya);
      hazirDegisti = true;
    } else if (c) {
      const idx = resim.cizgiler.indexOf(c);
      if (idx >= 0) resim.cizgiler.splice(idx, 1);
    }
    cizimOncesiKopya = null;
    if (iptal) ciz();
    else cizPlanla();
  }

  tuval.addEventListener('pointerdown', (e) => {
    if (!acik) return;
    if (e.button && e.button !== 0) return;

    // Apple Pencil gelince süren parmak/avuç çizgisini tamamen iptal edip sil ve Pencil'la başla
    if (e.pointerType === 'pen') {
      kalemGoruldu = true;
      if (aktifPointerId !== null && aktifPointerTipi === 'touch') {
        avucCizgisiniSil();
      }
    } else if (e.pointerType === 'touch' && kalemGoruldu) {
      return;
    }

    if (aktifPointerId !== null) return;

    e.preventDefault();
    notGoster(false);
    const p = ekrandanSayfaya(e.clientX, e.clientY);

    if (arac !== 'kalem' && !ekMod) {
      const kayit = boyaDene(resim, p[0], p[1], arac);
      if (!kayit) {
        uyariGoster('Burası açık, çizgiyi kapat');
        return;
      }
      gecmis.push({
        resim: resimKopyala(resim),
        hazirKadroId,
        hazirDegisti,
      });
      resim.boyalar.push(kayit);
      hazirDegisti = true;
      ciz();
      return;
    }

    if (ekMod && resim.cizgiler.length > tabanCizgiSayisi) {
      uyariGoster('Yalnız bir çizgi — değiştirmek için geri al');
      return;
    }

    cizimOncesiKopya = {
      resim: resimKopyala(resim),
      hazirKadroId,
      hazirDegisti,
    };
    aktifPointerId = e.pointerId;
    aktifPointerTipi = e.pointerType || 'mouse';
    aktifCizgi = [];
    sonNokta = null;
    kuruUyarildi = false;
    resim.cizgiler.push(aktifCizgi);

    try {
      tuval.setPointerCapture(e.pointerId);
    } catch {
      // Sentetik olaylarda capture olmayabilir
    }

    noktaIsle(p);
    cizPlanla();
  });

  tuval.addEventListener('pointermove', (e) => {
    if (!acik || e.pointerId !== aktifPointerId || !aktifCizgi) return;
    e.preventDefault();
    const olaylar = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null;
    if (olaylar && olaylar.length > 0) {
      for (const co of olaylar) {
        noktaIsle(ekrandanSayfaya(co.clientX, co.clientY));
      }
    } else {
      noktaIsle(ekrandanSayfaya(e.clientX, e.clientY));
    }
    cizPlanla();
  });

  tuval.addEventListener('pointerup', (e) => {
    if (e.pointerId !== aktifPointerId) return;
    e.preventDefault();
    cizgiBitir(false);
  });

  tuval.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== aktifPointerId) return;
    cizgiBitir(true);
  });

  tuval.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  tuval.addEventListener('gesturestart', (e) => e.preventDefault());

  btnKalem.addEventListener('click', () => aracSec('kalem'));
  for (const d of boyaDugmeleri) {
    d.addEventListener('click', () => aracSec(d.dataset.renk));
  }

  btnNot.addEventListener('click', () => notGoster(notEl.hidden));

  btnGeriAl.addEventListener('click', () => {
    if (aktifPointerId !== null) cizgiBitir(true);
    if (gecmis.length === 0) return;
    const onceki = gecmis.pop();
    resim = onceki.resim;
    hazirKadroId = onceki.hazirKadroId;
    hazirDegisti = onceki.hazirDegisti;
    ciz();
  });

  btnTemizle.addEventListener('click', () => {
    if (ekMod) return;
    if (aktifPointerId !== null) cizgiBitir(true);
    if (resim.cizgiler.length === 0 && resim.boyalar.length === 0) return;
    gecmis.push({
      resim: resimKopyala(resim),
      hazirKadroId,
      hazirDegisti,
    });
    resim = { cizgiler: [], boyalar: [] };
    hazirKadroId = null;
    hazirDegisti = false;
    notGoster(true);
    ciz();
  });

  btnHazirVer.addEventListener('click', () => {
    if (ekMod) return;
    if (aktifPointerId !== null) cizgiBitir(true);
    const karakter = KADRO[kadroSira % KADRO.length];
    kadroSira = (kadroSira + 1) % KADRO.length;
    gecmis.push({
      resim: resimKopyala(resim),
      hazirKadroId,
      hazirDegisti,
    });
    resim = resimKopyala(karakter.resim);
    hazirKadroId = karakter.id;
    hazirDegisti = false;
    notGoster(false);
    uyariGoster(karakter.ad, 1400);
    ciz();
  });

  btnHazir.addEventListener('click', () => {
    if (aktifPointerId !== null) cizgiBitir(false);
    if (!ekMod && resim.cizgiler.length === 0) {
      uyariGoster('Önce bir karalama çiz!');
      return;
    }
    if (ekMod && resim.cizgiler.length <= tabanCizgiSayisi) {
      uyariGoster('Önce bir çizgi ekle!');
      return;
    }
    const sonuc = {
      resim: resimKopyala(resim),
      kadroId: hazirKadroId,
      degisti: hazirDegisti,
    };
    const hata = onBitti?.(sonuc);
    if (hata) uyariGoster(hata, 4200);
    else if (acik) kapat();
  });

  window.addEventListener('resize', boyutla);
  window.addEventListener('orientationchange', () => setTimeout(boyutla, 120));

  function ac({
    etiket = '1. Oyuncu',
    baslangicResim = null,
    ekCizgi = false,
    kadroId = null,
  } = {}) {
    acik = true;
    ekMod = Boolean(ekCizgi);
    kimEl.textContent = etiket;
    uyariEl.hidden = true;
    kalemGoruldu = false;
    aktifPointerId = null;
    aktifPointerTipi = null;
    aktifCizgi = null;
    gecmis = [];

    if (ekMod && baslangicResim) {
      resim = resimKopyala(baslangicResim);
      tabanCizgiSayisi = resim.cizgiler.length;
      ekBoy = Math.max(olcu(resim).S || 100, 100);
      hazirKadroId = kadroId;
      hazirDegisti = true;
      aracSec('kalem');
      boyaPaleti.hidden = true;
      btnTemizle.hidden = true;
      btnHazirVer.hidden = true;
    } else {
      resim = baslangicResim ? resimKopyala(baslangicResim) : { cizgiler: [], boyalar: [] };
      tabanCizgiSayisi = 0;
      ekBoy = 100;
      hazirKadroId = kadroId;
      hazirDegisti = false;
      aracSec('kalem');
      boyaPaleti.hidden = false;
      btnTemizle.hidden = false;
      btnHazirVer.hidden = false;
    }

    btnNot.hidden = ekMod;
    notGoster(!ekMod && resim.cizgiler.length === 0);
    requestAnimationFrame(() => boyutla());
  }

  function kapat() {
    acik = false;
    aktifPointerId = null;
    aktifPointerTipi = null;
    aktifCizgi = null;
    clearTimeout(uyariZamanlayici);
  }

  return { ac, kapat, boyutla };
}
