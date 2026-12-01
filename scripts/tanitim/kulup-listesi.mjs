// "Kulübün bu listede mi?": TYF'nin 20.09.2024 tarihli delege duyurusundaki kulüpler, il il kaydırmalı gönderi.
// Kaynak tüm kulüplerin listesi değildir. Aynı ad ve il için yinelenen satırlar teke indirildi, sıralama veya kıyas yoktur.
// Kullanım: node scripts/tanitim/kulup-listesi.mjs   (çıktı: tanitim-videolari/sosyal-medya/gonderiler/kulup-1..N.png)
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


const DATA = JSON.parse(readFileSync(new URL('./kulup-listesi.json', import.meta.url), 'utf8'));
const cities = [...new Set(DATA.map((d) => d.city))];
if (DATA.length < 241 || cities.length !== 42) throw new Error('Liste değişti, kapaktaki sayıları kontrol et.');
const base = (body, right = 'Kaynak: TYF, 20.09.2024') => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:#10222c;background:#ffd84d}
.wrap{position:absolute;left:64px;right:64px;top:56px;bottom:48px;display:flex;flex-direction:column}
.top,.foot{display:flex;justify-content:space-between;align-items:center;font-size:26px}
.brand{display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600}
.foot{margin-top:auto;padding-top:20px}
h1{font-weight:600;letter-spacing:-.03em;line-height:1.02}
#list{height:1090px;margin-top:30px;columns:2;column-gap:40px;column-fill:auto;font-size:26px;line-height:1.22}
#list b{display:block;font-size:31px;padding:11px 0 4px;color:#a3262f;break-after:avoid;break-inside:avoid}
#list span{display:block;padding:3px 0;break-inside:avoid}
</style><body><div class="wrap"><div class="top"><span class="brand">${logoSvg(46)}Kulvar360</span><span id="no"></span></div>${body}
<div class="foot"><span>@kulvar.360</span><span>${right}</span></div></div></body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const slides = [base(`<h1 style="font-size:176px;margin-top:110px">Kulübün<br>bu listede<br>mi?</h1>
  <p style="font-size:66px;font-weight:600;line-height:1.2;margin-top:80px;color:#a3262f">${cities.length} ilden<br>240’tan fazla kulüp</p>
  <p style="font-size:44px;margin-top:60px">İlini bul, kulübünü göster →</p>`)];

// Listeyi tarayıcıda ölçerek sayfalara böl; taşan satır sonraki görsele geçer.
await page.setContent(base('<div id="list"></div>'));
await page.evaluate(() => Promise.all([...document.fonts].map((x) => x.load())).then(() => null));
const parts = await page.evaluate((rows) => {
  const list = document.getElementById('list'); const pages = []; let last = '';
  const add = (tag, text) => { const e = document.createElement(tag); e.textContent = text; list.append(e); };
  const over = () => list.scrollWidth > list.clientWidth + 1;
  for (const { city, club } of rows) {
    const before = list.innerHTML;
    if (city !== last) add('b', city);
    add('span', club);
    if (over()) {
      pages.push(before); list.innerHTML = '';
      add('b', city === last ? `${city} (devam)` : city); add('span', club);
    }
    last = city;
  }
  pages.push(list.innerHTML);
  return pages;
}, DATA);
const shown = parts.join('').match(/<span>/g).length;
if (shown !== DATA.length) throw new Error(`Eksik kulüp: ${shown}/${DATA.length}`);
slides.push(...parts.map((p) => base(`<div id="list">${p}</div>`)));
slides.push(base(`<h1 style="font-size:116px;margin-top:90px">Listede yok mu?</h1>
  <p style="font-size:56px;line-height:1.25;margin-top:30px">Kulübünün adını ve ilini yorumlara yaz.</p>
  <div style="background:#10222c;color:#fff;border-radius:30px;padding:50px;margin-top:70px"><p style="font-size:60px;font-weight:600;line-height:1.15">Kulüp yöneticisi misin?</p>
  <p style="font-size:42px;line-height:1.35;margin-top:22px">Kulvar360’ı kulübünde 2 hafta ücretsiz dene. Bize “DENEME” yaz.</p></div>
  <p style="font-size:30px;line-height:1.4;margin-top:54px">Bu liste, TYF’nin 20.09.2024 tarihli genel kurul delege duyurusundan alındı. Türkiye’deki tüm kulüpleri içermez. Adlar kısaltıldı. Listede olmak Kulvar360 ile bağlantı veya müşteri ilişkisi anlamına gelmez.</p>`));
console.log({ clubs: DATA.length, cities: cities.length, slides: slides.length });
for (const [i, html] of slides.entries()) {
  await page.setContent(html);
  await page.evaluate((t) => { document.getElementById('no').textContent = t; return Promise.all([...document.fonts].map((x) => x.load())).then(() => null); }, `${i + 1}/${slides.length}`);
  const over = await page.evaluate(() => { const w = document.querySelector('.wrap'); const l = document.getElementById('list'); return { y: w.scrollHeight - w.clientHeight, x: w.scrollWidth - w.clientWidth, l: l ? l.scrollWidth - l.clientWidth : 0, last: l?.lastElementChild.textContent }; });
  if (over.y > 0 || over.x > 1 || over.l > 1) throw new Error(`Görsel ${i + 1} taşıyor: ${JSON.stringify(over)}`);
  await page.screenshot({ path: resolve(OUT, `kulup-${i + 1}.png`) });
}
await browser.close();
