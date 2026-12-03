// "Bu havuzda herkesin bir kulvarı var" çift yüzlü A5 el ilanı (yarışta veli, sporcu, antrenör ve yöneticiye dağıtım).
// Yalnız canlıdaki özellikler anlatılır; ekranlar yerel demo kulübünden, veriler kurgusal.
// QR kodu ayrıca üretilir: node scripts/tanitim/el-ilani.mjs <qr.svg>
// Çıktı: output/pdf/Kulvar360-Herkese-Kulvar-A5.pdf (3 mm taşma payıyla), ön ve arka PNG önizleme.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const qrFile = process.argv[2];
if (!qrFile) throw new Error('QR SVG dosyasını ver: node scripts/tanitim/el-ilani.mjs <qr.svg>');
const QR = readFileSync(qrFile, 'utf8').replace(/<svg /, '<svg width="100%" height="100%" ');
const OUT = resolve('output/pdf');
const b64 = (p) => readFileSync(resolve(p)).toString('base64');
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${b64('src/assets/fonts/' + file)}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const LOGO = `data:image/svg+xml;base64,${b64('public/icon.svg')}`;
const KULVAR = `data:image/png;base64,${b64('tanitim-videolari/kaynak/grup/kulvar.png')}`;

const LANES = [
  ['Sporcu', 'Canlı sonucunu, baraja kalan süreni ve TYF sonuçlarından hesaplanan Türkiye sıranı gör.'],
  ['Veli', 'Seri, kulvar ve buluşma saati cebinde. Devam durumu ve taksitler de.'],
  ['Antrenör', 'Çok kulvarlı kronometre, yoklama, derece kaydı ve beceri karnesi.'],
  ['Kulüp yöneticisi', 'Ön kayıt, grup doluluğu, taksit ve tahsilat tek ekranda.'],
];
const FEATURES = ['TYF start listesi', 'Canlı sonuçlar', 'Barajlar', 'Performans grafiği', 'Kronometre', 'Yoklama', 'Beceri karnesi', 'Antrenman planı', 'Ön kayıt', 'Taksit ve tahsilat', 'Duyurular', 'Mesajlar'];

const rope = `<div class="rope"></div>`;
const css = `${FONTS}
@page{size:154mm 216mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff}
body{font-family:Plex,sans-serif;color:#0b1f2e;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;width:154mm;height:216mm;overflow:hidden;page-break-after:always}
.safe{position:absolute;inset:3mm;padding:9mm 10mm}
.ink{background:#0b1f2e;color:#fff}
.brand{display:flex;align-items:center;gap:2.6mm;font-weight:600;font-size:13pt}
.brand img{width:9mm;height:9mm}
.brand small{margin-left:auto;font-weight:400;font-size:7.5pt;color:#9fc0cf;letter-spacing:.02em}
.mono{font-family:PlexMono,monospace}
/* ÖN YÜZ */
.top{position:absolute;left:0;right:0;top:0;height:76mm;padding:12mm 13mm 0}
.top h1{font-size:29pt;line-height:1.06;font-weight:600;margin-top:9mm;letter-spacing:-.01em}
.top h1 em{font-style:normal;color:#ffd84d}
.top p{font-size:9.5pt;line-height:1.45;color:#cfe3ea;margin-top:4mm;max-width:112mm}
.pool{position:absolute;left:0;right:0;top:76mm;height:96mm;background:#e3f6fa;
  background-image:linear-gradient(#cbe9f0 .25mm,transparent .25mm),linear-gradient(90deg,#cbe9f0 .25mm,transparent .25mm);background-size:6mm 6mm;padding:0 13mm}
.head{display:flex;justify-content:space-between;font-size:7pt;color:#41707f;padding:3.2mm 0 1.6mm;letter-spacing:.06em}
.rope{height:2.2mm;margin:0 -13mm;background:repeating-linear-gradient(90deg,#e0263a 0 4mm,#fff 4mm 5mm,#e0263a 5mm 9mm,#fff 9mm 10mm,#1d5fd1 10mm 14mm,#fff 14mm 15mm);border-radius:1.1mm}
.lane{display:grid;grid-template-columns:13mm 1fr;align-items:center;gap:4mm;height:19.4mm}
.lane b{display:grid;place-items:center;width:12mm;height:12mm;border-radius:2.4mm;background:#0b1f2e;color:#ffd84d;font-family:PlexMono,monospace;font-weight:500;font-size:17pt}
.lane h2{font-size:12pt;font-weight:600;line-height:1.1}
.lane p{font-size:8.6pt;line-height:1.35;color:#24495a;margin-top:.9mm}
.foot{position:absolute;left:0;right:0;bottom:0;height:44mm;background:#ffd84d;padding:6.5mm 13mm 0;display:grid;grid-template-columns:1fr 31mm;gap:6mm}
.foot h3{font-size:15.5pt;line-height:1.12;font-weight:600}
.foot p{font-size:9pt;line-height:1.4;margin-top:2.4mm}
.foot p strong{font-weight:600}
.qr{background:#fff;border-radius:2.4mm;padding:2.2mm;width:31mm;height:31mm}
.qrcap{font-size:6.8pt;text-align:center;margin-top:1.3mm}
/* ARKA YÜZ */
.back{background:#f4fbfc}
.bhead{position:absolute;left:0;right:0;top:0;height:60mm;padding:12mm 13mm 0}
.bhead h1{font-size:22pt;line-height:1.1;font-weight:600;margin-top:7mm}
.bhead h1 em{font-style:normal;color:#ffd84d}
.count{display:inline-block;background:#e0263a;color:#fff;border-radius:3mm;padding:.2mm 2.4mm .8mm;font-family:PlexMono,monospace;font-weight:500}
.bhead p{font-size:9.5pt;color:#cfe3ea;margin-top:3mm}
.phone{position:absolute;left:13mm;top:64mm;width:56mm;height:80mm;border-radius:7mm;background:#0b1f2e;padding:3mm 2.4mm;box-shadow:0 2mm 5mm rgba(11,31,46,.25)}
.screen{width:100%;height:100%;border-radius:5mm;overflow:hidden;background:#fff;padding:3mm 2.6mm}
.screen img{width:100%;display:block}
.cap{position:absolute;left:13mm;top:146mm;width:56mm;font-size:6.8pt;color:#41707f;text-align:center}
.list{position:absolute;left:76mm;right:13mm;top:68mm}
.list h2{font-size:11pt;font-weight:600;line-height:1.2}
.list ul{list-style:none;margin-top:3mm}
.list li{font-size:8.8pt;padding:1.45mm 0;border-bottom:.25mm solid #cfe3ea;display:flex;gap:2mm;align-items:baseline}
.list li:before{content:"";flex:none;width:1.7mm;height:1.7mm;border-radius:50%;background:#19b5c9;transform:translateY(-.3mm)}
.bfoot{position:absolute;left:0;right:0;bottom:0;height:41mm;padding:0 13mm}
.bfoot .rope{margin-bottom:5mm}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.steps div{font-size:8.2pt;line-height:1.35}
.steps .mono{display:block;font-size:13pt;color:#19b5c9;margin-bottom:.8mm}
.plat{display:flex;justify-content:space-between;align-items:center;margin-top:5mm;padding-top:3mm;border-top:.25mm solid #cfe3ea;font-size:8.5pt}
.plat strong{font-weight:600}
`;

const front = `<section class="page"><div class="top ink" style="height:80mm">
  <div class="brand"><img src="${LOGO}" alt="">Kulvar360<small>Yüzme kulüpleri için tek uygulama</small></div>
  <h1>Bu havuzda <em>herkesin</em><br>bir kulvarı var.</h1>
  <p>Yarış programı, antrenman, devam ve aidat: kulübündeki herkes için tek uygulamada.</p></div>
  <div class="pool"><div class="head mono"><span>KULVAR</span><span>START LİSTESİ · KULVAR360</span></div>
  ${rope}${LANES.map(([h, p], i) => `<div class="lane"><b>${i + 1}</b><div><h2>${h}</h2><p>${p}</p></div></div>${rope}`).join('')}</div>
  <div class="foot"><div><h3>Kulübün için<br>2 hafta ücretsiz deneme</h3>
    <p>Instagram'da <strong>@kulvar.360</strong> hesabına<br><strong>DENEME</strong> yaz, hesabını birlikte açalım.</p></div>
    <div><div class="qr">${QR}</div><div class="qrcap">Okut, profile git</div></div></div></section>`;

const back = `<section class="page back"><div class="bhead ink">
  <div class="brand"><img src="${LOGO}" alt="">Kulvar360</div>
  <h1>Yarış sabahı grupta <span class="count">186</span> mesaj?<br><em>Hepsi tek ekranda.</em></h1>
  <p>TYF start listesiyle eşleşen sporcunun serisi, kulvarı ve buluşma saati.</p></div>
  <div class="phone"><div class="screen"><img src="${KULVAR}" alt=""></div></div>
  <div class="cap">Uygulamadan bir ekran · örnek veriler</div>
  <div class="list"><h2>Bir yüzme kulübünün ihtiyacı olanlar</h2><ul>${FEATURES.map((f) => `<li>${f}</li>`).join('')}</ul></div>
  <div class="bfoot">${rope}<div class="steps">
    <div><span class="mono">01</span>Instagram'da @kulvar.360'a DENEME yaz.</div>
    <div><span class="mono">02</span>Kulübünü ve yöneticini birlikte açalım.</div>
    <div><span class="mono">03</span>2 hafta ücretsiz kullan, sonra karar ver.</div></div>
    <div class="plat"><span><strong>Web · Android · Windows</strong></span><span class="mono">yuzme-kulup-sistemi.web.app</span></div></div></section>`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>${css}</style></head><body>${front}${back}</body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 582, height: 816 }, deviceScaleFactor: 300 / 96 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
const pdf = resolve(OUT, 'Kulvar360-Herkese-Kulvar-A5.pdf');
await page.pdf({ path: pdf, width: '154mm', height: '216mm', printBackground: true, preferCSSPageSize: true });
const pages = await page.$$('.page');
await pages[0].screenshot({ path: resolve(OUT, 'Kulvar360-Herkese-Kulvar-On.png') });
await pages[1].screenshot({ path: resolve(OUT, 'Kulvar360-Herkese-Kulvar-Arka.png') });
// Taşan yazı kontrolü: her bölüm kendi kutusuna sığmalı.
const over = await page.evaluate(() => [...document.querySelectorAll('.lane,.foot,.list,.steps,.top,.bhead')]
  .filter((e) => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > e.closest('.page').getBoundingClientRect().bottom)
  .map((e) => e.className));
await browser.close();
console.log(over.length ? `TAŞMA: ${over.join(', ')}` : 'Taşma yok');
console.log(pdf);
