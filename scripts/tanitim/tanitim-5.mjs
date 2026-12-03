// Beş kısa uygulama tanıtım Reels'i (15 sn, 1080x1920): soru kancası, gerçek uygulama ekranlı telefon, sonuç ve deneme çağrısı.
// Ekranlar yayındaki sürümün yerel demo kulübünden çekildi (tanitim-videolari/kaynak/ekran); veriler kurgusal, adlar maskeli.
// Yalnız canlıdaki özellikler anlatılır. Veli devam ekranı ve bireysel paketler henüz yayında değil, kullanılmaz.
// Kullanım: node scripts/tanitim/tanitim-5.mjs <ad|hepsi> [saniye...]
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 15;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const shot = (n) => `data:image/png;base64,${readFileSync(resolve('tanitim-videolari', 'kaynak', 'ekran', `${n}.png`)).toString('base64')}`;
const size = (n) => execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', resolve('tanitim-videolari', 'kaynak', 'ekran', `${n}.png`)]).toString().trim().split(',').map(Number);

// [ad, zemin, vurgu, koyu, kanca, başlık, ekranlar, iki not, sonuç]
const REELS = {
  kronometre: ['#ff5a36', '#ffe14d', '#1b0f0a', ['Antrenörün elinde', '4 kronometre.', 'Hangisi kimin?'], '4 kulvar, tek ekran',
    ['reel-krono-ekran', 'reel-krono-kontrol'], ['Her kulvar kendi setinde', 'Sıradaki çıkış saati hazır'], 'Hoca artık sayıyı kaçırmaz.'],
  'canli-sonuc': ['#1d4fd8', '#5fe3f0', '#06122e', ['Sonuç listesi', 'asılana kadar', 'beklemek mi?'], 'Sonuçlar cebinde',
    ['reel-canli-sonuc-tam'], ['Yarış bitince sırala', 'Yalnız kulübümü göster'], 'Tribünde kâğıt kovalamak bitti.'],
  yoklama: ['#13a36f', '#ffe14d', '#04261a', ['Yoklama defteri', 'yine mi', 'ıslandı?'], 'Tek dokunuşla yoklama',
    ['reel-antrenor-yoklama-tam'], ['Geldi · Gelmedi · İzinli', 'Şu anki ders kendiliğinden açılır'], 'Defter kuru kalır.'],
  aidat: ['#7c3aed', '#ffd84d', '#160a2e', ['“Aidat', 'kimde kaldı?”', ''], 'Taksitler tek listede',
    ['reel-aidat-masaustu'], ['Vadesi yaklaşan görünür', 'Tahsil et, kayda geçsin'], 'Sekreter defteri kapattı.'],
  'on-kayit': ['#0f172a', '#ff7a59', '#0f172a', ['Havuz kenarında', 'kâğıda kayıt', 'mı?'], 'Linkten ön kayıt',
    ['reel-onkayit-formu-tam'], ['Veli formu telefondan doldurur', 'Başvuru kulübün ekranına düşer'], 'Kâğıt yok, kayıp form yok.'],
};

const PHONE = { left: 230, top: 470, w: 620, h: 1080, pad: 20 };
const HOOK_END = 2.8; const DEMO_END = 11.2;

const html = ([bg, acc, dark, hook, title, screens, notes, payoff]) => {
  const sw = PHONE.w - PHONE.pad * 2;
  const imgs = screens.map((s) => { const [w, h] = size(s); return w / h > sw / (PHONE.h - PHONE.pad * 2) ? { src: shot(s), wide: (w / h) * (PHONE.h - PHONE.pad * 2) - sw } : { src: shot(s), h: (h / w) * sw }; });
  const visible = PHONE.h - PHONE.pad * 2;
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;background:${bg};color:#fff;position:relative;-webkit-font-smoothing:antialiased}
h1{font-weight:600;letter-spacing:-.04em;line-height:.98}
.brand{position:absolute;left:84px;top:150px;display:flex;align-items:center;gap:16px;font-size:34px;font-weight:600}
.sc{position:absolute;inset:0}
#hook h1{position:absolute;left:84px;right:120px;top:520px;font-size:150px}
#hook h1 span{display:block}
#hook h1 span.a{color:${acc}}
.phone{position:absolute;left:${PHONE.left}px;top:${PHONE.top}px;width:${PHONE.w}px;height:${PHONE.h}px;border-radius:76px;background:#0b0f14;padding:${PHONE.pad}px;box-shadow:0 60px 120px rgba(0,0,0,.45),0 0 0 4px rgba(255,255,255,.12)}
.screen{width:100%;height:100%;border-radius:58px;overflow:hidden;position:relative;background:#0f1d29}
.screen img{position:absolute;left:0;width:100%;display:block}
.title{position:absolute;left:84px;right:84px;top:270px;font-size:78px;white-space:nowrap}
.title small{display:block;font-size:34px;font-weight:600;letter-spacing:.08em;color:${acc};margin-bottom:14px}
.chip{position:absolute;background:${acc};color:${dark};font-size:40px;font-weight:600;padding:20px 30px 24px;border-radius:26px;box-shadow:0 20px 40px rgba(0,0,0,.3);max-width:620px;line-height:1.15}
#end h1{position:absolute;left:84px;right:120px;top:420px;font-size:136px}
.cta{position:absolute;left:84px;right:150px;top:980px;background:${acc};color:${dark};border-radius:34px;padding:40px 44px 46px}
.cta b{display:block;font-size:62px;font-weight:600;line-height:1.1}.cta span{display:block;font-size:40px;margin-top:16px}
.tag{position:absolute;left:84px;top:1320px;font-size:44px;font-weight:600}
.note{position:absolute;left:84px;top:1570px;font-size:26px;opacity:.7}
</style><body>
<div class="sc" id="hook"><div class="brand">${logoSvg(54)}Kulvar360</div><h1>${hook.map((l, i) => `<span id="h${i}" class="${i === hook.length - 1 || (i === 1 && !hook[2]) ? 'a' : ''}">${l || '&nbsp;'}</span>`).join('')}</h1></div>
<div class="sc" id="demo" style="opacity:0"><div class="brand">${logoSvg(54)}Kulvar360</div>
  <h1 class="title"><small>KULVAR360'TA</small>${title}</h1>
  <div class="phone" id="phone"><div class="screen">${imgs.map((m, i) => `<img id="i${i}" src="${m.src}" style="top:0;opacity:${i ? 0 : 1}${m.wide ? ';height:100%;width:auto' : ''}">`).join('')}</div></div>
  ${notes.map((n, i) => `<div class="chip" id="n${i}" style="${i ? 'left:300px;top:1250px' : 'left:60px;top:640px'}">${n}</div>`).join('')}
  <p class="note" style="top:1560px;left:860px;opacity:0"></p></div>
<div class="sc" id="end" style="opacity:0;background:${dark}"><div class="brand">${logoSvg(54)}Kulvar360</div>
  <h1>${payoff}</h1>
  <div class="cta" id="cta"><b>Kulübünde 2 hafta ücretsiz dene</b><span>Bize DENEME yaz</span></div>
  <p class="tag" id="tag">@kulvar.360 · Web, Android, Windows</p></div>
<p class="note" id="ornek" style="opacity:0">Örnek veriler</p>
<script>
const IM=${JSON.stringify(imgs.map((m) => m.h || 0))},WIDE=${JSON.stringify(imgs.map((m) => m.wide || 0))},VIS=${visible},HE=${HOOK_END},DE=${DEMO_END};
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const io=(x)=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};const $=(id)=>document.getElementById(id);
const pop=(id,from,t,dy=50)=>{const k=ease((t-from)/.35);const e=$(id);e.style.opacity=k;e.style.transform='translateY('+(1-k)*dy+'px) scale('+(.92+.08*k)+')';};
window.render=(t)=>{
  // Kapak karesi tam dolu: kanca satırları ilk karede yazılı, sonra hafifçe nefes alır.
  [0,1,2].forEach((i)=>{const e=$('h'+i);if(!e)return;const k=t<0.05?1:ease((t-0.05-i*0.25)/.3);e.style.opacity=t<0.05?1:Math.max(.0,k);e.style.transform='translateY('+(1-k)*40+'px)';});
  $('hook').style.opacity=1-clamp((t-HE)/.2);
  const d=clamp((t-HE)/.25)*(1-clamp((t-DE)/.2));$('demo').style.opacity=d;$('ornek').style.opacity=d*.7;
  const pk=ease((t-HE)/.6);$('phone').style.transform='translateY('+(1-pk)*500+'px) rotate('+((1-pk)*-6)+'deg)';
  // Ekran kayar; iki ekran varsa yarıda geçer.
  const n=IM.length,span=(DE-HE-1)/n;
  IM.forEach((h,i)=>{const a=HE+0.7+i*span;const k=io((t-a)/(span-0.4));const img=$('i'+i);if(WIDE[i])img.style.left=(-WIDE[i]*k)+'px';else img.style.top=(-Math.max(0,h-VIS)*k)+'px';
    img.style.opacity=n===1?1:(i===0?1-clamp((t-(a+span-0.3))/.3):clamp((t-a+0.3)/.3));});
  pop('n0',HE+1.4,t);pop('n1',HE+4.2,t);
  const e=clamp((t-DE)/.2);$('end').style.opacity=e;pop('cta',DE+1,t);pop('tag',DE+1.7,t);
  document.querySelector('#end h1').style.transform='translateY('+(1-ease((t-DE)/.5))*60+'px)';
};
</script></body></html>`;
};

const [name, ...times] = process.argv.slice(2);
const names = name === 'hepsi' ? Object.keys(REELS) : [name];
if (!names.every((n) => REELS[n])) throw new Error(`Ad seç: ${Object.keys(REELS).join(', ')}, hepsi`);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
for (const [idx, n] of names.entries()) {
  const tab = await browser.newPage({ viewport: { width: W, height: H } });
  tab.on('pageerror', (e) => { throw e; });
  await tab.setContent(html(REELS[n]));
  await tab.evaluate(() => document.fonts.ready);
  if (times.length) {
    for (const t of times.map(Number)) { await tab.evaluate((x) => window.render(x), t); await tab.screenshot({ path: resolve(OUT, `t5-${n}-${t}.png`) }); }
    await tab.close(); continue;
  }
  const FILE = resolve(OUT, `tanitim-${n}.mp4`); const silent = `${FILE}.video.mp4`;
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
  for (let f = 0; f < FPS * SECONDS; f += 1) {
    await tab.evaluate((t) => window.render(t), f / FPS);
    if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; await tab.close();
  const music = `${FILE}.wav`;
  compose(music, { bpm: 128, energies: [3, 2, 2, 3, 3, 3, 3, 2], seed: 900 + idx * 37, transpose: idx - 2, tail: 1.5 });
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SECONDS - 1}:d=1,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
  rmSync(silent); rmSync(music);
  console.log(FILE);
}
await browser.close();
