// "Kendini gör, paylaş" serisi: önce camianın bildiği bir an (sohbet ya da tip), sonra uygulamadaki gerçek ekran.
// Sohbetler kurgu; kişi, sporcu ve kulüp adı yoktur. Uygulama ekranları yerel demo kulübünden, kurgusal veridir.
//   sonuc  : yarış sonuçları açıklandı, veli grubu → Canlı sonuçlar, Performans
//   baraj  : "hocam bizimki baraja ne kadar uzak?" → Ders analizi, Barajlar
//   kulvar : 1 antrenör, 4 kulvar, 0 tahta → tablette kronometre, telefondan yönetim
//   kagit  : ıslanan derece kâğıdı → internetsiz derece girişi
//   tipler : sen hangi antrenörsün? (yalnız mizah, sonda marka)
// Kullanım: node scripts/tanitim/seri-reels.mjs <ad> [saniye...]
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1920; const FPS = 30; const BAR = (4 * 60) / 128;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const shot = (f) => `data:image/png;base64,${readFileSync(resolve('tanitim-videolari', 'kaynak', 'ekran', `${f}.png`)).toString('base64')}`;
const size = (f) => { const b = readFileSync(resolve('tanitim-videolari', 'kaynak', 'ekran', `${f}.png`)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

// Instagram düğmeleri alt ~380 pikseli ve sağ kenarı kapatır; yazılar 84-930 x 140-1500 alanında kalır.
const base = (bg, ink, css, body, script) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${ink};background:${bg};position:relative;-webkit-font-smoothing:antialiased}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.05em}
.brand{position:absolute;left:84px;top:140px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}
.abs{position:absolute}.full{position:absolute;inset:0;opacity:0}${css}</style><body>${body}<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const show=(id,from,to,t,d=0.25)=>{const k=ease((t-from)/d)*(to==null?1:1-clamp((t-to)/0.2));$(id).style.opacity=k;return k;};
const pop=(id,from,t,dy=40)=>{const k=ease((t-from)/0.35);const e=$(id);e.style.opacity=k;e.style.transform='translateY('+(1-k)*dy+'px)';return k;};
${script}</script></body></html>`;

/**
 * Sohbet → dönüş cümlesi → uygulama ekranları → kapanış.
 * chat: [saniye, gönderen, mesaj]; 0 olanlar ilk karede hazırdır (kapak dolu görünsün).
 * apps: [{ q, img, where, h, y }] h: kartta gösterilen yükseklik (piksel, kart genişliği 778), y: görüntüde başlangıç satırı.
 */
function chatReel({ bars, seed, transpose, energies, bg, ink, dark, accent, title, clock, badge, ask, chat, turn, turnAt, apps, appGap, end }) {
  const seconds = bars * BAR;
  const appAt = turnAt + 1.6; const endAt = appAt + apps.length * appGap;
  const card = (a, i) => {
    const [iw] = size(a.img); const z = a.z ?? 1; const sc = (778 * z) / iw;
    return `<div class="full" id="a${i}" style="background:${accent};color:${dark}"><div class="brand">${logoSvg(50)}Kulvar360</div>
  <h1 class="abs" style="left:84px;width:880px;top:250px;font-size:${a.qs ?? 92}px">${a.q}</h1><p class="abs" style="left:84px;top:${a.whereTop ?? 470}px;font-size:42px">Uygulamada: <b>${a.where}</b></p>
  <div class="card" id="c${i}" style="top:${a.top ?? 560}px;${z < 1 ? `width:${778 * z + 88}px;left:${(W - 778 * z - 88) / 2}px` : ''}"><div style="height:${a.h}px;background-image:url(${shot(a.img)});background-size:${778 * z}px auto;background-position:0 ${-(a.y ?? 0) * sc}px"></div></div>
  <p class="abs" style="left:84px;top:${Math.max(1470, (a.top ?? 560) + a.h + 104)}px;font-size:28px">Örnek ekran, kurgusal veri</p></div>`;
  };
  const html = base(bg, ink, `
.box{position:absolute;left:84px;width:846px;top:${ask ? 730 : 660}px;height:${ask ? 760 : 830}px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
.m{flex:none;align-self:flex-start;max-width:820px;background:#fff;color:${dark};border-radius:34px;padding:16px 34px 20px;margin-top:18px;transform-origin:left bottom}
.m:nth-child(even){align-self:flex-end;background:${dark};color:#fff;transform-origin:right bottom}
.m small{display:block;font-size:31px;opacity:.78}.m b{font-size:54px;font-weight:600;line-height:1.15}
#badge{position:absolute;left:560px;top:480px;width:370px;height:126px;border-radius:63px;background:${dark};color:#fff;display:grid;place-items:center;font-size:84px;font-weight:500}
.card{position:absolute;left:84px;width:846px;border-radius:30px;overflow:hidden;background:#0f1d29;padding:34px;border:10px solid ${dark}}
.card div{overflow:hidden;border-radius:12px}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<h1 class="abs" style="left:84px;width:880px;top:270px;font-size:${title.size}px">${title.text}</h1>
${clock ? `<div class="abs mono" id="clock" style="left:78px;top:${clock.top ?? 480}px;font-size:132px;font-weight:500;line-height:1">${clock.from}</div>` : ''}
${badge ? `<div id="badge"><span><span id="n" class="mono">${badge.from}</span> <small style="font-size:38px">${badge.label}</small></span></div>` : ''}
${ask ? `<div class="abs" style="left:84px;top:620px;background:#ffd84d;color:${dark};border-radius:20px;padding:8px 30px 14px;font-size:58px;font-weight:600">${ask}</div>` : ''}
<div class="box">${chat.map(([, who, text], i) => `<div class="m" id="m${i}"><small>${who}</small><b>${text}</b></div>`).join('')}</div>
<div class="full" id="turn" style="background:${dark};color:#fff"><h1 class="abs" style="left:84px;width:870px;top:520px;font-size:${turn.size ?? 120}px">${turn.text}</h1></div>
${apps.map(card).join('')}
<div class="full" id="end" style="background:${dark};color:#fff"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="abs" style="left:84px;width:860px;top:330px">
  <h1 style="font-size:${end.size ?? 124}px">${end.text}</h1>
  <div id="e2" style="display:inline-block;background:${accent};color:${dark};border-radius:30px;padding:30px 44px 40px;margin-top:64px"><h1 style="font-size:92px">${end.share}</h1></div>
  <p id="e3" style="font-size:44px;line-height:1.35;color:#cfd8e3;margin-top:60px">Kulübün için 2 hafta ücretsiz deneme:<br>bize DENEME yaz · @kulvar.360</p></div></div>`, `
const M=${JSON.stringify(chat.map((c) => c[0]))},TURN=${turnAt},APP=${appAt},GAP=${appGap},N=${apps.length},END=${endAt};
const C=${JSON.stringify(clock ?? null)},B=${JSON.stringify(badge ?? null)};
window.render=(t)=>{
  M.forEach((at,i)=>{const e=$('m'+i);const on=at===0||t>=at;e.style.display=on?'block':'none';const k=at===0?1:ease((t-at)/0.22);e.style.transform='scale('+(0.8+0.2*k)+')';e.style.opacity=k;});
  const k=clamp((t-0.5)/(TURN-0.8));
  if(B)$('n').textContent=Math.round(B.from+(B.to-B.from)*k*k);
  if(C){const m=Math.round(C.m0+(C.m1-C.m0)*k);$('clock').textContent=String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0');}
  $('turn').style.opacity=t>=TURN?1:0;
  for(let i=0;i<N;i++){const at=APP+i*GAP;$('a'+i).style.opacity=t>=at?1:0;$('c'+i).style.transform='translateY('+(1-ease((t-at)/0.35))*160+'px)';}
  $('end').style.opacity=t>=END?1:0;pop('e2',END+0.7,t);pop('e3',END+1.5,t);
};`);
  return { seconds, bars, seed, transpose, energies, html };
}

const REELS = {
  sonuc: () => chatReel({
    bars: 10, seed: 301, transpose: 2, energies: [2, 2, 3, 3, 1, 3, 3, 3, 2, 2],
    bg: '#0e7c86', ink: '#fff', dark: '#0b1e2b', accent: '#ffd84d',
    title: { text: 'Sonuçlar açıklandı.<br>Veli grubu:', size: 84 }, clock: { from: '19.40', m0: 1180, m1: 1214 },
    badge: { from: 9, to: 214, label: 'mesaj' },
    chat: [
      [0, 'Heyecanlı veli', 'Sonuçlar çıktı mı?'], [0, 'Bilgili veli', 'Federasyon sitesine koymuşlar'], [0, 'Heyecanlı veli', 'Site açılmıyor 😩'],
      [0.9, 'Teknolojik veli', 'Bende açıldı, PDF 46 sayfa'], [1.8, 'Heyecanlı veli', 'Bizimki kaçıncı?'], [2.6, 'Bilgili veli', 'Seriye göre sıralı, isme göre değil'],
      [3.5, 'Teknolojik veli', 'Ekran görüntüsü atıyorum 📎'], [4.3, 'Teknolojik veli', 'Yanlış sayfa, pardon 🙈'], [5.2, 'Heyecanlı veli', 'Hocam siz baktınız mı?'], [6.0, 'Hoca', '👀'],
    ],
    turnAt: 7.0, turn: { text: 'Oysa sonuç <span style="color:#ffd84d">uygulamaya kendisi</span> düşüyordu.' },
    apps: [
      { q: 'Bizimki kaçıncı?', img: 'reel-canli-sonuc', where: 'Canlı sonuçlar · Yalnız kulübüm', h: 800 },
      { q: 'Geçen yarıştan iyi mi?', img: 'reel-veli-performans', where: 'Performans', h: 800, qs: 86 },
    ],
    appGap: 2.9,
    end: { text: 'PDF\'te kaybolan veli kim?', share: 'Onu etiketle 😄' },
  }),

  baraj: () => chatReel({
    bars: 10, seed: 77, transpose: -2, energies: [2, 2, 3, 3, 1, 3, 3, 3, 2, 2],
    bg: '#ff6a45', ink: '#1d1030', dark: '#1d1030', accent: '#8fe3ee',
    title: { text: 'Antrenörün telefonu,<br>yarıştan bir hafta önce', size: 76 }, badge: { from: 3, to: 41, label: 'soru' },
    ask: 'Hepsi aynı soru',
    chat: [
      [0, 'Veli 1', 'Hocam bizimki baraja ne kadar uzak?'], [0, 'Veli 2', 'Hocam bizim baraj kaçtı?'], [0, 'Veli 3', 'Hocam bizimki yetişir mi?'],
      [0.9, 'Veli 4', 'Hocam baraj 15 yaş mıydı 14 mü?'], [1.8, 'Veli 5', 'Hocam kızımın serbesti baraja yakın mı?'], [2.7, 'Hoca', 'Bakıyorum… 🧮'],
      [3.6, 'Veli 1', 'Hocam?'], [4.4, 'Veli 6', 'Hocam bizimki de soruyor'], [5.3, 'Hoca', '41 hesaptan 3\'ü bitti'], [6.1, 'Veli 2', 'Hocam?'],
    ],
    turnAt: 7.0, turn: { text: 'Ders biter, <span style="color:#8fe3ee">herkesin baraja uzaklığı</span> hazırdır.', size: 110 },
    apps: [
      { q: 'Grup baraja ne kadar uzak?', img: 'reel-ders-analizi-tam', where: 'Ders analizi', h: 672, y: 990, qs: 80 },
      { q: 'Baraj kaçtı?', img: 'reel-veli-barajlar', where: 'Barajlar', h: 690, y: 966 },
    ],
    appGap: 2.9,
    end: { text: 'Aynı soruyu 41 kez cevaplayan hoca kim?', share: 'Ona gönder 😄', size: 110 },
  }),

  kulvar: () => chatReel({
    bars: 10, seed: 140, transpose: 5, energies: [2, 3, 3, 3, 1, 3, 3, 3, 2, 2],
    bg: '#2244ff', ink: '#fff', dark: '#0a1440', accent: '#b8ff5c',
    title: { text: '1 antrenör, 4 kulvar,<br>0 tahta', size: 96 }, badge: { from: 1, to: 4, label: 'kulvar' },
    chat: [
      [0, 'Hoca', '1. kulvar: 8×50 serbest!'], [0, 'Hoca', '2. kulvar: siz 4×100!'], [0, '3. kulvar', 'Hocam kaçıncı tekrardayız?'],
      [0.9, '4. kulvar', 'Biz bitirdik, ne yapalım?'], [1.8, '1. kulvar', 'Hocam çıkış kaçta?'], [2.7, 'Hoca', '1:10… yok 1:05!'],
      [3.6, '2. kulvar', 'Hocam bizi unuttunuz 🥲'], [4.5, '3. kulvar', 'Biz 6\'dayız sanırım'], [5.4, '4. kulvar', 'Biz 9 yaptık, fazla mı?'], [6.2, 'Hoca', '🗣️ (ses gitti)'],
    ],
    turnAt: 7.0, turn: { text: 'Tahtayı <span style="color:#b8ff5c">kulvarlar kendisi</span> okusun.' },
    apps: [
      { q: 'Kaçıncı tekrardayız?', img: 'tablet-krono-ekran', where: 'Tablette kronometre', h: 541, top: 620 },
      { q: 'Her kulvara ayrı set', img: 'reel-krono-kontrol-duz', where: 'Telefondan yönetim', h: 800 },
    ],
    appGap: 2.9,
    end: { text: 'Sesi kısılan antrenör kim?', share: 'Ona gönder 🗣️' },
  }),

  kagit: () => chatReel({
    bars: 9, seed: 222, transpose: 0, energies: [2, 2, 3, 3, 1, 3, 3, 2, 2],
    bg: '#14c9a2', ink: '#06231d', dark: '#06231d', accent: '#ffd84d',
    title: { text: 'Havuzda internet yok.<br>Dereceler kâğıtta.', size: 84 }, clock: { from: '18.05', m0: 1085, m1: 1131 },
    chat: [
      [0, 'Baş antrenör', 'Dereceleri yazdın mı?'], [0, 'Yardımcı', 'Yazdım hocam, kâğıtta'], [0, 'Baş antrenör', 'Kâğıt nerede?'],
      [0.9, 'Yardımcı', 'Havluyla birlikte… havuza 🫠'], [1.8, 'Baş antrenör', 'Okunuyor mu?'], [2.7, 'Yardımcı', '31 mi 37 mi, emin değilim'],
      [3.6, 'Baş antrenör', 'Fark 6 saniye!'], [4.5, 'Yardımcı', 'Ortalamasını alalım? 34'], [5.4, 'Baş antrenör', '😶'], [6.2, 'Yardımcı', 'Yarın tekrar yüzdürürüz'],
    ],
    turnAt: 7.0, turn: { text: 'İnternet yokken de <span style="color:#ffd84d">derece kaydedilir.</span>', size: 116 },
    apps: [
      { q: 'İnternet yok, ne olacak?', img: 'reel-internetsiz', where: 'Antrenman derecesi', h: 878, y: 22, z: 0.62, top: 540, qs: 86 },
    ],
    appGap: 4.2,
    end: { text: 'Dereceyi kâğıda yazan hoca kim?', share: 'Ona gönder 📄', size: 116 },
  }),
};

// "Sen hangi antrenörsün?" tip kartları
REELS.tipler = () => {
  const TYPES = [
    ['📣', 'Düdükçü', 'Düdük çalınca herkes çıkış yapar. Kafeteryadaki kahve makinesi dahil.', '#ff6a45'],
    ['😇', 'Son setçi', '"Son set" der. Üç kez. Dördüncüsü "keyfine".', '#ffd84d'],
    ['⏱️', 'Kronometre bağımlısı', 'Diş fırçalarken bile süre tutar. Tur süresiyle.', '#8fe3ee'],
    ['🔁', 'Dönüş takıntılı', 'Yarışı kazandın. "Ama dönüşte 0,2 kaybettin."', '#b8ff5c'],
    ['🧘', 'Sakin usta', 'Bağırmaz. Sadece bakar. Herkes hızlanır.', '#c9a7ff'],
  ];
  const bars = 9; const seconds = bars * BAR; const T0 = 2.4; const D = 2.15; const END = T0 + TYPES.length * D;
  const html = base('#0b1e2b', '#fff', `
.t{position:absolute;inset:0;opacity:0;color:#0b1e2b}
.t .em{position:absolute;left:84px;top:400px;font-size:230px;line-height:1}
.t .no{position:absolute;left:84px;top:300px;font-size:44px;font-weight:600;opacity:.7}
.t h1{position:absolute;left:84px;width:860px;top:700px;font-size:130px}
.t p{position:absolute;left:84px;width:840px;top:1000px;font-size:70px;line-height:1.25;font-weight:500}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<div id="hook" class="abs" style="left:84px;width:870px;top:420px"><h1 style="font-size:150px">Sen hangi<br><span style="color:#ffd84d">antrenörsün?</span></h1><p style="font-size:56px;margin-top:50px;color:#b9c9d3">5 tip. Biri kesin senin hocan.</p></div>
${TYPES.map(([em, name, text, bg], i) => `<div class="t" id="t${i}" style="background:${bg}"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="no">${i + 1} / ${TYPES.length}</div><div class="em">${em}</div><h1>${name}</h1><p id="p${i}">${text}</p></div>`).join('')}
<div class="full" id="end" style="background:#0b1e2b"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="abs" style="left:84px;width:860px;top:330px">
  <h1 style="font-size:124px">Senin hocan hangisi?</h1>
  <div id="e2" style="display:inline-block;background:#ffd84d;color:#0b1e2b;border-radius:30px;padding:30px 44px 40px;margin-top:64px"><h1 style="font-size:84px;white-space:nowrap">Yorumda etiketle 👇</h1></div>
  <p id="e3" style="font-size:44px;line-height:1.35;color:#cfd8e3;margin-top:60px">Antrenörler için yapay zekâ asistanı<br>@kulvar.360</p></div></div>`, `
const T0=${T0},D=${D},N=${TYPES.length},END=${END};
window.render=(t)=>{
  $('hook').style.opacity=t<T0?1:0;
  for(let i=0;i<N;i++){const a=T0+i*D;$('t'+i).style.opacity=(t>=a&&t<a+D)||(i===N-1&&t>=a&&t<END)?1:0;pop('p'+i,a+0.35,t,30);}
  $('end').style.opacity=t>=END?1:0;pop('e2',END+0.6,t);pop('e3',END+1.3,t);
};`);
  return { seconds, bars, seed: 9, transpose: 3, energies: [2, 3, 3, 3, 3, 3, 3, 2, 2], html };
};

// "Geçer mi?" serisi: baraj çizgisine karşı yarış, sonuç son ana kadar belli değil (kurgusal yarış, örnek baraj).
//   gecti: 31.18, baraj 31.20 → 0,02 farkla geçti   kacti: 31.23 → 0,03 farkla kaçtı
const yarisReel = ({ final, seed, transpose }) => () => {
  const bars = 6; const seconds = bars * BAR; const BARAJ = 31.2; const T0 = 0.5; const K = 4.87;
  const TF = T0 + final / K; const pass = final < BARAJ;
  const [a, b] = String(final.toFixed(2)).split('.')[1].split('').map(Number);
  const fark = Math.abs(final - BARAJ).toFixed(2).replace('.', ',');
  const LANES = [[30.62, '#cfe3ee'], [31.47, '#cfe3ee'], [final, '#ffd84d'], [32.35, '#cfe3ee']];
  const conf = Array.from({ length: 70 }, (_, i) => { const r = (n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1; return [r(1) * W, r(2) * 600 + 200, r(3) * 6 - 3, ['#ffd84d', '#14c9a2', '#ff6b4a', '#7cc7ff'][i % 4]]; });
  const html = base('#062a3f', '#fff', `
.lane{position:absolute;left:60px;width:960px;height:150px;border-top:4px dashed rgba(255,255,255,.25)}
.cap{position:absolute;width:62px;height:62px;border-radius:50%;margin:-31px 0 0 -31px;box-shadow:0 0 0 8px rgba(255,255,255,.12)}
.wake{position:absolute;height:18px;margin-top:-9px;border-radius:9px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.35))}
.dig{display:inline-block;width:.62em;text-align:center}
.cf{position:absolute;width:22px;height:34px;border-radius:5px;opacity:0}`, `
<div id="shake" class="abs" style="inset:0">
<div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;top:235px;display:flex;align-items:center;gap:22px"><span style="background:#ff6b4a;color:#fff;border-radius:999px;padding:10px 26px;font-size:40px;font-weight:600">Baraj ${String(BARAJ.toFixed(2))}</span><span style="font-size:40px;opacity:.75">50 m serbest</span></div>
<h1 class="abs" id="q" style="left:84px;top:320px;font-size:118px">Geçer mi?</h1>
<div class="abs mono" id="clock" style="left:84px;top:480px;font-size:200px;font-weight:500;line-height:1">0.00</div>
<div class="abs" id="diff" style="left:90px;top:700px;font-size:46px;font-weight:600"></div>
<div class="abs" style="left:60px;top:800px;width:960px;height:600px;background:#0b4a6b;border-radius:24px;overflow:hidden">
${LANES.map((l, i) => `<div class="lane" style="top:${i * 150}px;${i === 0 ? 'border-top:none' : ''}${i === 2 ? ';background:rgba(255,216,77,.10)' : ''}"></div>`).join('')}
<div id="ghost" class="abs" style="top:0;width:6px;height:600px;margin-left:-3px;background:#ff6b4a;box-shadow:0 0 24px #ff6b4a"></div>
<div id="glab" class="abs" style="top:8px;font-size:28px;font-weight:600;color:#ff6b4a;white-space:nowrap">baraj</div>
${LANES.map((l, i) => `<div class="wake" id="w${i}" style="top:${i * 150 + 75}px"></div><div class="cap" id="s${i}" style="top:${i * 150 + 75}px;background:${l[1]}"></div>`).join('')}
<div class="abs" style="right:24px;top:${2 * 150 + 52}px;font-size:30px;font-weight:600;color:#ffd84d" id="biz">Bizimki</div>
</div>
<div class="abs" id="son" style="left:84px;top:1430px;font-size:60px;font-weight:600;color:#ffd84d;opacity:0">Son 5 metre…</div>
</div>
${conf.map((c, i) => `<div class="cf" id="c${i}" style="left:${c[0]}px;background:${c[3]}"></div>`).join('')}
<div class="full" id="stamp" style="display:flex;align-items:center;justify-content:center;flex-direction:column;background:transparent">
  <div style="background:${pass ? '#14c9a2' : '#ff3b3b'};color:#062a3f;border-radius:40px;padding:30px 70px 44px;transform:rotate(-4deg);text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.45)"><h1 style="font-size:190px">${pass ? 'GEÇTİ' : 'KAÇTI'}</h1><div style="font-size:64px;font-weight:600">${fark} saniye farkla</div></div></div>
<div class="full" id="cta" style="background:#ffd84d;color:#062a3f;top:auto;height:1920px"><div class="brand">${logoSvg(50)}Kulvar360</div>
  <div class="abs" style="left:84px;width:880px;top:300px"><h1 style="font-size:116px">Seninki baraja<br>kaç saniye uzak?</h1>
  <p style="font-size:56px;line-height:1.3;margin-top:50px;font-weight:500">Kulvar360 her derecede<br>yaşa göre TYF barajına<br>uzaklığı gösterir.</p>
  <div style="display:inline-block;background:#062a3f;color:#ffd84d;border-radius:28px;padding:26px 40px 34px;margin-top:60px"><h1 style="font-size:64px">2 hafta ücretsiz<br>DM'den DENEME yaz</h1></div></div>
  <p class="abs" style="left:84px;top:1470px;font-size:28px">Kurgusal yarış, örnek baraj.</p></div>`, `
const T0=${T0},K=${K},TF=${TF},BARAJ=${BARAJ},FINAL=${final},A=${a},B=${b},L=${JSON.stringify(LANES.map((l) => l[0]))},PASS=${pass};
const CONF=${JSON.stringify(conf.map((c) => [c[1], c[2]]))};
const xOf=(d)=>d<=25?40+d/25*880:40+(50-d)/25*880;
const prof=(u,i)=>i===2?u-0.011*Math.sin(Math.PI*Math.pow(u,0.8)):u;
const spin=(t,s)=>Math.floor(t*37+s*5)%10;
window.render=(t)=>{
  const r=Math.max(0,(t-T0)*K);
  for(let i=0;i<4;i++){const u=Math.min(1,r/L[i]);const d=50*prof(u,i);const x=xOf(d);$('s'+i).style.left=x+'px';
    const back=d>25;const w=u<1?90:0;const wk=$('w'+i);wk.style.width=w+'px';wk.style.left=(back?x:x-w)+'px';wk.style.transform=back?'scaleX(-1)':'none';}
  const gd=50*Math.min(1,r/BARAJ);$('ghost').style.left=xOf(gd)+'px';$('glab').style.left=(xOf(gd)+12)+'px';
  const ur=Math.min(1,r/FINAL);const our=50*prof(ur,2);
  const ahead=(our-gd)/(50/BARAJ);
  if(t<TF&&r>1.5){$('diff').textContent=(ahead>=0?'Baraj temposunun '+ahead.toFixed(2).replace('.',',')+' önünde':'Baraj temposunun '+(-ahead).toFixed(2).replace('.',',')+' gerisinde');$('diff').style.color=ahead>=0?'#14c9a2':'#ff8a70';}
  else if(t>=TF){$('diff').textContent='Duvara dokundu';$('diff').style.color='#fff';} else $('diff').textContent='';
  if(t<TF){$('clock').textContent=Math.min(r,FINAL).toFixed(2);}
  else{const s1=t<TF+0.55?spin(t,1):A;const s2=t<TF+1.1?spin(t,2):B;
    $('clock').innerHTML='31.<span class="dig" style="color:'+(t>=TF+0.55?'#fff':'#ffd84d')+'">'+s1+'</span><span class="dig" style="color:'+(t>=TF+1.1?(PASS?'#14c9a2':'#ff6b4a'):'#ffd84d')+'">'+s2+'</span>';}
  const near=t>TF-1.1&&t<TF;$('son').style.opacity=near?(0.6+0.4*Math.sin(t*20)):0;
  const pulse=near?1+0.012*Math.sin(t*26):1;const sh=(t>TF+1.1&&t<TF+1.35)?Math.sin(t*120)*10:0;
  $('shake').style.transform='translate('+sh+'px,0) scale('+pulse+')';
  const sk=ease((t-TF-1.15)/0.25);$('stamp').style.opacity=t<TF+2.6?sk:0;$('stamp').style.transform='scale('+(1.6-0.6*sk)+')';
  for(let i=0;i<CONF.length;i++){const e=$('c'+i);if(!PASS||t<TF+1.15||t>TF+2.6){e.style.opacity=0;continue;}const k=t-TF-1.15;e.style.opacity=1;e.style.top=(CONF[i][0]-200+k*900)+'px';e.style.transform='rotate('+(k*CONF[i][1]*200)+'deg)';}
  const c=ease((t-TF-2.6)/0.35);$('cta').style.opacity=c>0?1:0;$('cta').style.transform='translateY('+(1-c)*1920+'px)';
};`);
  return { seconds, bars, seed, transpose, energies: [2, 3, 3, 3, 3, 2], html };
};
REELS.gecti = yarisReel({ final: 31.18, seed: 41, transpose: 2 });
REELS.kacti = yarisReel({ final: 31.23, seed: 43, transpose: 0 });

const [name, ...times] = process.argv.slice(2);
if (!REELS[name]) throw new Error(`Ad seç: ${Object.keys(REELS).join(', ')}`);
const reel = REELS[name]();
const FILE = resolve(OUT, `seri-${name}.mp4`);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
tab.on('pageerror', (e) => { throw e; });
await tab.setContent(reel.html);
await tab.evaluate(() => document.fonts.ready);

if (times.length) {
  for (const t of times.map(Number)) {
    await tab.evaluate((x) => window.render(x), t);
    await tab.screenshot({ path: resolve(OUT, `kare-${name}-${t}.png`) });
  }
  await browser.close();
  process.exit(0);
}

const silent = `${FILE}.video.mp4`;
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
for (let f = 0; f < Math.round(FPS * reel.seconds); f += 1) {
  await tab.evaluate((t) => window.render(t), f / FPS);
  if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end();
await done;
await browser.close();

const music = `${FILE}.wav`;
compose(music, { bpm: 128, energies: reel.energies, seed: reel.seed, transpose: reel.transpose, tail: 1.5 });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${reel.seconds - 0.8}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(reel.seconds), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
