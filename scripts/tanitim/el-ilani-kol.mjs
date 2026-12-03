// "Kolda değil, cepte." tek yüz A5 el ilanı. Yarışta seri ve kulvarı kola yazma alışkanlığından yola çıkar.
// Kalem yazısı: Permanent Marker (Apache 2.0), tanitim-videolari/kaynak/font içinde. Yalnız ASCII harf içerir, Türkçe metin Plex ile yazılır.
// Kullanım: node scripts/tanitim/el-ilani-kol.mjs <qr.svg>
// Çıktı: output/pdf/Kulvar360-Kolda-Degil-Cepte-A5.pdf (3 mm taşma payı) ve PNG önizleme.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const qrFile = process.argv[2];
if (!qrFile) throw new Error('QR SVG dosyasını ver: node scripts/tanitim/el-ilani-kol.mjs <qr.svg>');
const QR = readFileSync(qrFile, 'utf8').replace(/<svg /, '<svg width="100%" height="100%" ');
const b64 = (p) => readFileSync(resolve(p)).toString('base64');
const woff = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${b64('src/assets/fonts/' + file)}) format("woff2")}`;
const FONTS = [400, 600].flatMap((w) => [woff('Plex', `plex-sans-latin-ext-${w}.woff2`, w), woff('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('')
  + `@font-face{font-family:"Marker";src:url(data:font/ttf;base64,${b64('tanitim-videolari/kaynak/font/PermanentMarker-Regular.ttf')}) format("truetype")}`;
const LOGO = `data:image/svg+xml;base64,${b64('public/icon.svg')}`;

// Kola yazılan satırlar: yarış, seri, kulvar. Kurgusal.
const ARM = [['50 SERBEST', 'S3 K4', -2.5], ['100 SIRT', 'S1 K6', 1.5], ['200 KELEBEK', 'S2 K5', -1]];
// Elle çekilmiş üstü çizgisi
const strike = (w) => `<svg class="strike" viewBox="0 0 ${w} 20" preserveAspectRatio="none"><path d="M2 13 C ${w * .25} 4, ${w * .45} 17, ${w * .62} 9 S ${w * .9} 6, ${w - 2} 11" stroke="#e0263a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

const css = `${FONTS}
@page{size:154mm 216mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Plex,sans-serif;color:#0b1f2e;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;width:154mm;height:216mm;overflow:hidden;background:#f7f4ec}
.brand{position:absolute;left:16mm;top:15mm;display:flex;align-items:center;gap:2.4mm;font-weight:600;font-size:11pt}
.brand img{width:8mm;height:8mm}
.arm{position:absolute;left:16mm;right:14mm;top:40mm}
.row{position:relative;display:flex;width:max-content;gap:6mm;align-items:baseline;font-family:Marker;font-size:30pt;line-height:1.25;color:#14161a;margin-bottom:5mm;white-space:nowrap}
.row span:last-child{color:#1d4fb8}
.strike{position:absolute;left:-2.5mm;top:calc(50% - 2.6mm);height:5.2mm;width:calc(100% + 5mm);opacity:.92;mix-blend-mode:multiply}
.big{position:absolute;left:16mm;right:14mm;top:108mm}
.big h1{font-size:44pt;line-height:.98;font-weight:600;letter-spacing:-.02em}
.big h1 em{font-style:normal;background:#ffd84d;padding:0 2mm;margin-left:-2mm;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.big p{font-size:11pt;line-height:1.4;margin-top:6mm;color:#33505e}
.qr{position:absolute;right:14mm;bottom:15mm;width:34mm;height:34mm}
.cta{position:absolute;left:16mm;bottom:15mm;width:80mm}
.cta strong{display:block;font-size:13pt;font-weight:600}
.cta span{display:block;font-size:9pt;color:#33505e;margin-top:1.2mm}
`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>${css}</style></head><body><section class="page">
  <div class="brand"><img src="${LOGO}" alt="">Kulvar360</div>
  <div class="arm">${ARM.map(([race, lane, deg]) => `<div class="row" style="transform:rotate(${deg}deg)"><span>${race}</span><span>${lane}</span>${strike(400)}</div>`).join('')}</div>
  <div class="big"><h1>Kolda değil,<br><em>cepte.</em></h1>
    <p>Seri, kulvar ve buluşma saati<br>Kulvar360'ta seni bekliyor.</p></div>
  <div class="cta"><strong>Okut, kulübüne göster.</strong><span>Instagram · @kulvar.360</span></div>
  <div class="qr">${QR}</div>
</section></body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 582, height: 816 }, deviceScaleFactor: 300 / 96 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
const pdf = resolve('output/pdf/Kulvar360-Kolda-Degil-Cepte-A5.pdf');
await page.pdf({ path: pdf, width: '154mm', height: '216mm', printBackground: true, preferCSSPageSize: true });
await page.locator('.page').screenshot({ path: resolve('output/pdf/Kulvar360-Kolda-Degil-Cepte.png') });
// Kalem yazısı satırları sayfaya sığmalı, başlıkla çakışmamalı.
const check = await page.evaluate(() => {
  const r = (s) => document.querySelector(s).getBoundingClientRect(), pg = r('.page');
  const rows = [...document.querySelectorAll('.row')].map((e) => e.getBoundingClientRect());
  return { wide: rows.some((x) => x.right > pg.right - 10), clash: rows.at(-1).bottom > r('.big').top || r('.big').bottom > r('.cta').top || r('.big').bottom > r('.qr').top };
});
await browser.close();
console.log(check.wide || check.clash ? `SORUN: ${JSON.stringify(check)}` : 'Yerleşim temiz');
console.log(pdf);
