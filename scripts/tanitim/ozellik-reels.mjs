// Uygulama özelliği Reels'leri (15 sn, 1080x1920): havuz kenarındaki gerçek sorun, telefonda gerçek Kulvar360 ekranı
// ve üç numaralı adım, sonuç ve deneme çağrısı. Ekranlar yerel demo kulübünden (tanitim-videolari/kaynak/ekran); adlar kurgusal.
// Yalnız uygulamada olan özellikler anlatılır. Kullanım: node scripts/tanitim/ozellik-reels.mjs <ad|hepsi> [saniye...]
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 15; const INK = '#2fd0e3';
const SW = 560; const SH = 1149; const SX = (W - SW) / 2; const SY = 590; // telefon ekranı (975x2000 oranı)
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const shot = (n) => `data:image/png;base64,${readFileSync(resolve('tanitim-videolari', 'kaynak', 'ekran', `${n}.png`)).toString('base64')}`;

// Adım: [metin, ekran, y (özgün px), yakınlaştırma, x]
const REELS = {
  yoklama: {
    seed: 3101, hook: 'Yoklama<br>hâlâ kâğıtta mı?',
    steps: [['Her öğrenciye tek dokunuş:<br>Geldi, Gelmedi, İzinli', 'reel-antrenor-yoklama-tam', 0, 1],
      ['Bitince tek tuşla kaydet', 'reel-antrenor-yoklama', 0, 1],
      ['Aylık yoklama raporu<br>kendiliğinden hazır', 'reel-antrenor-rapor-tam', 2453, 1]],
    end: `Yoklama<br><span style="color:${INK}">bir dakikada<br>biter.</span>`,
  },
  aidat: {
    seed: 3202, hook: 'Bu ay aidatı<br>kim ödemedi?',
    steps: [['Tüm taksitler<br>tek listede', 'reel-sekreter-taksit-tam', 0, 1],
      ['Geciken ödeme<br>hemen göze çarpar', 'reel-sekreter-taksit-tam', 1960, 1],
      ['Ödemeyi tek tuşla<br>tahsil et', 'reel-sekreter-taksit', 0, 1]],
    end: `Defter yok.<br><span style="color:${INK}">Hesap<br>net.</span>`,
  },
  onkayit: {
    seed: 3303, hook: 'Kayıt formu<br>yine mi kayboldu?',
    steps: [['Kulübünün kayıt sayfası<br>hazır: linki kopyala', 'reel-sekreter-onkayit-tam', 0, 1],
      ['Veli formu<br>telefondan doldurur', 'reel-onkayit-formu-tam', 0, 1],
      ['Başvuru tek tuşla<br>kulübe ulaşır', 'reel-onkayit-formu-tam', 1398, 1]],
    end: `Kâğıt yok.<br><span style="color:${INK}">Kayıt<br>linkte.</span>`,
  },
  baraj: {
    seed: 3404, hook: 'Hangi barajı<br>geçmesi lazım?',
    steps: [['Yarışı ve havuzu seç', 'reel-veli-barajlar-tam', 0, 1],
      ['Yaşına göre barajlar<br>anında listelenir', 'reel-veli-barajlar', 760, 1.25, 90],
      ['Geçilen barajlar<br>sporcunun sayfasında', 'reel-veli-performans-tam', 2161, 1]],
    end: `Baraj hesabı<br><span style="color:${INK}">kâğıtta<br>kalmasın.</span>`,
  },
  gelisim: {
    seed: 3505, hook: 'Çocuğum bu sezon<br>ne kadar gelişti?',
    steps: [['Derece, branş ve devam<br>tek bakışta', 'reel-veli-performans', 0, 1],
      ['Her yarışla güncellenen<br>gelişim grafiği', 'reel-veli-performans-tam', 800, 1.2, 40],
      ['En iyi dereceler ve<br>antrenör yorumları', 'reel-veli-performans-tam', 2161, 1]],
    end: `Sormana<br>gerek yok.<br><span style="color:${INK}">Gelişim<br>cebinde.</span>`,
  },
  setler: {
    seed: 3606, hook: 'Antrenman seti<br>hâlâ tahtada mı?',
    steps: [['Seti kur: tekrar,<br>mesafe, stil, interval', 'reel-antrenor-antrenman', 0, 1],
      ['Şubeye ve güne ata', 'reel-antrenor-antrenman-tam', 120, 1.25, 60],
      ['Kaydet, listende dursun,<br>her hafta tekrar kullan', 'reel-antrenor-antrenman-tam', 1968, 1.25, 60]],
    end: `Tahta silinir.<br><span style="color:${INK}">Set<br>kalır.</span>`,
  },
  canli: {
    seed: 3707, hook: 'Yarış sonucu<br>ne zaman çıkacak?',
    steps: [['Yarışı seç: canlı<br>olanlar işaretli', 'reel-canli-liste-tam', 0, 1.2],
      ['Seans seans program,<br>sonuçlar kendiliğinden gelir', 'reel-canli-program-tam', 0, 1.2],
      ['Sıralama anında:<br>yalnız kulübünü süz', 'reel-canli-sonuc-tam', 60, 1.2]],
    end: `Sayfa yenilemek<br>yok.<br><span style="color:${INK}">Sonuç<br>anında.</span>`,
  },
  ders: {
    seed: 3808, hook: 'Grubumun eksiği<br>hangi stil?',
    steps: [['Dersi seç:<br>grubun özeti hazır', 'reel-ders-program-tam', 0, 1],
      ['Her sporcunun güçlü<br>ve eksik stili', 'reel-ders-program-tam', 2100, 1.15],
      ['Yapay zekâ analizi ve<br>antrenman önerisi', 'reel-ders-program-tam', 4000, 1]],
    end: `Tahmin yok.<br><span style="color:${INK}">Veri<br>var.</span>`,
  },
  finans: {
    seed: 3909, hook: 'Kasada ne var,<br>ne kadar gitti?',
    steps: [['Ciro, tahsilat, gider<br>tek ekranda', 'reel-admin-finans-tam', 0, 1],
      ['Aylık tahsilat ve<br>gider grafiği', 'reel-admin-finans-tam', 1150, 1.15],
      ['Gider ve maaş<br>tek formdan girilir', 'reel-admin-finans-tam', 3120, 1]],
    end: `Excel yok.<br><span style="color:${INK}">Kasa<br>net.</span>`,
  },
  veli: {
    seed: 4010, hook: 'Veli soruyor:<br>ne kadar ödedim?',
    steps: [['Aidat, ödenen ve<br>kalan taksit', 'reel-veli-sporcular-tam', 0, 1],
      ['Devam durumu<br>tarih tarih', 'reel-veli-sporcular-tam', 1150, 1.15],
      ['Kardeşler<br>tek hesapta', 'reel-veli-sporcular-tam', 2150, 1]],
    end: `Telefon trafiği<br>bitti.<br><span style="color:${INK}">Veli<br>görür.</span>`,
  },
  mesaj: {
    seed: 4111, hook: 'Veliye ulaşmak<br>neden bu kadar zor?',
    steps: [['Veli ve antrenör<br>uygulamada yazışır', 'reel-antrenor-mesaj-tam', 0, 1],
      ['Fotoğraf ve sesli<br>mesaj da gider', 'reel-antrenor-mesaj-tam', 250, 1.2],
      ['Duyuru tüm kulübe<br>tek tuşla', 'reel-admin-duyuru-tam', 0, 1]],
    end: `Dağınık gruplar<br>yok.<br><span style="color:${INK}">Konuşma<br>kulüpte.</span>`,
  },
  tyf: {
    seed: 4212, hook: 'Yarış sonuçlarını<br>elle mi yazıyorsun?',
    steps: [['TYF sonuç PDF’ini<br>seç ya da bağlantıyı ver', 'reel-admin-tyf-tam', 0, 1],
      ['Kulübün sporcuları<br>kendiliğinden eşleşir', 'reel-admin-tyf-tam', 350, 1.25, 90],
      ['Canlı sonuçlar da<br>bir dokunuşta', 'reel-canli-sonuc-tam', 60, 1.2]],
    end: `Elle giriş yok.<br><span style="color:${INK}">Derece<br>hazır.</span>`,
  },
};

const html = (cfg) => {
  const imgs = [...new Set(cfg.steps.map((s) => s[1]))];
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;color:#fff;background:#0f1d29;position:relative;-webkit-font-smoothing:antialiased}
h1{font-weight:600;letter-spacing:-.035em;line-height:1.02}
.brand{position:absolute;left:84px;top:150px;display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600}
.abs{position:absolute;left:84px;right:84px}
#phone{position:absolute;left:${SX - 16}px;top:${SY - 16}px;width:${SW + 32}px;height:${SH + 32}px;border-radius:70px;background:#05101a;box-shadow:0 0 0 3px #2a3f52,0 40px 90px rgba(0,0,0,.55)}
#scr{position:absolute;left:16px;top:16px;width:${SW}px;height:${SH}px;border-radius:56px;overflow:hidden;background:#0f1d29}
#scr img{position:absolute;left:0;top:0;width:${SW}px;transform-origin:0 0;opacity:0}
.step{position:absolute;left:84px;right:84px;top:300px;display:flex;gap:26px;align-items:flex-start;opacity:0}
.badge{flex:none;width:84px;height:84px;border-radius:50%;background:${INK};color:#0f1d29;font-size:52px;font-weight:600;display:grid;place-items:center}
.step h1{font-size:58px;line-height:1.1;padding-top:6px}
#end{position:absolute;inset:0;background:#0f1d29;opacity:0}
.cta{position:absolute;left:84px;right:84px;top:1080px;border-radius:30px;background:${INK};color:#0f1d29;padding:36px 40px 42px}
</style><body>
<svg style="position:absolute;left:0;top:1480px" width="${W}" height="440"><defs>
  <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa6d6"/><stop offset="1" stop-color="#0b78ad"/></linearGradient>
  <filter id="caus"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="${cfg.seed % 50}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 1.25"/></filter>
  <pattern id="rp" width="30" height="20" patternUnits="userSpaceOnUse"><rect width="30" height="20" fill="#f4f7f9"/><rect x="15" width="15" height="20" fill="#e30a17"/></pattern></defs>
  <rect width="${W}" height="440" fill="url(#wg)"/><g id="cg" opacity=".22"><rect x="-60" y="-60" width="${W + 120}" height="560" filter="url(#caus)"/></g>
  <rect width="${W}" height="12" fill="${INK}"/><rect y="150" width="${W}" height="20" fill="url(#rp)"/><rect y="330" width="${W}" height="20" fill="url(#rp)"/></svg>
<div class="brand">${logoSvg(52)}Kulvar360</div>
<div class="abs" id="hook" style="top:520px"><h1 style="font-size:126px">${cfg.hook}</h1>
  <p style="font-size:44px;font-weight:500;margin-top:40px;color:${INK}">Kulvar360 ile böyle çözülür</p></div>
<div id="phone"><div id="scr">${imgs.map((n, i) => `<img id="i${i}" src="${shot(n)}">`).join('')}</div></div>
${cfg.steps.map((s, i) => `<div class="step" id="st${i}"><div class="badge">${i + 1}</div><h1>${s[0]}</h1></div>`).join('')}
<div id="end"><div class="brand">${logoSvg(52)}Kulvar360</div>
  <div class="abs" style="top:400px"><h1 style="font-size:112px">${cfg.end}</h1></div>
  <div class="cta" id="cta"><p style="font-size:52px;font-weight:600;line-height:1.1">Kulübün için 2 hafta ücretsiz</p><p style="font-size:38px;margin-top:14px">DM'den DENEME yaz · @kulvar.360</p></div></div>
<script>
const ST=${JSON.stringify(cfg.steps.map((s) => ({ img: imgs.indexOf(s[1]), y: s[2], z: s[3], x: s[4] || 0 })))};
const K=${SW}/975,T0=3.0,STEP=2.9,TE=T0+STEP*3;
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
window.render=(t)=>{
  $('cg').setAttribute('transform','translate('+(Math.sin(t*.6)*30)+','+(t*16%60-30)+')');
  const hk=1-clamp((t-T0+0.5)/.35);$('hook').style.opacity=hk;$('hook').style.transform='translateY('+(1-hk)*-40+'px)';
  const up=ease((t-T0+0.45)/.6);$('phone').style.transform='translateY('+(1-up)*1500+'px)';$('phone').style.opacity=t<T0-0.5?0:1;
  const k=Math.min(ST.length-1,Math.max(0,Math.floor((t-T0)/STEP)));
  ST.forEach((s,i)=>{const a=clamp((t-T0-i*STEP)/.3)*(i<ST.length-1?1-clamp((t-T0-(i+1)*STEP)/.3):1);
    const el=$('st'+i);el.style.opacity=a;el.style.transform='translateY('+(1-ease((t-T0-i*STEP)/.4))*24+'px)';});
  document.querySelectorAll('#scr img').forEach((im)=>im.style.opacity=0);
  const s=ST[k],p=clamp((t-T0-k*STEP)/STEP),z=s.z*(1+0.03*p),y=s.y+p*60;
  const im=$('i'+s.img);im.style.opacity=k===0?1:clamp((t-T0-k*STEP)/.3)+0;im.style.transform='scale('+z+') translate('+(-s.x*K)+'px,'+(-y*K)+'px)';
  if(k>0&&t-T0-k*STEP<.3){const q=ST[k-1];if(q.img!==s.img){const pm=$('i'+q.img);pm.style.opacity=1-clamp((t-T0-k*STEP)/.3);pm.style.transform='scale('+(q.z*1.03)+') translate('+(-q.x*K)+'px,'+(-(q.y+60)*K)+'px)';}else{im.style.opacity=1;}}
  const e=clamp((t-TE)/.35);$('end').style.opacity=e;$('cta').style.transform='translateY('+(1-ease((t-TE-0.5)/.4))*60+'px)';$('cta').style.opacity=clamp((t-TE-0.5)/.3);
};
</script></body></html>`;
};

const [name, ...times] = process.argv.slice(2);
const names = name === 'hepsi' ? Object.keys(REELS) : [name];
if (!names.every((n) => REELS[n])) throw new Error(`Ad seç: ${Object.keys(REELS).join(', ')}, hepsi`);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
for (const n of names) {
  const cfg = REELS[n];
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => { throw e; });
  await page.setContent(html(cfg));
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  if (times.length) {
    for (const t of times.map(Number)) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: resolve(OUT, `oz-${n}-${t}.png`) }); }
    await page.close(); continue;
  }
  const FILE = resolve(OUT, `ozellik-${n}.mp4`); const silent = `${FILE}.video.mp4`;
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
  for (let f = 0; f < FPS * SECONDS; f += 1) {
    await page.evaluate((t) => window.render(t), f / FPS);
    if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; await page.close();
  const music = `${FILE}.wav`;
  compose(music, { bpm: 122, energies: [2, 3, 3, 3, 3, 2, 3, 3], seed: cfg.seed, transpose: (cfg.seed % 5) - 2, tail: 1.5 });
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SECONDS - 1}:d=1,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
  rmSync(silent); rmSync(music);
  console.log(FILE);
}
await browser.close();
