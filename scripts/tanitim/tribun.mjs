// "Tribün kronometresi": konuşan karakterlerle kısa skeç. Veli telefonla süre tutar, hoca tabelayı gösterir.
// Konuşan klipler yerelde SadTalker (GFPGAN) + Edge TTS ile üretildi, kaynak/konusan klasöründedir (gitignore):
//   veli-s1.mp4, hoca-s2.mp4, veli-s3.mp4, hoca-s4.mp4 (2048x2048, ses gömülü).
// Karakterler yapay zekâ ile üretilmiş yetişkin kurgusal kişilerdir; Instagram'da AI etiketi açık paylaşılır.
// Kullanım: node scripts/tanitim/tribun.mjs [saniye...]  (saniye verilirse yalnız son bölümden kare alır)
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
const SRC = resolve('tanitim-videolari', 'kaynak', 'konusan');
const W = 1080; const H = 1920; const FPS = 30; const BAR = (4 * 60) / 128;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const times = process.argv.slice(2).map(Number);

// Kırpma: arka plandaki seyirciler kadraja girmesin diye yalnız yüz ve gövde (x, 900x1600 bölge).
const CLIPS = [
  { f: 'veli-s1', x: 560, who: 'Sevgi Hanım · veli', say: 'Hocam! Telefonla tuttum,<br><b>33.1!</b> Geçti!' },
  { f: 'hoca-s2', x: 606, who: 'Kemal Hoca · antrenör', say: 'Tabela <b>33.48</b> diyor,<br>Sevgi Hanım.' },
  { f: 'veli-s3', x: 560, who: 'Sevgi Hanım · veli', say: 'Ama benim telefon<br>daha hassas…' },
  { f: 'hoca-s4', x: 606, who: 'Kemal Hoca · antrenör', say: 'Telefonu bırakın,<br>çocuğu izleyin.' },
];
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const lens = CLIPS.map((c) => dur(resolve(SRC, `${c.f}.mp4`)));
const TALK = lens.reduce((a, b) => a + b, 0);
const total = 9 * BAR; const E = total - TALK; // son bölüm: sonuç kartı + çağrı

const page = (body, script = 'window.render=()=>{};') => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden;background:transparent}
body{font-family:"Plex",system-ui,sans-serif;color:#fff;position:relative;-webkit-font-smoothing:antialiased}
.brand{position:absolute;left:84px;top:140px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600;z-index:5}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}.abs{position:absolute}
.cap{position:absolute;left:60px;right:60px;bottom:250px;background:#fff;color:#062a3f;border-radius:34px;padding:26px 36px 34px;box-shadow:0 14px 40px rgba(0,0,0,.35)}
.cap small{display:block;font-size:30px;opacity:.65;margin-bottom:6px}.cap p{font-size:62px;font-weight:600;line-height:1.08}.cap b{color:#c2410c}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,42,63,.75) 0,rgba(6,42,63,0) 22%,rgba(6,42,63,0) 55%,rgba(6,42,63,.8) 100%)}
.row{display:flex;justify-content:space-between;align-items:baseline;padding:28px 0;border-bottom:2px solid rgba(6,42,63,.12);font-size:44px}
.row b{font-size:76px;letter-spacing:-.03em}</style><body>${body}<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const pop=(id,from,t)=>{const k=ease((t-from)/0.3);const e=$(id);e.style.opacity=k;e.style.transform='scale('+(0.85+0.15*k)+')';return k;};
${script}</script></body></html>`;

const overlay = (c, i) => page(`<div class="shade"></div><div class="brand">${logoSvg(50)}Kulvar360</div>
${i === 0 ? '<h1 class="abs" style="left:84px;top:215px;font-size:84px">Telefon mu,<br><span style="color:#ffd84d">tabela mı?</span></h1>' : ''}
<div class="cap"><small>${c.who}</small><p>${c.say}</p></div>
<p class="abs" style="left:84px;bottom:190px;font-size:26px;opacity:.8">Karakterler yapay zekâ ile üretildi.</p>`);

const CT = E - 2.6;
const end = page(`<div class="abs" style="inset:0;background:#062a3f"></div><div class="brand">${logoSvg(50)}Kulvar360</div>
<div id="card" class="abs" style="left:60px;right:60px;top:330px;background:#fff;color:#062a3f;border-radius:40px;padding:50px 56px 30px;opacity:0">
<p style="font-size:34px;opacity:.6">Aynı yüzme, iki süre</p>
<div class="row" id="r1" style="opacity:0"><span>Tribündeki telefon</span><b style="text-decoration:line-through;opacity:.5">33.10</b></div>
<div class="row" id="r2" style="opacity:0"><span>Elektronik tabela</span><b style="color:#0e7a3e">33.48</b></div>
<p id="r3" style="font-size:40px;line-height:1.25;padding:30px 0 20px;opacity:0">Elle tutulan süre resmî değildir.<br>Resmî olan tabeladır.</p></div>
<div class="abs" id="cta" style="inset:0;background:#ffd84d;color:#062a3f;opacity:0"><div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;width:900px;top:330px"><h1 style="font-size:128px">Tahmin yok.<br>Veri var.</h1>
<p style="font-size:54px;line-height:1.3;margin-top:50px;font-weight:500">Kulvar360 her derecede<br>yaşa göre TYF barajına<br>uzaklığı gösterir.</p>
<div style="display:inline-block;background:#062a3f;color:#ffd84d;border-radius:28px;padding:26px 40px 34px;margin-top:56px"><h1 style="font-size:62px">2 hafta ücretsiz<br>DM'den DENEME yaz</h1></div></div>
<p class="abs" style="left:84px;top:1470px;font-size:28px">Karakterler yapay zekâ ile üretildi. Kurgusal sahne.</p></div>`,
`window.render=(t)=>{pop('card',0.1,t);pop('r1',0.5,t);pop('r2',1.1,t);pop('r3',1.8,t);$('cta').style.opacity=ease((t-${CT.toFixed(3)})/0.3);};`);

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
tab.on('pageerror', (e) => { throw e; });
const load = async (html) => { await tab.goto('about:blank'); await tab.setContent(html); await tab.evaluate(() => document.fonts.ready); };
const tmp = [];
if (times.length) {
  await load(end);
  for (const t of times) { await tab.evaluate((x) => window.render(x), t); await tab.screenshot({ path: resolve(OUT, `kare-tribun-${t}.png`) }); }
  for (const [i, c] of CLIPS.entries()) { await load(overlay(c, i)); await tab.screenshot({ path: resolve(OUT, `kare-tribun-ust-${i}.png`), omitBackground: true }); }
  await browser.close(); process.exit(0);
}
const pngs = [];
for (const [i, c] of CLIPS.entries()) {
  await load(overlay(c, i)); const p = resolve(OUT, `tr-ust-${i}.png`);
  await tab.screenshot({ path: p, omitBackground: true }); pngs.push(p); tmp.push(p);
}
await load(end);
const endFile = resolve(OUT, 'tr-son.mp4'); tmp.push(endFile);
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), endFile], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
for (let f = 0; f < Math.round(FPS * E); f += 1) {
  await tab.evaluate((x) => window.render(x), f / FPS);
  if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end(); await done; await browser.close();

// Konuşma bölümü: her klip kırpılır, hafif yakınlaşır, üstüne yazı katmanı biner; ses klipten gelir.
const args = ['-hide_banner', '-loglevel', 'error', '-y'];
CLIPS.forEach((c) => args.push('-i', resolve(SRC, `${c.f}.mp4`)));
pngs.forEach((p) => args.push('-i', p));
args.push('-i', endFile);
const n = CLIPS.length; let fc = '';
CLIPS.forEach((c, i) => {
  const fr = Math.round(lens[i] * FPS);
  fc += `[${i}:v]fps=${FPS},crop=900:1600:${c.x}:0,scale=${W}:${H},zoompan=z='1+0.0006*on':x='iw/2-iw/zoom/2':y='ih/3-ih/zoom/3':d=1:s=${W}x${H}:fps=${FPS},trim=end_frame=${fr},setpts=PTS-STARTPTS[c${i}];`;
  fc += `[c${i}][${n + i}:v]overlay=0:0,format=yuv420p[v${i}];[${i}:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:${(fr / FPS).toFixed(3)},asetpts=PTS-STARTPTS[a${i}];`;
});
fc += `${CLIPS.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${n}:v=1:a=1[tv][ta];[${2 * n}:v]fps=${FPS},format=yuv420p[ev];[tv][ev]concat=n=2:v=1:a=0[v]`;
const talkSil = resolve(OUT, 'tr-video.mp4'); const voice = resolve(OUT, 'tr-ses.wav'); tmp.push(talkSil, voice);
args.push('-filter_complex', fc, '-map', '[v]', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', talkSil, '-map', '[ta]', voice);
execFileSync('ffmpeg', args);

const music = resolve(OUT, 'tr-muzik.wav'); tmp.push(music);
compose(music, { bpm: 128, energies: [1, 1, 1, 1, 1, 2, 3, 3, 2], seed: 61, transpose: 1, tail: 1.5 });
const FILE = resolve(OUT, 'tribun-kronometre.mp4');
const talkEnd = (lens.reduce((a, b) => a + b, 0)).toFixed(3);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', talkSil, '-i', voice, '-i', music,
  '-filter_complex', `[2:a]volume='if(lt(t,${talkEnd}),0.18,0.9)':eval=frame[m];[1:a]apad,volume=1.6[s];[s][m]amix=inputs=2:duration=longest:normalize=0,afade=t=out:st=${(total - 0.8).toFixed(3)}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', String(total), '-movflags', '+faststart', FILE]);
for (const f of tmp) rmSync(f);
writeFileSync(resolve(OUT, 'tribun-kronometre.txt'), `süre ${total.toFixed(2)} sn, konuşma ${TALK.toFixed(2)} sn\n`);
console.log(FILE);
