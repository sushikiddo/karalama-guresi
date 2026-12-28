// Dövüşü kare kare tek görüntüye döker: node araclar/serit.mjs
// Beş uç çizim + kadro; her satır bir an, ekran/serit-<ad>.jpg
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const daire = (r, x = 125, y = 125) => Array.from({ length: 41 }, (_, i) => [x + r * Math.cos(i / 40 * 6.2832), y + r * Math.sin(i / 40 * 6.2832)].map((n) => Math.round(n * 10) / 10));
const R = {
  cizgi: { cizgiler: [[[60, 125], [190, 130]]], boyalar: [] },
  nokta: { cizgiler: [[[125, 125]]], boyalar: [] },
  yuvarlak: { cizgiler: [daire(75)], boyalar: [{ x: 125, y: 125, renk: 'kirmizi', n: 1 }] },
  uzun: { cizgiler: [[[115, 30], [135, 30], [138, 220], [112, 220], [115, 30]]], boyalar: [{ x: 125, y: 125, renk: 'yesil', n: 1 }] },
  daginik: { cizgiler: [daire(20, 60, 60), daire(28, 170, 80), [[60, 180], [110, 160], [90, 210]], [[190, 190], [200, 200]]], boyalar: [{ x: 60, y: 60, renk: 'mavi', n: 4 }, { x: 170, y: 80, renk: 'sari', n: 4 }] },
};
const MAC = [
  ['yuvarlak', 'uzun', ['atil', 'celme', 'dur'], ['celme', 'dur', 'atil']],
  ['uzun', 'daginik', ['celme', 'dur', 'dur'], ['atil', 'dur', 'celme']],
  ['nokta', 'yuvarlak', ['dur', 'atil', 'celme'], ['celme', 'atil', 'dur']],
  ['cizgi', 'daginik', ['atil', 'dur', 'celme'], ['dur', 'atil', 'atil']],
  ['kadro0', 'kadro4', ['celme', 'atil', 'dur'], ['dur', 'celme', 'atil']],
];
const sayfa = `<canvas id=c></canvas><script type=module>
import {iskelet} from './js/iskelet.js'; import {raundKur,dogus} from './js/koreografi.js'; import {raunt} from './js/dovus.js';
import {KADRO} from './js/kadro.js'; import {karakterSpriteHazirla} from './js/pastel.js'; import {sahneKur} from './js/sahne.js';
const R=${JSON.stringify(R)}, W=300, H=300;
window.serit=async([ad1,ad2,ha,hb],adim)=>{
  const kur=(ad)=>{const resim=ad.startsWith('kadro')?KADRO[ad[5]].resim:R[ad]; const isk=iskelet(resim); return {isk,sprite:karakterSpriteHazirla(resim,isk),huy:'kizgin'}};
  const A=kur(ad1),B=kur(ad2), r=raunt(A.isk.guc,B.isk.guc,ha,hb), k=raundKur(r,A.isk,B.isk);
  const t2=document.createElement('canvas'); t2.style.cssText='position:fixed;left:0;top:0;width:'+W+'px;height:'+H+'px'; document.body.append(t2);
  const s=sahneKur(t2); s.boyutla?.();
  const kareler=[]; for(let t=0.7;t<1.5;t+=.4)kareler.push(['d',t*2]); for(let t=0;t<=k.sure;t+=adim)kareler.push(['f',t]);
  const c=document.getElementById('c'); const n=8; c.width=n*W; c.height=Math.ceil(kareler.length/n)*H; const x=c.getContext('2d');
  kareler.forEach(([m,t],i)=>{ const p=m==='f'?k.an(t):{a:dogus(A.isk,-70,1,t),b:dogus(B.isk,70,-1,t),kamera:{x:0,y:-20,en:300},yaprak:null};
    s.ciz({a:{...A,poz:p.a},b:{...B,poz:p.b},kamera:p.kamera,yaprak:p.yaprak},0);
    x.drawImage(t2,(i%n)*W,Math.floor(i/n)*H,W,H); x.fillStyle='#000'; x.font='16px sans-serif'; x.fillText(m+t.toFixed(2),(i%n)*W+6,Math.floor(i/n)*H+18);
  });
  t2.remove(); return c.toDataURL('image/jpeg',.8);
};
// Telefon boyutunda (390x844, 2x) bir dövüşün kare çizim süreleri (ms)
window.sure=async()=>{ const kur=i=>{const resim=KADRO[i].resim,isk=iskelet(resim);return {isk,sprite:karakterSpriteHazirla(resim,isk),huy:'kizgin'}};
  const A=kur(1),B=kur(4),k=raundKur(raunt(A.isk.guc,B.isk.guc,['atil','celme','dur'],['celme','atil','dur']),A.isk,B.isk);
  const t2=document.createElement('canvas');t2.style.cssText='position:fixed;left:0;top:0;width:390px;height:844px';document.body.append(t2);const s=sahneKur(t2);s.boyutla();
  const o=[];let t=0,son=await new Promise(requestAnimationFrame);while(t<k.sure){const b=performance.now();const p=k.an(t);s.ciz({a:{...A,poz:p.a},b:{...B,poz:p.b},kamera:p.kamera,yaprak:p.yaprak},.016);o.push([performance.now()-b,0]);const n=await new Promise(requestAnimationFrame);o.at(-1)[1]=n-son;son=n;t+=.033}
  t2.remove();const q=(i,u)=>o.map(x=>x[i]).sort((a,b)=>a-b)[Math.floor(o.length*u)].toFixed(1);return 'çizim ort/p95/en çok '+[.5,.95,.999].map(u=>q(0,u))+' ms, kare aralığı '+[.5,.95,.999].map(u=>q(1,u))+' ms';};
window.hazir=true;</script>`;
const kok = path.resolve('oyun');
const tur = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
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
const b = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--window-size=1000,1000', 'about:blank'], { stdio: 'ignore' });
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
  await gonder('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  console.log('tam hız:', await js('sure()'));
  await gonder('Emulation.setCPUThrottlingRate', { rate: 4 });
  console.log('işlemci 4 kat yavaş:', await js('sure()'));
  await gonder('Emulation.setCPUThrottlingRate', { rate: 1 });
  await gonder('Emulation.clearDeviceMetricsOverride');
  for (const m of MAC) {
    const veri = await js(`serit(${JSON.stringify(m)},0.2)`);
    if (veri) { fs.writeFileSync(`ekran/serit-${m[0]}-${m[1]}.jpg`, Buffer.from(veri.split(',')[1], 'base64')); console.log(m[0], m[1]); }
  }
} finally {
  b.kill(); server.close();
  await new Promise((r) => setTimeout(r, 800));
  try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {}
}
process.exit(hata ? 1 : 0);
