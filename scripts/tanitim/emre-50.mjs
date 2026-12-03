// Emre Sakçı 50 m kurbağalama (Dünya Kısa Kulvar Şampiyonası, Pekin) için hızlı paylaşım şablonları.
// Program (Olympics.com, Türkiye saati): seçme Cmt 5.12 07.02, yarı final Cmt 14.29, final Paz 6.12 13.25.
// Kullanım:
//   node scripts/tanitim/emre-50.mjs gun "Final" "Pazar 13.25"            → hikâye 1080x1920: bugün yüzüyor
//   node scripts/tanitim/emre-50.mjs sonuc "Final" "1" "25,40" [not]      → post 1080x1350: sonuç kartı
// Sonuç ve derece resmi sonuçtan elle girilir; tahmin veya uydurma derece yazılmaz.
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'gonderiler');
mkdirSync(OUT, { recursive: true });
const INK = '#2fd0e3'; const RED = '#e30a17'; const GOLD = '#f2c14e'; const SILVER = '#dfe6ec'; const BRONZE = '#c98a52';
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');
const [mode, tur = 'Final', a = '', b = '', note = ''] = process.argv.slice(2);
const W = 1080; const H = mode === 'gun' ? 1920 : 1350;

const water = (top, h) => `<svg style="position:absolute;left:0;top:${top}px" width="${W}" height="${h}"><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa6d6"/><stop offset="1" stop-color="#0b78ad"/></linearGradient>
  <pattern id="rp" width="30" height="18" patternUnits="userSpaceOnUse"><rect width="30" height="18" fill="#f4f7f9"/><rect x="15" width="15" height="18" fill="${RED}"/></pattern></defs>
  <rect width="${W}" height="${h}" fill="url(#wg)"/><rect width="${W}" height="10" fill="${INK}"/>${[0.34, 0.72].map((f) => `<rect y="${h * f}" width="${W}" height="18" fill="url(#rp)"/>`).join('')}</svg>`;

const medal = { 1: GOLD, 2: SILVER, 3: BRONZE }[a] || INK;
const body = mode === 'gun' ? `
  <div style="position:absolute;left:84px;top:300px"><span class="k" style="background:${RED};color:#fff">Bugün yüzüyor</span></div>
  <h1 style="position:absolute;left:84px;right:84px;top:420px;font-size:150px">Emre Sakçı</h1>
  <p style="position:absolute;left:84px;top:600px;font-size:56px;font-weight:600">50 m kurbağalama · ${tur}</p>
  <p style="position:absolute;left:84px;top:720px;font-size:200px;font-weight:600;color:${INK}" class="num">${a}</p>
  <p style="position:absolute;left:84px;top:960px;font-size:44px;opacity:.85">Türkiye saati · Pekin, Dünya Kısa Kulvar Şampiyonası</p>
  <p style="position:absolute;left:84px;right:84px;top:1120px;font-size:52px;font-weight:600"><span style="color:${GOLD}">Kısa kulvarda dünya rekoru onun</span></p>
  ${water(1560, 360)}` : `
  <div style="position:absolute;left:80px;top:160px"><span class="k" style="background:${RED};color:#fff">50 m kurbağalama · ${tur}</span></div>
  <h1 style="position:absolute;left:80px;right:80px;top:250px;font-size:120px">Emre Sakçı</h1>
  <div style="position:absolute;left:80px;top:420px;display:flex;align-items:center;gap:40px">
    <div style="width:230px;height:230px;border-radius:50%;background:${medal};display:grid;place-items:center"><span class="num" style="font-size:150px;font-weight:600;color:rgba(0,0,0,.55)">${a}</span></div>
    <p class="num" style="font-size:210px;font-weight:600;letter-spacing:-.04em">${b}</p></div>
  <p style="position:absolute;left:80px;right:80px;top:740px;font-size:46px;line-height:1.3">${note}</p>
  <p style="position:absolute;left:80px;right:80px;top:1060px;font-size:24px;opacity:.6">Kaynak: World Aquatics resmi sonuçları · Dünya Kısa Kulvar Şampiyonası, Pekin</p>
  ${water(H - 190, 190)}`;

const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;color:#fff;background:#0f1d29;position:relative;-webkit-font-smoothing:antialiased}
h1{font-weight:600;letter-spacing:-.035em;line-height:1}.num{font-variant-numeric:tabular-nums}
.k{display:inline-block;padding:8px 22px 12px;border-radius:12px;font-size:34px;font-weight:600}
.top{position:absolute;left:80px;right:80px;top:${mode === 'gun' ? 150 : 64}px;display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600}
</style><body><div class="top">${logoSvg(48)}Kulvar360</div>${body}</body></html>`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const pg = await browser.newPage({ viewport: { width: W, height: H } });
await pg.setContent(html); await pg.evaluate(() => document.fonts.ready);
const file = resolve(OUT, `emre50-${mode}-${tur.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`);
await pg.screenshot({ path: file, type: 'jpeg', quality: 92 });
await browser.close();
console.log(file);
