// Çok kısa metinli üç A5 el ilanı seçeneği: tek büyük cümle, logo ve Instagram QR'ı.
// Kullanım: node scripts/tanitim/el-ilani-kisa.mjs <qr.svg>
// Çıktı: output/pdf/Kulvar360-Kisa-<ad>-A5.pdf (3 mm taşma payı) ve yan yana önizleme Kulvar360-Kisa-Secenekler.png
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const qrFile = process.argv[2];
if (!qrFile) throw new Error('QR SVG dosyasını ver: node scripts/tanitim/el-ilani-kisa.mjs <qr.svg>');
const QR = readFileSync(qrFile, 'utf8').replace(/<svg /, '<svg width="100%" height="100%" ');
const b64 = (p) => readFileSync(resolve(p)).toString('base64');
const woff = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${b64('src/assets/fonts/' + file)}) format("woff2")}`;
const FONTS = [400, 600].flatMap((w) => [woff('Plex', `plex-sans-latin-ext-${w}.woff2`, w), woff('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([500].map((w) => woff('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const LOGO = `data:image/svg+xml;base64,${b64('public/icon.svg')}`;

// [ad, zemin, yazı rengi, vurgu, ana metin, alt satır]
const OPTIONS = [
  ['kim-kazandi', '#ffd84d', '#0b1f2e', '#0b1f2e', '<h1 style="font-size:66pt">Kim<br>kazandı?</h1>', 'Cevap cebinde.'],
  ['ayni-havuz', '#0a6496', '#ffffff', '#ffd84d', '<h1 style="font-size:50pt">Hepimiz<br>aynı<br><em>havuzdayız.</em></h1>', 'Sporcu, veli, antrenör, kulüp.'],
  ['dort-kelime', '#0b1f2e', '#ffffff', '#ffd84d', '<h1 class="list" style="font-size:40pt"><span><b>1</b>Sporcu.</span><span><b>2</b>Veli.</span><span><b>3</b>Antrenör.</span><span><b>4</b>Kulüp.</span><em>Tek uygulama.</em></h1>', ''],
];

const css = (bg, ink, acc) => `${FONTS}
@page{size:154mm 216mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Plex,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;width:154mm;height:216mm;overflow:hidden;background:${bg};color:${ink}}
.main{position:absolute;left:16mm;right:16mm;top:24mm}
h1{font-weight:600;line-height:.98;letter-spacing:-.025em}
h1 em{font-style:normal;color:${acc}}
h1.list span{display:flex;align-items:center;gap:5mm;line-height:1.18}
h1.list b{font-family:PlexMono,monospace;font-weight:500;font-size:.42em;width:9mm;height:9mm;display:grid;place-items:center;border:.5mm solid ${acc};color:${acc};border-radius:2mm}
h1.list em{display:block;margin-top:4mm}
.sub{font-size:17pt;font-weight:600;margin-top:8mm;color:${acc === ink ? ink : acc}}
.foot{position:absolute;left:16mm;right:16mm;bottom:16mm;display:flex;align-items:flex-end;justify-content:space-between}
.brand{display:flex;align-items:center;gap:3mm;font-weight:600;font-size:17pt}
.brand img{width:12mm;height:12mm}
.brand small{display:block;font-size:8.5pt;font-weight:400;opacity:.8}
.qr{width:32mm;height:32mm;background:#fff;padding:1.4mm;border-radius:1.5mm}
`;
const page = ([, bg, ink, acc, main, sub]) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>${css(bg, ink, acc)}</style></head><body><section class="page">
  <div class="main">${main}${sub ? `<p class="sub">${sub}</p>` : ''}</div>
  <div class="foot"><div class="brand"><img src="${LOGO}" alt=""><div>Kulvar360<small>Instagram · @kulvar.360</small></div></div><div class="qr">${QR}</div></div>
</section></body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const shots = [];
for (const opt of OPTIONS) {
  const p = await browser.newPage({ viewport: { width: 582, height: 816 }, deviceScaleFactor: 300 / 96 });
  await p.setContent(page(opt), { waitUntil: 'load' });
  await p.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
  await p.pdf({ path: resolve(`output/pdf/Kulvar360-Kisa-${opt[0]}-A5.pdf`), width: '154mm', height: '216mm', printBackground: true, preferCSSPageSize: true });
  const clash = await p.evaluate(() => document.querySelector('.main').getBoundingClientRect().bottom > document.querySelector('.foot').getBoundingClientRect().top - 8
    || document.querySelector('.main').scrollWidth > document.querySelector('.main').clientWidth + 1);
  if (clash) console.log(`ÇAKIŞMA: ${opt[0]}`);
  shots.push((await p.locator('.page').screenshot()).toString('base64'));
  await p.close();
}
// Yan yana önizleme
const v = await browser.newPage({ viewport: { width: 1800, height: 900 } });
await v.setContent(`<body style="margin:0;background:#d9dde0;display:flex;gap:30px;padding:30px">${shots.map((s, i) => `<figure style="margin:0;text-align:center;font:600 28px sans-serif"><img src="data:image/png;base64,${s}" style="width:560px;display:block;box-shadow:0 6px 20px #0003">${i + 1}</figure>`).join('')}</body>`);
await v.screenshot({ path: resolve('output/pdf/Kulvar360-Kisa-Secenekler.png'), fullPage: true });
await browser.close();
console.log('tamam');
