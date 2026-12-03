// "Yüzme ucuz spor" diyen arkadaş: 30 saniyelik dikey, tamamen çizim animasyon Reels.
// Karakterler, bekleme alanı, ürünler ve telefon ekranı SVG ile çizilir; fotoğraf veya gerçek kişi yoktur.
// Fiyatlar bir yüzme mağazasının 3 Aralık 2026 etiket fiyatlarıdır. Market fiyatları MARKET içine girilince telefonda görünür.
// Kullanım: node scripts/tanitim/mayo-reels.mjs [saniye...]   (saniye verilirse yalnız o karelerin görüntüsünü çıkarır)
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const FILE = resolve(OUT, 'alt-tarafi-bir-mayo.mp4');
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 30;

// [kod, ad, mağaza fiyatı kuruş, giriş, çıkış]
const ITEMS = [
  ['bone', 'Arena HD Cap Animalier bone', 149990, 5, 7],
  ['jammer', 'Arena Sun Swim antrenman mayosu', 399990, 7, 9],
  ['canta', 'Arena All Set Backpack 45L', 799990, 9, 11],
  ['gozluk', 'Arena Cobra Edge Swipe Mirror', 849990, 11, 13],
  ['yaris', 'Arena Powerskin Primo LE yarış mayosu', 3298990, 13, 16],
];
// Kulvar360 Market fiyatları (kuruş). Ürünler Market'e eklenince doldur; boşken telefonda "Uygulamada" yazar.
const MARKET = { bone: null, jammer: null, canta: null, gozluk: null, yaris: null };
const BIG_TOTAL = 14.6;
const DINGS = [5.25, 7.25, 9.25, 11.25];
// Seslendirme: scripts/tanitim/mayo-ses.py üretir. [dosya, konuşan, başlangıç sn, hız çarpanı, altyazı]
// Sessizlik kırpılır; ağız hareketi sesin kare başına yüksekliğinden çıkar. Yankı yalnız sestir, ağız oynamaz.
const VOICE_DIR = resolve('tanitim-videolari', 'kaynak', 'mayo-ses');
const VOICES = [
  ['arkadas-1', 'friend', 0.3, 1.15, 'Yüzme ne ya? Alt tarafı bir mayo, bir bone, bir gözlük.'],
  ['arkadas-2', 'friend', 3.95, 1, 'Ucuz spor!'],
  ['yanki', null, 14.9, 1, '“Alt tarafı…”'],
  ['veli-1', 'parent', 16.55, 1, 'Evet… Bir mayo.'],
  ['diger', 'other', 19.3, 1, 'Sen bir de Kulvar360’ın marketine bak.'],
  ['veli-2', 'parent', 22.05, 1, 'Göstersene.'],
].map(([file, who, start, tempo, sub]) => {
  const wav = resolve(VOICE_DIR, `${file}.hazir.wav`);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', resolve(VOICE_DIR, `${file}.mp3`), '-af',
    `silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=${tempo}`, '-ar', '44100', '-ac', '1', wav]);
  const pcm = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '44100', '-']);
  const per = 44100 / FPS; const env = [];
  for (let i = 0; i * per * 2 < pcm.length; i += 1) {
    let s = 0; let n = 0;
    for (let j = Math.floor(i * per); j < Math.min((i + 1) * per, pcm.length / 2); j += 1) { const v = pcm.readInt16LE(j * 2) / 32768; s += v * v; n += 1; }
    env.push(Math.sqrt(s / Math.max(1, n)));
  }
  const peak = [...env].sort((a, b) => a - b)[Math.floor(env.length * 0.8)] || 1;
  return { file, who, start, wav, sub, env: env.map((v) => +Math.min(1, v / peak).toFixed(3)), end: start + env.length / FPS };
});
const SUBS = VOICES.map((v) => [v.start - 0.05, v.end + 0.25, v.sub, v.who ? '' : 'echo']);
const TOP = [[4.25, 5.1, 'Yüzücü velisi bunu duyunca…']];
const PHONE_AT = 23; const END_AT = 27;

const C = { bg: '#07131a', card: '#f6f3ea', ink: '#14202a', text: '#f2f7fa', text2: '#b9c9d3', accentText: '#5fdcec', red: '#d8323f', gold: '#f0bf4c', line: '#1b2a33' };
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const tl = (k) => `${Math.floor(k / 100).toLocaleString('tr-TR')},${String(k % 100).padStart(2, '0')}`;

// ---- Ürün çizimleri (viewBox 0 0 400 300) ----
const L = C.line;
const PRODUCT = {
  bone: `<path d="M70 210 Q70 70 200 66 Q330 70 330 210 Z" fill="#e9d6a8" stroke="${L}" stroke-width="6"/>
    ${[[130, 120], [200, 100], [262, 128], [160, 170], [236, 176], [292, 182], [110, 180], [200, 145]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="12" fill="#3a2a1c" transform="rotate(${(x * 7) % 60 - 30} ${x} ${y})"/><circle cx="${x + 2}" cy="${y}" r="6" fill="#b88a4a"/>`).join('')}
    <path d="M70 210 H330" stroke="${L}" stroke-width="6"/>`,
  jammer: `<path d="M110 60 H290 L300 250 H215 L200 140 L185 250 H100 Z" fill="#16181c" stroke="${L}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M110 60 H290 V84 H110 Z" fill="#f2f2f2" stroke="${L}" stroke-width="6"/>
    <path d="M120 120 L170 230 M150 100 L190 180 M250 110 L280 230 M230 150 L262 240" stroke="#e9e9e9" stroke-width="12" stroke-linecap="round"/>`,
  canta: `<rect x="110" y="40" width="180" height="230" rx="40" fill="#1d5fae" stroke="${L}" stroke-width="6"/>
    <rect x="140" y="150" width="120" height="90" rx="18" fill="#174d8e" stroke="${L}" stroke-width="5"/>
    <path d="M160 40 Q200 0 240 40" fill="none" stroke="${L}" stroke-width="8"/><path d="M150 100 H250" stroke="#f0bf4c" stroke-width="8" stroke-linecap="round"/>`,
  gozluk: `<defs><linearGradient id="mir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7bf0ff"/><stop offset=".5" stop-color="#4a6cf0"/><stop offset="1" stop-color="#c04ae0"/></linearGradient></defs>
    <path d="M40 150 Q20 110 70 150 M360 150 Q380 110 330 150" fill="none" stroke="${L}" stroke-width="10"/>
    <rect x="70" y="105" width="115" height="90" rx="40" fill="url(#mir)" stroke="${L}" stroke-width="7"/><rect x="215" y="105" width="115" height="90" rx="40" fill="url(#mir)" stroke="${L}" stroke-width="7"/>
    <path d="M185 145 Q200 132 215 145" fill="none" stroke="${L}" stroke-width="7"/><path d="M92 125 L120 118 M237 125 L265 118" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`,
  yaris: `<path d="M110 50 H290 L305 260 H215 L200 140 L185 260 H95 Z" fill="#14244a" stroke="${L}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M110 50 H290 V74 H110 Z" fill="#0d1a36" stroke="${L}" stroke-width="6"/>
    <path d="M130 90 Q150 170 125 250 M270 90 Q250 170 275 250" fill="none" stroke="#3c5aa6" stroke-width="6"/>
    <path d="M140 100 L160 160" stroke="#9fb4ff" stroke-width="10" stroke-linecap="round" opacity=".6"/>`,
};
const productSvg = (code, w, h) => `<svg viewBox="0 0 400 300" width="${w}" height="${h}">${PRODUCT[code]}</svg>`;

// ---- Karakter (oturan, önden). Yerel koordinat: (0,0) oturak hizası. ----
function person(id, x, { skin, hair, hairPath, shirt, pants, shoe, prop = '', lean = 0 }) {
  return `<g id="${id}" transform="translate(${x} 1300)">
  <g id="${id}-body">
    <rect x="-66" y="0" width="56" height="190" rx="22" fill="${pants}" stroke="${L}" stroke-width="5"/>
    <rect x="10" y="0" width="56" height="190" rx="22" fill="${pants}" stroke="${L}" stroke-width="5"/>
    <ellipse cx="-40" cy="196" rx="44" ry="20" fill="${shoe}" stroke="${L}" stroke-width="5"/><ellipse cx="40" cy="196" rx="44" ry="20" fill="${shoe}" stroke="${L}" stroke-width="5"/>
    <rect x="-90" y="-250" width="180" height="270" rx="60" fill="${shirt}" stroke="${L}" stroke-width="5" transform="rotate(${lean} 0 0)"/>
    <g id="${id}-armL"><rect x="-112" y="-230" width="44" height="200" rx="22" fill="${shirt}" stroke="${L}" stroke-width="5"/><circle cx="-90" cy="-26" r="24" fill="${skin}" stroke="${L}" stroke-width="5"/></g>
    <g id="${id}-armR"><rect x="68" y="-230" width="44" height="200" rx="22" fill="${shirt}" stroke="${L}" stroke-width="5"/><circle cx="90" cy="-26" r="24" fill="${skin}" stroke="${L}" stroke-width="5"/></g>
    ${prop}
  </g>
  <g id="${id}-head">
    <rect x="-22" y="-290" width="44" height="50" fill="${skin}" stroke="${L}" stroke-width="5"/>
    <circle cx="-80" cy="-350" r="18" fill="${skin}" stroke="${L}" stroke-width="5"/><circle cx="80" cy="-350" r="18" fill="${skin}" stroke="${L}" stroke-width="5"/>
    <circle cx="0" cy="-355" r="84" fill="${skin}" stroke="${L}" stroke-width="5"/>
    <path d="${hairPath}" fill="${hair}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
    ${[-30, 30].map((ex, i) => `<g><ellipse cx="${ex}" cy="-360" rx="15" ry="18" fill="#fff" stroke="${L}" stroke-width="4"/>
      <circle class="pupil" cx="${ex}" cy="-358" r="8" fill="${L}"/>
      <rect class="lid" x="${ex - 18}" y="-380" width="36" height="0" fill="${skin}"/>
      <rect class="brow b${i}" x="${ex - 18}" y="-394" width="36" height="8" rx="4" fill="${hair}"/></g>`).join('')}
    <circle cx="-50" cy="-325" r="12" fill="#f08a8a" opacity=".35"/><circle cx="50" cy="-325" r="12" fill="#f08a8a" opacity=".35"/>
    <path class="mouth" d="" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -315)"/>
  </g></g>`;
}

const bag = `<g id="bag"><rect x="-120" y="-120" width="240" height="140" rx="30" fill="#27a6b8" stroke="${L}" stroke-width="5"/>
  <path d="M-70 -120 Q0 -190 70 -120" fill="none" stroke="${L}" stroke-width="8"/><rect x="-80" y="-80" width="160" height="16" rx="8" fill="#f0bf4c"/></g>`;
const phoneProp = `<g id="phone"><rect x="40" y="-120" width="70" height="120" rx="12" fill="#14202a" stroke="${L}" stroke-width="5"/><rect x="48" y="-110" width="54" height="96" rx="6" fill="#5fdcec"/></g>`;

const scene = `<svg id="world" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><pattern id="tile" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#d8eef1"/><path d="M60 0 V60 H0" fill="none" stroke="#bcdfe4" stroke-width="3"/></pattern>
<pattern id="floor" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#9fb8bf"/><path d="M90 0 V90 H0" fill="none" stroke="#8aa5ad" stroke-width="3"/></pattern></defs>
<g id="cam">
  <rect x="-600" y="-400" width="2280" height="1900" fill="url(#tile)"/>
  <rect x="-600" y="1480" width="2280" height="1200" fill="url(#floor)"/>
  <g transform="translate(60 330)"><rect width="960" height="520" rx="20" fill="#0b6f8e" stroke="${L}" stroke-width="8"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="0" y="${70 + i * 95}" width="960" height="10" fill="${i % 2 ? '#e0263a' : '#f2f6f8'}" opacity=".85"/>`).join('')}
    <g id="ripples">${Array.from({ length: 10 }, (_, i) => `<path d="M${(i * 137) % 900} ${40 + (i * 53) % 440} q30 -12 60 0" fill="none" stroke="#9fe3f0" stroke-width="5" stroke-linecap="round" opacity=".6"/>`).join('')}</g>
    <path d="M480 0 V520" stroke="${L}" stroke-width="8"/></g>
  <rect x="380" y="240" width="320" height="64" rx="12" fill="#14202a"/><text x="540" y="283" text-anchor="middle" font-family="PlexMono" font-size="30" fill="#f2f6f8" letter-spacing="3">BEKLEME ALANI</text>
  <rect x="-60" y="1290" width="1200" height="40" rx="10" fill="#c98b4a" stroke="${L}" stroke-width="6"/>
  <rect x="40" y="1330" width="30" height="160" fill="#8a5a2c"/><rect x="1010" y="1330" width="30" height="160" fill="#8a5a2c"/>
  ${person('friend', 220, { skin: '#f1c7a0', hair: '#3a2416', hairPath: 'M-86 -370 Q-80 -460 0 -450 Q90 -455 86 -370 Q60 -420 0 -412 Q-50 -420 -86 -370Z', shirt: '#e0263a', pants: '#2c3e50', shoe: '#f2f2f2', lean: -6 })}
  ${person('parent', 540, { skin: '#e2ad84', hair: '#5a3620', hairPath: 'M-92 -350 Q-100 -460 0 -452 Q100 -460 92 -350 L96 -250 Q80 -300 74 -380 Q0 -420 -74 -380 Q-80 -300 -96 -250Z', shirt: '#2f7d5b', pants: '#3b4a6b', shoe: '#2c2c2c', prop: bag })}
  ${person('other', 880, { skin: '#c98e66', hair: '#1c1c1c', hairPath: 'M-88 -365 Q-70 -455 0 -448 Q75 -455 88 -365 Q50 -400 0 -395 Q-50 -400 -88 -365Z', shirt: '#f0bf4c', pants: '#24303a', shoe: '#5fdcec', prop: phoneProp })}
</g></svg>`;

// Instagram üstte ~220 px, altta 380 px ve sağ kenarda düğme alanı bırakır; yazılar bunlara girmez.
const marketRows = ITEMS.map(([code, name]) => `<div class="mrow"><div class="mimg">${productSvg(code, 150, 112)}</div><div class="mtxt"><b>${name}</b>
  <span>${MARKET[code] ? `<em class="mono">${tl(MARKET[code])} TL</em>` : '<em class="pill">Fiyatı uygulamada</em>'}</span></div></div>`).join('');

const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${C.text};background:${C.bg};-webkit-font-smoothing:antialiased;position:relative}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums}
#world{position:absolute;inset:0}
#think{position:absolute;inset:0;background:radial-gradient(circle at 50% 66%,rgba(7,19,26,0) 22%,rgba(7,19,26,.85) 62%);opacity:0}
.sub{position:absolute;left:84px;right:150px;top:1330px;text-align:center;opacity:0}
.sub span{display:inline;font-size:64px;font-weight:600;line-height:1.3;background:rgba(0,0,0,.74);padding:6px 18px;-webkit-box-decoration-break:clone;box-decoration-break:clone;border-radius:10px}
.sub.echo span{background:none;font-style:italic;color:#d7e6ee;font-size:72px;text-shadow:0 0 30px rgba(95,220,236,.6)}
.top{position:absolute;left:84px;right:150px;top:250px;font-size:62px;font-weight:600;opacity:0;text-shadow:0 4px 20px rgba(0,0,0,.6)}
.card{position:absolute;left:170px;width:680px;top:390px;background:${C.card};color:${C.ink};border-radius:28px;overflow:hidden;opacity:0;box-shadow:0 40px 100px rgba(0,0,0,.5)}
.card .img{height:360px;background:#fff;display:grid;place-items:center}
.card .txt{padding:28px 40px 34px}
.card h2{font-size:38px;font-weight:500;line-height:1.15}
.card .mono{font-size:80px;font-weight:500;letter-spacing:-.04em;margin-top:6px}
#total{position:absolute;left:84px;top:250px;background:${C.red};color:#fff;border-radius:16px;padding:14px 24px;opacity:0;box-shadow:0 12px 30px rgba(0,0,0,.35)}
#total small{display:block;font-size:26px;letter-spacing:.1em;font-weight:600;opacity:.85}
#total .mono{font-size:56px;font-weight:500;letter-spacing:-.03em}
#big{position:absolute;left:0;right:0;top:760px;text-align:center;opacity:0}
#big small{display:block;font-size:44px;letter-spacing:.14em;font-weight:600;color:${C.text2}}
#big .mono{font-size:124px;font-weight:500;letter-spacing:-.05em;color:${C.gold};line-height:1.1}
#phoneShot{position:absolute;inset:0;background:#0e2a35;opacity:0}
.phone{position:absolute;left:150px;top:190px;width:700px;height:1360px;border-radius:80px;background:#0b141a;padding:26px;box-shadow:0 50px 120px rgba(0,0,0,.6)}
.screen{width:100%;height:100%;border-radius:58px;background:#f4f7f8;overflow:hidden;color:${C.ink};position:relative}
.sbar{background:#0f1d29;color:#fff;padding:70px 40px 30px;display:flex;align-items:center;gap:16px;font-size:40px;font-weight:600}
.list{position:absolute;left:0;right:0;top:180px;padding:0 28px}
.mrow{display:flex;gap:22px;align-items:center;background:#fff;border-radius:24px;padding:18px;margin-top:22px;box-shadow:0 4px 14px rgba(0,0,0,.06)}
.mimg{width:150px;height:112px;flex:none;background:#eef3f5;border-radius:16px;display:grid;place-items:center}
.mtxt b{display:block;font-size:30px;font-weight:600;line-height:1.2}
.mtxt span{display:block;margin-top:10px}.mtxt em{font-style:normal}.mtxt .mono{font-size:38px;color:#0a7a8c;font-weight:500}
.pill{display:inline-block;background:#dff6f9;color:#0a7a8c;font-size:26px;font-weight:600;padding:6px 16px;border-radius:30px}
#end{position:absolute;inset:0;background:${C.bg};opacity:0}
#end .in{position:absolute;left:84px;right:150px;top:340px}
.brand{display:flex;align-items:center;gap:18px;font-size:44px;font-weight:600}
#end h1{font-size:110px;font-weight:600;letter-spacing:-.03em;line-height:1.02;margin-top:110px}
#end h1 span{color:${C.accentText}}
#end .tag{margin-top:110px;padding-top:40px;border-top:2px solid rgba(255,255,255,.18);font-size:48px;color:${C.text2}}
#end .tag b{color:${C.text};font-weight:600}
#end .note{margin-top:30px;font-size:28px;color:${C.text2};opacity:.75}
</style><body>
${scene}
<div id="think"></div>
${ITEMS.map(([code, name, k], i) => `<div class="card" id="c${i}"><div class="img">${productSvg(code, 460, 345)}</div><div class="txt"><h2>${name}</h2><div class="mono">${tl(k)} TL</div></div></div>`).join('')}
<div id="total"><small>TOPLAM</small><span class="mono">0,00 TL</span></div>
<div id="big"><small>TOPLAM</small><div class="mono">0,00 TL</div></div>
<div id="phoneShot"><div class="phone"><div class="screen"><div class="sbar">${logoSvg(56)}Market</div><div class="list" id="mlist">${marketRows}</div></div></div></div>
${SUBS.map(([, , s, cls], i) => `<p class="sub ${cls ?? ''}" id="u${i}"><span>${s}</span></p>`).join('')}
${TOP.map(([, , s], i) => `<p class="top" id="t${i}">${s}</p>`).join('')}
<div id="end"><div class="in"><div class="brand">${logoSvg(70)}Kulvar360</div>
  <h1>Yüzme çantanı<br>doldurmadan<br><span>Kulvar360<br>Market’e bak.</span></h1>
  <p class="tag">Detaylar profilde · <b>@kulvar.360</b></p>
  <p class="note">Fiyatlar bir yüzme mağazasının 3 Aralık 2026 etiket fiyatlarıdır.</p></div></div>
<script>
const VOICES=${JSON.stringify(VOICES.map(({ who, start, end, env }) => ({ who, start, end, env })))},ITEMS=${JSON.stringify(ITEMS.map(([, , k, a, b]) => [k, a, b]))},SUBS=${JSON.stringify(SUBS.map(([a, b]) => [a, b]))},TOP=${JSON.stringify(TOP.map(([a, b]) => [a, b]))};
const BIG=${BIG_TOTAL},PHONE_AT=${PHONE_AT},END_AT=${END_AT};
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const io=(x)=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const $=(id)=>document.getElementById(id);const mix=(a,b,k)=>a+(b-a)*k;
const tl=(k)=>Math.floor(k/100).toLocaleString('tr-TR')+','+String(k%100).padStart(2,'0')+' TL';
const win=(t,a,b,f=.2)=>clamp((t-a)/f)*(1-clamp((t-b+f)/f));
// Kamera durakları: [saniye, merkez x, merkez y, ölçek]; ardışık duraklar arasında yumuşak geçiş.
const CAM=[[0,540,1180,1.3],[3.95,540,1180,1.32],[4.25,540,945,2.3],[5,540,819,2.3],[16,540,830,2.5],[16.2,380,1000,1.55],[19,380,1000,1.6],[19.2,710,1020,1.5],[23,740,1020,1.6]];
function cam(t){let i=0;while(i<CAM.length-1&&CAM[i+1][0]<=t)i++;const a=CAM[i],b=CAM[Math.min(i+1,CAM.length-1)];
  const k=b[0]>a[0]?io((t-a[0])/(b[0]-a[0])):0;const hard=b[0]-a[0]<0.3;const kk=hard?(t>=b[0]?1:0):k;
  // 3.1→3.6 ve 16→16.2 gibi kısa aralıklar hızlı yakınlaşmadır; uzun aralıklar yavaş itiştir.
  return [mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k)];}
const MOUTH={smile:'M-26 0 Q0 24 26 0',forced:'M-24 4 Q0 14 24 4',flat:'M-20 8 L20 8',frown:'M-20 12 Q0 2 20 12',open:'M-18 0 Q0 30 18 0 Q0 6 -18 0Z',mid:'M-14 2 Q0 18 14 2 Q0 4 -14 2Z'};
function face(id,t,{mouth,look=[0,0],lid=0,brows=[0,0],tilt=0,dx=0,dy=0}){
  const v=VOICES.find((x)=>x.who===id&&t>=x.start&&t<x.end);
  const amp=v?(v.env[Math.floor((t-v.start)*${FPS})]||0):0;const talking=!!v;
  const blink=((t*1000+id.length*733)%3700)<120;
  const m=$(id).querySelector('.mouth');let d=MOUTH[mouth];
  if(talking){const f=Math.floor(t*${FPS});d=amp>.6?(f%4<3?MOUTH.open:MOUTH.mid):amp>.25?(f%3?MOUTH.mid:MOUTH.open):amp>.08?MOUTH.mid:MOUTH.flat;}
  m.setAttribute('d',d);m.setAttribute('fill',d.endsWith('Z')?'#7a2630':'none');
  $(id).querySelectorAll('.pupil').forEach((p,i)=>{p.setAttribute('transform','translate('+look[0]+' '+look[1]+')');});
  $(id).querySelectorAll('.lid').forEach((l)=>l.setAttribute('height',blink?40:lid*22));
  $(id).querySelectorAll('.brow').forEach((b,i)=>b.setAttribute('transform','translate(0 '+(-brows[i])+')'+(i===0?' rotate('+(brows[i]>0?-8:0)+' '+b.getAttribute('x')+' -390)':'')));
  const bob=talking?Math.sin(t*14)*3:Math.sin(t*2+id.length)*2;
  $(id+'-head').setAttribute('transform','translate('+dx+' '+(dy+bob)+') rotate('+tilt+' 0 -300)');
}
window.render=(t)=>{
  const [cx,cy,s]=cam(t);$('cam').setAttribute('transform','translate(540 960) scale('+s+') translate('+(-cx)+' '+(-cy)+')');
  $('ripples').setAttribute('transform','translate('+((t*25)%60-30)+' 0)');
  // Arkadaş: kendinden emin, veliye bakar, "Ucuz spor!" diye elini kaldırır; 19 sn sonra telefona uzanır.
  const gest=win(t,3.9,4.9,.25);
  face('friend',t,{mouth:t<16?'smile':'mid',look:t>=19.2?[8,2]:[8,0],brows:[t<5?4:0,t<5?4:0],tilt:t>=21.9?6:-4,dx:t>=21.9?ease((t-21.9)/.6)*30:0});
  $('friend-armR').setAttribute('transform','rotate('+(-gest*120)+' 90 -220)');
  // Veli: zoraki gülümseme, tek kaş, göz kısma, çantayı sıkma, gülümseme kaybolur.
  const pMouth=t<5?'forced':t<9?'forced':t<11?'flat':t<16?'frown':t<19?'flat':'mid';
  const squint=win(t,7.6,8.6,.15)+(t>11&&t<16?.35:0);
  const lookP=t<3.2?[-8,0]:t<16?[0,0]:t<19.2?[-8,0]:[8,1];
  face('parent',t,{mouth:pMouth,look:lookP,lid:Math.min(1,squint),brows:[0,t>=3.6&&t<16?12:0],tilt:t>=21.9?8:0,dx:t>=21.9?ease((t-21.9)/.5)*60:0});
  const grip=win(t,9.6,16,.3);$('bag').setAttribute('transform','translate(0 '+(-grip*18)+') scale('+(1-grip*.06)+' '+(1+grip*.04)+')');
  $('parent-armL').setAttribute('transform','rotate('+(grip*10)+' -90 -220)');$('parent-armR').setAttribute('transform','rotate('+(-grip*10)+' 90 -220)');
  // Diğer veli: telefona bakar, 19 sn'de dönüp telefonu kaldırır.
  const lift=ease((t-19.2)/.5);
  face('other',t,{mouth:'smile',look:t<19.2?[-3,7]:[-9,0],tilt:t<19.2?6:-6});
  $('phone').setAttribute('transform','translate('+(-lift*140)+' '+(-lift*190)+') rotate('+(-lift*12)+' 75 -60)');
  $('other-armR').setAttribute('transform','rotate('+(lift*40)+' 90 -220)');
  // Düşünce bölümü: kenarlar kararır, kartlar akar.
  $('think').style.opacity=win(t,5,16.2,.3)*.9;
  let sum=0;
  ITEMS.forEach(([k,a,b],i)=>{
    const last=i===ITEMS.length-1;const inT=ease((t-a)/(last?.9:.35));
    const out=last?clamp((t-BIG)/.3):ease((t-b+.45)/.3);
    const el=$('c'+i);el.style.opacity=t<a?0:Math.min(inT,1-out);
    el.style.transform=last?'translateY('+(1-inT)*260+'px) scale('+(1.08-.08*inT)+')':'translateX('+((1-inT)*700-out*900)+'px) rotate('+((1-inT)*6)+'deg)';
    if(last?t>=BIG:t>=a+.25)sum+=k;
  });
  $('total').style.opacity=t<5.25?0:1-clamp((t-BIG)/.3);
  $('total').querySelector('.mono').textContent=tl(sum);
  const g=ease((t-BIG)/.5);$('big').style.opacity=g*(1-clamp((t-16)/.3));
  $('big').querySelector('.mono').textContent=tl(sum);$('big').style.transform='scale('+(.6+.4*g)+')';
  // Telefon ekranı: omuz üstünden Market, yavaş kaydırma.
  const ph=ease((t-PHONE_AT)/.4);$('phoneShot').style.opacity=ph*(1-clamp((t-END_AT)/.3));
  document.querySelector('.phone').style.transform='scale('+(1.15-.15*ph)+')';
  $('mlist').style.transform='translateY('+(-clamp((t-PHONE_AT-1)/2.6)*170)+'px)';
  SUBS.forEach(([a,b],i)=>{$('u'+i).style.opacity=win(t,a,b,.12);});
  TOP.forEach(([a,b],i)=>{$('t'+i).style.opacity=win(t,a,b,.2);$('t'+i).style.transform='translateY('+(1-ease((t-a)/.4))*30+'px)';});
  const e=ease((t-END_AT)/.35);$('end').style.opacity=e;document.querySelector('#end .in').style.transform='translateY('+(1-ease((t-END_AT)/.6))*70+'px)';
};
</script></body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);

const stills = process.argv.slice(2).map(Number);
if (stills.length) {
  for (const t of stills) {
    await page.evaluate((x) => window.render(x), t);
    await page.screenshot({ path: resolve(OUT, `mayo-kare-${t}.png`) });
  }
  const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.card,.sub,#end .note')].map((e) => e.getBoundingClientRect().bottom)));
  console.log(low > 1920 - 380 ? `SORUN: alt sınır ${low}` : `Yerleşim temiz (en alt ${Math.round(low)} px)`);
  await browser.close();
  process.exit(0);
}

const silent = `${FILE}.video.mp4`;
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
for (let f = 0; f < FPS * SECONDS; f += 1) {
  await page.evaluate((t) => window.render(t), f / FPS);
  if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end();
await done;
await browser.close();

// Ses: havuz ortamı (gürültüden süzülür, düşünce bölümünde boğuk), 5–13 sn ve 23 sn sonrası müzik,
// her üründe kasa sesi, yarış mayosunda sessizlik ve toplamda güçlü kasa sesi.
const music = `${FILE}.wav`;
compose(music, { bpm: 120, energies: [1, 1, 2, 2, 3, 3, 1, 1, 1, 1, 1, 2, 2, 3, 3], seed: 55, transpose: 0, tail: 1.5 });
const ding = 'aevalsrc=0.55*sin(2*PI*2637*t)*exp(-14*t)+0.45*sin(2*PI*3951*(t-0.07))*exp(-14*(t-0.07))*gte(t\\,0.07):s=44100:d=0.5';
const dings = [...DINGS.map((s) => [s, 1]), [BIG_TOTAL, 1.8]];
const filter = [
  `[1:a]volume='if(between(t,5,13)+gte(t,23),1,0)':eval=frame,afade=t=in:st=23:d=0.6[m]`,
  `anoisesrc=color=brown:amplitude=0.5:d=${SECONDS}:r=44100,lowpass=f=700,highpass=f=80,volume='if(lt(t,5)+between(t,16,23),0.5,if(between(t,5,16),0.18,0.12))':eval=frame[amb]`,
  ...dings.map(([s, v], i) => `${ding},volume=${v},adelay=${Math.round(s * 1000)}:all=1[d${i}]`),
  // Konuşmalar; yankı boğuk ve tekrarlı, düşüncenin içinden gelir.
  ...VOICES.map((v, i) => `[${i + 2}:a]${v.who ? 'volume=1.7' : 'lowpass=f=2500,aecho=0.8:0.7:180|360:0.5|0.3,volume=1.2'},adelay=${Math.round(v.start * 1000)}:all=1[v${i}]`),
  `[m][amb]${dings.map((_, i) => `[d${i}]`).join('')}${VOICES.map((_, i) => `[v${i}]`).join('')}amix=inputs=${dings.length + VOICES.length + 2}:normalize=0,afade=t=out:st=${SECONDS - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.2:LRA=11[a]`,
].join(';');
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, ...VOICES.flatMap((v) => ['-i', v.wav]), '-filter_complex', filter, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', String(SECONDS), '-movflags', '+faststart', FILE]);
rmSync(silent); rmSync(music);
console.log(FILE);
