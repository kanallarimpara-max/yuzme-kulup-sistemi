// "Tribün kronometresi" fotoğraflı sürüm: konuşan kafa yok; her replik ayrı ifadeli sabit AI fotoğrafıyla,
// hafif yakınlaşma + altyazı + Edge TTS sesiyle anlatılır. Sonuç uygulamanın gerçek ekranında (Canlı sonuçlar) açılır,
// ardından Barajlar ve Performans ekranları gösterilir.
// Fotoğraflar: tanitim-videolari/kaynak/karakter/sahne/*.jpg (Workers AI flux-1-schnell, yetişkin kurgusal kişiler).
// Sesler: tanitim-videolari/kaynak/ses/tribun2/f1..f5.wav (Edge TTS). Ekranlar: kaynak/ekran/reel-*.png (kurgusal veri).
// Kullanım: node scripts/tanitim/tribun-foto.mjs [saniye...]  (saniye verilirse yalnız o anların karesini alır)
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
const K = resolve('tanitim-videolari', 'kaynak');
const W = 1080; const H = 1920; const FPS = 30; const BAR = (4 * 60) / 128;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const b64 = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const foto = (f) => b64(resolve(K, 'karakter', 'sahne', `${f}.jpg`), 'image/jpeg');
const ekran = (f) => b64(resolve(K, 'ekran', `${f}.png`), 'image/png');
const times = process.argv.slice(2).map(Number);

const BARAJ = '31.20'; const PHONE = '31.10'; const BOARD = '31.28'; const GAP = '0.08';
const V = 'Sevgi Hanım · veli'; const H0 = 'Kemal Hoca · antrenör';
const ses = (n) => resolve(K, 'ses', 'tribun2', `f${n}.wav`);
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

// Sahneler: [ad, süre, ses no]
const total = 15 * BAR;
const S = [['v1', 4.6, 1], ['h1', 4.5, 2], ['v2', 2.0, 3], ['rev', 5.0], ['v3', 1.8, 4], ['mon', 3.6], ['h2', 3.7, 5]];
S.push(['cta', total - S.reduce((a, s) => a + s[1], 0)]);
const at = {}; { let t = 0; for (const s of S) { at[s[0]] = t; t += s[1]; } }
for (const s of S) if (s[2]) { const d = dur(ses(s[2])); if (d + 0.1 > s[1]) throw new Error(`${s[0]} sesi ${d} sn, sahne ${s[1]} sn`); }

const photo = (id, f, who, say, top = '', pos = '50% 40%') => `<section id="${id}" class="sc">
<img class="ph" src="${foto(f)}" style="object-position:${pos}"><div class="shade"></div>
<div class="brand">${logoSvg(50)}Kulvar360</div>${top}
<div class="cap"><small>${who}</small><p>${say}</p></div>
<p class="ai">Karakterler yapay zekâ ile üretildi. Kurgusal sahne, örnek baraj.</p></section>`;
const chipWait = `<div class="chip">Resmî sonuç<b>--.--</b>Baraj ${BARAJ}</div>`;
const chipDone = `<div class="chip">Resmî sonuç<b style="color:#ff5a4f">${BOARD}</b>KAÇTI · ${GAP} sn</div>`;
const q = (a, b, w = 640) => `<h1 class="abs" style="left:84px;top:215px;font-size:76px;width:${w}px">${a}<br><span style="color:#ffd84d">${b}</span></h1>`;

// Telefon çerçevesi: ekran görüntüsü 975x2000, çerçeve içinde 700 genişlik.
const PW = 700; const PS = PW / 975;
const phone = (id, img, extra = '') => `<div id="${id}" class="phone"><div class="scr"><img src="${ekran(img)}" style="width:${PW}px;display:block">${extra}</div></div>`;
// Canlı sonuçlar ekranında 2. satırın süre hücresi (orijinal 760-875 x, 1040-1088 y).
const cell = `<div id="cell" class="abs led" style="left:${760 * PS}px;top:${1040 * PS}px;width:${115 * PS}px;height:${48 * PS}px;background:#124156;color:#fff;font-weight:600;font-size:${40 * PS}px;display:flex;align-items:center;justify-content:flex-end">${BOARD}</div>
<div id="rowglow" class="abs" style="left:${40 * PS}px;top:${973 * PS}px;width:${848 * PS}px;height:${175 * PS}px;border:5px solid #ffd84d;border-radius:12px;opacity:0"></div>`;

const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden;background:#05121c}
body{font-family:"Plex",system-ui,sans-serif;color:#fff;position:relative;-webkit-font-smoothing:antialiased}
.sc{position:absolute;inset:0;overflow:hidden;display:none}.abs{position:absolute}
.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:50% 35%}
.brand{position:absolute;left:84px;top:140px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600;z-index:5}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}
.cap{position:absolute;left:60px;right:60px;bottom:250px;background:#fff;color:#062a3f;border-radius:34px;padding:26px 36px 34px;box-shadow:0 14px 40px rgba(0,0,0,.35)}
.cap small{display:block;font-size:30px;opacity:.65;margin-bottom:6px}.cap p{font-size:62px;font-weight:600;line-height:1.08}.cap b{color:#c2410c}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,42,63,.85) 0,rgba(6,42,63,0) 30%,rgba(6,42,63,0) 55%,rgba(6,42,63,.8) 100%)}
.ai{position:absolute;left:84px;bottom:190px;font-size:26px;opacity:.85}
.chip{position:absolute;right:60px;top:128px;background:#000;border:3px solid #333;border-radius:20px;padding:14px 24px;font-size:28px;line-height:1.2;text-align:right}
.chip b{display:block;font-size:56px;font-variant-numeric:tabular-nums;color:#ffb020}
.led{font-variant-numeric:tabular-nums}
.phone{position:absolute;left:${(W - PW - 28) / 2}px;top:330px;width:${PW + 28}px;padding:14px;background:#0b0b0b;border-radius:64px;box-shadow:0 30px 80px rgba(0,0,0,.6);border:2px solid #333}
.scr{position:relative;border-radius:50px;overflow:hidden;height:1420px}
.tag{position:absolute;left:84px;right:84px;top:200px;font-size:64px;font-weight:600;letter-spacing:-.02em;line-height:1.05}
.note{position:absolute;left:60px;right:60px;top:20px;background:rgba(245,245,245,.97);color:#111;border-radius:30px;padding:22px 28px;display:flex;gap:20px;align-items:center;font-size:28px;line-height:1.25;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.note .ic{width:64px;height:64px;border-radius:16px;background:#062a3f;display:flex;align-items:center;justify-content:center;flex:none}
</style><body>
${photo('v1', 'veli-sevinc', V, `Hocam! Telefonla tuttum,<br><b>${PHONE}!</b> Geçti!`, chipWait + q('Annesi “GEÇTİ” dedi.', 'Uygulama ne dedi?', 620))}
${photo('h1', 'hoca-bekle', H0, 'Bekleyin. Resmî sonuç<br>birazdan <b>Kulvar360</b>’a düşer.', chipWait + q('Geçti mi,', 'kaçtı mı?'))}
${photo('v2', 'veli-gergin', V, 'Ama benim telefon<br>daha hassas…', chipWait + q('Geçti mi,', 'kaçtı mı?'))}
<section id="rev" class="sc"><div class="brand">${logoSvg(50)}Kulvar360</div>
<h1 id="rq" class="abs" style="left:84px;top:330px;font-size:130px">Sence<br><span style="color:#ffd84d">geçti mi?</span></h1>
<p id="rq2" class="abs" style="left:84px;top:640px;font-size:42px">Cevabını yorumlara yaz, sonra bak.</p>
<div id="rtop" class="abs" style="left:84px;right:84px;top:210px;font-size:40px;display:flex;justify-content:space-between;opacity:0"><span>Baraj <b>${BARAJ}</b></span><span>Telefon <b style="text-decoration:line-through">${PHONE}</b></span></div>
${phone('rp', 'reel-canli-sonuc', cell + `<div id="nt" class="note"><div class="ic">${logoSvg(44)}</div><div><b>Kulvar360</b> · şimdi<br>Resmî sonuç geldi: 50 m Serbest</div></div>`)}
<div id="stamp" class="abs" style="left:170px;top:1500px;border:12px solid #ff4d3d;background:rgba(5,18,28,.85);color:#ff4d3d;border-radius:28px;padding:10px 44px 22px;font-size:150px;font-weight:600;transform:rotate(-8deg);opacity:0">KAÇTI</div>
<p class="ai" style="bottom:120px">Kurgusal veri, örnek baraj. Elle tutulan süre resmî değildir.</p></section>
${photo('v3', 'veli-sok', V, 'Sekiz salise mi?!', chipDone + q('Barajın', `${GAP} sn üstünde.`))}
<section id="mon" class="sc"><div class="brand">${logoSvg(50)}Kulvar360</div>
<div id="m1"><p class="tag">Yaşına göre<br><span style="color:#ffd84d">TYF barajları</span></p>
<div class="abs" style="left:60px;right:60px;top:430px;height:1000px;border-radius:40px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6)"><img id="m1i" src="${ekran('reel-veli-barajlar')}" style="width:960px;display:block"></div></div>
<div id="m2" style="opacity:0"><p class="tag">Her yarış<br><span style="color:#ffd84d">gelişim grafiğine</span> işlenir</p>
<div class="abs" style="left:60px;right:60px;top:430px;height:1000px;border-radius:40px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6)"><img id="m2i" src="${ekran('reel-veli-performans')}" style="width:960px;display:block;margin-top:-${Math.round(820 * 960 / 975)}px"></div></div>
<p class="ai" style="bottom:300px">Uygulamanın gerçek ekranları, kurgusal veri.</p></section>
${photo('h2', 'hoca-gulumse', H0, 'Telefonu bırakın.<br><b>Kulvar360</b>’a bakın.', chipDone)}
<section id="cta" class="sc" style="background:#ffd84d;color:#062a3f"><div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;width:920px;top:300px"><h1 id="e1" style="font-size:128px">Tahmin yok.<br>Veri var.</h1>
<p id="e2" style="font-size:52px;line-height:1.3;margin-top:50px;font-weight:500">Resmî sonuç, baraj farkı,<br>gelişim grafiği:<br>hepsi Kulvar360’ta.</p>
<div id="e3" style="display:inline-block;background:#062a3f;color:#ffd84d;border-radius:28px;padding:26px 40px 34px;margin-top:56px"><h1 style="font-size:62px">2 hafta ücretsiz<br>DM'den DENEME yaz</h1></div></div>
<p class="abs" style="left:84px;top:1470px;font-size:28px">Karakterler yapay zekâ ile üretildi. Kurgusal sahne, örnek baraj.</p></section>
<div id="flash" class="abs" style="inset:0;background:#fff;opacity:0;pointer-events:none"></div>
<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const pop=(id,from,t,s=0.85)=>{const k=ease((t-from)/0.25);const e=$(id);e.style.opacity=k;e.style.transform=(e.dataset.r||'')+'scale('+(s+(1-s)*k)+')';return k;};
const S=${JSON.stringify(S.map((s) => [s[0], s[1]]))};const AT=${JSON.stringify(at)};const LAND=3.2;const FIN='${BOARD}';
window.render=(T)=>{let cur=S[S.length-1][0];for(const [id] of S){if(T>=AT[id])cur=id;}
for(const [id] of S)$(id).style.display=id===cur?'block':'none';
const t=T-AT[cur];const sc=$(cur);const ph=sc.querySelector('.ph');
if(ph){const len=S.find((s)=>s[0]===cur)[1];ph.style.transform='scale('+(1.14-0.04*ease(t/0.35)+0.06*t/len)+')';
const cap=sc.querySelector('.cap');const k=ease((t-0.15)/0.25);cap.style.opacity=k;cap.style.transform='translateY('+(40*(1-k))+'px)';}
$('flash').style.opacity=Math.max(0,0.35-t*2.5);
if(cur==='rev'){const a=1-ease((t-0.95)/0.2);$('rq').style.opacity=ease(t/0.25)*a;$('rq2').style.opacity=ease((t-0.3)/0.25)*a;
const zk=ease((t-LAND+0.1)/0.35);$('rtop').style.opacity=ease((t-1.2)/0.3)*(1-zk);document.querySelector('#rev .brand').style.opacity=1-zk;const u=ease((t-1.0)/0.45);const z=1+0.6*ease((t-LAND+0.1)/0.35);$('rp').style.transformOrigin='50% '+(14+761)+'px';$('rp').style.transform='translateY('+(1700*(1-u))+'px) scale('+z+')';
const n=ease((t-1.4)/0.25);$('nt').style.transform='translateY('+(-160*(1-n))+'px)';$('nt').style.opacity=n*(1-ease((t-2.4)/0.3));
if(t<LAND){const p=clamp((t-1.6)/(LAND-1.6));const st=Math.floor(Math.pow(p,0.45)*50);$('cell').textContent='31.'+((st*7+3)%10)+((st*3+1)%10);$('cell').style.color='#ffd84d';}
else{$('cell').textContent=FIN;$('cell').style.color='#ff6b5e';}
$('rowglow').style.opacity=t>1.6?(t<LAND?0.5+0.5*Math.sin(t*20):1):0;
if(t>=LAND)$('flash').style.opacity=Math.max(0,0.5-(t-LAND)*3);
const s=ease((t-LAND-0.15)/0.2);$('stamp').style.opacity=s;$('stamp').style.transform='rotate(-8deg) scale('+(1.8-0.8*s)+')';
$('rp').style.translate=(t>LAND&&t<LAND+0.35?Math.sin(t*90)*12*(1-(t-LAND)/0.35):0)+'px 0';}
if(cur==='mon'){const sw=ease((t-1.8)/0.25);$('m1').style.opacity=1-sw;$('m2').style.opacity=sw;$('m1i').style.transform='translateY('+(-40*t)+'px)';$('m2i').style.transform='scale('+(1+0.03*t)+')';}
if(cur==='cta'){pop('e1',0,t,0.92);pop('e2',0.35,t,0.95);pop('e3',0.7,t,0.9);}};
</script></body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
tab.on('pageerror', (e) => { throw e; });
await tab.setContent(html); await tab.evaluate(() => document.fonts.ready);
await tab.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
if (times.length) {
  for (const t of times) { await tab.evaluate((x) => window.render(x), t); await tab.screenshot({ path: resolve(OUT, `kare-tf-${t}.png`) }); }
  await browser.close(); process.exit(0);
}
const vid = resolve(OUT, 'tf-video.mp4');
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), vid], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
for (let f = 0; f < Math.round(FPS * total); f += 1) {
  await tab.evaluate((x) => window.render(x), f / FPS);
  if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end(); await done; await browser.close();

// Efektler: bildirim sesi, yavaşlayan tıkırtı, oturunca darbe; sahne geçişlerinde hafif vuruş.
const RATE = 44100; const sfx = new Float32Array(Math.ceil(total * RATE));
const add = (t0, len, fn) => { const s = Math.round(t0 * RATE); for (let i = 0; i < len * RATE && s + i < sfx.length; i += 1) sfx[s + i] += fn(i / RATE); };
const R0 = at.rev; const LAND = 3.2;
add(R0 + 1.4, 0.5, (x) => 0.3 * (Math.sin(2 * Math.PI * 1318 * x) + (x > 0.12 ? Math.sin(2 * Math.PI * 1760 * x) : 0)) * Math.exp(-x * 7));
for (let k = 0; k < 50; k += 1) { const p = Math.pow(k / 50, 1 / 0.45); add(R0 + 1.6 + p * (LAND - 1.6), 0.03, (x) => 0.35 * Math.sin(2 * Math.PI * 2400 * x) * Math.exp(-x * 160)); }
add(R0 + LAND, 0.9, (x) => 0.9 * Math.sin(2 * Math.PI * (70 - 30 * x) * x) * Math.exp(-x * 4) + 0.25 * (Math.random() * 2 - 1) * Math.exp(-x * 25));
for (const s of S.slice(1)) add(at[s[0]], 0.25, (x) => 0.18 * (Math.random() * 2 - 1) * Math.exp(-x * 30));
const pcm = Buffer.alloc(44 + sfx.length * 2);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + sfx.length * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(sfx.length * 2, 40);
sfx.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
const sfxFile = resolve(OUT, 'tf-efekt.wav'); writeFileSync(sfxFile, pcm);

const music = resolve(OUT, 'tf-muzik.wav');
compose(music, { bpm: 128, energies: [1, 1, 1, 1, 1, 2, 3, 3, 2, 2, 2, 2, 3, 3, 2], seed: 67, transpose: 1, tail: 1.5 });
const voiced = S.filter((s) => s[2]);
const talk = voiced.map((s) => `between(t,${at[s[0]].toFixed(2)},${(at[s[0]] + dur(ses(s[2])) + 0.2).toFixed(2)})`).join('+');
const ins = []; voiced.forEach((s) => ins.push('-i', ses(s[2])));
let fc = voiced.map((s, i) => `[${i + 3}:a]aformat=channel_layouts=stereo,adelay=${Math.round((at[s[0]] + 0.1) * 1000)}:all=1,volume=1.7[s${i}];`).join('');
fc += `[1:a]volume='if(${talk},0.15,0.85)':eval=frame[m];[2:a]aformat=channel_layouts=stereo[x];`;
fc += `[m][x]${voiced.map((_, i) => `[s${i}]`).join('')}amix=inputs=${voiced.length + 2}:duration=first:normalize=0,afade=t=out:st=${(total - 0.8).toFixed(3)}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11[a]`;
const FILE = resolve(OUT, 'tribun-foto.mp4');
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', vid, '-i', music, '-i', sfxFile, ...ins,
  '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', String(total), '-movflags', '+faststart', FILE]);
for (const f of [vid, music, sfxFile]) rmSync(f);
console.log(FILE, `${total.toFixed(2)} sn`, JSON.stringify(at));
