// TYF Arena 11-12 Yaş UGL Türkiye Finali (Ankara, 26-29.11.2026): dört günün bütün birincileri, 8 görsellik kaydırmalı gönderi.
// Veri final-genel-veri.json içindedir: canli.tyf.gov.tr/live/2026/1005890 resmi sonuç PDF'lerinden (42 yarış) otomatik çıkarıldı.
// Sporcular 11-12 yaşında olduğu için veride ve görsellerde ad yoktur. Altın sayısı resmi takım sıralaması değildir.
// Kullanım: node scripts/tanitim/final-genel.mjs   (çıktı: tanitim-videolari/sosyal-medya/gonderiler/final-genel-1..8.png)
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { URL_TEXT, icon, logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'gonderiler');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1350; const SLIDES = 8;
const C = { bg: '#0c1016', panel: '#12171f', line: '#232b36', text: '#e9eef3', text2: '#b3bdc8', muted: '#8b96a4', accent: '#27c4d8', accentInk: '#032026', accentText: '#4fd3e4', gold: '#e3b341', pool: '#0d4f62' };
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([400, 500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');

// { gender: 'K'|'E', age, relay, event, club, time }
const DATA = JSON.parse(readFileSync(new URL('./final-genel-veri.json', import.meta.url), 'utf8'));
const golds = new Map();
DATA.forEach((d) => golds.set(d.club, (golds.get(d.club) ?? 0) + 1));
const groups = [...new Set(golds.values())].sort((a, b) => b - a)
  .map((n) => [n, [...golds].filter(([, g]) => g === n).map(([c]) => c).sort((a, b) => a.localeCompare(b, 'tr'))]);

const base = (body) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",system-ui,sans-serif;color:${C.text};background:${C.bg};-webkit-font-smoothing:antialiased;position:relative}
.wrap{position:absolute;left:60px;right:60px;top:60px;bottom:52px;display:flex;flex-direction:column}
.top,.foot{display:flex;justify-content:space-between;align-items:center;font-size:24px;color:${C.muted}}
.foot{margin-top:auto;padding-top:16px}
.brand{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:600;color:${C.text}}
h1{font-weight:600;letter-spacing:-.025em;line-height:1}
h2{font-weight:600;font-size:60px;letter-spacing:-.02em;line-height:1.05;margin-top:32px}
.acc{color:${C.accentText}}.gold{color:${C.gold}}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums}
.meta{font-size:27px;color:${C.text2};margin-top:12px;line-height:1.35}
.chip{display:inline-flex;align-items:center;gap:12px;border-radius:10px;background:${C.panel};border:1px solid ${C.line};color:${C.text2};font-size:28px;padding:12px 20px}
.pool{position:absolute;left:0;right:0;background:${C.pool};background-image:linear-gradient(rgba(255,255,255,.06) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.06) 2px,transparent 2px);background-size:56px 56px}
.rope{position:absolute;height:9px;left:0;width:100%;background:repeating-linear-gradient(90deg,#e9eef3 0 26px,#c8323c 26px 52px,#e9eef3 52px 78px,#1f5fae 78px 104px);opacity:.85}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:26px}
.win{background:${C.panel};border:1px solid ${C.line};border-radius:16px;padding:21px 20px;min-width:0}
.relay{gap:9px;margin-top:18px}.relay .win{padding:10px 18px}.relay .ev{font-size:23px;white-space:nowrap}.relay .t{font-size:29px}.relay .club{font-size:27px;margin-top:3px}
.nb{white-space:nowrap}
.win .row{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.win .ev{font-size:25px;color:${C.text2}}
.win .t{font-family:"PlexMono",monospace;font-size:34px;color:${C.accentText}}
.win .club{font-size:29px;font-weight:600;line-height:1.15;margin-top:6px}
.grp{display:grid;grid-template-columns:130px 1fr;gap:24px;align-items:center;padding:24px 0;border-bottom:1px solid ${C.line}}
.grp .n{font-family:"PlexMono",monospace;color:${C.gold};font-size:54px;display:flex;align-items:center;gap:12px;line-height:1}
.grp .c{font-size:32px;line-height:1.35}
.hero{display:grid;grid-template-columns:1fr auto;align-items:center;border-radius:20px;padding:26px 34px;margin-top:24px;border:1px solid rgba(227,179,65,.45);background:rgba(227,179,65,.08)}
.pill{display:inline-flex;align-items:center;gap:14px;border-radius:12px;font-weight:600;background:${C.accent};color:${C.accentInk};font-size:36px;padding:22px 34px}
</style><body>${body}</body></html>`;

const medal = (s) => icon('Medal', s, C.gold, 1.9);
const top = (n) => `<div class="top"><span class="brand">${logoSvg(44)}Kulvar360</span><span class="mono">${n}/${SLIDES}</span></div>`;
const foot = '<div class="foot"><span>@kulvar.360</span><span>Kaynak: TYF canlı sonuçlar</span></div>';
const pool = (y, h, gap) => `<div class="pool" style="top:${y}px;height:${h}px">${[1, 2, 3].map((i) => `<div class="rope" style="top:${i * gap}px"></div>`).join('')}</div>`;
const card = (d, label = d.event) => `<div class="win"><div class="row"><span class="ev">${label}</span><span class="t">${d.time}</span></div><div class="club">${d.club}</div></div>`;
const STROKES = ['serbest', 'kurbağalama', 'sırtüstü', 'kelebek', 'karışık'];
const order = (a, b) => STROKES.findIndex((s) => a.event.includes(s)) - STROKES.findIndex((s) => b.event.includes(s)) || parseInt(a.event, 10) - parseInt(b.event, 10);
const winners = (n, gender, age) => base(`<div class="wrap">${top(n)}
  <h2>${gender === 'K' ? 'Kızlar' : 'Erkekler'} <span class="acc">${age} yaş</span> birincileri</h2>
  <div class="grid">${DATA.filter((d) => !d.relay && d.gender === gender && d.age === age).sort(order).map((d) => card(d)).join('')}</div>${foot}</div>`);

// Eşit dereceyle birinci olan kulüpler tek kartta gösterilir; sayımda ikisi de birinci sayılır.
const relays = Object.values(DATA.filter((d) => d.relay).reduce((m, d) => {
  const k = `${d.gender}${d.age}${d.event}`;
  return { ...m, [k]: m[k] ? { ...m[k], club: [m[k].club, d.club].sort((a, b) => a.localeCompare(b, 'tr')).join(' · ') } : d };
}, {}));
const hero = groups[0];
const slides = [
  base(`${pool(890, 460, 115)}<div class="wrap">${top(1)}
    <span class="chip" style="margin-top:84px;align-self:flex-start">${icon('MapPin', 30, C.accentText, 1.75)}Ankara · 26-29 Kasım 2026</span>
    <h1 style="font-size:122px;margin-top:40px">Türkiye Finali<br><span class="acc">birincileri</span></h1>
    <div style="display:flex;align-items:center;gap:24px;margin-top:48px">${medal(88)}<span class="mono gold" style="font-size:116px;line-height:1">${DATA.length}</span><span style="font-size:36px;color:${C.text2};line-height:1.3">birincilik<br>${golds.size} kulüp · 4 gün</span></div>
    <p style="margin-top:auto;font-size:32px;position:relative;display:flex;align-items:center;gap:12px">11-12 Yaş UGL · Kaydır, kulübünü bul ${icon('ArrowRight', 32, C.accentText, 2)}</p></div>`),
  base(`<div class="wrap">${top(2)}<h2>Kulüplerin <span class="gold">birincilikleri</span></h2>
    <p class="meta">Bireysel ve bayrak birinciliklerinin sayısı. Resmî takım sıralaması değildir.</p>
    <div class="hero"><div><div style="font-size:27px;color:${C.text2}">En çok birincilik</div><div style="font-size:54px;font-weight:600;margin-top:4px">${hero[1].join(' · ')}</div></div><div class="mono gold" style="font-size:104px;line-height:1;display:flex;align-items:center;gap:18px">${medal(72)}${hero[0]}</div></div>
    <div style="margin-top:12px">${groups.slice(1).map(([n, clubs]) => `<div class="grp"><span class="n">${medal(40)}${n}</span><span class="c">${clubs.map((c, i) => `<span class="nb">${c}${i < clubs.length - 1 ? ' ·' : ''}</span>`).join(' ')}</span></div>`).join('')}</div>${foot}</div>`),
  winners(3, 'K', 11), winners(4, 'K', 12), winners(5, 'E', 11), winners(6, 'E', 12),
  base(`<div class="wrap">${top(7)}<h2>Bayrak <span class="acc">birincileri</span></h2>
    <p class="meta">Erkekler 11 yaş 4×50 m karışıkta iki kulüp eşit dereceyle birinci.</p>
    <div class="grid relay">${['K', 'E'].flatMap((g) => relays.filter((d) => d.gender === g).sort((a, b) => a.age - b.age || a.event.localeCompare(b.event, 'tr')).map((d) => card(d, `${g === 'K' ? 'Kız' : 'Erkek'} ${d.age} · ${d.event.replace(' m ', ' ')}`))).join('')}</div>${foot}</div>`),
  base(`${pool(960, 390, 98)}<div class="wrap">${top(8)}
    <h1 style="font-size:98px;margin-top:110px">Tebrikler<br><span class="acc">şampiyonlar</span></h1>
    <p class="meta" style="font-size:38px;line-height:1.4;margin-top:34px">Finalde yarışan bütün sporcuları, antrenörleri, aileleri ve kulüpleri kutlarız.</p>
    <div style="margin-top:48px"><span class="pill">${icon('ArrowRight', 36, C.accentInk, 2.2)}${URL_TEXT}</span></div>
    <p style="margin-top:28px;font-size:32px;color:${C.text2}">Yüzme kulüplerine 2 hafta ücretsiz deneme</p></div>`),
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const [i, html] of slides.entries()) {
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const bad = await page.evaluate(([w, h]) => [...document.querySelectorAll('.wrap *')].some((e) => { const r = e.getBoundingClientRect(); return r.bottom > h - 40 || r.right > w - 40; })
    || [...document.querySelectorAll('.ev,.t')].some((e) => e.getClientRects().length > 1 || e.getBoundingClientRect().height > 60), [W, H]);
  if (bad) console.log(`TASMA: ${i + 1}. görsel`);
  await page.screenshot({ path: resolve(OUT, `final-genel-${i + 1}.png`) });
}
await browser.close();
console.log(groups.map(([n, c]) => `${n}: ${c.join(', ')}`).join('\n'));
console.log(`toplam ${DATA.length}, kulüp ${golds.size}`);
