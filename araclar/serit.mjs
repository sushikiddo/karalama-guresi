// Dövüşü kare kare tek görüntüye döker: node araclar/serit.mjs
// Tek eşleşme: node araclar/serit.mjs --mac atil-celme --huy kizgin,asik --yakin  ·  seçenekler: --liste
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const daire = (r, x = 125, y = 125) => Array.from({ length: 41 }, (_, i) => [x + r * Math.cos(i / 40 * 6.2832), y + r * Math.sin(i / 40 * 6.2832)].map((n) => Math.round(n * 10) / 10));
const ellipse = (rx, ry, x, y) => daire(1, 0, 0).map(([u, v]) => [x + u * rx, y + v * ry]);
const R = {
  kucukkafa: { cizgiler: [ellipse(53, 63, 120, 145), daire(12, 119, 72)], boyalar: [
    { x: 120, y: 138, renk: 'mavi', n: 2 }, { x: 119, y: 72, renk: 'sari', n: 2 }] },
  copadam: { cizgiler: [daire(18, 112, 64), [[112, 82], [112, 145], [90, 182]], [[112, 145], [136, 179]],
    [[86, 112], [112, 98], [138, 107]]], boyalar: [{ x: 112, y: 65, renk: 'pembe', n: 4 }] },
  armut: { cizgiler: [[[123, 58], [137, 62], [143, 80], [139, 99], [162, 132], [169, 155],
    [158, 181], [128, 189], [99, 182], [84, 161], [92, 127], [112, 99], [106, 84], [110, 64], [123, 58]]],
    boyalar: [{ x: 124, y: 133, renk: 'yesil', n: 1 }] },
  cizgi: { cizgiler: [[[60, 125], [190, 130]]], boyalar: [] },
  nokta: { cizgiler: [[[125, 125]]], boyalar: [] },
  yuvarlak: { cizgiler: [daire(75)], boyalar: [{ x: 125, y: 125, renk: 'kirmizi', n: 1 }] },
  uzun: { cizgiler: [[[115, 30], [135, 30], [138, 220], [112, 220], [115, 30]]], boyalar: [{ x: 125, y: 125, renk: 'yesil', n: 1 }] },
  daginik: { cizgiler: [daire(20, 60, 60), daire(28, 170, 80), [[60, 180], [110, 160], [90, 210]], [[190, 190], [200, 200]]], boyalar: [{ x: 60, y: 60, renk: 'mavi', n: 4 }, { x: 170, y: 80, renk: 'sari', n: 4 }] },
};
const uc = (hamle) => [hamle, hamle, hamle];
const MAC = {
  'atil-celme': ['kucukkafa', 'copadam', uc('atil'), uc('celme')],
  'celme-dur': ['kadro0', 'kadro4', uc('celme'), uc('dur')],
  'dur-atil': ['uzun', 'yuvarlak', uc('dur'), uc('atil')],
  'atil-atil': ['yuvarlak', 'nokta', uc('atil'), uc('atil')],
  'celme-celme': ['armut', 'copadam', uc('celme'), uc('celme')],
  'dur-dur': ['daginik', 'cizgi', uc('dur'), uc('dur')],
  'masaya': ['cizgi', 'daginik', ['atil', 'dur', 'celme'], ['dur', 'atil', 'atil']],
};
const secim = process.argv.indexOf('--mac');
const huyArg = process.argv.indexOf('--huy');
const huylarSecim = huyArg >= 0 && process.argv[huyArg + 1]
  ? process.argv[huyArg + 1].split(',').map((s) => s.trim()).filter(Boolean)
  : null;
const yakinMod = process.argv.includes('--yakin');
const telefonMod = process.argv.includes('--telefon');
if (process.argv.includes('--liste')) {
  console.log(Object.keys(MAC).join('\n'));
  process.exit(0);
}
const eslesmeler = secim < 0 ? Object.entries(MAC) : [[process.argv[secim + 1], MAC[process.argv[secim + 1]]]];
if (eslesmeler.some(([, m]) => !m)) {
  throw new Error('Maç seçimi: ' + Object.keys(MAC).join(', '));
}
const sayfa = `<style>@font-face{font-family:'Shantell Sans';src:url('./yazi/ShantellSans.ttf') format('truetype');font-weight:100 900;}</style><canvas id=c></canvas><script type=module>
import {iskelet} from './js/iskelet.js'; import {raundKur,dogus} from './js/koreografi.js'; import {raunt} from './js/dovus.js';
import {adTak} from './js/ad.js'; import {KADRO} from './js/kadro.js'; import {karakterSpriteHazirla} from './js/pastel.js'; import {sahneKur} from './js/sahne.js';
const R=${JSON.stringify(R)}, W=220, H=220;
await document.fonts.ready;
window.telefonKare=async([ad1,ad2,ha,hb],huylar)=>{
  const kur=(ad,ozelHuy)=>{const resim=ad.startsWith('kadro')?KADRO[ad[5]].resim:R[ad]; const isk=iskelet(resim); return {isk,sprite:karakterSpriteHazirla(resim,isk),huy:ozelHuy||adTak(resim).huy}};
  const hA=huylar?.[0]||'kizgin', hB=huylar?.[1]||'asik';
  const A=kur(ad1,hA),B=kur(ad2,hB), r=raunt(A.isk.guc,B.isk.guc,ha,hb), k=raundKur(r,A.isk,B.isk,{huyA:A.huy,huyB:B.huy});
  const laf=k.olaylar.find(o=>o.tur==='laf')||{t:2.55,sure:0.9};
  const hedefT=laf.t+laf.sure*0.38;
  const t2=document.createElement('canvas'); t2.style.cssText='position:fixed;left:0;top:0;width:390px;height:844px'; document.body.append(t2);
  const s=sahneKur(t2); s.boyutla();
  let once=0, olayIdx=0;
  for(let t=0;t<=hedefT+1e-6;t+=1/60){
    const tt=Math.min(t,hedefT);
    const p=k.an(tt);
    while(olayIdx<k.olaylar.length && k.olaylar[olayIdx].t<=tt+.0001) s.olayEkle(k.olaylar[olayIdx++]);
    s.ciz({a:{...A,poz:p.a},b:{...B,poz:p.b},kamera:p.kamera,yaprak:p.yaprak},tt-once);
    once=tt;
  }
  const url=t2.toDataURL('image/jpeg',.9);
  t2.remove();
  return url;
};
window.serit=async([ad1,ad2,ha,hb],adim,huylar,yakin)=>{
  const kur=(ad,ozelHuy)=>{const resim=ad.startsWith('kadro')?KADRO[ad[5]].resim:R[ad]; const isk=iskelet(resim); return {isk,sprite:karakterSpriteHazirla(resim,isk),huy:ozelHuy||adTak(resim).huy}};
  const hA=huylar?.[0]||null, hB=huylar?.[1]||huylar?.[0]||null;
  const A=kur(ad1,hA),B=kur(ad2,hB), r=raunt(A.isk.guc,B.isk.guc,ha,hb), k=raundKur(r,A.isk,B.isk,{huyA:A.huy,huyB:B.huy});
  const t2=document.createElement('canvas'); t2.style.cssText='position:fixed;left:0;top:0;width:'+W+'px;height:'+H+'px'; document.body.append(t2);
  const s=sahneKur(t2); s.boyutla?.();
  let kareler=[];
  let hedefDarbe=null;
  if(yakin){
    hedefDarbe=k.olaylar.find(o=>o.sonDarbe&&o.uzuv)||k.olaylar.find(o=>o.uzuv);
    const bas=Math.max(0,hedefDarbe.t-0.24), son=Math.min(k.sure,hedefDarbe.t+(hedefDarbe.don||0.18)+0.32);
    for(let f=0;bas+f/60<=son+1e-6;f++) kareler.push(['f',bas+f/60]);
  }else{
    kareler=[['d',1.55],['d',1.95],['d',2.55]];
    const cevrim=new Set([k.sure,...k.olaylar.filter(o=>o.uzuv).map(o=>o.t)]);
    for(let i=0;i*adim<=k.sure;i++)cevrim.add(i*adim);
    for(const t of [...cevrim].sort((a,b)=>a-b))if(t>(kareler.at(-1)[0]==='f'?kareler.at(-1)[1]+.001:-1))kareler.push(['f',t]);
  }
  const c=document.getElementById('c'); const n=yakin?10:12; c.width=n*W; c.height=Math.ceil(kareler.length/n)*H; const x=c.getContext('2d');
  let olayIdx=0, once=yakin?Math.max(0,kareler[0][1]-1/60):0;
  if(yakin){
    while(olayIdx<k.olaylar.length && k.olaylar[olayIdx].t<kareler[0][1]-0.001) olayIdx++;
  }
  kareler.forEach(([m,t],i)=>{ const p=m==='f'?k.an(t):{a:dogus(A.isk,-70,1,t),b:dogus(B.isk,70,-1,t),kamera:{x:0,y:-20,en:300},yaprak:null};
    let dt=m==='f'?t-once:0;
    if(m==='f')while(olayIdx<k.olaylar.length && k.olaylar[olayIdx].t<=t+.0001){
      const olay=k.olaylar[olayIdx++];s.olayEkle(olay);dt=Math.min(dt,Math.max(0,t-olay.t));
    }
    s.ciz({a:{...A,poz:p.a},b:{...B,poz:p.b},kamera:p.kamera,yaprak:p.yaprak},dt);
    if(m==='f')once=t;
    const gx=(i%n)*W, gy=Math.floor(i/n)*H;
    x.drawImage(t2,gx,gy,W,H);
    let etiket=m+t.toFixed(yakin?3:2);
    if(yakin&&hedefDarbe){
      const evre=t<hedefDarbe.t-0.05?'GERIL':t<hedefDarbe.t?'ATIS':t<=hedefDarbe.t+hedefDarbe.don?'DON':'SONRA';
      etiket='#'+i+' '+t.toFixed(3)+' '+evre;
    }
    x.fillStyle='rgba(255,255,255,.78)'; x.fillRect(gx+2,gy+2,yakin?150:68,20);
    x.fillStyle='#000'; x.font='13px sans-serif'; x.fillText(etiket,gx+6,gy+16);
  });
  t2.remove(); return c.toDataURL('image/jpeg',.82);
};
// Telefon boyutunda (390x844, 2x) bir dövüşün kare çizim süreleri (ms)
window.sure=async()=>{ const kur=i=>{const resim=KADRO[i].resim,isk=iskelet(resim);return {isk,sprite:karakterSpriteHazirla(resim,isk),huy:'kizgin'}};
  const A=kur(1),B=kur(4),k=raundKur(raunt(A.isk.guc,B.isk.guc,['atil','celme','dur'],['celme','atil','dur']),A.isk,B.isk);
  const t2=document.createElement('canvas');t2.style.cssText='position:fixed;left:0;top:0;width:390px;height:844px';document.body.append(t2);const s=sahneKur(t2);s.boyutla();
  const o=[];let t=0,son=await new Promise(requestAnimationFrame);while(t<k.sure){const b=performance.now();const p=k.an(t);s.ciz({a:{...A,poz:p.a},b:{...B,poz:p.b},kamera:p.kamera,yaprak:p.yaprak},.016);o.push([performance.now()-b,0]);const n=await new Promise(requestAnimationFrame);o.at(-1)[1]=n-son;son=n;t+=.033}
  t2.remove();const q=(i,u)=>o.map(x=>x[i]).sort((a,b)=>a-b)[Math.floor(o.length*u)].toFixed(1);return 'çizim ort/p95/en çok '+[.5,.95,.999].map(u=>q(0,u))+' ms, kare aralığı '+[.5,.95,.999].map(u=>q(1,u))+' ms';};
window.hazir=true;</script>`;
const kok = path.resolve('oyun');
const tur = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.ttf': 'font/ttf' };
const server = http.createServer((q, r) => {
  if (q.url === '/serit') return r.writeHead(200, { 'content-type': 'text/html' }).end(sayfa);
  const f = path.join(kok, q.url.split('?')[0]);
  if (!f.startsWith(kok) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': tur[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
fs.mkdirSync('ekran', { recursive: true });
const profil = fs.mkdtempSync(path.resolve('ekran/.chrome-'));
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((f) => fs.existsSync(f));
const b = spawn(chrome, ['--headless=new', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--window-size=1000,1000', 'about:blank'], { stdio: 'ignore' });
let hata = 0;
try {
  let p;
  for (let i = 0; i < 80 && !p; i++) {
    await new Promise((r) => setTimeout(r, 150));
    const f = path.join(profil, 'DevToolsActivePort');
    if (fs.existsSync(f)) p = await fetch(`http://127.0.0.1:${fs.readFileSync(f, 'utf8').split('\n')[0]}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
  }
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const bek = new Map();
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) bek.get(d.id)(d.result); else if (d.method === 'Runtime.exceptionThrown') { hata++; console.log(d.params.exceptionDetails.exception?.description); } };
  const gonder = (method, params = {}) => new Promise((r) => { bek.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => { const s = await gonder('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (s.exceptionDetails) { hata++; console.log(s.exceptionDetails.exception?.description); } return s.result?.value; };
  await gonder('Runtime.enable');
  await gonder('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/serit` });
  for (let i = 0; i < 60 && !(await js('window.hazir===true')); i++) await new Promise((r) => setTimeout(r, 100));
  if (process.argv.includes('--olc')) {
    await gonder('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    console.log('tam hız:', await js('sure()'));
    await gonder('Emulation.setCPUThrottlingRate', { rate: 4 });
    console.log('işlemci 4 kat yavaş:', await js('sure()'));
    await gonder('Emulation.setCPUThrottlingRate', { rate: 1 });
    await gonder('Emulation.clearDeviceMetricsOverride');
  }
  if (telefonMod) {
    await gonder('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    for (const [id, m] of eslesmeler) {
      const veri = await js(`telefonKare(${JSON.stringify(m)},${JSON.stringify(huylarSecim)})`);
      const ek = huylarSecim ? '-' + huylarSecim.join('_') : '';
      if (veri) { fs.writeFileSync(`ekran/telefon-${id}${ek}.jpg`, Buffer.from(veri.split(',')[1], 'base64')); console.log('telefon-' + id + ek); }
    }
    await gonder('Emulation.clearDeviceMetricsOverride');
  } else {
    for (const [id, m] of eslesmeler) {
      const veri = await js(`serit(${JSON.stringify(m)},0.1,${JSON.stringify(huylarSecim)},${JSON.stringify(yakinMod)})`);
      const ek = (huylarSecim ? '-' + huylarSecim.join('_') : '') + (yakinMod ? '-yakin' : '');
      if (veri) { fs.writeFileSync(`ekran/serit-${id}${ek}.jpg`, Buffer.from(veri.split(',')[1], 'base64')); console.log(id + ek); }
    }
  }
} finally {
  b.kill(); server.close();
  await new Promise((r) => setTimeout(r, 800));
  try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {}
}
process.exit(hata ? 1 : 0);
