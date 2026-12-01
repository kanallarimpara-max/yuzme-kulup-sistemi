// Yüzme camiasının birbirine göndereceği kısa dikey Reels'ler. Fotoğraf, gerçek kişi ve sporcu veya kulüp adı yoktur.
//   kim-kazandi : 11-12 Yaş Türkiye Finali'nden gerçek altın-gümüş farkı (28,69 / 28,75; salise-veri.json). Hareket ortalama hızla canlandırmadır.
//   son-set     : antrenör mizahı, kurgu
//   yaris-velisi: veli mizahı, kurgu
//   grup        : uygulama tanıtımı; sohbet kurgu, ekranlar yerel demo kulübünden (önce grup-ekran.mjs)
//   sabah       : 23.58'in devamı, yarış sabahı veli grubu; sohbet kurgu, ekran yerel demo kulübünden
// Kullanım: node scripts/tanitim/camia-reels.mjs <ad> [saniye...]   (saniye verilirse yalnız o kareleri çıkarır)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1920; const FPS = 30;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');

// Instagram düğmeleri alt 380 pikseli ve sağ alt kenarı kapatır; yazılar 84-930 x 150-1500 alanında kalır.
const page = (bg, ink, css, body, script) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${ink};background:${bg};position:relative;-webkit-font-smoothing:antialiased}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.05em}
.brand{position:absolute;left:84px;top:140px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:600}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.03}
.abs{position:absolute}${css}</style><body>${body}<script>
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const show=(id,from,to,t,d=0.25)=>{const k=ease((t-from)/d)*(to==null?1:1-clamp((t-to)/0.2));$(id).style.opacity=k;return k;};
const pop=(id,from,t,dy=40)=>{const k=ease((t-from)/0.35);const e=$(id);e.style.opacity=k;e.style.transform='translateY('+(1-k)*dy+'px)';return k;};
${script}</script></body></html>`;

const race = JSON.parse(readFileSync(new URL('./salise-veri.json', import.meta.url), 'utf8')).sort((a, b) => a.gapMs - b.gapMs)[0];
const GOLD = Number(race.gold); const SILVER = GOLD + race.gapMs / 1000;
if (race.distance !== 50 || race.gapMs !== 60) throw new Error('Beklenen yarış değişti, metinleri yeniden kontrol et.');
const tr = (n) => n.toFixed(2).replace('.', ',');

const screen = (n) => `data:image/png;base64,${readFileSync(resolve('tanitim-videolari', 'kaynak', 'grup', `${n}.png`)).toString('base64')}`;
// [saniye, gönderen, mesaj]; 0 olanlar kapak karesinde hazır durur.
const CHAT = [
  [0, 'Çanta annesi', 'Herkese iyi geceler 🌙'], [0, 'Yedek bone velisi', 'Ders kaçta?'], [0, 'Tribün babası', 'Yukarıda yazıyor 👆'], [0, 'Çanta annesi', 'Yukarısı neresi?'], [0, 'Yedek bone velisi', 'Ders kaçta?'],
  [0.8, 'Tribün babası', 'Aidattan ne kaldı?'], [1.6, 'Çanta annesi', 'Bizimki hangi kulvarda?'], [2.2, 'Kronometreli veli', '2 ayran, biri tuzsuz olsun'], [2.9, 'Kronometreli veli', 'Pardon, yanlış grup 🙈'],
  [3.4, 'Tribün babası', '👍'], [3.6, 'Çanta annesi', '👍'], [3.8, 'Yedek bone velisi', '👍'], [4.1, 'Çanta annesi', 'Hocam uyudunuz mu?'], [4.8, 'Yedek bone velisi', 'Hocam çevrimiçisiniz 👀'],
];
// [soru, ekran, uygulamadaki yer, gösterilen yükseklik]; görsel genişliği 846 piksel.
const ANSWERS = [
  ['Ders kaçta?', 'ders', 'Panelim', 626], ['Aidattan ne kaldı?', 'aidat', 'Sporcularım', 535],
  ['Hangi kulvarda?', 'kulvar', 'Yarış programı', 602], ['Gelişimi nasıl?', 'beceri', 'Beceri karnesi', 806],
];

const MORNING = [
  [0, 'Panik veli', 'Ben hiç uyumadım'], [0, 'Erkenci veli', 'Günaydın, biz yoldayız 🚗'], [0, 'Uykulu veli', 'Yarış bugün müydü?'], [0, 'Panik veli', 'Hangi havuz??'], [0, 'Sakin veli', 'Yukarıda yazıyor 👆'],
  [1, 'Panik veli', 'Bone kimde?'], [1.9, 'Yedekçi veli', 'Bende 4 tane var'], [2.7, 'Panik veli', 'Gözlük kimde?'], [3.4, 'Yedekçi veli', '6 tane de o var'],
  [4.3, 'Navigasyoncu veli', 'Geldik, havuz kapalı 🤔'], [5.3, 'Sakin veli', 'Orası geçen yılki havuz'], [6.3, 'Navigasyoncu veli', 'Biz yanlış şehirdeyiz 😶'],
  [7.4, 'Erkenci veli', '👍'], [8, 'Uykulu veli', 'Yarış bugün müydü?'],
];

const REELS = {
  sabah: {
    seconds: 16.875, bars: 9, seed: 512, transpose: 4, energies: [2, 2, 2, 3, 3, 1, 3, 2, 2],
    html: () => page('#6b4df0', '#fff', `
.box{position:absolute;left:84px;width:846px;top:704px;height:786px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
.m{flex:none;align-self:flex-start;max-width:820px;background:#fff;color:#160c3d;border-radius:34px;padding:16px 34px 20px;margin-top:18px;transform-origin:left bottom}
.m:nth-child(even){align-self:flex-end;background:#160c3d;color:#fff;transform-origin:right bottom}
.m small{display:block;font-size:31px;opacity:.78}.m b{font-size:56px;font-weight:600;line-height:1.15}
#badge{position:absolute;left:560px;top:400px;width:370px;height:126px;border-radius:63px;background:#160c3d;display:grid;place-items:center;font-size:84px;font-weight:500}
.full{position:absolute;inset:0;opacity:0}
.card{position:absolute;left:84px;width:846px;top:680px;border-radius:30px;overflow:hidden;background:#fff;padding:34px;border:10px solid #160c3d}
.card div{height:590px;overflow:hidden}.card img{display:block;width:100%}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<h1 class="abs" style="left:84px;top:280px;font-size:78px;white-space:nowrap">Yarış sabahı veli grubu</h1>
<div class="abs mono" id="clock" style="left:78px;top:386px;font-size:148px;font-weight:500;line-height:1">05.12</div>
<div id="badge"><span><span id="n" class="mono">12</span> <small style="font-size:38px">mesaj</small></span></div>
<div class="abs" style="left:84px;top:566px;background:#ffd84d;color:#160c3d;border-radius:20px;padding:8px 30px 14px;font-size:60px;font-weight:600">Sen hangisisin?</div>
<div class="box">${MORNING.map(([, who, text], i) => `<div class="m" id="m${i}"><small>${who}</small><b>${text}</b></div>`).join('')}</div>
<div class="full" id="turn" style="background:#160c3d"><h1 class="abs" style="left:84px;width:846px;top:540px;font-size:124px">Oysa hepsi <span style="color:#ffd84d">tek ekranda</span> yazıyordu.</h1></div>
<div class="full" id="app" style="background:#ffd84d;color:#160c3d"><div class="brand">${logoSvg(50)}Kulvar360</div>
  <h1 class="abs" style="left:84px;width:860px;top:290px;font-size:104px">Nerede? Kaçta?<br>Hangi kulvar?</h1>
  <p class="abs" style="left:84px;top:560px;font-size:46px">Uygulamada: Yarış programı</p>
  <div class="card" id="card"><div><img src="${screen('kulvar')}"></div></div>
  <p class="abs" style="left:84px;top:1404px;font-size:30px">Örnek veriler</p></div>
<div class="full" id="end" style="background:#160c3d"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="abs" style="left:84px;width:846px;top:330px">
  <h1 style="font-size:128px">Yanlış şehre gidecek veli kim?</h1>
  <div id="e2" style="display:inline-block;background:#ffd84d;color:#160c3d;border-radius:30px;padding:30px 44px 40px;margin-top:64px"><h1 style="font-size:100px">Bunu ona<br>gönder 😄</h1></div>
  <p id="e3" style="font-size:44px;line-height:1.35;color:#cfc6f5;margin-top:64px">Kulübün için 2 hafta ücretsiz deneme:<br>bize DENEME yaz</p></div></div>`, `
const M=${JSON.stringify(MORNING.map((c) => c[0]))},TURN=9.375,APP=10.9,END=13.125;
window.render=(t)=>{
  M.forEach((at,i)=>{const e=$('m'+i);const on=at===0||t>=at;e.style.display=on?'block':'none';const k=at===0?1:ease((t-at)/0.22);e.style.transform='scale('+(0.8+0.2*k)+')';e.style.opacity=k;});
  const k=clamp((t-0.6)/7.8);$('n').textContent=Math.round(12+174*k*k);const m=Math.round(312+156*k);$('clock').textContent=String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0');
  $('turn').style.opacity=t>=TURN?1:0;$('app').style.opacity=t>=APP?1:0;$('card').style.transform='translateY('+(1-ease((t-APP)/0.35))*180+'px)';
  $('end').style.opacity=t>=END?1:0;pop('e2',END+0.7,t);pop('e3',END+1.5,t);
};`),
  },

  grup: {
    seconds: 22.5, bars: 12, seed: 88, transpose: 2, energies: [2, 2, 3, 1, 3, 3, 3, 3, 3, 3, 2, 2],
    html: () => page('#ff6a45', '#1d1030', `
.box{position:absolute;left:84px;width:846px;top:560px;height:920px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
.m{flex:none;align-self:flex-start;max-width:800px;background:#fff;border-radius:34px;padding:18px 34px 22px;margin-top:20px;transform-origin:left bottom}
.m:nth-child(even){align-self:flex-end;background:#1d1030;color:#fff;transform-origin:right bottom}
.m small{display:block;font-size:30px;opacity:.72}.m b{font-size:56px;font-weight:600;line-height:1.15}
#badge{position:absolute;left:570px;top:400px;width:360px;height:130px;border-radius:65px;background:#1d1030;color:#fff;font-size:88px;font-weight:500;display:grid;place-items:center;padding:0 30px}
.full{position:absolute;inset:0;opacity:0}
.q{position:absolute;left:84px;width:846px;top:260px}
.card{position:absolute;left:84px;width:846px;top:540px;border-radius:30px;overflow:hidden;background:#fff;padding:34px}
.card div{overflow:hidden}.card img{display:block;width:100%}
.where{position:absolute;left:84px;top:430px;font-size:46px;color:#13505f}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;width:846px;top:230px"><h1 style="font-size:94px">Yüzme kulübü grubu</h1><div class="mono" style="font-size:150px;font-weight:500;line-height:1;margin-top:44px">23.58</div></div>
<div id="badge"><span><span id="n" class="mono">38</span> <small style="font-size:38px">mesaj</small></span></div>
<div class="box">${CHAT.map(([, who, text], i) => `<div class="m" id="m${i}"><small>${who}</small><b>${text}</b></div>`).join('')}</div>
<div class="full" id="turn" style="background:#1d1030;color:#fff"><div class="abs" style="left:84px;width:846px;top:520px"><h1 style="font-size:124px">Ya herkes cevabı <span style="color:#5fdcec">kendi ekranında</span> görseydi?</h1></div></div>
${ANSWERS.map(([q, img, where, h], i) => `<div class="full" id="a${i}" style="background:#8fe3ee"><div class="brand">${logoSvg(50)}Kulvar360</div>
  <h1 class="q" style="font-size:100px;white-space:nowrap">${q}</h1><div class="where">Uygulamada: ${where}</div>
  <div class="card" id="c${i}"><div style="height:${h}px"><img src="${screen(img)}"></div></div>
  <p class="abs" style="left:84px;top:1494px;font-size:28px;color:#13505f">Örnek veriler</p></div>`).join('')}
<div class="full" id="end" style="background:#1d1030;color:#fff"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="abs" style="left:84px;width:846px;top:330px">
  <h1 style="font-size:136px">Hoca artık uyuyabilir. 😴</h1>
  <div id="e2" style="margin-top:80px"><p style="font-size:62px;font-weight:600;line-height:1.25;color:#5fdcec">Kulübünde 2 hafta<br>ücretsiz dene</p><p style="font-size:46px;color:#cfc6de;margin-top:18px">@kulvar.360</p></div>
  <h1 id="e3" style="font-size:84px;margin-top:90px;color:#ff8a6b">Bunu kulüp grubuna gönder</h1></div></div>`, `
const M=${JSON.stringify(CHAT.map((c) => c[0]))};const A0=7.5,AD=2.8125,N=${ANSWERS.length};
window.render=(t)=>{
  M.forEach((at,i)=>{const e=$('m'+i);const on=at===0||t>=at;e.style.display=on?'block':'none';const k=at===0?1:ease((t-at)/0.22);e.style.transform='scale('+(0.8+0.2*k)+')';e.style.opacity=k;});
  $('n').textContent=Math.round(38+209*Math.pow(clamp((t-0.4)/4.9),2));
  show('turn',5.625,null,t,0.12);
  for(let i=0;i<N;i++){const at=A0+i*AD;$('a'+i).style.opacity=t>=at?1:0;const k=ease((t-at)/0.35);$('c'+i).style.transform='translateY('+(1-k)*160+'px)';}
  show('end',A0+N*AD,null,t,0.12);pop('e2',A0+N*AD+0.8,t);pop('e3',A0+N*AD+1.6,t);
};`),
  },

  'kim-kazandi': {
    seconds: 16.875, bars: 9, seed: 61, transpose: -1, energies: [2, 3, 1, 1, 2, 3, 3, 3, 2],
    html: () => {
      const START = 0.5; const METERS = 8; const speed = 50 / GOLD; const finish = START + METERS / speed;
      const slow = { from: 8.2, to: 11.8 };
      return page('#07131a', '#f2f7fa', `
.pool{position:absolute;left:84px;right:150px;top:560px;height:880px;border-radius:18px;overflow:hidden;background:#0b5f78;background-image:linear-gradient(rgba(255,255,255,.07) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.07) 2px,transparent 2px);background-size:54px 54px}
.wall{position:absolute;left:0;right:0;top:0;height:54px;background:repeating-linear-gradient(90deg,#f0bf4c 0 40px,#14212a 40px 80px)}
.rope{position:absolute;top:54px;bottom:0;left:50%;width:14px;margin-left:-7px;background:repeating-linear-gradient(180deg,#e9eef3 0 28px,#c8323c 28px 56px,#e9eef3 56px 84px,#1f5fae 84px 112px)}
.sw{position:absolute;width:150px;height:150px;margin:0 0 0 -75px;border-radius:50%;border:10px solid #fff;display:grid;place-items:center;font-size:76px;font-weight:600;color:#07131a}
.trail{position:absolute;width:80px;margin-left:-40px;height:220px;border-radius:40px;background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,0))}
.ask{position:absolute;left:0;right:0;top:54px;bottom:0;background:rgba(7,19,26,.82);display:grid;place-items:center;text-align:center;opacity:0}
.gap{position:absolute;left:0;right:0;border-top:5px dashed #fff;opacity:0}
.note{position:absolute;left:84px;top:1452px;font-size:26px;color:#b9c9d3}
#end{position:absolute;inset:0;background:#07131a;opacity:0}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;right:150px;top:250px"><h1 id="t1" style="font-size:112px">Kim kazandı?<br><span style="color:#5fdcec">A mı, B mi?</span></h1>
  <h1 id="t2" style="font-size:112px;position:absolute;left:0;top:0;opacity:0">Şimdi<br><span style="color:#f0bf4c">ağır çekim</span></h1></div>
<div class="pool"><div class="wall"></div><div class="rope"></div>
  <div class="trail" id="ta" style="left:25%"></div><div class="trail" id="tb" style="left:75%"></div>
  <div class="sw" id="a" style="left:25%;background:#5fdcec">A</div><div class="sw" id="b" style="left:75%;background:#f0bf4c">B</div>
  <div class="gap" id="g"></div>
  <div class="ask" id="ask"><div><h1 style="font-size:96px">Cevabını seç</h1><div class="mono" id="cd" style="font-size:260px;font-weight:500;color:#f0bf4c;line-height:1.1">3</div></div></div></div>
<p class="note">Bitiş, ortalama hızla canlandırmadır</p>
<div id="end"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="abs" style="left:84px;right:120px;top:270px">
  <h1 style="font-size:150px"><span style="color:#f0bf4c">B</span> kazandı</h1>
  <div class="mono" style="font-size:250px;font-weight:500;line-height:1.1;color:#f0bf4c;margin:30px 0 0 -10px">0,06</div>
  <p style="font-size:60px;font-weight:600">saniye farkla</p>
  <p class="mono" style="font-size:62px;margin-top:50px;color:#b9c9d3">${tr(GOLD)} / ${tr(SILVER)}</p>
  <p style="font-size:42px;line-height:1.35;color:#b9c9d3;margin-top:16px">Gerçek fark: 50 m ${race.stroke}, 11-12 Yaş Türkiye Finali. Yaklaşık 10 cm.</p>
  <h1 style="font-size:76px;margin-top:70px">İlk seferde bildin mi?</h1>
  <p style="font-size:30px;color:#86a0ae;margin-top:36px">Kaynak: TYF canlı sonuçlar. A ve B temsilîdir.</p></div></div>`, `
const START=${START},FIN=${finish},SPEED=${speed},M=${METERS},GAP=${race.gapMs / 1000},S0=${slow.from},S1=${slow.to},WALL=54,HH=880;
const put=(id,tid,y)=>{$(id).style.top=y+'px';$(tid).style.top=(y+75)+'px';};
window.render=(t)=>{
  const slowOn=t>=S0-0.15;
  $('t1').style.opacity=slowOn?0:1;$('t2').style.opacity=slowOn?1:0;
  if(!slowOn){const px=(HH-WALL-150)/M;const left=(d)=>Math.max(0,M-Math.max(0,t-START-d)*SPEED);
    put('b','tb',WALL+left(0)*px);put('a','ta',WALL+left(GAP)*px);$('g').style.opacity=0;}
  else{const k=clamp((t-S0)/(S1-S0));const px=1500;const own=(1-k)*0.42;const other=own+GAP*SPEED;
    put('b','tb',WALL+own*px);put('a','ta',WALL+Math.min(other,0.5)*px);
    $('g').style.top=(WALL+Math.min(other,0.5)*px)+'px';$('g').style.opacity=ease((t-S1)/0.2);}
  const ask=t>FIN+0.35&&t<S0-0.1;$('ask').style.opacity=ask?1:0;$('cd').textContent=Math.max(1,3-Math.floor((t-FIN-0.35)/0.85));
  const e=show('end',12.4,null,t,0.2);
};`);
    },
  },

  'son-set': {
    seconds: 15, bars: 8, seed: 12, transpose: 3, energies: [1, 2, 2, 3, 2, 3, 3, 2],
    html: () => page('#dfe9ee', '#10222c', `
.board{position:absolute;left:60px;right:130px;top:500px;height:960px;background:#fff;border:20px solid #8fa3ae;border-radius:24px;box-shadow:0 30px 60px rgba(16,34,44,.2);padding:54px 50px}
.l{position:absolute;left:50px;right:30px;font-size:84px;font-weight:600;letter-spacing:-.02em;opacity:0;white-space:nowrap}
.x{position:relative;display:inline-block}.x i{position:absolute;left:-6px;right:-6px;top:52%;height:12px;border-radius:6px;background:#d3313b;transform-origin:left;transform:scaleX(0)}
.red{color:#d3313b}.blue{color:#12608a}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;right:150px;top:240px"><h1 style="font-size:104px">Antrenör<br><span class="red">“son set”</span> deyince</h1></div>
<div class="board">
  <div class="l blue" id="l1" style="top:56px"><span class="x">4<i id="x1"></i></span><span id="n1" class="red" style="opacity:0"> 8</span> × 50 <span class="x">rahat<i id="x2"></i></span></div>
  <div class="l red" id="l2" style="top:170px;left:360px">hızlı!</div>
  <div class="l blue" id="l3" style="top:312px">+ 200 m açılma</div>
  <div class="l blue" id="l4" style="top:442px">+ 4 × 25 “keyfine”</div>
  <div class="l" id="l5" style="top:582px;font-size:92px">Gerçekten son.</div>
  <div class="l red" id="l6" style="top:722px;font-size:92px">+ 1 × 100 😇</div></div>
<div class="abs" id="cta" style="left:0;right:0;bottom:0;height:1440px;background:#10222c;color:#fff;opacity:0;padding:130px 150px 0 84px"><h1 style="font-size:124px">Bunu yapan<br>antrenöre<br><span style="color:#f0bf4c">gönder</span></h1><p style="font-size:52px;line-height:1.3;color:#b9c9d3;margin-top:50px">Seninkinin en meşhur<br>“son” seti neydi?</p></div>`, `
const strike=(id,from,t)=>{$(id).style.transform='scaleX('+ease((t-from)/0.3)+')';};
window.render=(t)=>{
  pop('l1',0.5,t);strike('x2',2.2,t);pop('l2',2.6,t);strike('x1',4.1,t);show('n1',4.4,null,t);$('n1').style.display=t<4.4?'none':'inline';
  pop('l3',5.6,t);pop('l4',7.2,t);pop('l5',8.9,t);pop('l6',10.5,t);
  const k=ease((t-12.1)/0.45);$('cta').style.opacity=k;$('cta').style.transform='translateY('+(1-k)*300+'px)';
};`),
  },

  'yaris-velisi': {
    seconds: 15, bars: 8, seed: 44, transpose: 0, energies: [2, 1, 1, 2, 3, 3, 2, 2],
    html: () => page('#f6c344', '#1c1606', `
.clock{font-size:290px;font-weight:500;line-height:1}
.step{position:absolute;left:84px;right:150px;top:900px;opacity:0}
.step b{display:block;font-size:104px;font-weight:600;letter-spacing:-.03em;line-height:1.05}
.step span{display:block;font-size:56px;line-height:1.25;margin-top:22px}
.bar{position:absolute;left:84px;right:150px;top:780px;height:56px;border-radius:28px;background:rgba(28,22,6,.16);overflow:hidden}
.bar i{display:block;height:100%;width:0;background:#1c1606;border-radius:28px}
#flash{position:absolute;inset:0;background:#0b5f78;color:#fff;opacity:0}
#end{position:absolute;inset:0;background:#1c1606;color:#fff;opacity:0}`, `
<div class="brand">${logoSvg(50)}Kulvar360</div>
<div class="abs" style="left:84px;right:150px;top:240px"><h1 style="font-size:104px">Yarış günü<br>yüzme velisi</h1></div>
<div class="abs mono clock" id="c" style="left:74px;top:470px">05.30</div>
<div class="bar"><i id="b"></i></div>
<div class="step" id="s1"><b>Uyandık.</b><span>Çocuk hazır, ben değilim.</span></div>
<div class="step" id="s2"><b>Havuzdayız.</b><span>Çanta, bone, yedek bone,<br>yedek bonenin yedeği.</span></div>
<div class="step" id="s3"><b>Bekliyoruz…</b><span>Şu an kaçıncı seri?<br>Bizim seri kaçtı?</span></div>
<div class="step" id="s4"><b>Hâlâ bekliyoruz.</b><span>Tribün 34 derece.</span></div>
<div id="flash"><div class="abs" style="left:84px;right:150px;top:420px"><h1 style="font-size:130px">BİZİM SERİ!</h1><div class="mono" id="r" style="font-size:330px;font-weight:500;line-height:1.1;margin:40px 0 0 -14px">0</div><p style="font-size:72px;font-weight:600">saniye</p></div></div>
<div id="end"><div class="brand">${logoSvg(50)}Kulvar360</div><div class="abs" style="left:84px;right:140px;top:300px">
  <h1 style="font-size:118px">Yarış bitti.</h1><p style="font-size:60px;line-height:1.3;color:#f6c344;margin-top:26px">Ben hâlâ kamerayı açıyordum.</p>
  <div id="e2" style="margin-top:110px;border-top:3px solid rgba(255,255,255,.25);padding-top:50px"><h1 style="font-size:92px">5 saat bekledik.<br>34 saniye izledik.</h1><h1 style="font-size:92px;color:#f6c344;margin-top:34px">Yine gideriz.</h1></div>
  <p id="e3" style="font-size:48px;line-height:1.3;color:#d9d2bd;margin-top:60px">Tribündeki arkadaşına gönder.</p></div></div>`, `
const K=[[0,330],[1.7,330],[2.1,420],[3.6,420],[7.9,720]];
window.render=(t)=>{
  let m=K[0][1];for(let i=1;i<K.length;i++){if(t>=K[i-1][0])m=K[i-1][1]+(K[i][1]-K[i-1][1])*clamp((t-K[i-1][0])/(K[i][0]-K[i-1][0]));}
  m=Math.floor(m);$('c').textContent=String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0');
  $('b').style.width=clamp((m-330)/(720-330))*100+'%';
  [['s1',0.1,1.7],['s2',2.0,3.6],['s3',3.9,5.8],['s4',6.1,8.1]].forEach(([id,a,b])=>show(id,a,b,t));
  const f=t>=8.2&&t<10.3;$('flash').style.opacity=f?1:0;$('r').textContent=Math.min(34,Math.floor(clamp((t-8.5)/1.5)*34));
  show('end',10.3,null,t,0.12);pop('e2',11.6,t);pop('e3',12.8,t);
};`),
  },
};

const [name, ...times] = process.argv.slice(2);
const reel = REELS[name];
if (!reel) throw new Error(`Ad seç: ${Object.keys(REELS).join(', ')}`);
const FILE = resolve(OUT, `camia-${name}.mp4`);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tab = await browser.newPage({ viewport: { width: W, height: H } });
tab.on('pageerror', (e) => { throw e; });
await tab.setContent(reel.html());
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
