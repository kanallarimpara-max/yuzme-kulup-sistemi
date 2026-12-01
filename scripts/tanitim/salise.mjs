// "Altınla gümüş arası kaç salise?": Türkiye Finali bireysel yarışlarının altın-gümüş farkları, 5 görsellik kaydırmalı gönderi.
// Veri salise-veri.json içindedir: canli.tyf.gov.tr/live/2026/1005890 resmi sonuç PDF'lerindeki 54 bireysel yarış.
// Altın dereceleri final-genel-veri.json ile aynıdır. Sporcular 11-12 yaşında olduğu için ad ve kulüp yoktur.
// Kullanım: node scripts/tanitim/salise.mjs   (çıktı: tanitim-videolari/sosyal-medya/gonderiler/salise-1..5.png)
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'gonderiler');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1350;
const C = { bg: '#07131a', panel: '#0f2029', text: '#f2f7fa', text2: '#b9c9d3', muted: '#86a0ae', accent: '#5fdcec', gold: '#f0bf4c', pool: '#0b5f78' };
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');

// { gender: 'K'|'E', age, distance, stroke, gold, gapMs }
const DATA = JSON.parse(readFileSync(new URL('./salise-veri.json', import.meta.url), 'utf8')).sort((a, b) => a.gapMs - b.gapMs);
const sec = (ms) => (ms / 1000).toFixed(2).replace('.', ',');
const under = DATA.filter((d) => d.gapMs < 1000).length;
const closest = DATA.filter((d) => d.gapMs <= 100);
const seconds = (t) => t.split(':').reduce((a, v) => a * 60 + Number(v), 0);
const first = DATA[0];
const cm = Math.round((first.distance / seconds(first.gold)) * (first.gapMs / 1000) * 100);
const byDistance = [50, 100, 200, 400].map((m) => {
  const rows = DATA.filter((d) => d.distance === m);
  return { m, n: rows.length, avg: rows.reduce((a, d) => a + d.gapMs, 0) / rows.length };
});
console.log({ races: DATA.length, under, closest: closest.length, min: first, cm, byDistance });

const base = (n, body) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${C.text};background:${C.bg};-webkit-font-smoothing:antialiased;position:relative}
.wrap{position:absolute;left:72px;right:72px;top:64px;bottom:56px;display:flex;flex-direction:column}
.top,.foot{display:flex;justify-content:space-between;align-items:center;font-size:26px;color:${C.muted}}
.brand{display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600;color:${C.text}}
.foot{margin-top:auto}
h1{font-weight:600;letter-spacing:-.025em;line-height:1.03}
.acc{color:${C.accent}}.gold{color:${C.gold}}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.05em}
p{font-size:42px;line-height:1.35;color:${C.text2}}
.dots{display:grid;grid-template-columns:repeat(9,1fr);gap:22px;margin-top:64px}
.dots i{aspect-ratio:1;border-radius:50%;background:${C.panel};border:3px solid #23414f}
.dots i.on{background:${C.gold};border-color:${C.gold}}
.row{display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;padding:22px 0;border-bottom:2px solid rgba(255,255,255,.1)}
.row b{font-size:40px;font-weight:600}.row span{display:block;font-size:30px;color:${C.muted};margin-top:4px}
.row .mono{font-size:66px;color:${C.gold}}
.bar{display:grid;grid-template-columns:170px 1fr;gap:24px;align-items:center;margin-top:54px}
.bar b{font-size:48px;font-weight:600}
.bar div{display:flex;align-items:center;gap:22px;font-size:50px}
.bar i{display:block;height:74px;border-radius:10px;background:${C.accent}}
.bar:first-of-type i{background:${C.gold}}
.rope{height:14px;border-radius:7px;background:repeating-linear-gradient(90deg,#e9eef3 0 34px,#c8323c 34px 68px,#e9eef3 68px 102px,#1f5fae 102px 136px)}
</style><body><div class="wrap"><div class="top"><span class="brand">${logoSvg(46)}Kulvar360</span><span class="mono" style="letter-spacing:0">${n}/5</span></div>${body}
<div class="foot"><span>@kulvar.360</span><span>Kaynak: TYF canlı sonuçlar</span></div></div></body></html>`;

const NAME = { K: 'Kızlar', E: 'Erkekler' };
const max = Math.max(...byDistance.map((d) => d.avg));
const slides = [
  base(1, `<h1 style="font-size:92px;margin-top:96px">Altınla gümüş<br>arası</h1>
    <div class="mono gold" style="font-size:372px;font-weight:500;line-height:1;margin:36px 0 10px -16px">${sec(first.gapMs)}</div>
    <h1 style="font-size:92px">saniye</h1><div class="rope" style="margin:56px 0 40px"></div>
    <p>11-12 Yaş Türkiye Finali’nde ${DATA.length} bireysel yarışın farkını hesapladık. Kaydır →</p>`),
  base(2, `<h1 style="font-size:84px;margin-top:72px">${DATA.length} yarışın <span class="gold">${under}’sinde</span><br>fark 1 saniyeden az</h1>
    <div class="dots">${DATA.map((_, i) => `<i class="${i < under ? 'on' : ''}"></i>`).join('')}</div>
    <p style="margin-top:48px">Her nokta bir yarış. Yarısında altınla gümüş arasında 1 saniye bile yok.</p>`),
  base(3, `<h1 style="font-size:80px;margin-top:60px">En dar <span class="gold">${closest.length}</span> fark</h1><div style="margin-top:22px">
    ${closest.map((d) => `<div class="row"><div><b>${d.distance} m ${d.stroke}</b><span>${NAME[d.gender]} · ${d.age} yaş</span></div><div class="mono">${sec(d.gapMs)}</div></div>`).join('')}</div>
    <p style="font-size:36px;margin-top:28px">${sec(first.gapMs)} saniye, o yarışın ortalama hızıyla yaklaşık <strong class="acc">${cm} cm</strong>.</p>`),
  base(4, `<h1 style="font-size:84px;margin-top:72px">Mesafe uzadıkça<br><span class="acc">fark açılıyor</span></h1>
    <p style="margin-top:24px">Altınla gümüş arasındaki ortalama fark</p>
    ${byDistance.map((d) => `<div class="bar"><b>${d.m} m</b><div><i style="width:${Math.max(22, (d.avg / max) * 500)}px"></i><span class="mono">${sec(d.avg)} sn</span></div></div>`).join('')}
    <p style="font-size:32px;margin-top:56px;color:${C.muted}">Yarış sayısı: ${byDistance.map((d) => `${d.m} m ${d.n}`).join(' · ')}</p>`),
  base(5, `<h1 style="font-size:104px;margin-top:130px">O salise<br>en çok nerede<br><span class="gold">kazanılır?</span></h1>
    <div style="margin-top:72px;font-size:62px;font-weight:600;line-height:1.55"><div><span class="acc">A</span>&ensp;Çıkış</div><div><span class="acc">B</span>&ensp;Dönüş</div><div><span class="acc">C</span>&ensp;Varış</div></div>
    <p style="margin-top:56px">Cevabını yorumlara yaz.<br>Sonra takım arkadaşına gönder, o ne diyecek?</p>`),
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const [i, html] of slides.entries()) {
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => { const w = document.querySelector('.wrap'); return { y: w.scrollHeight - w.clientHeight, x: document.documentElement.scrollWidth - innerWidth }; });
  if (overflow.y > 0 || overflow.x > 0) throw new Error(`Görsel ${i + 1} taşıyor: ${JSON.stringify(overflow)}`);
  await page.screenshot({ path: resolve(OUT, `salise-${i + 1}.png`) });
}
await browser.close();
console.log('5 görsel hazır');
