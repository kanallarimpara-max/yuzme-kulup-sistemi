// "Dünya rekorunu gerçek sürede izle": 50 m kurbağalama dünya rekoru (24,95) gerçek zamanlı 30 saniyelik dikey Reels.
// Kaynak: World Aquatics dünya rekorları (25 m, erkekler) ve Pekin 2026 programı, 01.12.2026'da kontrol edildi.
// Kulvardaki işaret ortalama hızla ilerler; gerçek ara dereceler değildir. Fotoğraf veya sporcu görüntüsü yoktur.
// Kullanım: node scripts/tanitim/rekor-reels.mjs [saniye...]   (saniye verilirse yalnız o karelerin görüntüsünü çıkarır)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const FILE = resolve(OUT, 'rekor-24-95.mp4');
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 30;
const RECORD = 24.95; const START = 1.2;

const C = { bg: '#07131a', pool: '#0b5f78', text: '#f2f7fa', text2: '#b9c9d3', accent: '#27c4d8', accentText: '#5fdcec', gold: '#f0bf4c' };
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');

// Kare: dikey havuz; yukarı gidiş ilk 25 m, dönüş son 25 m.
// Instagram düğmeleri alt 380 pikseli ve sağ alt kenarı kapatır; yazılar bu alana girmez.
const POOL = { top: 640, bottom: 1250 };
const FACTS = [
  [START + 0.9, START + 5.4, '50 m kurbağalama', 'Erkekler · 25 metrelik havuz'],
  [START + 5.4, START + 10.4, 'Bu derece bir Türk’ün', 'Emre Sakçı'],
  [START + 10.4, START + 15.2, 'Gaziantep', '27 Aralık 2021'],
  [START + 15.2, START + 20.2, 'Saniyede ortalama 2 metre', '50 m ÷ 24,95 saniye'],
  [START + 20.2, START + RECORD, 'Ve hâlâ dünya rekoru', 'Bitişe az kaldı'],
];

const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${C.text};background:${C.bg};-webkit-font-smoothing:antialiased;position:relative}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums}
.acc{color:${C.accentText}}.gold{color:${C.gold}}
.head{position:absolute;left:84px;right:84px;top:230px}
.head h1{font-weight:600;font-size:82px;letter-spacing:-.025em;line-height:1.05}
#clock{position:absolute;left:78px;top:400px;font-size:220px;font-weight:500;letter-spacing:-.06em;line-height:1}
#unit{position:absolute;left:800px;top:530px;font-size:44px;color:${C.text2}}
.pool{position:absolute;left:84px;right:150px;top:${POOL.top}px;height:${POOL.bottom - POOL.top}px;background:${C.pool};border-radius:18px;overflow:hidden;background-image:linear-gradient(rgba(255,255,255,.07) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.07) 2px,transparent 2px);background-size:54px 54px}
.wave{position:absolute;left:0;right:0;height:3px;background:rgba(255,255,255,.14)}
.rope{position:absolute;top:0;bottom:0;width:12px;background:repeating-linear-gradient(180deg,#e9eef3 0 26px,#c8323c 26px 52px,#e9eef3 52px 78px,#1f5fae 78px 104px)}
.mid{position:absolute;left:50%;top:60px;bottom:60px;width:14px;margin-left:-7px;background:rgba(3,24,34,.55)}
#trail{position:absolute;left:50%;width:64px;margin-left:-32px;border-radius:32px;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0))}
#dot{position:absolute;left:50%;width:108px;height:108px;margin-left:-54px;border-radius:50%;background:${C.gold};border:10px solid #fff;box-shadow:0 12px 40px rgba(0,0,0,.4)}
#meter{position:absolute;right:172px;width:150px;text-align:center;font-size:54px;font-weight:500}
#meter small{display:block;font-size:26px;color:${C.text2};font-family:"Plex"}
.fact{position:absolute;left:84px;right:150px;top:1330px;opacity:0}
.fact b{display:block;font-size:62px;font-weight:600;letter-spacing:-.02em;line-height:1.1}
.fact span{display:block;font-size:44px;color:${C.text2};margin-top:8px}
.note{position:absolute;left:84px;top:1262px;font-size:24px;color:${C.text2};opacity:.75}
#end{position:absolute;inset:0;background:${C.bg};opacity:0}
#end .in{position:absolute;left:84px;right:84px;top:300px}
#end .big{font-size:300px;font-weight:500;letter-spacing:-.06em;line-height:1;color:${C.gold}}
#end h1{font-size:92px;font-weight:600;letter-spacing:-.025em;line-height:1.05;margin-top:50px}
#end .box{margin-top:60px;border-top:2px solid rgba(255,255,255,.18);padding-top:40px;font-size:44px;line-height:1.35;color:${C.text2}}
#end .box strong{color:${C.text};font-weight:600;font-size:56px;display:block}
.brand{position:absolute;left:84px;top:150px;display:flex;align-items:center;gap:16px;font-size:34px;font-weight:600}
</style><body>
<div class="brand">${logoSvg(52)}Kulvar360</div>
<div class="head"><h1>Dünya rekorunu<br><span class="acc">gerçek sürede</span> izle</h1></div>
<div class="mono" id="clock">0,00</div><div id="unit">saniye</div>
<div class="pool"><div id="waves">${Array.from({ length: 9 }, (_, i) => `<div class="wave" style="top:${i * 100 + 30}px"></div>`).join('')}</div>
  <div class="mid"></div><div class="rope" style="left:170px"></div><div class="rope" style="right:170px"></div><div id="trail"></div><div id="dot"></div></div>
<div class="mono" id="meter"></div>
<p class="note">Ortalama hızla canlandırma</p>
${FACTS.map(([, , a, b], i) => `<div class="fact" id="f${i}" ><b class="${i === 1 || i === 4 ? 'gold' : ''}">${a}</b><span>${b}</span></div>`).join('')}
<div id="end"><div class="brand">${logoSvg(52)}Kulvar360</div><div class="in">
  <div class="big mono">24,95</div>
  <h1>Sen bu sürede<br><span class="acc">kaç metre</span> yüzersin?</h1>
  <p style="font-size:48px;color:${C.text2};margin-top:28px">Yorumlara yaz, takım arkadaşına gönder.</p>
  <div class="box"><strong>Pekin 2026 · 50 m kurbağalama</strong>Dünya Kısa Kulvar Şampiyonası<br>Seçmeler 5 Aralık 07.02<br>Final <b style="color:${C.gold}">6 Aralık 13.25</b> (Türkiye saati)</div>
  <p style="font-size:28px;color:${C.text2};opacity:.8;margin-top:44px">Kaynak: World Aquatics, 1 Aralık 2026</p>
</div></div>
<script>
const FACTS=${JSON.stringify(FACTS.map(([a, b]) => [a, b]))};const START=${START},REC=${RECORD},TOP=${POOL.top},LEN=${POOL.bottom - POOL.top};
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
window.render=(t)=>{
  const run=Math.max(0,Math.min(REC,t-START));
  // Son karede 24,95 tam yazılır.
  $('clock').textContent=run.toFixed(2).replace('.',',');
  const m=50*run/REC;const up=m<=25;const part=up?m/25:(m-25)/25;
  const a=LEN-64,b=64;const y=up?a+(b-a)*part:b+(a-b)*part;
  $('dot').style.top=(y-54)+'px';
  const bob=Math.sin(run*6.5)*7;$('dot').style.transform='translateX('+bob+'px)';
  const tail=run>0&&run<REC?Math.min(170,(up?a-y:y-b)):0;
  $('trail').style.height=tail+'px';$('trail').style.top=(up?y:y-tail)+'px';$('trail').style.transform=up?'none':'scaleY(-1)';
  $('meter').style.top=(TOP+y-44)+'px';$('meter').innerHTML=Math.floor(m+1e-6)+'<small>metre</small>';
  $('waves').style.transform='translateY('+((t*28)%100-50)+'px)';
  FACTS.forEach(([from,to],i)=>{const k=ease((t-from)/0.35)*(i===FACTS.length-1?1:1-clamp((t-to+0.25)/0.25));const el=$('f'+i);el.style.opacity=k;el.style.transform='translateY('+(1-ease((t-from)/0.45))*40+'px)';});
  const endAt=START+REC+0.35;$('end').style.opacity=ease((t-endAt)/0.35);
  document.querySelector('#end .in').style.transform='translateY('+(1-ease((t-endAt)/0.6))*70+'px)';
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
    await page.screenshot({ path: resolve(OUT, `rekor-kare-${t}.png`) });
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

// 128 vuruş/dk: 16 ölçü = 30 sn; bitişe doğru yükselir.
const music = `${FILE}.wav`;
compose(music, { bpm: 128, energies: [1, 1, 2, 2, 2, 2, 3, 2, 2, 3, 3, 3, 3, 3, 2, 2], seed: 95, transpose: 2, tail: 1.5 });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SECONDS - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
