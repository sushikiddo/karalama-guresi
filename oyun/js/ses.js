// Vuruş sesleri ve müzik. Kayıtlar gerçek ve kamu malıdır (oyun/ses/KAYNAK.txt); burada ses üretilmez.
const TURLER = {
  hafif: 5, // yoklama yumruğu
  agir: 4, // belirleyici darbe
  blok: 3,
  dusus: 2,
  savur: 4, // yumruğun havayı yarması
  alkis: 1,
};
const MUZIK = { dosya: 'muzik', bas: 1, son: 41 }; // döngü saniyeleri (araclar/ses-hazirla.py)
const MUZIK_DUZEY = 0.3;
const MUZIK_KISIK = 0.17; // dövüşte vuruşlar öne çıksın
const ANAHTAR = 'karalama.ses';

const Baglam = globalThis.AudioContext ?? globalThis.webkitAudioContext;

function ayarOku() {
  const ayar = { muzik: true, efekt: true };
  try {
    const eski = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}');
    for (const k of Object.keys(ayar)) if (typeof eski?.[k] === 'boolean') ayar[k] = eski[k];
  } catch {
    // Gizli pencerede ya da bozuk kayıtta varsayılan kalır.
  }
  return ayar;
}

const ayar = ayarOku();
const tamponlar = new Map(); // ad -> { tampon, bas }
const sonCalan = {};
let ctx = null;
let efektKol = null;
let muzikKol = null;
let muzikYukleme = null;
let dovuste = false;

async function yukle(ad) {
  const yanit = await fetch(new URL(`../ses/${ad}.mp3`, import.meta.url));
  if (!yanit.ok) throw new Error(`ses ${ad}: ${yanit.status}`);
  const veri = await yanit.arrayBuffer();
  // Eski Safari söz (promise) döndürmez.
  return new Promise((tamam, hata) => ctx.decodeAudioData(veri, tamam, hata)?.catch?.(hata));
}

/** Sıkıştırılmış dosyanın başındaki sessizlik vuruşu geciktirmesin. */
function sesBasi(tampon) {
  const v = tampon.getChannelData(0);
  let tepe = 0;
  for (let i = 0; i < v.length; i++) tepe = Math.max(tepe, Math.abs(v[i]));
  let i = 0;
  while (i < v.length && Math.abs(v[i]) < tepe * 0.04) i++;
  return Math.max(0, i / tampon.sampleRate - 0.002);
}

function muzikDuzeyi(sure = 0.5) {
  if (!ctx) return;
  const hedef = !ayar.muzik ? 0 : dovuste ? MUZIK_KISIK : MUZIK_DUZEY;
  muzikKol.gain.cancelScheduledValues(ctx.currentTime);
  muzikKol.gain.setTargetAtTime(hedef, ctx.currentTime, sure / 3);
}

function muzikBaslat() {
  // İnmezse bir sonraki dokunuşta yeniden denenir.
  muzikYukleme ??= yukle(MUZIK.dosya).then((tampon) => {
    const kaynak = ctx.createBufferSource();
    kaynak.buffer = tampon;
    kaynak.loop = true;
    kaynak.loopStart = MUZIK.bas;
    kaynak.loopEnd = MUZIK.son;
    kaynak.connect(muzikKol);
    kaynak.start(0, MUZIK.bas);
  }).catch(() => { muzikYukleme = null; });
}

/** Tarayıcı sesi yalnız dokunuştan sonra açar: her dokunuşta çağrılır, ilkinde kurar. */
function uyan() {
  if (!Baglam || (!ayar.muzik && !ayar.efekt)) return;
  if (!ctx) {
    ctx = new Baglam();
    const sikistir = ctx.createDynamicsCompressor();
    sikistir.threshold.value = -10;
    sikistir.connect(ctx.destination);
    efektKol = ctx.createGain();
    efektKol.gain.value = 0.9;
    efektKol.connect(sikistir);
    muzikKol = ctx.createGain();
    muzikKol.gain.value = 0;
    muzikKol.connect(sikistir);
    for (const [tur, adet] of Object.entries(TURLER)) {
      for (let i = 1; i <= adet; i++) {
        yukle(`${tur}${i}`).then((tampon) => tamponlar.set(`${tur}${i}`, { tampon, bas: sesBasi(tampon) })).catch(() => {});
      }
    }
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  if (ayar.muzik) muzikBaslat();
  muzikDuzeyi(1.2);
}

function cal(tur, duzey = 1, hiz = 1, secili = 0) {
  if (!ctx || !ayar.efekt || ctx.state !== 'running') return;
  // Aynı kayıt art arda gelmesin.
  let no = secili || 1 + Math.floor(Math.random() * TURLER[tur]);
  if (!secili && no === sonCalan[tur]) no = 1 + (no % TURLER[tur]);
  sonCalan[tur] = no;
  const ses = tamponlar.get(`${tur}${no}`);
  if (!ses) return;
  const kaynak = ctx.createBufferSource();
  kaynak.buffer = ses.tampon;
  kaynak.playbackRate.value = hiz * (0.95 + Math.random() * 0.1);
  const kol = ctx.createGain();
  kol.gain.value = duzey;
  kaynak.connect(kol);
  kol.connect(efektKol);
  kaynak.start(0, ses.bas);
}

/** Koreografi olayını sese çevirir. */
export function olaySesi(olay) {
  const guc = Math.max(0.5, Math.min(1.5, olay.guc || 1));
  switch (olay.tur) {
    case 'darbe': cal('hafif', 0.42 * guc); break;
    // Deviren son darbe hep en dolgun kayıt (1).
    case 'carpma': cal('agir', 0.85 * guc, 1.04 - guc * 0.05, olay.dusuren ? 1 : 0); break;
    case 'celme': cal('agir', 0.6 * guc, 1.08); break;
    case 'blok': cal('blok', 0.7 * guc); break;
    case 'dusus': cal('dusus', 1); cal('alkis', 0.44); break;
    case 'sayfa': cal('savur', 0.8, 0.5); break;
    default:
  }
}

/** Yumruk değmeden hemen önceki hava sesi. */
export const SAVUR_ONCE = 0.1;
export function savurSesi(olay) {
  if (olay.vuran === undefined) return;
  cal('savur', olay.tur === 'darbe' ? 0.14 : 0.3, olay.tur === 'darbe' ? 1.1 : 0.85);
}

export function sesSahnesi(dovusMu) {
  if (dovuste === dovusMu) return;
  dovuste = dovusMu;
  muzikDuzeyi(0.8);
}

export function sesDurumu() {
  return { ...ayar, calisiyor: ctx?.state === 'running', yuklenen: tamponlar.size, muzikDuzey: muzikKol?.gain.value ?? 0 };
}

export function sesKur({ btnMuzik, btnEfekt }) {
  if (!Baglam) {
    btnMuzik.hidden = btnEfekt.hidden = true;
    return;
  }
  const goster = () => {
    for (const [btn, k, ad] of [[btnMuzik, 'muzik', 'Müzik'], [btnEfekt, 'efekt', 'Vuruş sesleri']]) {
      btn.setAttribute('aria-pressed', String(ayar[k]));
      btn.setAttribute('aria-label', ad);
      btn.title = `${ad}: ${ayar[k] ? 'açık' : 'kapalı'}`;
    }
  };
  const cevir = (k) => {
    ayar[k] = !ayar[k];
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(ayar));
    } catch {
      // Seçim bu ziyaret boyunca geçerli kalır.
    }
    uyan();
    muzikDuzeyi(0.3);
    goster();
  };
  btnMuzik.addEventListener('click', () => cevir('muzik'));
  btnEfekt.addEventListener('click', () => {
    cevir('efekt');
    cal('hafif', 0.5);
  });
  goster();
  for (const tur of ['pointerup', 'touchend', 'keydown']) window.addEventListener(tur, uyan, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });
}
