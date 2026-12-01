// "Yüzme tarihinin en garip finali: 50 m kulüp yönetimi" tanıtım filmi (kurgu, dikey Reels, 24,4 saniye).
// Önce: final-ekran.mjs ve grup-ekran.mjs (uygulama ekranları, kurgusal demo verisi)
// Bölümler: yonetim (1, varsayılan) ve aidat (2: "Aidat günü finali, 100 m çok karışık")
// Kullanım: node scripts/tanitim/final-yaris.mjs [bölüm] [saniye...]   (saniye verilirse yalnız o kareleri çıkarır)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const EP = /^[a-z]/.test(args[0] ?? '') ? args.shift() : 'yonetim';
if (!['yonetim', 'aidat'].includes(EP)) throw new Error('Bölüm seç: yonetim, aidat');
const FILE = resolve(OUT, EP === 'yonetim' ? 'final-yaris.mp4' : `final-${EP}.mp4`);
const W = 1080; const H = 1920; const FPS = 30; const BAR = 1.875; const BARS = 13; const SECONDS = BAR * BARS;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const png = (...p) => `data:image/png;base64,${readFileSync(resolve('tanitim-videolari', 'kaynak', ...p)).toString('base64')}`;

// [başlık, görsel, kaynak genişliği, üstten kesilen, görünen yükseklik] (kaynak pikseli)
const EPISODE = {
  yonetim: {
    title: 'Yüzme tarihinin en garip finali', sub: '50 m kulüp yönetimi', subSize: 58, race: '50 m kulüp yönetimi',
    screens: () => [
      ['Yoklama tamam.', png('final', 'yoklama.png'), 880, 205, 1045],
      ['Tahsilat belli.', png('final', 'finans.png'), 880, 140, 425],
      ['Gelişim ortada.', png('final', 'performans.png'), 880, 1300, 950],
      ['Seri ve kulvar hazır.', png('grup', 'kulvar.png'), 815, 0, 640, 34],
    ],
    caps: ['Ve yarış başladı!', 'Defter ıslandı!', 'Tablo dondu!', 'Mesaj grubu yanlış kulvarda!', 'Hafıza geri döndü. Bir şey unutmuş.', 'Kulvar360 duvara gidiyor!'],
    board: ['ıslandı', 'dondu', 'kulvarını şaşırdı', 'unuttu'],
    end: 'Senin kulübün hangi kulvarda?', cta: '1, 2, 3, 4 ya da 5: yorumlara yaz', seed: 360, transpose: 1, colors: [],
  },
  aidat: {
    title: 'Aidat günü<br>finali', sub: 'Bölüm 2: 100 m çok karışık', subSize: 52, race: '100 m çok karışık',
    screens: () => [
      ['Kalan aidat belli.', png('grup', 'aidat.png'), 815, 0, 560, 34],
      ['Tahsilat tek ekranda.', png('final', 'finans.png'), 880, 140, 425],
      ['Ay ay önünde.', png('final', 'finans.png'), 880, 1060, 820],
    ],
    caps: ['Herkes aidatı arıyor!', 'Defter sayfaları kaybetti!', 'Tablo #HATA! verdi.', '“Dekontu kim attı?”', '“Sen ödemiş miydin?”', 'Kulvar360 takibi bırakmıyor!'],
    board: ['sayfayı kaybetti', '#HATA! verdi', 'dekont arıyor', 'ödemiş miydin?'],
    end: 'Sizde aidatı kim takip ediyor?', cta: 'Kulübün için bize DENEME yaz', seed: 512, transpose: -2,
    colors: [['#ffd84d', '#7df0c0'], ['#f1e6cf', '#ffd5c2'], ['#0b8fb8', '#5b3fd6'], ['#12aeda', '#22b8c9']],
  },
}[EP];
const SCREENS = EPISODE.screens();
const EV = [1.5, 2.5, 3.5, 4.5].map((b) => b * BAR); // defter, tablo, grup, hafıza
const T = { start: BAR, sprint: 5.5 * BAR, touch: 6 * BAR, board: 6.2 * BAR, app: 8 * BAR, end: 11 * BAR };
const CAPS = [
  [T.start + 0.1, EV[0], '', EPISODE.caps[0]],
  [EV[0], EV[1], '1. kulvar', EPISODE.caps[1]],
  [EV[1], EV[2], '2. kulvar', EPISODE.caps[2]],
  [EV[2], EV[3], '4. kulvar', EPISODE.caps[3]],
  [EV[3], T.sprint, '5. kulvar', EPISODE.caps[4]],
  [T.sprint, T.touch, '3. kulvar', EPISODE.caps[5]],
];
const BOARD = ['Defter', 'Hesap tablosu', 'Mesaj grubu', 'Hocanın hafızası'].map((n, i) => [n, EPISODE.board[i]]);

let html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:#fff;background:#0aa3cf;position:relative;-webkit-font-smoothing:antialiased}
canvas,.full{position:absolute;inset:0}.full{opacity:0}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.02}
.abs{position:absolute}.brand{position:absolute;left:84px;top:150px;display:flex;align-items:center;gap:16px;font-size:34px;font-weight:600}
#title{left:60px;width:880px;top:330px;background:#071a26;border-radius:34px;padding:44px 44px 48px}
.cap{position:absolute;left:60px;width:880px;top:210px;background:#071a26;border-radius:28px;padding:30px 40px 36px;opacity:0;transform-origin:left top}
.cap small{display:block;font-size:38px;font-weight:500;color:#ffd84d;margin-bottom:4px}
.cap b{font-size:86px;font-weight:600;letter-spacing:-.03em;line-height:1.02}
#flash{background:#fff}
#board{background:#071a26}
.row{display:flex;justify-content:space-between;align-items:baseline;font-size:56px;font-weight:600;padding:30px 0;border-bottom:3px solid #24404f;opacity:0}
.row span{font-size:44px;font-weight:500;color:#ff8b73}
.win{background:#ffd84d;color:#071a26;border-radius:26px;padding:40px 42px;display:flex;align-items:center;gap:30px;margin:40px 0 24px;transform-origin:left center}
.app{background:#ffd84d;color:#071a26}
.shot{position:absolute;left:84px;width:846px;top:490px;border-radius:34px;overflow:hidden;background:#f5f7fa;border:10px solid #071a26}
.shot img{display:block;width:100%}
#end{background:#0b8fb8}
.pick{display:flex;flex-direction:column;gap:14px;margin-top:52px}
.pick div{font-size:54px;font-weight:600;display:flex;gap:26px}.pick i{font-style:normal;color:#ffd84d;width:40px}
</style><body><canvas id="c" width="${W}" height="${H}"></canvas>
<div class="brand" id="brand">${logoSvg(52)}Kulvar360</div>
<div class="abs" id="title"><h1 style="font-size:122px">${EPISODE.title}</h1><p style="display:inline-block;background:#ffd84d;color:#071a26;border-radius:18px;padding:12px 28px 16px;font-size:${EPISODE.subSize}px;font-weight:600;margin-top:34px">${EPISODE.sub}</p></div>
${CAPS.map(([, , lane, text], i) => `<div class="cap" id="cap${i}">${lane ? `<small>${lane}</small>` : ''}<b>${text}</b></div>`).join('')}
<div class="full" id="board"><div class="brand">${logoSvg(52)}Kulvar360</div><div class="abs" style="left:84px;width:846px;top:290px">
  <p style="font-size:46px;color:#9fc0cf">${EPISODE.race}</p><h1 style="font-size:120px;margin-top:6px">Sonuçlar</h1>
  <div class="win" id="win"><b style="font-size:130px;line-height:1">1</b>${logoSvg(104)}<b style="font-size:84px;letter-spacing:-.03em">Kulvar360</b></div>
  ${BOARD.map(([n, r], i) => `<div class="row" id="r${i}">${n}<span>${r}</span></div>`).join('')}</div></div>
${SCREENS.map(([h, src, w, y, vis, pad = 0], i) => { const k = (826 - pad * 2) / w; return `<div class="full app" id="s${i}"><div class="brand">${logoSvg(52)}Kulvar360</div>
  <h1 class="abs" style="left:84px;width:860px;top:${h.length > 18 ? 340 : 330}px;font-size:${h.length > 18 ? 88 : 112}px;white-space:nowrap">${h}</h1>
  <div class="shot" id="sh${i}" style="${pad ? `padding:${pad}px;background:#fff` : ''}"><div style="height:${Math.round(vis * k)}px;overflow:hidden"><img src="${src}" style="margin-top:${-Math.round(y * k)}px"></div></div>
  <p class="abs" style="left:84px;top:1506px;font-size:30px">Örnek veriler</p></div>`; }).join('')}
<div class="full" id="end"><div class="brand">${logoSvg(52)}Kulvar360</div><div class="abs" style="left:84px;width:846px;top:270px">
  <h1 style="font-size:134px">${EPISODE.end}</h1>
  <div class="pick" id="pick"><div><i>1</i>Defter</div><div><i>2</i>Tablo</div><div><i>3</i>Kulvar360</div><div><i>4</i>Mesaj grubu</div><div><i>5</i>Hocanın hafızası</div></div>
  <div id="cta" style="margin-top:52px;background:#ffd84d;color:#071a26;border-radius:26px;padding:28px 38px 34px"><b style="font-size:56px;font-weight:600">2 hafta ücretsiz dene</b><p style="font-size:42px;margin-top:4px">${EPISODE.cta}</p></div></div></div>
<div class="full" id="flash"></div>
<img id="logo" style="display:none" src="data:image/svg+xml;base64,${Buffer.from(logoSvg(240).replace('<svg ', logoSvg(240).includes('xmlns=') ? '<svg ' : '<svg xmlns="http://www.w3.org/2000/svg" ')).toString('base64')}">
<script>
const EP=${JSON.stringify(EP)},EV=${JSON.stringify(EV)},T=${JSON.stringify(T)},CAPS=${JSON.stringify(CAPS.map((c) => c.slice(0, 2)))},SN=${SCREENS.length},BAR=${BAR};
const $=(id)=>document.getElementById(id),clamp=(x)=>Math.max(0,Math.min(1,x)),ease=(x)=>1-Math.pow(1-clamp(x),3),io=(x)=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const c=$('c'),g=c.getContext('2d');const W=${W},H=${H},X0=40,LW=180,START_Y=1150,FOCUS=1.45;
const laneX=(i)=>X0+LW*(i+.5);
// Kaydırma hızı önceden toplanır; aynı saniye her zaman aynı kareyi verir.
const speed=(t)=>{if(t<T.start||t>=T.touch)return 0;if(t>=T.sprint)return 1500;for(const e of EV)if(t>=e&&t<e+FOCUS)return 260;return 1050*clamp((t-T.start)/.4);};
const S=[0];for(let i=1;i<=3000;i++)S[i]=S[i-1]+speed(i/100)/100;
const scroll=(t)=>{const f=clamp(t/30)*3000,i=Math.min(2999,Math.floor(f));return mix(S[i],S[i+1],f-i)};
const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
const circle=(x,y,r,f)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=f;g.fill()};
const hash=(n)=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};

function pool(t){
  const s=scroll(t);
  const top=-700,bot=H+900;
  g.fillStyle='#12aeda';g.fillRect(-800,top,W+1600,bot-top);
  // Su ışıkları
  g.lineWidth=5;g.strokeStyle='rgba(255,255,255,.2)';
  for(let k=0;k<46;k++){const y0=((k*76+s)%3500)-760;g.beginPath();for(let x=-20;x<=X0+LW*5+20;x+=22){const y=y0+Math.sin(x*.021+k*1.7+t*1.5)*17+Math.sin(x*.047-k+t*2.1)*9;x===-20?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
  // Kulvar çizgileri
  g.fillStyle='rgba(5,62,98,.5)';for(let i=0;i<5;i++)g.fillRect(laneX(i)-15,top,30,bot-top);
  // Havuz kenarı
  g.fillStyle='#f1e6cf';g.fillRect(-800,top,800+X0-12,bot-top);g.fillRect(X0+LW*5+12,top,900,bot-top);
  g.strokeStyle='rgba(120,96,50,.22)';g.lineWidth=3;for(let k=0;k<42;k++){const y=((k*84+s)%3528)-760;g.beginPath();g.moveTo(X0+LW*5+12,y);g.lineTo(W+200,y);g.stroke()}
  // Kulvar ipleri
  for(let i=0;i<=5;i++)for(let k=0;k<96;k++){const y=((k*38+s)%3648)-860;const n=Math.floor((k*38+s)/3648)*96;g.fillStyle=((k-n)%8+8)%8<4?'#e83a46':'#fff';rr(X0+LW*i-11,y,22,32,8);g.fill()}
  // Başlangıç duvarı
  const sy=START_Y+130+s;if(sy<bot){g.fillStyle='#f1e6cf';g.fillRect(-800,sy,W+1700,bot-sy+10);g.fillStyle='#071a26';g.fillRect(X0-12,sy,LW*5+24,16);
    for(let i=0;i<5;i++){g.fillStyle=i===2?'#071a26':'#fff';rr(laneX(i)-76,sy+42,152,150,22);g.fill();g.fillStyle=i===2?'#ffd84d':'#071a26';g.textAlign='center';g.font='600 78px Plex';g.fillText(i+1,laneX(i),sy+118);g.font='600 28px Plex';g.fillText(['Defter','Tablo','Kulvar360','Grup','Hafıza'][i],laneX(i),sy+168)}}
  // Varış duvarı
  const wy=720-(scroll(T.touch)-s);if(t>T.start&&wy>top){g.fillStyle='#f1e6cf';g.fillRect(-800,top,W+1700,wy-top);for(let i=0;i<30;i++){g.fillStyle=i%2?'#071a26':'#ffd84d';g.fillRect(X0-12+i*31,wy-46,31,46)}}
}

const normalY=(i,t)=>START_Y-ease((t-T.start)/.6)*[95,120,135,110,85][i]+Math.sin(t*2.4+i*1.9)*(t>T.start?16:0);
function state(i,t){
  const o={x:laneX(i),y:normalY(i,t),rot:0,sc:1,a:1,swim:t>T.start,frozen:0,badge:0,q:0,wet:0,pages:0,err:0,slips:0};
  const ei=i<2?i:i-1;const e=EV[ei];
  if(i===2){const k=io((t-T.sprint)/(T.touch-T.sprint));o.y=mix(o.y,720+82,k);if(t>=T.touch)o.swim=false;return o}
  if(t<e){if(i===4){const b=t-EV[2];if(b>.75&&b<2)o.x+=Math.sin(clamp((b-.75)/1.1)*Math.PI)*22}return o}
  const d=t-e,y0=normalY(i,e);const after=Math.max(0,t-(e+FOCUS));const drop=after?scroll(t)-scroll(e+FOCUS):0;
  o.y=y0+drop;
  if(EP==='aidat'){
    if(i===0){o.pages=d;o.swim=d<.2;o.rot=Math.sin(d*11)*.22*Math.max(0,1-d/1.6)}
    if(i===1){o.err=ease((d-.35)/.25);o.swim=d<.1;o.rot=io(d/1.15)*Math.PI*4}
    if(i===3){o.slips=d;o.badge=Math.round(1+246*Math.pow(clamp(d/1.25),2));o.rot=Math.sin(d*8)*.18}
    if(i===4){const k=ease(d/.3);o.q=ease((d-.1)/.25)*(after?0:1);o.x+=Math.sin(d*5)*42*k;o.y-=(1-Math.cos(d*5))*34*k;o.rot=d*5*k}
    return o;
  }
  if(i===0){const k=io((d-.25)/1.15);o.wet=clamp(d/.3);o.swim=d<.3;o.rot=Math.sin(d*9)*.16*(1-k)+k*.5;o.sc=1-k*.5;o.a=1-io((d-.95)/.5)}
  if(i===1){o.frozen=ease((d-.15)/.2);o.swim=d<.15;o.x+=d<.6?Math.sin(d*70)*6*(1-d/.6):0}
  if(i===3){const k=io(d/1.1);o.x+=k*135+(after?after*520:0);o.rot=.75*k;o.badge=Math.round(1+246*Math.pow(clamp(d/1.25),2));o.y=y0+drop*.35}
  if(i===4){const k=io((d-.45)/.55);o.q=ease((d-.1)/.25)*(after?0:1);o.rot=Math.PI*k;o.swim=d<.1||d>.9;o.y=y0+drop*1.4+Math.max(0,d-.95)*130}
  return o;
}
function eyes(y,gap,r,t,dizzy){for(const s of[-1,1]){circle(s*gap,y,r,'#fff');g.lineWidth=4;g.strokeStyle='#071a26';g.beginPath();g.arc(s*gap,y,r,0,7);g.stroke();if(dizzy){g.beginPath();g.moveTo(s*gap-r*.5,y-r*.5);g.lineTo(s*gap+r*.5,y+r*.5);g.moveTo(s*gap+r*.5,y-r*.5);g.lineTo(s*gap-r*.5,y+r*.5);g.stroke()}else circle(s*gap,y-r*.3,r*.5,'#071a26')}}
function swimmer(i,t){
  const o=state(i,t);if(o.a<=0||o.y>H+500)return;
  g.save();g.translate(o.x,o.y);
  // İz ve köpük
  if(o.swim){for(let k=0;k<(i===2&&t>T.sprint?26:14);k++){const p=((t*1.7+hash(k+i*31))%1);const side=hash(k*3+i)-.5;const dir=Math.cos(o.rot)<0?-1:1;circle(side*(64+p*54),dir*(62+p*170),(1-p)*(7+hash(k)*9),'rgba(255,255,255,'+(.75*(1-p))+')')}}
  g.rotate(o.rot);g.scale(o.sc,o.sc);g.globalAlpha=o.a;
  const col=['#f3b48b','#8f7bea','#5fdcec','#ff7f5c','#f29bb8'][i];
  const ph=o.swim?t*(i===2&&t>T.sprint?24:12)+i:i*.6;
  // Kollar ve ayaklar
  g.lineCap='round';g.lineWidth=20;g.strokeStyle=col;
  for(const s of[-1,1]){const a=ph+(s>0?Math.PI:0);const reach=t<=T.start?-70:Math.sin(a)*64;const out=t<=T.start?44:66+Math.cos(a)*10;g.beginPath();g.moveTo(s*40,-10);g.lineTo(s*out,reach-14);g.stroke();circle(s*out,reach-14,13,col);
    const ky=74+(o.swim?Math.sin(a*1.6)*13:0);g.beginPath();g.moveTo(s*20,52);g.lineTo(s*24,ky+16);g.stroke()}
  g.lineWidth=5;g.strokeStyle='#071a26';
  if(i===0){g.fillStyle=o.wet?'#cfdfe6':'#fff8e6';rr(-50,-64,100,128,12);g.fill();g.stroke();g.lineWidth=3;g.strokeStyle='#7fa3c4';for(let k=0;k<4;k++){g.beginPath();for(let x=-34;x<=34;x+=4){const y=14+k*13+(o.wet?Math.sin(x*.2+t*8+k)*4:0);x===-34?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}g.fillStyle='#071a26';for(let k=0;k<5;k++){rr(-42+k*18,-76,9,24,4);g.fill()}eyes(-22,20,15,t,o.wet);if(o.wet){for(let k=0;k<5;k++)circle((hash(k+4)-.5)*84,(hash(k+9)-.5)*90,8+hash(k)*12*o.wet,'rgba(36,66,140,.45)')}}
  if(i===1){g.fillStyle='#fff';rr(-54,-62,108,124,12);g.fill();g.fillStyle='#8f7bea';rr(-54,-62,108,30,[12,12,0,0]);g.fill();g.lineWidth=3;g.strokeStyle='#b9aef0';for(let k=1;k<4;k++){g.beginPath();g.moveTo(-54+k*27,-32);g.lineTo(-54+k*27,62);g.moveTo(-54,-32+k*24);g.lineTo(54,-32+k*24);g.stroke()}g.lineWidth=5;g.strokeStyle='#071a26';rr(-54,-62,108,124,12);g.stroke();eyes(-14,21,16,t,false)}
  if(i===2){g.fillStyle='#071a26';rr(-60,-60,120,120,30);g.fill();g.lineWidth=6;g.strokeStyle='#5fdcec';g.stroke();g.drawImage($('logo'),-50,-50,100,100)}
  if(i===3){g.fillStyle='#ff7f5c';rr(-60,-52,120,96,34);g.fill();g.stroke();g.beginPath();g.moveTo(-26,42);g.lineTo(-34,72);g.lineTo(4,43);g.fillStyle='#ff7f5c';g.fill();g.stroke();g.fillRect(-24,34,26,8);eyes(-16,22,16,t,o.badge>120);for(let k=-1;k<2;k++)circle(k*20,22,6,'#071a26')}
  if(i===4){for(const[x,y,r]of[[-30,-26,32],[28,-28,32],[-38,14,30],[38,12,30],[-12,34,30],[18,34,28],[0,0,40]]){circle(x,y,r+4,'#071a26')}for(const[x,y,r]of[[-30,-26,32],[28,-28,32],[-38,14,30],[38,12,30],[-12,34,30],[18,34,28],[0,0,40]])circle(x,y,r,'#f7a8c4');g.strokeStyle='#c9688d';g.lineWidth=5;g.beginPath();g.moveTo(0,-52);g.bezierCurveTo(-14,-36,14,-30,0,-40);g.moveTo(-46,22);g.bezierCurveTo(-28,10,-30,40,-10,36);g.moveTo(46,20);g.bezierCurveTo(26,10,32,42,12,38);g.stroke();eyes(-8,21,16,t,false)}
  if(o.frozen){g.globalAlpha=.78*o.frozen;g.fillStyle='#c9f4ff';rr(-84,-92,168,184,26);g.fill();g.globalAlpha=o.frozen;g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.beginPath();g.moveTo(-60,-40);g.lineTo(-60,-68);g.lineTo(-30,-68);g.stroke();eyes(-14,21,16,t,false);g.lineWidth=10;g.strokeStyle='#071a26';g.beginPath();g.arc(0,38,20,t*7,t*7+4.4);g.stroke()}
  g.restore();
  // Uçan defter sayfaları
  if(o.pages)for(let n=0;n<11;n++){const k=clamp((o.pages-n*.05)/1.5);if(k<=0||k>=1)continue;const a=-Math.PI*(.08+.84*hash(n+2));g.save();g.translate(o.x+Math.cos(a)*k*(120+hash(n)*110),o.y+Math.sin(a)*k*(110+hash(n+5)*120)+k*k*130);g.rotate(k*(hash(n+8)-.5)*12);g.globalAlpha=Math.min(1,(1-k)*4);g.fillStyle='#fff8e6';g.strokeStyle='#071a26';g.lineWidth=3;rr(-21,-27,42,54,5);g.fill();g.stroke();g.strokeStyle='#7fa3c4';for(let y=-13;y<20;y+=11){g.beginPath();g.moveTo(-13,y);g.lineTo(13,y);g.stroke()}g.restore()}
  if(o.err){g.globalAlpha=o.err;g.fillStyle='#e0263a';rr(o.x-92,o.y-158,184,62,16);g.fill();g.fillStyle='#fff';g.font='600 44px Plex';g.textAlign='center';g.fillText('#HATA!',o.x,o.y-112);g.globalAlpha=1}
  // Dekont arayan mesaj grubu
  if(o.slips)for(let n=0;n<7;n++){const k=ease((o.slips-.1-n*.1)/.25);if(k<=0)continue;const a=Math.PI*(.05+.15*n)+Math.sin(o.slips*3+n)*.06;g.save();g.translate(o.x+Math.cos(a)*138,o.y+30+Math.sin(a)*118);g.rotate((hash(n)-.5)*.7);g.scale(k,k);g.fillStyle='#fff';g.strokeStyle='#071a26';g.lineWidth=3;rr(-37,-25,74,50,6);g.fill();g.stroke();g.fillStyle='#071a26';g.font='600 16px Plex';g.textAlign='center';g.fillText('DEKONT',0,-5);g.font='600 22px Plex';g.fillText('?',0,18);g.restore()}
  if(o.badge){g.fillStyle='#e0263a';rr(o.x+14,o.y-116,118,62,31);g.fill();g.fillStyle='#fff';g.font='600 46px Plex';g.textAlign='center';g.fillText(o.badge,o.x+73,o.y-69)}
  if(o.q){g.globalAlpha=o.q;g.fillStyle='#ffd84d';g.textAlign='center';g.font='600 130px Plex';g.lineWidth=14;g.strokeStyle='#071a26';g.strokeText('?',o.x,o.y-84);g.fillText('?',o.x,o.y-84);g.globalAlpha=1}
}
function camera(t){
  let z=1,fx=W/2,fy=H/2;
  EV.forEach((e,n)=>{const i=n<2?n:n+1;const k=io((t-e)/.28)*(1-io((t-e-FOCUS)/.3));if(k>0){const o=state(i,Math.min(t,e+FOCUS));z=mix(1,2.15,k);fx=mix(W/2,o.x,k);fy=mix(H/2,o.y,k)}});
  if(t>=T.sprint){const k=io((t-T.sprint)/.5);z=mix(1,1.35,k);fx=mix(W/2,laneX(2),k);fy=mix(H/2,920,k)}
  return{z,fx,fy};
}
window.render=(t)=>{
  const race=t<T.board;
  c.style.display=race?'block':'none';
  if(race){
    const m=camera(t);const sh=Math.max(0,1-Math.abs(t-T.start-.05)/.25)*10+(t>=T.touch?Math.max(0,1-(t-T.touch)/.4)*26:0);
    g.setTransform(1,0,0,1,0,0);g.fillStyle='#12aeda';g.fillRect(0,0,W,H);
    // Yakın çekimde karakter ekranın 1080. pikselinde durur; üstteki yazı onu örtmez.
    const ty=m.z>1?mix(H/2,1080,(m.z-1)/1.15):H/2;
    g.translate(mix(W/2,500,clamp((m.z-1)/.8))+Math.sin(t*91)*sh,ty+Math.cos(t*77)*sh);g.scale(m.z,m.z);g.translate(-m.fx,-m.fy);
    pool(t);[0,1,4,3].forEach((i)=>swimmer(i,t));
    if(t>=T.touch){const k=(t-T.touch)/.5;for(let n=0;n<40;n++){const a=Math.PI*(.05+.9*hash(n));const q=ease(k);circle(laneX(2)+Math.cos(a)*(70+q*330*(.4+hash(n+7))),735+Math.sin(a)*(20+q*420*(.4+hash(n+3))),18*(1-clamp(k))+5,'#fff')}}
    swimmer(2,t);
    g.setTransform(1,0,0,1,0,0);
  }
  $('brand').style.opacity=t<T.start?1:0;$('title').style.opacity=1-ease((t-T.start)/.15);
  CAPS.forEach(([a,b],i)=>{const on=t>=a&&t<b;const k=ease((t-a)/.2);$('cap'+i).style.opacity=on?1:0;$('cap'+i).style.transform='scale('+mix(.86,1,k)+')'});
  $('flash').style.opacity=Math.max(t>=T.start?.75*(1-clamp((t-T.start)/.18)):0,t>=T.board-.12&&t<T.app?1-clamp(Math.abs(t-T.board)/.16):0);
  $('board').style.opacity=t>=T.board&&t<T.app?1:0;const w=ease((t-T.board-.1)/.35);$('win').style.transform='scale('+mix(.7,1,w)+')';
  for(let i=0;i<4;i++){const k=ease((t-T.board-.6-i*.28)/.25);$('r'+i).style.opacity=k;$('r'+i).style.transform='translateX('+(1-k)*60+'px)'}
  const d=(T.end-T.app)/SN;for(let i=0;i<SN;i++){const a=T.app+i*d;$('s'+i).style.opacity=t>=a&&t<(i===SN-1?T.end:a+d)?1:0;const k=ease((t-a)/.3);$('sh'+i).style.transform='translateY('+(1-k)*220+'px) rotate('+(1-k)*(i%2?3:-3)+'deg)'}
  $('end').style.opacity=t>=T.end?1:0;const kids=$('pick').children;for(let i=0;i<5;i++)kids[i].style.opacity=ease((t-T.end-.35-i*.14)/.2);
  const q=ease((t-T.end-1.3)/.3);$('cta').style.opacity=q;$('cta').style.transform='translateY('+(1-q)*50+'px)';
};
</script></body></html>`;
for (const [from, to] of EPISODE.colors) html = html.replaceAll(from, to);

const times = args.map(Number);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
let pageError = null;
tab.on('pageerror', (e) => { pageError = e; });
await tab.setContent(html);
await tab.evaluate(() => Promise.all([...[...document.fonts].map((f) => f.load()), ...[...document.images].map((i) => i.decode())]).then(() => null));
const draw = async (t) => { await tab.evaluate((x) => window.render(x), t); if (pageError) throw pageError; };

if (times.length) {
  for (const t of times) { await draw(t); await tab.screenshot({ path: resolve(OUT, `kare-final-${EP}-${t}.png`) }); }
  await browser.close();
  process.exit(0);
}

const silent = `${FILE}.video.mp4`;
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '2800k', '-bufsize', '5600k', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (code) => (code === 0 ? ok() : fail(new Error(`ffmpeg ${code}`)))));
for (let f = 0; f < Math.round(FPS * SECONDS); f += 1) {
  await draw(f / FPS);
  if (!ff.stdin.write(await tab.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end();
await done;
await browser.close();

// Müzik, start sesi, her olayda su sesi ve varışta vuruş. Hepsi burada üretilir, hazır ses kullanılmaz.
const music = `${FILE}.wav`;
compose(music, { bpm: 128, energies: [0, 2, 1, 1, 1, 3, 3, 2, 3, 3, 3, 2, 2], seed: EPISODE.seed, transpose: EPISODE.transpose, tail: 1.5 });
const ms = (t) => Math.round(t * 1000);
const fx = [
  [`sine=f=880:d=0.42:r=44100,afade=t=out:st=0.34:d=0.08,volume=0.55`, T.start],
  ...EV.map((e) => [`anoisesrc=d=0.5:c=pink:a=0.5:r=44100,lowpass=f=1800,afade=t=in:d=0.03,afade=t=out:st=0.08:d=0.42,volume=0.7`, e]),
  [`sine=f=2093:d=0.5:r=44100,afade=t=out:d=0.5,volume=0.22`, EV[1] + 0.18],
  [`anoisesrc=d=0.9:c=pink:a=0.7:r=44100,lowpass=f=2600,afade=t=out:d=0.9,volume=0.9`, T.touch],
];
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music,
  ...fx.flatMap(([src]) => ['-f', 'lavfi', '-i', src]), '-filter_complex',
  `[1:a]aresample=44100[m];${fx.map(([, t], i) => `[${i + 2}:a]aformat=channel_layouts=stereo,adelay=${ms(t)}:all=1[f${i}]`).join(';')};[m]${fx.map((_, i) => `[f${i}]`).join('')}amix=inputs=${fx.length + 1}:duration=first:normalize=0,afade=t=out:st=${SECONDS - 0.8}:d=0.8,loudnorm=I=-14:TP=-1.2:LRA=11[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
