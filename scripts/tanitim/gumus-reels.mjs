// "Pekin'den gümüş": Emre Sakçı, Dünya Kısa Kulvar Şampiyonası 100 m kurbağalama finali, 15 saniyelik dikey Reels.
// Kaynak (3.12.2026'da kontrol edildi): SwimSwam 2026 Short Course Worlds Day 3 Finals Live Recap (ilk üç, 25,70 ilk 50 m,
// 2020 Türkiye rekoru 55,74), Olympics.com yarış programı (50 m kurbağalama finali 6 Aralık 18.25 Pekin = 13.25 TSİ).
// Fotoğraf veya sporcu görüntüsü yoktur; yalnız yazı ve sayı.
// Kullanım: node scripts/tanitim/gumus-reels.mjs [saniye...]   (saniye verilirse yalnız o karelerin görüntüsünü çıkarır)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const FILE = resolve(OUT, 'pekin-gumus.mp4');
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 15;

const PODIUM = [['1', 'Van Mathias', '55,00', false], ['2', 'Emre Sakçı', '55,78', true], ['3', 'Ilya Shymanovich', '55,99', false]];
const C = { bg: '#07131a', text: '#f2f7fa', text2: '#b9c9d3', silver: '#d9e2e8', red: '#e30a17', gold: '#f0bf4c', accent: '#5fdcec' };
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');

// Kapak (ilk kare) dolu durur: başlık 300 pikselden aşağıda başlar ki profil ızgarası kesmesin.
// Instagram düğmeleri alt 380 pikseli ve sağ kenarı kapatır; yazılar 84-930 x 150-1500 alanında kalır.
const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${C.text};background:${C.bg};-webkit-font-smoothing:antialiased;position:relative}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.05em}
.brand{position:absolute;left:84px;top:150px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}
.stripe{position:absolute;left:0;right:0;top:0;height:18px;background:${C.red}}
.sc{position:absolute;inset:0;opacity:0}
.tag{display:inline-block;background:${C.red};color:#fff;border-radius:14px;padding:8px 24px 12px;font-size:40px;font-weight:600}
.row{display:flex;align-items:center;gap:34px;padding:34px 40px;border-radius:26px;background:rgba(255,255,255,.06);margin-top:24px;opacity:0}
.row.me{background:${C.silver};color:${C.bg}}
.row .p{font-size:72px;font-weight:600;width:60px}.row .n{flex:1;font-size:48px;font-weight:600}.row .t{font-size:72px;font-weight:500}
.fact{border-top:3px solid rgba(255,255,255,.18);padding-top:34px;margin-top:44px;opacity:0}
.fact small{display:block;font-size:38px;color:${C.text2}}.fact b{display:block;font-size:110px;font-weight:500;line-height:1.1}
.src{position:absolute;left:84px;right:150px;top:1460px;font-size:24px;color:${C.text2};opacity:.75}
</style><body>
<div class="stripe"></div>
<div class="sc" id="s0"><div class="brand">${logoSvg(50)}Kulvar360</div><div style="position:absolute;left:84px;right:150px;top:310px">
  <span class="tag">Pekin · Dünya Şampiyonası</span>
  <h1 style="font-size:150px;margin-top:40px">Dünya<br>ikincisi!</h1>
  <p style="font-size:58px;font-weight:600;margin-top:40px">Emre Sakçı</p><p style="font-size:44px;color:${C.text2};margin-top:8px">100 m kurbağalama · kısa kulvar</p>
  <div class="mono" id="clock" style="font-size:250px;font-weight:500;line-height:1;margin-top:60px;color:${C.silver}">0,00</div></div></div>
<div class="sc" id="s1"><div class="brand">${logoSvg(50)}Kulvar360</div><div style="position:absolute;left:84px;right:150px;top:320px">
  <h1 style="font-size:96px">Final, 3 Aralık</h1>
  ${PODIUM.map(([p, n, t, me], i) => `<div class="row${me ? ' me' : ''}" id="r${i}"><span class="p">${p}</span><span class="n">${n}</span><span class="t mono">${t}</span></div>`).join('')}
  <div class="fact" id="f1"><small>İlk 50 metre</small><b class="mono">25,70</b></div></div></div>
<div class="sc" id="s2"><div class="brand">${logoSvg(50)}Kulvar360</div><div style="position:absolute;left:84px;right:150px;top:320px">
  <h1 style="font-size:96px">Türkiye rekoru<br>55,74 (2020)</h1>
  <div class="fact" id="f2" style="border:none;padding:0;margin-top:70px"><small>Bugünkü derece</small><b class="mono">55,78</b></div>
  <h1 id="f3" style="font-size:110px;margin-top:60px;color:${C.gold};opacity:0">Sadece 0,04 uzakta.</h1></div></div>
<div class="sc" id="s3"><div class="brand">${logoSvg(50)}Kulvar360</div><div style="position:absolute;left:84px;right:150px;top:300px">
  <h1 style="font-size:104px">Sırada 50 m kurbağalama.</h1>
  <p style="font-size:48px;color:${C.text2};margin-top:40px">Dünya rekoru onun:</p>
  <div class="mono" style="font-size:230px;font-weight:500;line-height:1.05;color:${C.gold}">24,95</div>
  <div id="f4" style="opacity:0;margin-top:40px"><span class="tag" style="font-size:52px">Final: Pazar 13.25</span>
  <p style="font-size:50px;font-weight:600;line-height:1.3;margin-top:50px">Tebrik mesajını yorumlara yaz.</p></div></div></div>
<p class="src">Kaynak: SwimSwam ve Olympics.com yarış programı · saatler Türkiye saati</p>
<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const pop=(id,from,t,dy=40)=>{const k=ease((t-from)/0.35);const e=$(id);e.style.opacity=k;e.style.transform='translateY('+(1-k)*dy+'px)';};
const SC=[[0,3.75],[3.75,7.5],[7.5,11.25],[11.25,99]];
window.render=(t)=>{
  SC.forEach(([a,b],i)=>{$('s'+i).style.opacity=t>=a&&t<b?1:0;});
  // Kapak karesinde derece tam yazılı durur; sonra sıfırdan sayıp yeniden 55,78'e oturur.
  const c=t<0.4?55.78:Math.min(55.78,55.78*ease((t-0.4)/2.2));$('clock').textContent=c.toFixed(2).replace('.',',');
  [2,0,1].forEach((r,i)=>pop('r'+r,3.95+i*0.45,t));pop('f1',5.6,t);
  pop('f2',8.1,t);pop('f3',9.1,t);pop('f4',12.4,t);
};
</script></body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => { throw e; });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);

const stills = process.argv.slice(2).map(Number);
if (stills.length) {
  for (const t of stills) {
    await page.evaluate((x) => window.render(x), t);
    await page.screenshot({ path: resolve(OUT, `gumus-kare-${t}.png`) });
  }
  await browser.close();
  process.exit(0);
}

const silent = `${FILE}.video.mp4`;
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
for (let f = 0; f < FPS * SECONDS; f += 1) {
  await page.evaluate((t) => window.render(t), f / FPS);
  if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end();
await done;
await browser.close();

// 128 vuruş/dk: 8 ölçü = 15 sn.
const music = `${FILE}.wav`;
compose(music, { bpm: 128, energies: [3, 3, 2, 3, 2, 3, 3, 3], seed: 578, transpose: 3, tail: 1.5 });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SECONDS - 1}:d=1,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
