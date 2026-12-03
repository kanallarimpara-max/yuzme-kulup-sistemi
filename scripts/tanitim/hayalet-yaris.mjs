// "Bir yıl önceki haliyle yarışsa?" Reels'i: kuşbakışı havuzda aynı sporcu, geçen yılki derecesinin hayaletiyle 50 m serbest yüzer.
// Veriler örnektir (12 yaş, 36,84 → 32,15); gerçek sporcu adı veya görüntüsü yoktur. 15 sn, 1080x1920.
// Kullanım: node scripts/tanitim/hayalet-yaris.mjs [saniye...]  (saniye verilirse yalnız o kareler png olarak çıkar)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const FILE = resolve(OUT, 'hayalet-yaris.mp4');
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 15;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');

const OLD = 36.84; const NEW = 32.15;
// Havuz: dikey 25 m, uzak duvar y=420, yakın duvar y=1580. İki orta kulvar.
const FAR = 420; const NEAR = 1580; const LANE = 250; const CX = W / 2;
const LANES = [CX - LANE / 2, CX + LANE / 2];

const swimmer = (id, cap, body, ghost) => `<g id="${id}" ${ghost ? 'opacity=".5"' : ''}><g transform="scale(1.4)">
  <g id="${id}k"><rect x="-15" y="56" width="11" height="50" rx="5.5" fill="${body}"/><rect x="4" y="56" width="11" height="50" rx="5.5" fill="${body}"/></g>
  <ellipse cx="0" cy="18" rx="25" ry="44" fill="${body}"/>
  <ellipse cx="0" cy="18" rx="25" ry="44" fill="${ghost ? '#ffffff' : '#0f1d29'}" opacity="${ghost ? 0.25 : 0.85}" clip-path="inset(0 0 0 0)"/>
  <g transform="translate(-22,-6)"><g id="${id}a"><rect x="-7" y="-74" width="14" height="80" rx="7" fill="${body}"/></g></g>
  <g transform="translate(22,-6)"><g id="${id}b"><rect x="-7" y="-74" width="14" height="80" rx="7" fill="${body}"/></g></g>
  <ellipse cx="0" cy="-26" rx="19" ry="22" fill="${cap}"/>
</g></g>`;

const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;color:#fff;background:#0f1d29;position:relative;-webkit-font-smoothing:antialiased}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.04em}
svg.pool{position:absolute;inset:0}
.hud{position:absolute;left:84px;right:84px;top:150px;display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600;text-shadow:0 2px 12px rgba(0,0,0,.35)}
.clock{font-size:64px;font-weight:500;color:#2fd0e3;background:rgba(47,208,227,.12);padding:6px 26px 10px;border-radius:18px}
.tag{position:absolute;font-size:30px;font-weight:600;padding:8px 18px 11px;border-radius:14px;white-space:nowrap;transform:translate(-50%,0)}
.big{position:absolute;left:84px;right:84px;text-shadow:0 4px 24px rgba(0,25,45,.6)}
#shade{position:absolute;left:0;right:0;top:330px;height:900px;background:linear-gradient(180deg,rgba(15,29,41,.85),rgba(15,29,41,.6) 60%,rgba(15,29,41,0));pointer-events:none}
h1{font-weight:600;letter-spacing:-.035em;line-height:1}
#end{position:absolute;inset:0;background:#0f1d29;opacity:0}
.cta{position:absolute;left:84px;right:84px;top:1080px;border-radius:30px;background:#2fd0e3;color:#0f1d29;padding:36px 40px 42px}
</style><body>
<svg class="pool" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa6d6"/><stop offset="1" stop-color="#0b78ad"/></linearGradient>
    <filter id="caus" x="0" y="0" width="100%" height="100%">
      <feTurbulence id="turb" type="fractalNoise" baseFrequency="0.009 0.014" numOctaves="2" seed="4"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 1.25"/>
    </filter>
    <pattern id="rope" width="24" height="30" patternUnits="userSpaceOnUse"><rect width="24" height="30" fill="#f4f7f9"/><rect y="15" width="24" height="15" fill="#e30a17"/></pattern>
    <filter id="soft" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="9"/></filter><linearGradient id="wake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#0f1d29"/>
  <rect x="0" y="${FAR - 40}" width="${W}" height="${NEAR - FAR + 80}" fill="url(#water)"/>
  ${[-2, -1, 0, 1, 2].map((i) => `<rect x="${CX + i * LANE - 9}" y="${FAR + 30}" width="18" height="${NEAR - FAR - 60}" fill="#0a3d66" opacity=".55"/><rect x="${CX + i * LANE - 40}" y="${FAR + 30}" width="80" height="12" fill="#0a3d66" opacity=".55"/><rect x="${CX + i * LANE - 40}" y="${NEAR - 42}" width="80" height="12" fill="#0a3d66" opacity=".55"/>`).join('')}
  <g id="causg" opacity=".2"><rect x="0" y="${FAR - 40}" width="${W}" height="${NEAR - FAR + 80}" filter="url(#caus)"/></g>
  <rect id="wa" x="${LANES[0] - 26}" width="52" rx="26" filter="url(#soft)" fill="url(#wake)" opacity=".5"/>
  <rect id="wb" x="${LANES[1] - 26}" width="52" rx="26" filter="url(#soft)" fill="url(#wake)" opacity=".8"/>
  ${[-1, 0, 1].map((i) => `<rect x="${CX + i * LANE * 1 + (i === 0 ? 0 : 0) - 9}" y="${FAR - 40}" width="18" height="${NEAR - FAR + 80}" fill="url(#rope)"/>`).join('')}
  ${[-2, 2].map((i) => `<rect x="${CX + i * LANE * 0.98 - 9}" y="${FAR - 40}" width="18" height="${NEAR - FAR + 80}" fill="url(#rope)"/>`).join('')}
  <rect x="0" y="${FAR - 60}" width="${W}" height="22" fill="#2fd0e3" opacity=".9"/><rect x="0" y="${NEAR + 38}" width="${W}" height="22" fill="#2fd0e3" opacity=".9"/>
  ${swimmer('s0', '#ffffff', '#e8c7a8', true)}
  ${swimmer('s1', '#2fd0e3', '#d9a47e', false)}
</svg>
<div class="hud"><div class="brand">${logoSvg(52)}Kulvar360</div><div class="clock mono" id="clock">00,00</div></div>
<div class="tag" id="t0" style="background:rgba(255,255,255,.92);color:#0f1d29">Geçen yıl · 36,84</div>
<div class="tag" id="t1" style="background:#0f1d29;color:#2fd0e3">Bu yıl · 32,15</div>
<div id="shade"></div><div class="big" id="hook" style="top:560px"><h1 style="font-size:124px">Bir yıl önceki<br>kendisiyle<br>yarışsa kim<br>kazanır?</h1>
  <p style="font-size:42px;font-weight:500;margin-top:34px;opacity:.95">12 yaş · 50 m serbest</p></div>
<div class="big" id="gap" style="top:600px;opacity:0"><h1 style="font-size:220px;font-variant-numeric:tabular-nums;color:#2fd0e3">4,69</h1><h1 style="font-size:96px;margin-top:10px">saniye daha hızlı.</h1>
  <p style="font-size:52px;font-weight:600;margin-top:40px">Aynı çocuk. Sadece bir yıl sonra.</p></div>
<div id="end"><div class="big" style="top:150px"><div class="brand">${logoSvg(52)}Kulvar360</div></div>
  <div class="big" style="top:420px"><h1 style="font-size:116px">Her derece<br>kayıtta.<br><span style="color:#2fd0e3">Gelişim<br>gözünün önünde.</span></h1></div>
  <div class="cta" id="cta"><p style="font-size:54px;font-weight:600;line-height:1.1">Kulübün için 2 hafta ücretsiz</p><p style="font-size:38px;margin-top:14px">DM'den DENEME yaz · @kulvar.360</p></div>
  <p class="big" style="top:1440px;font-size:26px;opacity:.6">Örnek veriler</p></div>
<script>
const OLD=${OLD},NEW=${NEW},FAR=${FAR},NEAR=${NEAR},LX=${JSON.stringify(LANES)};
const R0=2.4,R1=9.8,RATE=OLD/(R1-R0);
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const PX=(NEAR-FAR)/25;
// Çıkışta dalış hızı, sonra sabit; 50 m süre sonunda tam biter.
const dist=(race,total)=>{const u=clamp(race/total);return 50*(u<.12?(u/.12)*.18+0:.18+(u-.12)/.88*.82);};
const PY=(NEAR-FAR-140)/25;const place=(d)=>({y:d<=25?NEAR-70-d*PY:FAR+70+(d-25)*PY,rot:180*clamp((d-24.4)/1.2)});
window.render=(t)=>{
  const race=Math.max(0,(t-R0)*RATE);
  $('clock').textContent=Math.min(race,t<R1+0.6?race:OLD).toFixed(2).replace('.',',').padStart(5,'0');
  [[OLD,0],[NEW,1]].forEach(([total,i])=>{
    const d=dist(race,total),p=place(Math.min(d,50));const fin=race>=total;
    const g=$('s'+i);g.setAttribute('transform','translate('+LX[i]+','+p.y+') rotate('+p.rot+')');
    const ph=race*(i?7.6:6.4)*(fin||race<=0?0:1);
    $('s'+i+'a').setAttribute('transform','scale(1,'+Math.cos(ph).toFixed(3)+')');
    $('s'+i+'b').setAttribute('transform','scale(1,'+Math.cos(ph+Math.PI).toFixed(3)+')');
    $('s'+i+'k').setAttribute('transform','translate(0,'+Math.sin(ph*3)*5+')');
    const wk=$(i?'wb':'wa');const moving=race>0&&!fin;const len=moving?160:0;
    const up=p.rot<90;wk.setAttribute('y',up?p.y+90:p.y-90-len);wk.setAttribute('height',len);wk.setAttribute('transform',up?'':'rotate(180,'+LX[i]+','+(p.y-90-len/2)+')');
    const tg=$('t'+i);tg.style.left=LX[i]+'px';tg.style.top=(p.rot<90?p.y+170:p.y-230)+'px';tg.style.opacity=clamp((t-R0+0.3)/.3)*(1-clamp((t-R1-0.6)/.3));
  });
  $('turb').setAttribute('seed',4);$('causg').setAttribute('transform','translate('+(Math.sin(t*.6)*30)+','+(t*14%60)+')');
  const hk=1-clamp((t-R0+0.4)/.35);$('hook').style.opacity=hk;$('shade').style.opacity=Math.max(hk,clamp((t-R1-0.5)/.35));$('hook').style.transform='translateY('+(1-hk)*-40+'px)';
  const gp=clamp((t-R1-0.5)/.35)*(1-clamp((t-12.3)/.3));$('gap').style.opacity=gp;$('gap').style.transform='scale('+(0.94+0.06*ease((t-R1-0.5)/.4))+')';
  const e=clamp((t-12.3)/.35);$('end').style.opacity=e;$('cta').style.transform='translateY('+(1-ease((t-12.8)/.4))*60+'px)';$('cta').style.opacity=clamp((t-12.8)/.3);
};
</script></body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => { throw e; });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const stills = process.argv.slice(2).map(Number);
if (stills.length) {
  for (const t of stills) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: resolve(OUT, `hayalet-${t}.png`) }); }
  await browser.close(); process.exit(0);
}
const silent = `${FILE}.video.mp4`;
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
for (let f = 0; f < FPS * SECONDS; f += 1) {
  await page.evaluate((t) => window.render(t), f / FPS);
  if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end(); await done; await browser.close();
const music = `${FILE}.wav`;
compose(music, { bpm: 128, energies: [2, 3, 3, 3, 3, 2, 3, 3], seed: 1212, transpose: 2, tail: 1.5 });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SECONDS - 1}:d=1,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
