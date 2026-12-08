// "Sizden özür dileriz" Reels'i (1080x1920, ~13 sn). Özür videosu parodisi: piyano ve siyah ekranla
// başlar, 3. saniyede plak cızırtısı ve bas düşüşü, ardından vuruşa oturan gerçek uygulama ekranları.
// Ekranlar demo kulübünden (Mavi Dalga, kurgusal ad ve veri); gerçek çocuk adı ya da görüntüsü yoktur.
// Kullanım: node scripts/tanitim/ozur-reels.mjs            -> video
//           node scripts/tanitim/ozur-reels.mjs 0.6 3.2 ... -> yalnız o saniyelerin kareleri (PNG)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1920; const FPS = 30; const SEC = 13;
const BEAT = 60 / 140; const DROP = 3.0; const CUT = BEAT * 2;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const img = (f) => `data:image/png;base64,${readFileSync(resolve('tanitim-videolari/kaynak/ekran', f)).toString('base64')}`;
const SRC = { aidat: img('reel-aidat-masaustu.png'), tablet: img('tablet-ders-analizi.png'), mAnaliz: img('reel-ders-analizi-tam.png'), tKrono: img('tablet-krono-ekran.png'), mPerf: img('reel-veli-performans-tam.png') };
// PNG başlığından genişlik ve yükseklik
const SIZE = Object.fromEntries(Object.entries({ tablet: 'tablet-ders-analizi.png', mAnaliz: 'reel-ders-analizi-tam.png', tKrono: 'tablet-krono-ekran.png', mPerf: 'reel-veli-performans-tam.png' })
  .map(([k, f]) => { const b = readFileSync(resolve('tanitim-videolari/kaynak/ekran', f)); return [k, [b.readUInt32BE(16), b.readUInt32BE(20)]]; }));
const INK = '#2fd0e3';

// Vuruş sahneleri. card: tek panel, kenarlarıyla birlikte tam sığar (x, y, w, h).
// phone: telefon ekran görüntüsü, tam genişlikte telefon çerçevesinde, from -> to kaydırılır.
// Telefon görüntülerinde 1845-2005 arası sabit alt menü var, o aralık gösterilmez.
const CUTS = [
  { card: 'tablet', box: [1081, 392, 652, 655], label: ['Yapay zekâ', 'antrenmanı yazar.'] },
  { phone: 'mAnaliz', from: 2050, to: 2450, label: ['Her sporcu', 'baraja yüzde kaç uzak?'] },
  { phone: 'mAnaliz', from: 3750, to: 3940, label: ['Grubun ve sporcunun', 'raporu hazır.'] },
  { card: 'tKrono', tablet: true, box: null, label: ['Her kulvara', 'ayrı kronometre.'] },
  { watch: true, label: ['Akıllı saat verisi', 'analize girer.'] },
  { phone: 'mPerf', from: 0, to: 420, label: ['Gelişim', 'gözünün önünde.'] },
];
const T_ASK = DROP + 1 + CUTS.length * CUT; // sorunun başladığı an
const T_END = T_ASK + 1.6;

const html = `<html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;background:#000;overflow:hidden;font-family:Plex,Arial;color:#fff}
.layer{position:absolute;inset:0;display:none}
#apology{background:#050505}
#apology .q{position:absolute;left:90px;right:90px;top:640px;font-family:Georgia,serif;font-size:128px;line-height:1.12;letter-spacing:-1px}
#apology .q span{opacity:0;transition:none}
#apology .s{position:absolute;left:90px;right:90px;top:1100px;font-size:60px;line-height:1.3;color:#cfcfcf}
#apology .bg{position:absolute;inset:0;background-size:cover;background-position:center;filter:blur(10px) brightness(.28) grayscale(1)}
#apology .rec{position:absolute;left:90px;top:200px;font-size:38px;letter-spacing:5px;color:#ff3b30;font-weight:600}
#slam{background:#e30a17}
#slam .shot{position:absolute;left:70px;top:800px;width:940px;height:643px;background-size:100% 100%;border-radius:30px;transform:rotate(-6deg);filter:grayscale(.6) brightness(.8);box-shadow:0 40px 80px #0008}
#slam .strike{position:absolute;left:40px;top:1100px;width:1000px;height:44px;background:#fff;transform:rotate(-6deg);transform-origin:left center}
#slam h1{position:absolute;left:70px;right:70px;top:200px;margin:0;font-size:132px;line-height:.95;letter-spacing:-5px;font-weight:600}
#cut{background:#071824}
#cut .frame{position:absolute;border-radius:28px;overflow:hidden;border:4px solid ${INK};box-shadow:0 0 0 14px #2fd0e322,0 50px 100px #000a;background-repeat:no-repeat}
#cut .phone{position:absolute;left:230px;top:560px;width:620px;height:1272px;border-radius:72px;border:16px solid #02080d;background-color:#0b1a26;background-repeat:no-repeat;box-shadow:0 0 0 4px #2fd0e366,0 60px 120px #000c;overflow:hidden}
#cut .phone::before{content:"";position:absolute;left:50%;top:14px;width:130px;height:34px;margin-left:-65px;border-radius:20px;background:#02080d;z-index:2}
#cut h2{position:absolute;left:70px;right:70px;top:230px;margin:0;font-size:104px;line-height:1;letter-spacing:-4px;font-weight:600}
#cut h2 b{color:${INK};font-weight:600;display:block}
#cut .n{position:absolute;left:70px;top:150px;font-size:34px;letter-spacing:6px;color:${INK};font-weight:600}
#cut .watch{position:absolute;left:70px;right:70px;top:820px;display:grid;grid-template-columns:1fr 1fr;gap:26px}
#cut .watch div{background:#0e2a3b;border:3px solid #2fd0e355;border-radius:30px;padding:50px 40px}
#cut .watch small{display:block;font-size:30px;color:#9fc3d0;letter-spacing:2px}
#cut .watch strong{font-size:150px;letter-spacing:-4px;font-weight:600}
#flash{position:absolute;inset:0;background:#fff;pointer-events:none;opacity:0}
#ask{background:#000}
#ask h1{position:absolute;left:80px;right:80px;top:640px;margin:0;font-size:112px;line-height:1.02;letter-spacing:-4px;font-weight:600}
#ask h1 b{color:${INK};font-weight:600}
#end{background:#0f1d29}
#end .logo{position:absolute;left:80px;top:430px;display:flex;align-items:center;gap:34px;font-size:110px;font-weight:600;letter-spacing:-4px}
#end .logo em{font-style:normal;color:${INK}}
#end h2{position:absolute;left:80px;right:80px;top:700px;margin:0;font-size:76px;line-height:1.08;letter-spacing:-2px;font-weight:500}
#end .pill{position:absolute;left:80px;top:1080px;background:${INK};color:#0f1d29;padding:30px 48px;border-radius:70px;font-size:56px;font-weight:600}
#end .handle{position:absolute;left:80px;top:1280px;font-size:50px;color:#bcd6df}
</style><body>
<div id="apology" class="layer"><div class="bg" style="background-image:url(${SRC.aidat})"></div><div class="rec">● KULVAR360 EKİBİNDEN AÇIKLAMA</div>
  <div class="q"><span>Sizden</span> <span>özür</span> <span>dileriz.</span></div><div class="s"></div></div>
<div id="slam" class="layer"><div class="shot" style="background-image:url(${SRC.aidat})"></div><div class="strike"></div><h1>Sadece aidat<br>programı<br>değiliz.</h1></div>
<div id="cut" class="layer"><div class="n"></div><h2></h2><div class="frame"></div><div class="phone"></div><div class="watch" style="display:none">
  <div><small>NABIZ</small><strong>168</strong></div><div><small>OKSİJEN</small><strong>%97</strong></div>
  <div><small>TUR</small><strong>24</strong></div><div><small>KALORİ</small><strong>412</strong></div></div></div>
<div id="ask" class="layer"><h1></h1></div>
<div id="end" class="layer"><div class="logo">${logoSvg(150)}<span>Kulvar<em>360</em></span></div>
  <h2>Yüzme antrenörünün<br>yapay zekâ asistanı.<br><span style="font-size:46px;color:#9fc3d0">Aidat takibi de içinde.</span></h2><div class="pill">2 hafta ücretsiz</div><div class="handle">@kulvar.360</div></div>
<div id="flash"></div>
<script>
const SRC=${JSON.stringify(SRC)}, SIZE=${JSON.stringify(SIZE)}, CUTS=${JSON.stringify(CUTS)};
const DROP=${DROP}, CUT=${CUT}, T_ASK=${T_ASK}, T_END=${T_END}, BEAT=${BEAT};
const $=(s)=>document.querySelector(s);
const show=(id)=>document.querySelectorAll('.layer').forEach(l=>l.style.display=l.id===id?'block':'none');
const ease=(x)=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
window.render=(t)=>{
  let flash=0;
  if(t<DROP){
    show('apology');
    const words=[...document.querySelectorAll('#apology .q span')];
    words.forEach((w,i)=>w.style.opacity=ease((t-0.05-i*0.22)/0.25));
    const s=$('#apology .s');
    s.innerHTML = t<1.15?'' : t<2.25?'Günlerdir Kulvar360\\'ı size<br>aidat programı diye anlattık.' : 'Oysa asıl olanı<br>saklamışız.';
    $('#apology .q').style.transform='scale('+(1+t*0.02)+')';
    $('#apology .rec').style.opacity=(Math.floor(t*2)%2)?0.25:1;
  } else if(t<DROP+1){
    show('slam'); const k=t-DROP;
    flash=Math.max(0,1-k/0.18);
    $('#slam h1').style.transform='scale('+(1.35-0.35*ease(k/0.2))+')';
    $('#slam .strike').style.width=(1000*ease((k-0.25)/0.25))+'px';
    $('#slam .shot').style.transform='rotate(-6deg) translateX('+(Math.sin(k*70)*Math.max(0,1-k/0.3)*18)+'px)';
  } else if(t<T_ASK){
    show('cut'); const i=Math.min(CUTS.length-1,Math.floor((t-DROP-1)/CUT)); const c=CUTS[i]; const k=(t-DROP-1-i*CUT)/CUT;
    flash=Math.max(0,0.55-k*4);
    $('#cut .n').textContent=String(i+1).padStart(2,'0')+' / '+String(CUTS.length).padStart(2,'0');
    $('#cut h2').innerHTML=c.label[0]+'<b>'+c.label[1]+'</b>';
    $('#cut h2').style.transform='translateY('+((1-ease(k/0.18))*60)+'px)';
    const fr=$('#cut .frame'), wt=$('#cut .watch'), ph=$('#cut .phone');
    fr.style.display=c.card?'block':'none'; ph.style.display=c.phone?'block':'none'; wt.style.display=c.watch?'grid':'none';
    const pop='scale('+(0.92+0.08*ease(k/0.2))+') rotate('+((i%2?1:-1)*1.5*(1-ease(k/0.3)))+'deg)';
    if(c.watch){wt.style.transform=pop;}
    if(c.card){
      const [iw,ih]=SIZE[c.card]; const [x,y,w,h]=c.box||[0,0,iw,ih]; const sc=Math.min((c.tablet?956:992)/w,1150/h);
      const bd=c.tablet?44:8; const fw=w*sc+bd, fh=h*sc+bd; fr.style.width=fw+'px'; fr.style.height=fh+'px';
      fr.style.left=((1080-fw)/2)+'px'; fr.style.top=(600+(1150-fh)/2)+'px';
      fr.style.backgroundImage='url('+SRC[c.card]+')'; fr.style.backgroundSize=(iw*sc)+'px '+(ih*sc)+'px';
      fr.style.backgroundPosition=(-x*sc)+'px '+(-y*sc)+'px'; fr.style.transform=pop;
      fr.style.border=c.tablet?'22px solid #02080d':''; fr.style.borderRadius=c.tablet?'46px':''; fr.style.backgroundOrigin='content-box';
    }
    if(c.phone){
      const [iw,ih]=SIZE[c.phone]; const sw=588, sh=1240; const sc=Math.max(sw/iw, sh/Math.min(ih,2056));
      const y=c.from+(c.to-c.from)*(0.5-0.5*Math.cos(Math.PI*Math.min(1,k)));
      ph.style.backgroundImage='url('+SRC[c.phone]+')'; ph.style.backgroundSize=(iw*sc)+'px '+(ih*sc)+'px';
      ph.style.backgroundPosition=((sw-iw*sc)/2)+'px '+(-y*sc)+'px'; ph.style.transform=pop;
    }
  } else if(t<T_END){
    show('ask'); const k=t-T_ASK;
    $('#ask h1').innerHTML='Kullandığınız program<br><b>antrenman</b><br><b>yazıyor mu?</b>';
    $('#ask h1').style.opacity=ease(k/0.2);
  } else {
    show('end'); const k=t-T_END; flash=Math.max(0,0.6-k*3);
    $('#end .pill').style.transform='scale('+(1+0.04*Math.sin(k*Math.PI/BEAT))+')';
  }
  $('#flash').style.opacity=flash;
};
</script></body></html>`;

const times = process.argv.slice(2).map(Number);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => { throw e; });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
if (times.length) {
  for (const t of times) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: resolve(OUT, `ozur-${t}.png`) }); }
} else {
  const FILE = resolve(OUT, 'ozur.mp4'); const silent = `${FILE}.video.mp4`;
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
  for (let f = 0; f < FPS * SEC; f += 1) {
    await page.evaluate((t) => window.render(t), f / FPS);
    if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
  const music = resolve(OUT, 'ozur-muzik.wav');
  execFileSync('node', [resolve('scripts/tanitim/ozur-muzik.mjs'), music, String(SEC)], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SEC - 0.8}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SEC), '-movflags', '+faststart', FILE]);
  rmSync(silent); rmSync(music);
  console.log(FILE);
}
await browser.close();
