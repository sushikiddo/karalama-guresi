// Karalama Güreşi: 4 boyutta baştan sona tarayıcı turu (paket kurmadan Node HTTP + CDP WebSocket).
// Kullanım: node araclar/tur.mjs
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import os from 'node:os';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { KADRO } from '../oyun/js/kadro.js';
import { kullanilan } from '../oyun/js/murekkep.js';
import { dolgu } from '../oyun/js/boya.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  ttf: 'font/ttf',
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
};

// 1) Kadro doğrulaması: mürekkep <= 8 ve her boya kapalı bölgeyi doldurmalı
for (const k of KADRO) {
  const m = kullanilan(k.resim);
  if (m > 8) {
    console.error(`KADRO HATA: ${k.ad} mürekkebi ${m.toFixed(2)} > 8`);
    process.exit(1);
  }
  for (let i = 0; i < k.resim.boyalar.length; i++) {
    const d = dolgu(k.resim, i);
    if (!d) {
      console.error(`KADRO HATA: ${k.ad} boya[${i}] kapalı bölge bulamadı`, k.resim.boyalar[i]);
      process.exit(1);
    }
  }
  console.log(`KADRO OK: ${k.ad} (mürekkep=${m.toFixed(2)}, boya=${k.resim.boyalar.length})`);
}

// 2) oyun/ klasörünü yerel HTTP ile sun
const root = path.resolve('oyun');
const server = http.createServer((req, res) => {
  const asked = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, asked === '/' ? 'index.html' : asked);
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return res.writeHead(404).end();
  }
  const ext = path.extname(file).slice(1);
  res.writeHead(200, { 'content-type': TYPES[ext] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const adresNo = process.argv.indexOf('--adres'); // yayındaki oyunu denemek için: --adres https://...
const baseUrl = adresNo > 0 ? process.argv[adresNo + 1].replace(/\/$/, '') : `http://127.0.0.1:${server.address().port}`;

const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((f) => fs.existsSync(f));

if (!chrome) {
  console.error('Chrome bulunamadı');
  server.close();
  process.exit(1);
}

const ekranDir = path.resolve('ekran');
fs.mkdirSync(ekranDir, { recursive: true });

const TURLAR = [
  { ad: 'tel-dik', w: 390, h: 844, mobil: true, mod: 'tek' },
  { ad: 'tel-dik-iki', w: 390, h: 844, mobil: true, mod: 'iki' },
  { ad: 'tel-yatay', w: 844, h: 390, mobil: true, mod: 'iki' },
  { ad: 'ipad-dik', w: 1024, h: 1366, mobil: true, mod: 'tek' },
  { ad: 'ipad-yatay', w: 1366, h: 1024, mobil: false, mod: 'tek' },
];

let toplamHata = 0;

async function tarayiciKur({ ad, w, h, mobil }, oyna) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'karalama-chrome-'));
  const browser = spawn(
    chrome,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--hide-scrollbars',
      '--mute-audio',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      `--window-size=${w},${h}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  let ws = null;
  let hatalar = [];

  try {
    let port = 0;
    let page = null;
    for (let i = 0; i < 60 && !page; i++) {
      await sleep(150);
      const portFile = path.join(profile, 'DevToolsActivePort');
      if (!fs.existsSync(portFile)) continue;
      port = Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]);
      if (!port) continue;
      page = await fetch(`http://127.0.0.1:${port}/json`)
        .then((r) => r.json())
        .then((l) => l.find((t) => t.type === 'page'))
        .catch(() => null);
    }
    if (!page) throw new Error('Tarayıcı sayfasına bağlanılamadı');

    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 0;
    const bekleyen = new Map();
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.id) {
        const fn = bekleyen.get(d.id);
        if (fn) {
          bekleyen.delete(d.id);
          fn(d.result);
        }
      } else if (d.method === 'Runtime.exceptionThrown') {
        const msg = d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text;
        hatalar.push(`EXCEPTION: ${msg}`);
      } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
        const txt = d.params.args.map((a) => a.value ?? a.description).join(' ');
        hatalar.push(`CONSOLE.ERROR: ${txt}`);
      }
    };

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const id = ++msgId;
        bekleyen.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });

    const js = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r?.exceptionDetails) {
        hatalar.push(`EVAL HATA: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      }
      return r?.result?.value;
    };

    const mouse = (type, x, y, buttons = 0) =>
      send('Input.dispatchMouseEvent', {
        type,
        x: Math.round(x),
        y: Math.round(y),
        buttons,
        clickCount: 1,
        button: type === 'mouseMoved' && !buttons ? 'none' : 'left',
      });

    const tikla = async (selector) => {
      const rect = await js(`(()=>{
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el || el.hidden || el.disabled) return null;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return null;
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
      })()`);
      if (!rect) throw new Error(`Düğme bulunamadı/gizli/pasif: ${selector}`);
      await mouse('mouseMoved', rect.x, rect.y, 0);
      await mouse('mousePressed', rect.x, rect.y, 1);
      await mouse('mouseReleased', rect.x, rect.y, 0);
      await sleep(90);
    };

    const cizYol = async (noktalar) => {
      const [x0, y0] = noktalar[0];
      await mouse('mouseMoved', x0, y0, 0);
      await mouse('mousePressed', x0, y0, 1);
      for (let i = 1; i < noktalar.length; i++) {
        await mouse('mouseMoved', noktalar[i][0], noktalar[i][1], 1);
        await sleep(12);
      }
      const [xs, ys] = noktalar[noktalar.length - 1];
      await mouse('mouseReleased', xs, ys, 0);
      await sleep(100);
    };

    const ekranCek = async (etiket, bekleMs = 80) => {
      if (bekleMs > 0) await sleep(bekleMs);
      const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
      fs.writeFileSync(path.join(ekranDir, `${ad}-${etiket}.jpg`), Buffer.from(s.data, 'base64'));
      // Görünür düğmelerin 44px altı veya ekran dışı taşma kontrolü
      const denetim = await js(`(()=>{
        const sorunlar = [];
        const vw = window.innerWidth, vh = window.innerHeight;
        document.querySelectorAll('button, a.dugme').forEach((b) => {
          if (b.hidden || b.closest('[hidden]')) return;
          const st = getComputedStyle(b);
          if (st.display === 'none' || st.visibility === 'hidden') return;
          const r = b.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          const cubuk = b.classList.contains('kalem-cubuk');
          const gorunenBoy = cubuk ? Math.min(r.bottom, vh) - Math.max(r.top, 0) : r.height;
          if (r.width < 43 || gorunenBoy < 43) {
            sorunlar.push('KUCUK:' + (b.id || b.textContent.trim() || b.getAttribute('aria-label')) + ':' + Math.round(r.width) + 'x' + Math.round(gorunenBoy));
          }
          const altSinir = cubuk ? vh + 28 : vh + 2;
          if (r.left < -2 || r.top < -2 || r.right > vw + 2 || r.bottom > altSinir) {
            sorunlar.push('TASMA:' + (b.id || b.textContent.trim() || b.getAttribute('aria-label')) + ':' + Math.round(r.right) + ',' + Math.round(r.bottom));
          }
        });
        return sorunlar;
      })()`);
      if (denetim && denetim.length) {
        hatalar.push(`DUZEN(${etiket}): ${denetim.join('; ')}`);
      }
    };

    const bekleEkran = async (hedef, maxMs = 15000) => {
      const bas = Date.now();
      while (Date.now() - bas < maxMs) {
        const simdi = await js('window.__oyun?.ekran');
        if (simdi === hedef) return true;
        await sleep(80);
      }
      const simdi = await js('window.__oyun?.ekran');
      throw new Error(`Beklenen ekran "${hedef}" gelmedi, şu an "${simdi}"`);
    };

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: 2,
      mobile: mobil,
    });

    const boyut = (width, height) => send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 2, mobile: mobil,
    });
    await oyna({ js, send, tikla, cizYol, mouse, ekranCek, bekleEkran, hatalar, boyut });
  } catch (err) {
    toplamHata++;
    console.error(`TUR COKTU [${ad}]:`, err.message, hatalar.join(' | '));
  } finally {
    try { ws?.close(); } catch {}
    try { browser.kill(); } catch {}
    await sleep(250);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    } catch {}
  }
}

async function turCalistir({ ad, w, h, mobil, mod }) {
  await tarayiciKur({ ad, w, h, mobil }, async ({ js, send, tikla, cizYol, mouse, ekranCek, bekleEkran, hatalar }) => {
    await send('Page.navigate', { url: `${baseUrl}/?hiz=8` });
    await bekleEkran('giris');
    await sleep(300);
    // Tarayıcı grafik belleğini kaybedip yarım saniyede geri getirebilir; oyun kendini yeniden boyamalı.
    const dolu = () => js(`(()=>{
      const c = document.getElementById('giris-tuval');
      if (!c || c.width === 0 || c.height === 0) return false;
      const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] > 40) n++;
      return n > 20;
    })()`);
    let girisDolu = await dolu();
    for (let i = 0; i < 15 && !girisDolu; i++) { await sleep(200); girisDolu = await dolu(); }
    await js("document.getElementById('giris-tuval').dispatchEvent(new Event('contextrestored'))");
    await sleep(250);
    girisDolu = girisDolu && await dolu();
    if (!girisDolu) hatalar.push('giris-tuval bos veya bozuk');
    await ekranCek('01-giris');

    // Başlat
    await tikla(mod === 'tek' ? '#btn-tek' : '#btn-iki');
    await bekleEkran('cizim');
    await sleep(160);
    const notAcik = () => js("!document.getElementById('cizim-not').hidden");
    if (!await notAcik()) hatalar.push('Çizim notu boş sayfada görünmüyor');
    await ekranCek('02-not');

    // 1. Oyuncu çizimi: kapalı bir şekil çiz + pastel boya ile doldur
    const cx = w * 0.5;
    const cy = h * 0.48;
    const r = Math.min(w, h) * 0.16;
    const halka = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      halka.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.1]);
    }
    await cizYol(halka);
    if (await notAcik()) hatalar.push('Çizim notu çizmeye başlayınca kapanmadı');
    // Kırmızı pastel seçip içine doldur
    await tikla('.boya-dugme[data-renk="kirmizi"]');
    await mouse('mousePressed', cx, cy, 1);
    await mouse('mouseReleased', cx, cy, 0);
    await sleep(140);

    // Tel-dik'te "Bana bir tane ver", geri al ve açık yere boya testleri yap
    if (ad === 'tel-dik') {
      await mouse('mousePressed', w * 0.08, h * 0.5, 1);
      await mouse('mouseReleased', w * 0.08, h * 0.5, 0);
      await sleep(100);
      const uyari = await js('document.getElementById("cizim-uyari")?.textContent');
      if (!uyari?.includes('açık')) hatalar.push(`Açık boya uyarısı çıkmadı: ${uyari}`);
      await tikla('#btn-hazir-ver');
      await sleep(120);
      await ekranCek('02-cizim');
      // Geri al ile kendi çizimimize dön ya da hazırla devam et: hazır kalsın, bir çizgi ekleyelim
      await tikla('#btn-kalem');
      await cizYol([[cx - r * 0.5, cy - r * 0.9], [cx, cy - r * 1.3], [cx + r * 0.5, cy - r * 0.9]]);
    } else {
      await ekranCek('02-cizim');
    }

    await tikla('#btn-cizim-hazir');

    // İki kişide perde + 2. çizim
    if (mod === 'iki') {
      await bekleEkran('perde');
      await ekranCek('03-perde');
      await tikla('#btn-perde-tamam');
      await bekleEkran('cizim');
      await sleep(140);
      await tikla('#btn-hazir-ver');
      await sleep(100);
      await tikla('#btn-hazir-ver'); // 2. karakteri al
      await sleep(120);
      await tikla('#btn-cizim-hazir');
    }

    // Tanışma
    await bekleEkran('tanisma');
    await sleep(450);
    await ekranCek('04-tanisma');
    for (let i = 0; i < 30 && (await js('__oyun.ses.yuklenen')) < 19; i++) await sleep(100);
    const ses = await js('__oyun.ses');
    if (!ses.calisiyor || ses.yuklenen !== 19 || !(ses.muzikDuzey > 0)) hatalar.push(`Ses açılmadı: ${JSON.stringify(ses)}`);
    await tikla('#btn-muzik');
    await sleep(700);
    const susan = await js('__oyun.ses');
    if (susan.muzik || susan.muzikDuzey > 0.03 || await js("document.getElementById('btn-muzik').getAttribute('aria-pressed')") !== 'false') hatalar.push(`Müzik kapanmadı: ${JSON.stringify(susan)}`);
    await tikla('#btn-tanisma-devam');

    // Maç sonuna (poster ekranına) kadar rauntları oyna
    let rauntSayac = 0;
    let dovusCekildi = false;
    let hamleCekildi = false;
    let rauntSonuCekildi = false;
    let ekCizgiCekildi = false;
    const hamleSira = [
      ['atil', 'celme', 'dur'],
      ['celme', 'dur', 'atil'],
      ['dur', 'atil', 'celme'],
      ['atil', 'atil', 'celme'],
      ['dur', 'dur', 'atil'],
    ];

    while (rauntSayac < 9) {
      rauntSayac++;
      const simdi = await js('window.__oyun?.ekran');
      if (simdi === 'poster') break;

      if (simdi === 'perde') {
        await tikla('#btn-perde-tamam');
        await sleep(100);
      }

      const ekranNow = await js('window.__oyun?.ekran');
      if (ekranNow === 'cizim') {
        // Ek çizgi turu!
        await sleep(150);
        await cizYol([[cx - r * 0.6, cy], [cx + r * 0.9, cy - r * 0.4]]);
        if (!ekCizgiCekildi) {
          await ekranCek('07-ek-cizgi');
          ekCizgiCekildi = true;
        }
        await tikla('#btn-cizim-hazir');
        await sleep(100);
        continue;
      }

      if (ekranNow === 'hamle') {
        const set = hamleSira[(rauntSayac - 1) % hamleSira.length];
        await tikla(`.hamle-kart[data-hamle="${set[0]}"]`);
        await tikla(`.hamle-kart[data-hamle="${set[1]}"]`);
        if (!hamleCekildi) {
          // Geri al test et
          await tikla('#btn-hamle-geri');
          await tikla(`.hamle-kart[data-hamle="${set[1]}"]`);
          await tikla(`.hamle-kart[data-hamle="${set[2]}"]`);
          await ekranCek('05-hamle');
          hamleCekildi = true;
        } else {
          await tikla(`.hamle-kart[data-hamle="${set[2]}"]`);
        }
        await tikla('#btn-hamle-tamam');

        if (mod === 'iki') {
          await bekleEkran('perde');
          await tikla('#btn-perde-tamam');
          await bekleEkran('hamle');
          const set2 = hamleSira[rauntSayac % hamleSira.length];
          for (const h of set2) await tikla(`.hamle-kart[data-hamle="${h}"]`);
          await tikla('#btn-hamle-tamam');
        }

        // Dövüş ekranı
        await bekleEkran('dovus');
        if (!dovusCekildi) {
          // Vuruş ve sebep yazısının görünmesini bekle, hemen o anı çek
          const dbas = Date.now();
          while (Date.now() - dbas < 2200) {
            const sebepVar = await js('!document.getElementById("kart-sebep")?.hidden');
            if (sebepVar) break;
            await sleep(20);
          }
          await ekranCek('06-dovus', 0);
          dovusCekildi = true;
        }

        // Dövüşün bitmesini bekle (raunt veya poster)
        const bas = Date.now();
        while (Date.now() - bas < 18000) {
          const e = await js('window.__oyun?.ekran');
          if (e === 'raunt' || e === 'poster') break;
          await sleep(100);
        }

        const sonra = await js('window.__oyun?.ekran');
        if (sonra === 'poster') break;
        if (sonra === 'raunt') {
          if (!rauntSonuCekildi) {
            await ekranCek('06b-raunt-sonu');
            rauntSonuCekildi = true;
          }
          await tikla('#btn-raunt-devam');
          await sleep(120);
        }
      }
    }

    await bekleEkran('poster', 10000);
    await sleep(300);
    const posterBilgi = await js(`(()=>{
      const img = document.getElementById('poster-resim');
      return { ok: img?.complete && img?.naturalWidth === 1080 && img?.naturalHeight === 1350, w: img?.naturalWidth, h: img?.naturalHeight };
    })()`);
    if (!posterBilgi?.ok) {
      hatalar.push(`Poster 1080x1350 değil: ${JSON.stringify(posterBilgi)}`);
    }
    await ekranCek('08-poster');

    // "Bir daha" düğmesi girişe döndürmeli
    await tikla('#btn-bir-daha');
    await bekleEkran('giris');

    const ozet = await js('JSON.stringify({ ekran: __oyun.ekran, skor: __oyun.skor })');
    if (hatalar.length) {
      toplamHata += hatalar.length;
      console.error(`TUR HATA [${ad}]:`, hatalar.join(' | '));
    } else {
      console.log(`TUR OK [${ad} ${w}x${h} ${mod}]: ${ozet}`);
    }
  });
}

const linkAdres = `${baseUrl}/?hiz=16`;
const paylasimYok = `
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  document.execCommand = () => false;
`;

async function linkIlkEkran(taraf) {
  await taraf.send('Page.addScriptToEvaluateOnNewDocument', { source: paylasimYok });
  await taraf.send('Page.navigate', { url: linkAdres });
  await taraf.bekleEkran('giris');
}

async function linkGit(taraf, url, ekran) {
  // Gerçek hashchange: belgeyi yeniden yüklemeden WhatsApp'tan gelen yeni kâğıt.
  await taraf.js(`location.hash = ${JSON.stringify(new URL(url).hash)}`);
  await taraf.bekleEkran(ekran);
}

async function linkHamle(taraf, hamle) {
  await taraf.bekleEkran('hamle');
  for (let i = 0; i < 3; i++) await taraf.tikla(`.hamle-kart[data-hamle="${hamle}"]`);
  await taraf.tikla('#btn-hamle-tamam');
}

async function gidenLink(taraf) {
  await taraf.bekleEkran('bekle');
  const metin = await taraf.js("document.querySelector('#link-metin').value");
  const [satir, url, ...kalan] = metin.split('\n');
  assert.ok(satir && url?.startsWith(linkAdres + '#') && !kalan.length);
  assert.ok(url.length <= 4000);
  return url;
}

async function linkEkranlariCek(taraf, etiket) {
  for (const [boy, w, h] of [
    ['tel-dik', 390, 844], ['tel-yatay', 844, 390],
    ['ipad-dik', 1024, 1366], ['ipad-yatay', 1366, 1024],
  ]) {
    await taraf.boyut(w, h);
    await taraf.ekranCek(`${etiket}-${boy}`, 160);
  }
  await taraf.boyut(390, 844);
  await sleep(100);
}

async function linkliTur() {
  const telefon = { w: 390, h: 844, mobil: true };
  await tarayiciKur({ ad: 'link-a', ...telefon }, async (a) => {
    await tarayiciKur({ ad: 'link-b', ...telefon }, async (b) => {
      await Promise.all([linkIlkEkran(a), linkIlkEkran(b)]);
      await a.tikla('#btn-link');
      await a.bekleEkran('cizim');
      await a.tikla('#btn-hazir-ver');
      await a.tikla('#btn-cizim-hazir');
      await linkHamle(a, 'atil');
      const davet = await gidenLink(a);
      assert.equal(await a.js("document.querySelector('#link-metin').value.split('\\n')[0]"),
        'Sana bir karalama yolladım, kapışalım mı?');
      await linkGit(a, davet, 'bekle');
      assert.equal(await a.js('location.hash'), '');
      await a.tikla('#btn-link-yolla');
      assert.equal(await gidenLink(a), davet);
      await linkEkranlariCek(a, 'bekle');
      for (const [api, ifade] of [
        ['share', '({ text }) => { window.ileti = text; }'],
        ['clipboard', '{ writeText(text) { window.ileti = text; } }'],
      ]) {
        await a.js(`Object.defineProperty(navigator, '${api}', { value: ${ifade}, configurable: true })`);
        await a.tikla('#btn-link-yolla');
        assert.equal(await a.js("window.ileti.split('\\n').at(-1)"), davet);
        await a.js(`delete window.ileti; Object.defineProperty(navigator, '${api}', { value: undefined, configurable: true })`);
      }
      await a.tikla('#btn-bekle-giris');
      await a.bekleEkran('giris');
      await linkEkranlariCek(a, 'suren-mac');
      await a.tikla('#btn-link-devam');
      await a.bekleEkran('bekle');

      await linkGit(b, davet, 'not');
      assert.equal(await b.js('location.hash'), '');
      assert.equal(await b.js("getComputedStyle(document.querySelector('.link-kat-ust')).animationName"), 'kagit-durt');
      await linkEkranlariCek(b, 'katli-not');
      await b.tikla('#btn-link-ac');
      assert.equal(await b.js("document.querySelector('#link-not-davet').textContent"), 'sana meydan okuyor');
      assert.equal(await b.js("document.querySelector('#link-not-davet').hidden"), false);
      await linkEkranlariCek(b, 'acik-not');
      await b.tikla('#btn-link-oku');
      await b.bekleEkran('cizim');
      const cizgi = Array.from({ length: 21 }, (_, i) => {
        const aci = i * Math.PI / 10;
        return [195 + Math.cos(aci) * 63, 420 + Math.sin(aci) * 53];
      });
      await b.cizYol(cizgi);
      await b.tikla('.boya-dugme[data-renk="mavi"]');
      await b.mouse('mousePressed', 195, 420, 1);
      await b.mouse('mouseReleased', 195, 420);
      await b.tikla('#btn-cizim-hazir');
      const bAdi = await b.js('__oyun.b.ad');
      assert.equal(await b.js('__oyun.b.huy'), 'dertli');
      assert.notEqual(bAdi, await a.js('__oyun.a.ad'));
      await linkHamle(b, 'celme');
      await b.bekleEkran('raunt');
      assert.deepEqual(await b.js('__oyun.skor'), { a: 1, b: 0 });
      const oynanan = (taraf) => taraf.js('({ a: __oyun.a, b: __oyun.b, hamA: __oyun.hamA, hamB: __oyun.hamB, skor: __oyun.skor })');
      const ilkRaunt = await oynanan(b);

      // Yollamadan yenile: girişteki kayıt aynı raundu oynatır.
      await b.send('Page.reload');
      await b.bekleEkran('giris');
      await b.tikla('#btn-link-devam');
      await b.bekleEkran('raunt');
      assert.deepEqual(await oynanan(b), ilkRaunt);
      await b.ekranCek('yenilemeden-sonra-raunt');

      // Henüz cevap yollanmamışken bile eski davet hamle ekranını geri açamaz.
      await linkGit(b, davet, 'dovus');
      assert.equal(await b.js('location.hash'), '');
      await b.bekleEkran('raunt');
      assert.deepEqual(await oynanan(b), ilkRaunt);
      await b.tikla('#btn-raunt-devam');
      await b.bekleEkran('cizim');
      await b.cizYol([[150, 380], [190, 365], [220, 375]]);
      await b.tikla('#btn-cizim-hazir');
      await linkHamle(b, 'celme');
      const yanit = await gidenLink(b);
      assert.equal(await b.js("document.querySelector('#link-metin').value.split('\\n')[0]"),
        'Karalama Güreşi’nde sıra sende!');
      await b.ekranCek('ekli-karalama-bekliyor');

      // Cevap verildikten sonra daveti yeniden açınca aynı cevap korunur.
      await linkGit(b, davet, 'bekle');
      assert.equal(await b.js('location.hash'), '');
      await b.tikla('#btn-link-yolla');
      assert.equal(await gidenLink(b), yanit);
      // Belge yeniden yüklenince de ayrı localStorage'daki cevap korunur.
      await b.send('Page.navigate', { url: `${linkAdres}&yenile=1${new URL(davet).hash}` });
      await b.bekleEkran('bekle');
      await b.tikla('#btn-link-yolla');
      assert.equal(new URL(await b.js("document.querySelector('#link-metin').value.split('\\n').at(-1)")).hash, new URL(yanit).hash);

      await linkGit(a, yanit, 'not');
      await a.tikla('#btn-link-ac');
      assert.equal(await a.js("document.querySelector('#link-not-davet').hidden"), true);
      await a.tikla('#btn-link-oku');
      await a.bekleEkran('raunt');
      assert.deepEqual(await a.js('__oyun.skor'), { a: 1, b: 0 });
      await a.tikla('#btn-raunt-devam');
      await linkHamle(a, 'atil');
      await a.bekleEkran('poster');
      await linkEkranlariCek(a, 'sonuc');
      await a.tikla('#btn-link-sonuc');
      const sonuc = await gidenLink(a);
      await linkGit(b, sonuc, 'not');
      await b.tikla('#btn-link-ac');
      await b.tikla('#btn-link-oku');
      await b.bekleEkran('poster');
      const ozet = (taraf) => taraf.js('({ a: __oyun.a, b: __oyun.b, skor: __oyun.skor, kazanan: __oyun.kazanan })');
      const [sol, sag] = await Promise.all([ozet(a), ozet(b)]);
      assert.deepEqual(sol, sag);
      assert.deepEqual(sol.skor, { a: 2, b: 0 });
      assert.equal(sol.kazanan, 'a');
      assert.equal(sol.b.ad, bAdi);
      assert.equal(await b.js("document.querySelector('#btn-link-sonuc').hidden"), true);

      await b.tikla('#btn-bir-daha');
      await linkGit(b, linkAdres + '#bozuk', 'giris');
      assert.match(await b.js("document.querySelector('#link-uyari').hidden ? '' : document.querySelector('#link-uyari').textContent"), /açılamadı/);
      await b.ekranCek('bozuk-baglanti');

      await b.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Kapalı', 'SecurityError'); } });`,
      });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: davet });
      await b.bekleEkran('not');
      assert.equal(await b.js('location.hash'), new URL(davet).hash);
      assert.equal(await b.js("getComputedStyle(document.querySelector('.link-kat-ust')).animationName"), 'none');
      await b.send('Page.reload');
      await b.bekleEkran('not');
      assert.equal(await b.js('location.hash'), new URL(davet).hash);
      await b.tikla('#btn-link-ac');
      assert.equal(await b.js("matchMedia('(prefers-reduced-motion: reduce)').matches"), true);
      await b.ekranCek('kayit-kapali');
      await b.tikla('#btn-link-oku');
      await b.bekleEkran('cizim');
      await b.tikla('#btn-hazir-ver');
      await b.tikla('#btn-cizim-hazir');
      await linkHamle(b, 'celme');
      await b.bekleEkran('raunt');
      assert.deepEqual(await b.js('__oyun.skor'), { a: 1, b: 0 });
      assert.deepEqual([...a.hatalar, ...b.hatalar], []);
      console.log(`TUR OK [iki ayrı tarayıcı, linkli maç]: ${sol.a.ad} / ${sol.b.ad}, 2–0; davet ${davet.length}, yanıt ${yanit.length}, sonuç ${sonuc.length} karakter`);
    });
  });
}

try {
  if (!process.argv.includes('--link')) await Promise.all(TURLAR.map(turCalistir));
  if (!process.argv.includes('--yerel')) await linkliTur();
} finally {
  server.close();
}

if (toplamHata > 0) {
  console.error(`TOPLAM ${toplamHata} HATA`);
  process.exit(1);
}
console.log('TUM TURLAR BASARILI');
