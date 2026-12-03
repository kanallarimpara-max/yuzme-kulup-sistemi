// "Alt tarafı bir mayo" Reels'inin grafik bölümü: velinin aklından geçen fiş, toplam, "Ucuz?" ve Kulvar360 Market son karesi.
// Baştaki konuşma sahnesi kamerayla çekilir ve bu videonun önüne eklenir.
// Fiyatlar bir yüzme mağazasının 3 Aralık 2026 etiket fiyatlarıdır. Mağaza adı, marka ve ürün fotoğrafı kullanılmaz.
// Kullanım: node scripts/tanitim/mayo-reels.mjs [saniye...]   (saniye verilirse yalnız o karelerin görüntüsünü çıkarır)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const FILE = resolve(OUT, 'alt-tarafi-bir-mayo.mp4');
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 18;

// [ad, kuruş, fişe giriş saniyesi]
const STEP = 1.8; const FIRST = 0.5;
const ITEMS = [
  ['Yarış mayosu', 3298990],
  ['Yüzücü gözlüğü', 849990],
  ['Bone', 149990],
  ['Sırt çantası', 799990],
  ['Antrenman mayosu', 399990],
].map(([name, kurus], i) => [name, kurus, FIRST + i * STEP]);
const TOTAL = ITEMS.reduce((s, [, k]) => s + k, 0);
const TOTAL_AT = FIRST + ITEMS.length * STEP + 0.3; // 9.8
const ASK_AT = TOTAL_AT + 2.2; // 12.0
const END_AT = ASK_AT + 1.8; // 13.8

const C = { bg: '#07131a', paper: '#f6f3ea', ink: '#14202a', ink2: '#5d6b74', text: '#f2f7fa', text2: '#b9c9d3', accentText: '#5fdcec', red: '#d8323f', gold: '#f0bf4c' };
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const tl = (k) => `${Math.floor(k / 100).toLocaleString('tr-TR')},${String(k % 100).padStart(2, '0')}`;

// Instagram düğmeleri alt 380 pikseli ve sağ kenarı kapatır; yazılar bu alana girmez.
const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${C.text};background:${C.bg};-webkit-font-smoothing:antialiased;position:relative}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums}
.quote{position:absolute;left:84px;right:150px;top:150px;font-size:48px;line-height:1.2;color:${C.text2}}
.quote b{color:${C.text};font-weight:600}
#count{position:absolute;left:84px;top:390px;font-size:120px;font-weight:500;letter-spacing:-.05em;line-height:1}
#count small{font-size:56px;color:${C.text2};margin-left:18px;letter-spacing:0}
.paper{position:absolute;left:84px;right:150px;top:540px;background:${C.paper};color:${C.ink};padding:46px 52px 0;border-radius:6px 6px 0 0;box-shadow:0 30px 80px rgba(0,0,0,.45);overflow:hidden}
.paper:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:22px;background:linear-gradient(135deg,${C.bg} 11px,transparent 0) 0 0/22px 22px repeat-x,linear-gradient(225deg,${C.bg} 11px,transparent 0) 0 0/22px 22px repeat-x}
.phead{display:flex;justify-content:space-between;font-size:28px;color:${C.ink2};letter-spacing:.06em;padding-bottom:22px;border-bottom:3px dashed #cfc9b8}
.row{display:flex;justify-content:space-between;align-items:baseline;font-size:50px;padding:22px 0;border-bottom:2px dotted #d9d3c2;opacity:0}
.row span:first-child{font-weight:500}
.row .mono{font-weight:500}
#sum{display:flex;justify-content:space-between;align-items:baseline;padding:34px 0 64px;opacity:0}
#sum span:first-child{font-size:44px;font-weight:600;letter-spacing:.06em}
#sum .mono{font-size:76px;font-weight:500;letter-spacing:-.04em;color:${C.red}}
.note{position:absolute;left:84px;right:150px;top:1490px;font-size:26px;color:${C.text2};opacity:.8}
#ask{position:absolute;inset:0;background:rgba(7,19,26,.86);display:grid;place-items:center;opacity:0}
#ask b{font-size:300px;font-weight:600;letter-spacing:-.05em;color:${C.gold}}
#end{position:absolute;inset:0;background:${C.bg};opacity:0}
#end .in{position:absolute;left:84px;right:150px;top:300px}
.brand{display:flex;align-items:center;gap:18px;font-size:40px;font-weight:600}
#end h1{font-size:104px;font-weight:600;letter-spacing:-.03em;line-height:1.02;margin-top:90px}
#end h1 span{color:${C.accentText}}
#end p{font-size:48px;line-height:1.3;color:${C.text2};margin-top:44px}
#end .tag{margin-top:90px;padding-top:40px;border-top:2px solid rgba(255,255,255,.18);font-size:60px;font-weight:600}
#end .tag small{display:block;font-size:36px;font-weight:400;color:${C.text2};margin-top:10px}
</style><body>
<p class="quote">“Alt tarafı bir mayo, bir bone, bir gözlük.”<br><b>Yüzücü velisinin aklından geçen:</b></p>
<div class="mono" id="count">0,00<small>TL</small></div>
<div class="paper"><div class="phead mono"><span>YÜZÜCÜ VELİSİ</span><span>SEZON FİŞİ</span></div>
${ITEMS.map(([name, k], i) => `<div class="row" id="r${i}"><span>${name}</span><span class="mono">${tl(k)}</span></div>`).join('')}
<div id="sum"><span>TOPLAM</span><span class="mono">${tl(TOTAL)} TL</span></div></div>
<p class="note">Bir yüzme mağazasının 3 Aralık 2026 etiket fiyatları.</p>
<div id="ask"><b>Ucuz?</b></div>
<div id="end"><div class="in"><div class="brand">${logoSvg(64)}Kulvar360</div>
  <h1>Aynı ürünler<br><span>Kulvar360 Market’te</span><br>daha uygun.</h1>
  <p>Kulübün Kulvar360 kullanıyorsa veli hesabından Market’e gir.</p>
  <div class="tag">@kulvar.360<small>Kulübün yoksa bize yaz, birlikte açalım.</small></div></div></div>
<script>
const ITEMS=${JSON.stringify(ITEMS.map(([, k, at]) => [k, at]))};const TOTAL_AT=${TOTAL_AT},ASK_AT=${ASK_AT},END_AT=${END_AT};
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const tl=(k)=>Math.floor(k/100).toLocaleString('tr-TR')+','+String(k%100).padStart(2,'0');
window.render=(t)=>{
  let sum=0;
  ITEMS.forEach(([k,at],i)=>{const p=ease((t-at)/0.35);const el=$('r'+i);el.style.opacity=p;el.style.transform='translateX('+(1-p)*-60+'px)';
    sum+=Math.round(k*ease((t-at)/0.7));});
  // Sayaç her üründe tıklar, toplamda kesin değere oturur.
  $('count').firstChild.textContent=tl(sum);
  const s=ease((t-TOTAL_AT)/0.4);$('sum').style.opacity=s;$('sum').style.transform='scale('+(1.25-0.25*s)+')';$('sum').style.transformOrigin='right center';
  const a=ease((t-ASK_AT)/0.25);$('ask').style.opacity=a*(1-clamp((t-END_AT)/0.2));
  document.querySelector('#ask b').style.transform='scale('+(1.6-0.6*a)+')';
  const e=ease((t-END_AT)/0.35);$('end').style.opacity=e;document.querySelector('#end .in').style.transform='translateY('+(1-ease((t-END_AT)/0.6))*70+'px)';
};
</script></body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);

const stills = process.argv.slice(2).map(Number);
if (stills.length) {
  for (const t of stills) {
    await page.evaluate((x) => window.render(x), t);
    await page.screenshot({ path: resolve(OUT, `mayo-kare-${t}.png`) });
  }
  // Fiş ve yazılar Instagram'ın alt düğme alanına (son 380 px) girmemeli.
  const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.paper,.note,#end .tag')].map((e) => e.getBoundingClientRect().bottom)));
  console.log(low > 1920 - 380 ? `SORUN: alt sınır ${low}` : `Yerleşim temiz (en alt ${Math.round(low)} px)`);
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

// 120 vuruş/dk: 9 ölçü = 18 sn; fişte yükselir, "Ucuz?" anında en üstte.
const music = `${FILE}.wav`;
compose(music, { bpm: 120, energies: [1, 2, 2, 3, 3, 3, 2, 2, 2], seed: 55, transpose: 0, tail: 1.5 });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SECONDS - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
