// "Pekin'den gümüş" Instagram carousel'i: 5 kare, 1080x1350 (4:5). Emre Sakçı, 100 m kurbağalama, 3.12.2026.
// Kaynak (3.12.2026'da kontrol edildi): SwimSwam Day 3 Finals Live Recap (ilk üç, 25,70 ilk 50 m, 2020 Türkiye rekoru 55,74),
// Olympics.com programı (Pekin saati; Türkiye saati = Pekin - 5). Fotoğraf yok; çizim ve yazı.
// Kullanım: node scripts/tanitim/gumus-carousel.mjs  → tanitim-videolari/sosyal-medya/gonderiler/gumus-<n>.jpg
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'gonderiler');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1350;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const C = { navy: '#061a2b', deep: '#03101c', red: '#e30a17', silver: '#dfe6ec', silver2: '#9fb0bd', gold: '#f2c14e', bronze: '#c98a52', water: '#0c4f73' };

// Kulvar ipleri: arka planda eğik, yarı saydam.
const ropes = `<svg class="ropes" viewBox="0 0 1080 1350" preserveAspectRatio="none">${[0, 1, 2, 3, 4, 5, 6].map((i) => {
  const y = 120 + i * 190; const col = i % 2 ? C.red : '#f4f7f9';
  return `<line x1="-100" y1="${y + 160}" x2="1180" y2="${y - 160}" stroke="${col}" stroke-width="14" stroke-dasharray="26 14" opacity=".14"/>`;
}).join('')}</svg>`;
const medal = (size, fill, label) => `<svg width="${size}" height="${size * 1.35}" viewBox="0 0 200 270">
  <path d="M60 0 L100 90 L140 0 Z" fill="${C.red}"/><path d="M60 0 L80 0 L110 70 L100 90 Z" fill="#fff" opacity=".9"/>
  <circle cx="100" cy="170" r="92" fill="${fill}"/><circle cx="100" cy="170" r="72" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="6"/>
  <text x="100" y="196" text-anchor="middle" font-family="Plex" font-weight="600" font-size="76" fill="rgba(0,0,0,.55)">${label}</text></svg>`;

const base = `${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;color:#fff;background:radial-gradient(900px 700px at 80% 0%,#0d3556,transparent 70%),linear-gradient(180deg,${C.navy},${C.deep});position:relative;-webkit-font-smoothing:antialiased}
.ropes{position:absolute;inset:0;width:100%;height:100%}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.05em}
.top{position:absolute;left:80px;right:80px;top:64px;display:flex;justify-content:space-between;align-items:center;font-size:30px;font-weight:600}
.top .b{display:flex;align-items:center;gap:14px}.top .p{font-family:"PlexMono",monospace;font-weight:500;color:${C.silver2};font-size:28px}
.kicker{display:inline-block;background:${C.red};padding:8px 22px 12px;border-radius:12px;font-size:34px;font-weight:600}
h1{font-weight:600;letter-spacing:-.035em;line-height:.98}
.foot{position:absolute;left:80px;right:80px;bottom:56px;font-size:24px;color:${C.silver2}}
.swipe{position:absolute;right:80px;bottom:52px;font-size:30px;font-weight:600;color:#fff}`;

const SLIDES = [
  // 1. Kapak
  `${ropes}
  <div style="position:absolute;right:80px;top:930px">${medal(240, C.silver, '2')}</div>
  <div style="position:absolute;left:80px;top:200px"><span class="kicker">Pekin · Dünya Şampiyonası</span></div>
  <h1 style="position:absolute;left:80px;top:330px;font-size:190px">Pekin'den<br><span style="color:${C.silver}">gümüş!</span></h1>
  <div style="position:absolute;left:80px;right:80px;top:770px;border-top:4px solid ${C.red};padding-top:40px">
    <p style="font-size:78px;font-weight:600;letter-spacing:-.02em">Emre Sakçı</p>
    <p style="font-size:40px;color:${C.silver2};margin-top:8px">100 m kurbağalama · kısa kulvar</p>
    <p class="mono" style="font-size:190px;font-weight:500;line-height:1.05;margin-top:24px">55,78</p></div>
  <div class="swipe">Kaydır →</div>`,
  // 2. Kürsü
  `${ropes}<h1 style="position:absolute;left:80px;top:170px;font-size:110px">Kürsü</h1>
  <p style="position:absolute;left:80px;top:300px;font-size:40px;color:${C.silver2}">Final · 3 Aralık 2026</p>
  ${[[2, 'Emre Sakçı', '55,78', C.silver, 80, 330], [1, 'Van Mathias', '55,00', C.gold, 395, 430], [3, 'Ilya Shymanovich', '55,99', C.bronze, 710, 250]].map(([place, n, t, col, x, hgt]) => {
    const me = place === 2;
    return `<div style="position:absolute;left:${x}px;width:290px;bottom:164px">
      ${me ? '<span class="kicker" style="font-size:26px;padding:4px 14px 8px">TÜRKİYE</span>' : ''}
      <p style="font-size:${me ? 44 : 34}px;font-weight:600;line-height:1.1;margin:14px 0 8px;${me ? '' : `color:${C.silver2}`}">${n}</p>
      <p class="mono" style="font-size:${me ? 80 : 60}px;font-weight:500;margin-bottom:22px">${t}</p>
      <div style="height:${hgt}px;border-radius:24px 24px 0 0;background:${col};display:grid;place-items:start center;padding-top:26px;${me ? `box-shadow:0 0 0 8px ${C.red}` : ''}"><span style="font-size:130px;font-weight:600;color:rgba(0,0,0,.42)">${place}</span></div></div>`;
  }).join('')}
  <div style="position:absolute;left:0;right:0;bottom:150px;height:14px;background:${C.red}"></div>`,
  // 3. Ara dereceler
  `${ropes}<h1 style="position:absolute;left:80px;top:170px;font-size:110px">İki duvar,<br>iki hikâye</h1>
  <div style="position:absolute;left:80px;right:80px;top:500px">
    ${[['İlk 50 m', '25,70', 25.70], ['Son 50 m', '30,08', 30.08]].map(([l, t, v]) => `<div style="margin-bottom:70px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:44px;font-weight:600">${l}</span><span class="mono" style="font-size:110px;font-weight:500">${t}</span></div>
      <div style="height:44px;border-radius:22px;background:rgba(255,255,255,.08);margin-top:16px;overflow:hidden"><div style="height:100%;width:${(v / 31) * 100}%;background:linear-gradient(90deg,${C.water},${C.silver});border-radius:22px"></div></div></div>`).join('')}
    <p style="font-size:42px;line-height:1.35;color:${C.silver2}">Toplam <b class="mono" style="color:#fff;font-size:52px;font-weight:500">55,78</b>. Kazanan Mathias ilk 50'yi 25,45'te döndü.</p></div>`,
  // 4. Türkiye rekoru
  `${ropes}<h1 style="position:absolute;left:80px;top:170px;font-size:110px">Türkiye rekoruna<br><span style="color:${C.gold}">0,04 saniye</span></h1>
  <div style="position:absolute;left:80px;right:80px;top:560px">
    <div style="display:flex;justify-content:space-between;font-size:40px;color:${C.silver2}"><span>Türkiye rekoru · 2020</span><span>Bugün</span></div>
    <div style="display:flex;justify-content:space-between;margin-top:10px"><span class="mono" style="font-size:150px;font-weight:500;color:${C.gold}">55,74</span><span class="mono" style="font-size:150px;font-weight:500">55,78</span></div>
    <div style="position:relative;height:120px;margin-top:40px;border-radius:20px;background:${C.water};overflow:hidden">
      <div style="position:absolute;left:0;top:0;bottom:0;width:93%;background:linear-gradient(90deg,${C.water},#1f7fae)"></div>
      <div style="position:absolute;left:93%;top:-10px;bottom:-10px;width:10px;background:${C.gold}"></div>
      <div style="position:absolute;left:95%;top:-10px;bottom:-10px;width:10px;background:#fff"></div></div>
    <p style="font-size:44px;line-height:1.35;margin-top:60px">Bir göz kırpması yaklaşık 0,1 saniye sürer.<br><span style="color:${C.silver2}">Fark bunun yarısından da az.</span></p></div>`,
  // 5. Sırada
  `${ropes}<div style="position:absolute;left:80px;top:170px"><span class="kicker">Sırada</span></div>
  <h1 style="position:absolute;left:80px;top:270px;font-size:120px">50 m<br>kurbağalama</h1>
  <p style="position:absolute;left:80px;top:540px;font-size:44px;color:${C.silver2}">Dünya rekoru zaten onun:</p>
  <p class="mono" style="position:absolute;left:72px;top:590px;font-size:240px;font-weight:500;color:${C.gold};line-height:1.05">24,95</p>
  <div style="position:absolute;left:80px;right:80px;top:880px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px">
    ${[['Seçme', 'Cmt 07.02'], ['Yarı final', 'Cmt 14.29'], ['Final', 'Paz 13.25']].map(([a, b], i) => `<div style="background:${i === 2 ? C.red : 'rgba(255,255,255,.08)'};border-radius:22px;padding:24px 26px"><p style="font-size:30px;color:${i === 2 ? '#fff' : C.silver2}">${a}</p><p class="mono" style="font-size:46px;font-weight:500;margin-top:6px">${b}</p></div>`).join('')}</div>
  <p style="position:absolute;left:80px;right:80px;top:1080px;font-size:48px;font-weight:600">Tebrik mesajını yorumlara yaz.</p>`,
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const pg = await browser.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => { throw e; });
for (let i = 0; i < SLIDES.length; i += 1) {
  await pg.setContent(`<!doctype html><html lang="tr"><meta charset="utf-8"><style>${base}</style><body>
  <div class="top"><span class="b">${logoSvg(44)}Kulvar360</span><span class="p">${i + 1}/${SLIDES.length}</span></div>
  ${SLIDES[i]}
  <p class="foot">${i === 0 ? '' : 'Kaynak: SwimSwam, Olympics.com · saatler Türkiye saati'}</p></body></html>`);
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: resolve(OUT, `gumus-${i + 1}.jpg`), type: 'jpeg', quality: 92 });
}
await browser.close();
console.log(OUT);
