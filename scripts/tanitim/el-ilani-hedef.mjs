// "Her kulvarın bir hedefi var. / Her hedefin bir kulvarı var." tek yüz A5 el ilanı.
// Havuz yukarıdan: her kulvarın duvarında bir kullanıcının hedefi, son kulvar boş ve QR dokunma panelinde.
// Değerler kurgusal örnektir, sayfada yazar.
// Kullanım: node scripts/tanitim/el-ilani-hedef.mjs <qr.svg>
// Çıktı: output/pdf/Kulvar360-Her-Kulvarin-Hedefi-A5.pdf (3 mm taşma payı) ve PNG önizleme.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const qrFile = process.argv[2];
if (!qrFile) throw new Error('QR SVG dosyasını ver: node scripts/tanitim/el-ilani-hedef.mjs <qr.svg>');
const QR = readFileSync(qrFile, 'utf8').replace(/<svg /, '<svg width="100%" height="100%" ');
const b64 = (p) => readFileSync(resolve(p)).toString('base64');
const woff = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${b64('src/assets/fonts/' + file)}) format("woff2")}`;
const FONTS = [400, 600].flatMap((w) => [woff('Plex', `plex-sans-latin-ext-${w}.woff2`, w), woff('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => woff('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const LOGO = `data:image/svg+xml;base64,${b64('public/icon.svg')}`;

const LANES = [
  ['Sporcu', 'Baraja 0,42 kaldı.'],
  ['Veli', 'Seri 3, kulvar 4.'],
  ['Antrenör', '31.20 <i>→</i> 30.48'],
  ['Kulüp', 'Grupta 3 yer boş.'],
];

const css = `${FONTS}
@page{size:154mm 216mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Plex,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;width:154mm;height:216mm;overflow:hidden;color:#fff;
  background:radial-gradient(60mm 30mm at 30% 35%,rgba(255,255,255,.10),transparent 70%),radial-gradient(70mm 40mm at 75% 70%,rgba(255,255,255,.08),transparent 70%),linear-gradient(170deg,#0d6e9e,#08507a 55%,#063a5c)}
.top{position:absolute;left:14mm;right:14mm;top:13mm}
.brand{display:flex;align-items:center;gap:2.2mm;font-weight:600;font-size:9.5pt;opacity:.95}
.brand img{width:6.5mm;height:6.5mm}
h1{font-size:30pt;line-height:1.02;font-weight:600;letter-spacing:-.015em;margin-top:7mm}
/* Kulvarlar: duvar sağda */
.pool{position:absolute;left:0;right:0;top:52mm}
.lane{position:relative;height:19mm}
.lane.you{height:29mm}
.rope{position:relative;height:2.4mm;background:radial-gradient(circle at 1.2mm 1.2mm,#e0263a 1.05mm,transparent 1.15mm) 0 0/2.6mm 2.4mm repeat-x;opacity:.95}
.rope.w{background-image:radial-gradient(circle at 1.2mm 1.2mm,#f3f6f8 1.05mm,transparent 1.15mm)}
.line{position:absolute;left:0;right:22mm;top:50%;height:2.2mm;margin-top:-1.1mm;background:#04263d;opacity:.55}
.line:after{content:"";position:absolute;right:0;top:-3.4mm;width:2.2mm;height:9mm;background:#04263d}
.wall{position:absolute;right:0;top:0;bottom:0;width:15mm;background:#e9eef1}
.pad{position:absolute;right:4mm;top:2.5mm;bottom:2.5mm;width:4mm;background:#f2c200;border-radius:.6mm}
.tag{position:absolute;left:14mm;top:2.2mm;font-family:PlexMono,monospace;font-size:6.8pt;letter-spacing:.08em;color:#bfe6f5}
.goal{position:absolute;right:27mm;top:56%;transform:translateY(-50%);font-size:16pt;font-weight:600;white-space:nowrap;text-shadow:0 .4mm 1.2mm rgba(0,0,0,.25)}
.goal i{font-style:normal;color:#ffd84d}
.you .line{opacity:.35}
.ask{position:absolute;right:37mm;top:56%;transform:translateY(-50%);text-align:right}
.ask strong{display:block;font-size:21pt;line-height:1;font-weight:600;color:#ffd84d}
.ask span{display:block;font-size:8pt;margin-top:1.6mm;color:#d6eef7}
.qr{position:absolute;right:4mm;top:2.5mm;width:24mm;height:24mm;background:#fff;padding:1.2mm;border-radius:1mm;outline:1.2mm solid #f2c200}
.bottom{position:absolute;left:14mm;right:14mm;bottom:13mm}
.bottom h2{font-size:30pt;line-height:1.02;font-weight:600;letter-spacing:-.015em}
.bottom h2 em{font-style:normal;color:#ffd84d}
.bottom p{font-size:8.5pt;color:#cfe8f3;margin-top:3.5mm;display:flex;justify-content:space-between}
`;

const lanes = LANES.map(([who, goal], i) => `<div class="lane"><div class="line"></div><div class="wall"><div class="pad"></div></div>
  <div class="tag">KULVAR ${i + 1} · ${who.toLocaleUpperCase('tr-TR')}</div><div class="goal">${goal}</div></div><div class="rope${i % 2 ? '' : ' w'}"></div>`).join('');
const you = `<div class="lane you"><div class="line"></div><div class="wall"></div>
  <div class="tag">KULVAR 5 · SEN</div><div class="ask"><strong>Senin hedefin?</strong><span>Okut, duvara dokun.</span></div><div class="qr">${QR}</div></div><div class="rope w"></div>`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>${css}</style></head><body><section class="page">
  <div class="top"><div class="brand"><img src="${LOGO}" alt="">Kulvar360</div><h1>Her kulvarın<br>bir hedefi var.</h1></div>
  <div class="pool"><div class="rope"></div>${lanes}${you}</div>
  <div class="bottom"><h2>Her hedefin<br><em>bir kulvarı var.</em></h2><p><span>Yüzme kulüpleri için tek uygulama · @kulvar.360</span><span>Değerler örnektir.</span></p></div>
</section></body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 582, height: 816 }, deviceScaleFactor: 300 / 96 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
const pdf = resolve('output/pdf/Kulvar360-Her-Kulvarin-Hedefi-A5.pdf');
await page.pdf({ path: pdf, width: '154mm', height: '216mm', printBackground: true, preferCSSPageSize: true });
await page.locator('.page').screenshot({ path: resolve('output/pdf/Kulvar360-Her-Kulvarin-Hedefi.png') });
// Hedef yazıları kulvar etiketine ve duvara değmemeli, havuz alt başlıkla çakışmamalı.
const bad = await page.evaluate(() => {
  const r = (e) => e.getBoundingClientRect(), out = [];
  document.querySelectorAll('.lane').forEach((l, i) => {
    const t = r(l.querySelector('.tag')), g = l.querySelector('.goal,.ask'), w = r(l.querySelector('.wall')), q = l.querySelector('.qr');
    if (r(g).left < t.right + 4 && r(g).top < t.bottom) out.push('etiket ' + (i + 1));
    if (r(g).right > (q ? r(q).left : w.left) - 4) out.push('duvar ' + (i + 1));
  });
  if (r(document.querySelector('.pool')).bottom > r(document.querySelector('.bottom')).top - 4) out.push('alt başlık');
  if (r(document.querySelector('.top')).bottom > r(document.querySelector('.pool')).top - 2) out.push('üst başlık');
  return out;
});
await browser.close();
console.log(bad.length ? `SORUN: ${bad.join(', ')}` : 'Yerleşim temiz');
console.log(pdf);
