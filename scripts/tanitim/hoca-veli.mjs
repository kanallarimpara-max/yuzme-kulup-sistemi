// "Hoca vs Veli" serisi: tekrar eden iki karakter tahmin yapar, yarış sonucu kimin haklı olduğunu söyler.
// Karakter fotoğrafları Cloudflare Workers AI (flux-1-schnell) ile üretildi, yetişkin ve kurgusal kişilerdir:
//   tanitim-videolari/kaynak/karakter/hoca.jpg (Kemal Hoca), veli.jpg (Sevgi Hanım). Instagram'da AI etiketi açık paylaşılır.
// Yarış bölümü seri-reels.mjs "gecti" ya da "kacti" videosundan alınır (önce onu üret).
// Kullanım: node scripts/tanitim/hoca-veli.mjs <kacti|gecti> [saniye...]
import { readFileSync, rmSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
const W = 1080; const H = 1920; const FPS = 30; const BAR = (4 * 60) / 128;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const img = (f) => `data:image/jpeg;base64,${readFileSync(resolve('tanitim-videolari', 'kaynak', 'karakter', f)).toString('base64')}`;

const EP = {
  kacti: { race: 'seri-kacti', hoca: 'Geçemez.<br>Dönüşü kötü.', veli: 'Geçer! Sabah<br>yumurta yedi', winner: 'hoca', line: 'Söylemiştim. 😏', loser: 'Yumurta yetmedi.' },
  gecti: { race: 'seri-gecti', hoca: 'Geçemez.<br>Çok yavaş.', veli: 'Geçer!<br>Hissediyorum ✨', winner: 'veli', line: 'Hissetmiştim! 🎉', loser: 'Bir şey demiyorum.' },
};
const name = process.argv[2]; const times = process.argv.slice(3).map(Number);
const ep = EP[name]; if (!ep) throw new Error(`Bölüm seç: ${Object.keys(EP).join(', ')}`);
const RACE = resolve(OUT, `${ep.race}.mp4`); if (!existsSync(RACE)) throw new Error(`Önce üret: node scripts/tanitim/seri-reels.mjs ${name}`);

// 9 ölçü = 16,875 sn: giriş 2,6 + yarış 8,9 (kaynak 0,4-9,3) + sonuç ve çağrı 5,375
const A = 2.6; const RACE_FROM = 0.4; const RACE_LEN = 8.9; const C = 9 * BAR - A - RACE_LEN;

const card = (id, f, who, role, top, h) => `<div class="pc" id="${id}" style="top:${top}px;height:${h}px"><img src="${img(f)}" style="width:100%;height:100%;object-fit:cover;object-position:50% 30%"><div class="nm"><b>${who}</b> · ${role}</div></div>`;
const page = (body, script) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:#fff;background:#062a3f;position:relative;-webkit-font-smoothing:antialiased}
.brand{position:absolute;left:84px;top:140px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600;z-index:5}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}
.pc{position:absolute;left:60px;width:960px;border-radius:36px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.4)}
.nm{position:absolute;left:24px;bottom:24px;background:rgba(6,42,63,.85);border-radius:999px;padding:10px 26px;font-size:34px}
.bub{position:absolute;background:#fff;color:#062a3f;border-radius:34px;padding:24px 34px 30px;font-size:58px;font-weight:600;line-height:1.08;box-shadow:0 14px 40px rgba(0,0,0,.35);opacity:0}
.abs{position:absolute}</style><body>${body}<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const pop=(id,from,t)=>{const k=ease((t-from)/0.3);const e=$(id);e.style.opacity=k;e.style.transform='scale('+(0.7+0.3*k)+')';return k;};
${script}</script></body></html>`;

const intro = page(`<div class="brand">${logoSvg(50)}Kulvar360</div>
<h1 class="abs" style="left:84px;top:215px;font-size:96px">Kim haklı? <span style="color:#ffd84d">Baraj 31.20</span></h1>
${card('h', 'hoca.jpg', 'Kemal Hoca', 'antrenör', 360, 560)}${card('v', 'veli.jpg', 'Sevgi Hanım', 'veli', 950, 560)}
<div class="bub" id="b1" style="right:90px;top:700px;transform-origin:100% 0">${ep.hoca}</div>
<div class="bub" id="b2" style="right:90px;top:1290px;background:#ffd84d;transform-origin:100% 0">${ep.veli}</div>
<p class="abs" style="left:84px;top:1535px;font-size:26px;opacity:.7">Karakterler yapay zekâ ile üretildi.</p>`,
`window.render=(t)=>{pop('b1',0.15,t);pop('b2',0.9,t);const z=1+0.03*t;$('h').style.transform='scale('+z+')';$('v').style.transform='scale('+z+')';};`);

const win = ep.winner === 'hoca' ? ['hoca.jpg', 'Kemal Hoca', 'antrenör'] : ['veli.jpg', 'Sevgi Hanım', 'veli'];
const lose = ep.winner === 'hoca' ? ['veli.jpg', 'Sevgi Hanım'] : ['hoca.jpg', 'Kemal Hoca'];
const outro = page(`<div class="brand">${logoSvg(50)}Kulvar360</div>
<div id="r" class="abs" style="inset:0">${card('w', win[0], win[1], win[2], 300, 820)}
<div class="bub" id="b3" style="left:70px;top:1160px;font-size:76px;transform-origin:0 0">${ep.line}</div>
<div class="abs" id="l" style="right:70px;top:1150px;width:220px;height:220px;border-radius:50%;overflow:hidden;border:8px solid #062a3f;filter:grayscale(1);opacity:0"><img src="${img(lose[0])}" style="width:100%;height:100%;object-fit:cover;object-position:50% 25%"></div>
<div class="bub" id="b4" style="right:60px;top:1385px;font-size:36px;background:#cfd8e3;transform-origin:100% 0">${lose[1]}: ${ep.loser}</div></div>
<div class="abs" id="cta" style="inset:0;background:#ffd84d;color:#062a3f;opacity:0"><div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;width:900px;top:330px"><h1 style="font-size:128px">Tahmin yok.<br>Veri var.</h1>
<p style="font-size:54px;line-height:1.3;margin-top:50px;font-weight:500">Kulvar360 her derecede<br>yaşa göre TYF barajına<br>uzaklığı gösterir.</p>
<div style="display:inline-block;background:#062a3f;color:#ffd84d;border-radius:28px;padding:26px 40px 34px;margin-top:56px"><h1 style="font-size:62px">2 hafta ücretsiz<br>DM'den DENEME yaz</h1></div></div>
<p class="abs" style="left:84px;top:1470px;font-size:28px">Karakterler yapay zekâ ile üretildi. Kurgusal yarış, örnek baraj.</p></div>`,
`const CT=${(C - 2.5).toFixed(3)};window.render=(t)=>{const z=1.08-0.08*ease(t/0.4);$('w').style.transform='scale('+z+')';pop('b3',0.25,t);
const lk=ease((t-0.8)/0.3);$('l').style.opacity=lk;pop('b4',1.1,t);const c=ease((t-CT)/0.3);$('cta').style.opacity=c;};`);

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
tab.on('pageerror', (e) => { throw e; });
const parts = [];
for (const [key, html, len] of [['a', intro, A], ['c', outro, C]]) {
  await tab.goto('about:blank'); await tab.setContent(html); await tab.evaluate(() => document.fonts.ready);
  if (times.length) {
    for (const t of times.filter((x) => (key === 'a' ? x < A : x >= A + RACE_LEN))) {
      await tab.evaluate((x) => window.render(x), key === 'a' ? t : t - A - RACE_LEN);
      await tab.screenshot({ path: resolve(OUT, `kare-hv-${name}-${t}.png`) });
    }
    continue;
  }
  const file = resolve(OUT, `hv-${key}.mp4`); parts.push([key, file]);
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
  for (let f = 0; f < Math.round(FPS * len); f += 1) {
    await tab.evaluate((x) => window.render(x), f / FPS);
    if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
}
await browser.close();
if (times.length) process.exit(0);

const FILE = resolve(OUT, `hoca-veli-${name}.mp4`);
const music = `${FILE}.wav`; const silent = `${FILE}.video.mp4`;
compose(music, { bpm: 128, energies: [2, 3, 3, 3, 3, 3, 3, 2, 2], seed: name === 'kacti' ? 51 : 53, transpose: 1, tail: 1.5 });
const [a, c] = parts.map((p) => p[1]);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', a, '-ss', String(RACE_FROM), '-t', String(RACE_LEN), '-i', RACE, '-i', c,
  '-filter_complex', '[0:v][1:v][2:v]concat=n=3:v=1:a=0,fps=30,format=yuv420p[v]', '-map', '[v]', '-c:v', 'libx264', '-crf', '20', silent]);
const total = 9 * BAR;
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${total - 0.8}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(total), '-movflags', '+faststart', FILE]);
for (const f of [silent, music, a, c]) rmSync(f);
console.log(FILE);
