// "Tribün kronometresi": konuşan karakterlerle merak döngülü skeç.
// Akış: kanca (veli "geçti" der, soru açılır) → hoca bekletir → veli ısrar eder → "Sence geçti mi?" →
// tabela rakamları slot gibi döner → KAÇTI damgası → hoca son lafı söyler → çağrı.
// Konuşan klipler yerelde SadTalker (GFPGAN) + Edge TTS ile üretildi, kaynak/konusan klasöründedir (gitignore):
//   veli-s1.mp4, hoca-s5.mp4, veli-s3.mp4, hoca-s4.mp4 (2048x2048, 25 fps, ses gömülü).
// Karakterler yapay zekâ ile üretilmiş yetişkin kurgusal kişilerdir; baraj örnektir. Instagram'da AI etiketi açık paylaşılır.
// Kullanım: node scripts/tanitim/tribun.mjs [saniye...]  (saniye verilirse yalnız tabela ve çağrı bölümünden kare alır)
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

const BARAJ = '33.40'; const PHONE = '33.10'; const BOARD = '33.48'; const GAP = '0.08';
const V = 'Sevgi Hanım · veli'; const K = 'Kemal Hoca · antrenör';
// Kırpma: arka plandaki seyirciler kadraja girmesin diye yalnız yüz ve gövde (x, 900x1600 bölge).
const CLIPS = [
  { f: 'veli-s1', x: 560, who: V, say: `Hocam! Telefonla tuttum,<br><b>${PHONE}!</b> Geçti!`, hook: true },
  { f: 'hoca-s5', x: 606, who: K, say: 'Bekleyin.<br>Tabela daha yanmadı.' },
  { f: 'veli-s3', x: 560, who: V, say: 'Ama benim telefon<br>daha hassas…' },
  { f: 'hoca-s4', x: 606, who: K, say: 'Telefonu bırakın,<br>çocuğu izleyin.', after: true },
];
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const lens = CLIPS.map((c) => Math.round(dur(resolve(SRC, `${c.f}.mp4`)) * FPS) / FPS);
const R = 4.6; // tabela bölümü
const total = 10 * BAR;
const C = total - lens.reduce((a, b) => a + b, 0) - R; // çağrı
// Sıra: klip0, klip1, klip2, TABELA, klip3, ÇAĞRI
const order = [['k', 0], ['k', 1], ['k', 2], ['r'], ['k', 3], ['c']];
const starts = []; { let t = 0; for (const o of order) { starts.push(t); t += o[0] === 'k' ? lens[o[1]] : o[0] === 'r' ? R : C; } }
const revealAt = starts[3]; const LAND = 3.0; // tabelanın oturduğu an (bölüm içi)

const page = (body, script = 'window.render=()=>{};') => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden;background:transparent}
body{font-family:"Plex",system-ui,sans-serif;color:#fff;position:relative;-webkit-font-smoothing:antialiased}
.brand{position:absolute;left:84px;top:140px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600;z-index:5}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}.abs{position:absolute}
.cap{position:absolute;left:60px;right:60px;bottom:250px;background:#fff;color:#062a3f;border-radius:34px;padding:26px 36px 34px;box-shadow:0 14px 40px rgba(0,0,0,.35)}
.cap small{display:block;font-size:30px;opacity:.65;margin-bottom:6px}.cap p{font-size:62px;font-weight:600;line-height:1.08}.cap b{color:#c2410c}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,42,63,.85) 0,rgba(6,42,63,0) 28%,rgba(6,42,63,0) 55%,rgba(6,42,63,.8) 100%)}
.chip{position:absolute;right:60px;top:128px;background:#000;border:3px solid #333;border-radius:20px;padding:14px 24px;font-size:30px;line-height:1.2;text-align:right}
.chip b{display:block;font-size:56px;font-variant-numeric:tabular-nums;color:#ffb020;letter-spacing:.02em}
.led{font-variant-numeric:tabular-nums;font-weight:600;letter-spacing:.02em}</style><body>${body}<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const pop=(id,from,t,s=0.85)=>{const k=ease((t-from)/0.25);const e=$(id);e.style.opacity=k;e.style.transform='scale('+(s+(1-s)*k)+')';return k;};
${script}</script></body></html>`;

// Konuşma katmanı: üstte açık soru ve tabela göstergesi (tabelaya kadar "--.--"), altta altyazı.
const overlay = (c) => page(`<div class="shade"></div><div class="brand">${logoSvg(50)}Kulvar360</div>
${c.after
    ? `<div class="chip">Tabela<b style="color:#ff5a4f">${BOARD}</b>KAÇTI · ${GAP} sn</div>
<h1 class="abs" style="left:84px;top:215px;font-size:78px">Telefon <span style="text-decoration:line-through;opacity:.6">${PHONE}</span><br><span style="color:#ff8a80">Tabela ${BOARD}</span></h1>`
    : `<div class="chip">Tabela<b>--.--</b>Baraj ${BARAJ}</div>
<h1 class="abs" style="left:84px;top:215px;font-size:${c.hook ? 92 : 78}px;width:620px">${c.hook ? 'Annesi “GEÇTİ” dedi.<br><span style="color:#ffd84d">Tabela ne dedi?</span>' : 'Geçti mi,<br><span style="color:#ffd84d">kaçtı mı?</span>'}</h1>`}
<div class="cap"><small>${c.who}</small><p>${c.say}</p></div>
<p class="abs" style="left:84px;bottom:190px;font-size:26px;opacity:.8">Karakterler yapay zekâ ile üretildi. Örnek baraj.</p>`);

// Tabela: soru, rakamlar slot gibi yavaşlayarak döner, oturur, KAÇTI damgası.
const reveal = page(`<div class="abs" id="bg" style="inset:0;background:#05121c"></div><div class="brand">${logoSvg(50)}Kulvar360</div>
<h1 id="q" class="abs" style="left:84px;top:300px;font-size:120px;opacity:0">Sence<br><span style="color:#ffd84d">geçti mi?</span></h1>
<p id="q2" class="abs" style="left:84px;top:580px;font-size:40px;opacity:0">Cevabını yorumlara yaz, sonra bak.</p>
<div id="board" class="abs" style="left:60px;right:60px;top:760px;background:#000;border:6px solid #2a2a2a;border-radius:36px;padding:40px 56px;opacity:0">
<div style="display:flex;justify-content:space-between;font-size:38px;color:#9aa">KULVAR 3<span>50 m</span></div>
<div class="led" id="num" style="font-size:230px;color:#ffb020;line-height:1.05;margin-top:16px">33.<span id="d1">0</span><span id="d2">0</span></div>
<div style="font-size:42px;color:#9aa;border-top:3px solid #222;padding-top:20px;margin-top:10px">Baraj <b style="color:#fff">${BARAJ}</b> · Telefon <b style="color:#fff">${PHONE}</b></div></div>
<div id="stamp" class="abs" style="left:150px;top:1330px;border:12px solid #ff4d3d;color:#ff4d3d;border-radius:28px;padding:10px 44px 22px;font-size:150px;font-weight:600;letter-spacing:-.02em;transform:rotate(-8deg);opacity:0">KAÇTI</div>
<p id="gap" class="abs" style="left:84px;right:84px;top:1630px;font-size:48px;font-weight:600;text-align:center;opacity:0">Barajın <span style="color:#ff8a80">${GAP} sn</span> üstünde. Telefon yanılttı.</p>
<p class="abs" style="left:84px;top:1760px;font-size:26px;opacity:.7">Elle tutulan süre resmî değildir. Örnek baraj, kurgusal sahne.</p>`,
`const L=${LAND};const fin='${BOARD.slice(3)}';
window.render=(t)=>{const a=ease(t/0.25);$('q').style.opacity=a*(1-ease((t-1.0)/0.2)*0.75);$('q2').style.opacity=ease((t-0.3)/0.25)*(1-ease((t-1.0)/0.2));
pop('board',0.9,t,0.9);
if(t<L){const p=clamp((t-0.9)/(L-0.9));const step=Math.floor(Math.pow(p,0.45)*60);$('d1').textContent=(step*7+3)%10;$('d2').textContent=(step*3+1)%10;$('num').style.color='#ffb020';}
else{$('d1').textContent=fin[0];$('d2').textContent=fin[1];$('num').style.color='#ff5a4f';}
const fl=clamp(1-(t-L)/0.25);$('bg').style.background=t>=L&&fl>0?'rgb('+Math.round(5+250*fl*0.5)+','+Math.round(18+80*fl*0.3)+','+Math.round(28+60*fl*0.3)+')':'#05121c';
const s=ease((t-L-0.15)/0.2);$('stamp').style.opacity=s;$('stamp').style.transform='rotate(-8deg) scale('+(1.8-0.8*s)+')';
const sh=t>L&&t<L+0.35?Math.sin(t*90)*14*(1-(t-L)/0.35):0;$('board').style.translate=sh+'px 0';
$('gap').style.opacity=ease((t-L-0.6)/0.3);};`);

const end = page(`<div class="abs" style="inset:0;background:#ffd84d;color:#062a3f"><div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;width:920px;top:300px"><h1 id="e1" style="font-size:128px">Tahmin yok.<br>Veri var.</h1>
<p id="e2" style="font-size:54px;line-height:1.3;margin-top:50px;font-weight:500">Kulvar360 her derecede<br>yaşa göre TYF barajına<br>uzaklığı gösterir.</p>
<div id="e3" style="display:inline-block;background:#062a3f;color:#ffd84d;border-radius:28px;padding:26px 40px 34px;margin-top:56px"><h1 style="font-size:62px">2 hafta ücretsiz<br>DM'den DENEME yaz</h1></div></div>
<p class="abs" style="left:84px;top:1470px;font-size:28px">Karakterler yapay zekâ ile üretildi. Kurgusal sahne, örnek baraj.</p></div>`,
`window.render=(t)=>{pop('e1',0,t,0.92);pop('e2',0.35,t,0.95);pop('e3',0.7,t,0.9);};`);

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
tab.on('pageerror', (e) => { throw e; });
const load = async (html) => { await tab.goto('about:blank'); await tab.setContent(html); await tab.evaluate(() => document.fonts.ready); };
if (times.length) {
  for (const t of times) {
    const inEnd = t >= R; await load(inEnd ? end : reveal);
    await tab.evaluate((x) => window.render(x), inEnd ? t - R : t);
    await tab.screenshot({ path: resolve(OUT, `kare-tribun-${t}.png`) });
  }
  for (const [i, c] of CLIPS.entries()) { await load(overlay(c)); await tab.screenshot({ path: resolve(OUT, `kare-tribun-ust-${i}.png`), omitBackground: true }); }
  await browser.close(); process.exit(0);
}
const tmp = [];
const pngs = [];
for (const [i, c] of CLIPS.entries()) {
  await load(overlay(c)); const p = resolve(OUT, `tr-ust-${i}.png`);
  await tab.screenshot({ path: p, omitBackground: true }); pngs.push(p); tmp.push(p);
}
const renderPart = async (html, len, file) => {
  await load(html); tmp.push(file);
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
  for (let f = 0; f < Math.round(FPS * len); f += 1) {
    await tab.evaluate((x) => window.render(x), f / FPS);
    if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
};
const revFile = resolve(OUT, 'tr-tabela.mp4'); const endFile = resolve(OUT, 'tr-son.mp4');
await renderPart(reveal, R, revFile); await renderPart(end, C, endFile);
await browser.close();

// Efekt sesi: tabela dönerken yavaşlayan tıkırtı, oturunca alçak darbe.
const RATE = 44100; const sfx = new Float32Array(Math.ceil(total * RATE));
const add = (t0, len, fn) => { const s = Math.round(t0 * RATE); for (let i = 0; i < len * RATE && s + i < sfx.length; i += 1) sfx[s + i] += fn(i / RATE); };
for (let k = 0; k < 60; k += 1) {
  const p = Math.pow(k / 60, 1 / 0.45); const t = revealAt + 0.9 + p * (LAND - 0.9);
  add(t, 0.03, (x) => 0.35 * Math.sin(2 * Math.PI * 2400 * x) * Math.exp(-x * 160));
}
add(revealAt + LAND, 0.9, (x) => 0.9 * Math.sin(2 * Math.PI * (70 - 30 * x) * x) * Math.exp(-x * 4) + 0.25 * (Math.random() * 2 - 1) * Math.exp(-x * 25));
const pcm = Buffer.alloc(44 + sfx.length * 2);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + sfx.length * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(sfx.length * 2, 40);
sfx.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
const sfxFile = resolve(OUT, 'tr-efekt.wav'); writeFileSync(sfxFile, pcm); tmp.push(sfxFile);

// Görüntü: klipler 30 fps'e çevrilir, kırpılır, hafif yakınlaşır, katman biner; sırayla tabela ve çağrıyla birleşir.
const args = ['-hide_banner', '-loglevel', 'error', '-y'];
CLIPS.forEach((c) => args.push('-i', resolve(SRC, `${c.f}.mp4`)));
pngs.forEach((p) => args.push('-i', p));
args.push('-i', revFile, '-i', endFile);
const n = CLIPS.length; let fc = '';
CLIPS.forEach((c, i) => {
  const fr = Math.round(lens[i] * FPS);
  fc += `[${i}:v]fps=${FPS},crop=900:1600:${c.x}:0,scale=${W}:${H},zoompan=z='1+0.0008*on':x='iw/2-iw/zoom/2':y='ih/3-ih/zoom/3':d=1:s=${W}x${H}:fps=${FPS},trim=end_frame=${fr},setpts=PTS-STARTPTS[c${i}];`;
  fc += `[c${i}][${n + i}:v]overlay=0:0,format=yuv420p,setsar=1[v${i}];`;
  fc += `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:${lens[i].toFixed(3)},adelay=${Math.round(starts[order.findIndex((o) => o[1] === i && o[0] === 'k')] * 1000)}:all=1[a${i}];`;
});
fc += `[${2 * n}:v]fps=${FPS},format=yuv420p,setsar=1[rv];[${2 * n + 1}:v]fps=${FPS},format=yuv420p,setsar=1[ev];`;
fc += `${order.map((o) => (o[0] === 'k' ? `[v${o[1]}]` : o[0] === 'r' ? '[rv]' : '[ev]')).join('')}concat=n=${order.length}:v=1:a=0[v];`;
fc += `${CLIPS.map((_, i) => `[a${i}]`).join('')}amix=inputs=${n}:duration=longest:normalize=0[ta]`;
const vid = resolve(OUT, 'tr-video.mp4'); const voice = resolve(OUT, 'tr-ses.wav'); tmp.push(vid, voice);
args.push('-filter_complex', fc, '-map', '[v]', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', vid, '-map', '[ta]', voice);
execFileSync('ffmpeg', args);

const music = resolve(OUT, 'tr-muzik.wav'); tmp.push(music);
compose(music, { bpm: 128, energies: [1, 1, 1, 1, 2, 3, 2, 3, 3, 2], seed: 61, transpose: 1, tail: 1.5 });
// Müzik konuşmalarda kısık; tabela gerilimi ve çağrıda açık.
const talkSpans = order.map((o, i) => (o[0] === 'k' ? `between(t,${starts[i].toFixed(2)},${(starts[i] + lens[o[1]]).toFixed(2)})` : null)).filter(Boolean).join('+');
const FILE = resolve(OUT, 'tribun-kronometre.mp4');
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', vid, '-i', voice, '-i', music, '-i', sfxFile,
  '-filter_complex', `[2:a]volume='if(${talkSpans},0.16,0.85)':eval=frame[m];[1:a]apad,volume=1.6[s];[3:a]aformat=channel_layouts=stereo[x];[s][m][x]amix=inputs=3:duration=longest:normalize=0,afade=t=out:st=${(total - 0.8).toFixed(3)}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', String(total), '-movflags', '+faststart', FILE]);
for (const f of tmp) rmSync(f);
writeFileSync(resolve(OUT, 'tribun-kronometre.txt'), `süre ${total.toFixed(2)} sn; bölüm başları ${starts.map((s) => s.toFixed(2)).join(', ')}\n`);
console.log(FILE);
