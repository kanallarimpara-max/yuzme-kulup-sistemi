// 4 tek görsel post + 2 carousel (1080x1350, 4:5). Havuz Reels'leriyle aynı görsel dil: lacivert zemin, su bandı, kulvar ipi.
// Kurallar: World Aquatics yüzme kuralları (SW 5.3, 6.3, 8.5: çıkış ve dönüş sonrası 15 m). Diğer içerikler genel antrenman bilgisidir.
// Kullanım: node scripts/tanitim/gonderi-paket.mjs  → tanitim-videolari/sosyal-medya/gonderiler/paket-<ad>-<n>.jpg
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'gonderiler');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1350; const INK = '#2fd0e3'; const GOLD = '#f2c14e'; const RED = '#e30a17';
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)]).join('');

const water = (top, h) => `<svg style="position:absolute;left:0;top:${top}px" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}">
  <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa6d6"/><stop offset="1" stop-color="#0b78ad"/></linearGradient>
  <filter id="cs" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 1.25"/></filter>
  <pattern id="rp" width="30" height="18" patternUnits="userSpaceOnUse"><rect width="30" height="18" fill="#f4f7f9"/><rect x="15" width="15" height="18" fill="${RED}"/></pattern></defs>
  <rect width="${W}" height="${h}" fill="url(#wg)"/><rect width="${W}" height="${h}" filter="url(#cs)" opacity=".2"/>
  <rect y="0" width="${W}" height="10" fill="${INK}"/>${[0.34, 0.72].map((f) => `<rect y="${h * f}" width="${W}" height="18" fill="url(#rp)"/>`).join('')}</svg>`;

const page = (body, { n, total, foot = '', band = true }) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;color:#fff;background:#0f1d29;position:relative;-webkit-font-smoothing:antialiased}
.top{position:absolute;left:80px;right:80px;top:64px;display:flex;justify-content:space-between;align-items:center;font-size:30px;font-weight:600}
.top .b{display:flex;align-items:center;gap:14px}.top .p{color:rgba(255,255,255,.55);font-size:28px;font-weight:500}
.kicker{display:inline-block;background:${INK};color:#0f1d29;padding:8px 20px 12px;border-radius:12px;font-size:30px;font-weight:600}
h1{font-weight:600;letter-spacing:-.035em;line-height:1}
p{line-height:1.35}
.foot{position:absolute;left:80px;right:80px;bottom:52px;font-size:24px;color:rgba(255,255,255,.6)}
.card{background:rgba(255,255,255,.06);border-radius:26px;padding:28px 32px}
.num{font-variant-numeric:tabular-nums}
</style><body>${band ? water(H - 190, 190) : ''}
<div class="top"><span class="b">${logoSvg(44)}Kulvar360</span><span class="p">${total > 1 ? `${n}/${total}` : '@kulvar.360'}</span></div>
${body}
${foot ? `<p class="foot" style="${band ? 'bottom:214px' : ''}">${foot}</p>` : ''}</body></html>`;

const POSTS = {
  kural15: [{ foot: 'Kurbağalamada kural farklıdır. Kaynak: World Aquatics yüzme kuralları.', body: `
    <div style="position:absolute;left:80px;top:170px"><span class="kicker">Bunu bilen yüzücü</span></div>
    <h1 style="position:absolute;left:80px;right:80px;top:260px;font-size:112px">Su altında<br>en fazla <span style="color:${INK}">15 metre.</span></h1>
    <svg style="position:absolute;left:80px;top:560px" width="920" height="200" viewBox="0 0 920 200">
      <rect width="920" height="200" rx="24" fill="#0b78ad"/><rect width="920" height="40" rx="0" fill="#1aa6d6" opacity=".7"/>
      <rect x="0" y="0" width="16" height="200" fill="#cfd8de"/>
      <line x1="${16 + 904 * 0.6}" y1="0" x2="${16 + 904 * 0.6}" y2="200" stroke="${RED}" stroke-width="8" stroke-dasharray="16 10"/>
      <text x="${16 + 904 * 0.6 + 14}" y="80" font-size="34" font-weight="600" fill="#fff" font-family="Plex">15 m</text>
      <path d="M40 120 C 160 150, 300 150, ${16 + 904 * 0.6 - 30} 46" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="4 14" stroke-linecap="round"/>
      <circle cx="${16 + 904 * 0.6 - 30}" cy="46" r="18" fill="${INK}"/>
      <text x="40" y="186" font-size="26" fill="rgba(255,255,255,.8)" font-family="Plex">Duvar</text></svg>
    <p style="position:absolute;left:80px;right:80px;top:810px;font-size:40px">Serbest, sırtüstü ve kelebekte çıkıştan ve her dönüşten sonra başın en geç <b>15. metrede</b> suyun yüzeyine çıkması gerekir. Bu çizgiyi su altında geçen yüzücü diskalifiye olur.</p>` }],
  sozluk: [{ foot: 'Kaydet, ilk yarış gününde işine yarar.', body: `
    <div style="position:absolute;left:80px;top:160px"><span class="kicker">Yeni yüzücü velisine</span></div>
    <h1 style="position:absolute;left:80px;top:240px;font-size:104px">Tribün sözlüğü</h1>
    <div style="position:absolute;left:80px;right:80px;top:400px;display:grid;grid-template-columns:1fr 1fr;gap:18px">
    ${[['Seçme', 'Sabah yüzülen eleme yarışları.'], ['Final', 'Seçmelerde en iyi derece yapanların yarışı.'], ['DQ', 'Diskalifiye. Kural ihlali var, derece sayılmaz.'], ['Ara derece', 'Yarışın ortasında alınan süre, örneğin 50. metrede.'], ['Baraj', 'Bir yarışa katılmak için yapılması gereken süre.'], ['Kısa kulvar', '25 metrelik havuz. Uzun kulvar 50 metredir.']]
    .map(([a, b]) => `<div class="card"><p style="font-size:40px;font-weight:600;color:${INK}">${a}</p><p style="font-size:29px;margin-top:8px">${b}</p></div>`).join('')}</div>` }],
  canta: [{ foot: 'Kaydet, sabah evden çıkmadan bir bak.', body: `
    <div style="position:absolute;left:80px;top:160px"><span class="kicker">Antrenmandan önce</span></div>
    <h1 style="position:absolute;left:80px;top:240px;font-size:100px">Çantada olması<br>gereken 7 şey</h1>
    <div style="position:absolute;left:80px;right:80px;top:480px">
    ${[['Mayo', ''], ['Bone', ''], ['Gözlük', 've yedeği, kayış her zaman en kötü anda kopar'], ['Havlu', ''], ['Terlik', 'havuz kenarında kaymamak için'], ['Su şişesi', 'suyun içinde de terlenir'], ['Ara öğün', 'muz, kuru meyve ya da sandviç']]
    .map(([a, b], i) => `<div style="display:flex;align-items:baseline;gap:22px;padding:13px 0;border-bottom:2px solid rgba(255,255,255,.08)"><span class="num" style="font-size:36px;font-weight:600;color:${INK};width:40px">${i + 1}</span><span style="font-size:42px;font-weight:600">${a}</span><span style="font-size:28px;color:rgba(255,255,255,.65)">${b}</span></div>`).join('')}</div>` }],
  tanitim: [{ body: `
    <h1 style="position:absolute;left:80px;right:80px;top:170px;font-size:90px">Kulübün<br>defterle değil,<br><span style="color:${INK}">tek uygulamayla<br>döner.</span></h1>
    <div style="position:absolute;left:80px;right:80px;top:610px;display:grid;gap:6px">
    ${[['Yoklama', 'tek dokunuşla'], ['Aidat ve taksit', 'kim ödedi, kim gecikti'], ['TYF canlı sonuçları', 'yalnız kendi kulübün'], ['Kronometre', '4 kulvar tek ekranda'], ['Ön kayıt', 'velinin doldurduğu linkle']]
    .map(([a, b]) => `<div style="display:flex;justify-content:space-between;align-items:baseline;padding:12px 0;border-bottom:2px solid rgba(255,255,255,.08)"><span style="font-size:40px;font-weight:600">${a}</span><span style="font-size:28px;color:rgba(255,255,255,.65)">${b}</span></div>`).join('')}</div>
    <div style="position:absolute;left:80px;right:80px;top:1010px;background:${INK};color:#0f1d29;border-radius:24px;padding:18px 30px 22px"><p style="font-size:38px;font-weight:600">2 hafta ücretsiz dene · DM'den DENEME yaz</p><p style="font-size:26px;margin-top:4px">Web, Android ve Windows’ta çalışır.</p></div>` }],
};

const hata = [
  ['Başı fazla kaldırmak', 'Nefeste çene suya yakın kalır, bakış aşağı ve hafif ileridir.'],
  ['Kolları göğsün gerisine çekmek', 'Çekiş omuz hizasında biter. Eller göğsün önünde birleşip hemen ileri uzanır.'],
  ['Ayakları düz vurmak', 'Ayak bilekleri dışa döner. İtiş ayak tabanı ve iç kısımla yapılır.'],
  ['Süzülmeyi kısa kesmek', 'Her vuruştan sonra kollar uzanmış, vücut düz, kısa bir süzülme gelir.'],
  ['Kol ve bacağı aynı anda yapmak', 'Sıra hep aynıdır: çek, nefes al, vur, süzül.'],
];
const sezon = [
  ['Eylül', 'Sezon açılır', 'Test yüzmeleriyle başlangıç dereceleri alınır.'],
  ['Ekim – Kasım', 'Temel dönem', 'Bol metre, teknik ve dayanıklılık.'],
  ['Aralık – Ocak', 'İlk yarışlar', 'Kısa kulvar yarışlarında sezonun ilk sınavı.'],
  ['Şubat – Mart', 'Hız dönemi', 'Setler kısalır, tempo artar.'],
  ['Nisan – Haziran', 'Büyük yarışlar', 'Şampiyonalar ve baraj dereceleri.'],
  ['Temmuz – Ağustos', 'Dinlenme', 'Vücut toparlanır, yeni sezona hazırlık başlar.'],
];
const CAROUSELS = {
  kurbagalama: [
    { body: `<div style="position:absolute;left:80px;top:200px"><span class="kicker">Antrenörden not</span></div>
      <h1 style="position:absolute;left:80px;right:80px;top:300px;font-size:126px">Kurbağalamada<br>en sık<br><span style="color:${INK}">5 hata</span></h1>
      <p style="position:absolute;left:80px;top:860px;font-size:40px;font-weight:600">Kaydır, hangisini yapıyorsun? →</p>` },
    ...hata.map(([a, b], i) => ({ body: `<p class="num" style="position:absolute;left:68px;top:150px;font-size:300px;font-weight:600;color:${INK};line-height:1">${i + 1}</p>
      <h1 style="position:absolute;left:80px;right:80px;top:500px;font-size:84px">${a}</h1>
      <div class="card" style="position:absolute;left:80px;right:80px;top:780px;border-left:10px solid ${INK}"><p style="font-size:30px;font-weight:600;color:${INK}">Doğrusu</p><p style="font-size:40px;margin-top:10px">${b}</p></div>` })),
    { body: `<h1 style="position:absolute;left:80px;right:80px;top:260px;font-size:110px">Hepsini birden<br>düzeltme.</h1>
      <p style="position:absolute;left:80px;right:80px;top:540px;font-size:46px">Her antrenmanda birine odaklan. Antrenörüne hangisinden başlaman gerektiğini sor.</p>
      <p style="position:absolute;left:80px;right:80px;top:820px;font-size:40px;font-weight:600;color:${INK}">Kaydet, bir sonraki antrenmanda dene.</p>` },
  ],
  sezon: [
    { body: `<div style="position:absolute;left:80px;top:200px"><span class="kicker">Velisi için rehber</span></div>
      <h1 style="position:absolute;left:80px;right:80px;top:300px;font-size:140px">Bir yüzücünün<br>sezonu:<br><span style="color:${INK}">6 durak</span></h1>
      <p style="position:absolute;left:80px;top:860px;font-size:40px;font-weight:600">Kaydır →</p>` },
    ...sezon.map(([m, a, b], i) => ({ body: `
      <div style="position:absolute;left:80px;right:80px;top:180px;display:flex;gap:10px">${sezon.map((_, j) => `<span style="flex:1;height:10px;border-radius:5px;background:${j <= i ? INK : 'rgba(255,255,255,.15)'}"></span>`).join('')}</div>
      <p style="position:absolute;left:80px;top:270px;font-size:44px;font-weight:600;color:${INK}">${m}</p>
      <h1 style="position:absolute;left:80px;right:80px;top:360px;font-size:130px">${a}</h1>
      <p style="position:absolute;left:80px;right:80px;top:560px;font-size:50px">${b}</p>` })),
    { body: `<h1 style="position:absolute;left:80px;right:80px;top:240px;font-size:104px">Her durağın<br>derecesi<br><span style="color:${INK}">kayıtta.</span></h1>
      <p style="position:absolute;left:80px;right:80px;top:620px;font-size:44px">Kulvar360 ile yoklama, yarış sonuçları ve dereceler tek yerde.</p>
      <div style="position:absolute;left:80px;right:80px;top:820px;background:${INK};color:#0f1d29;border-radius:24px;padding:20px 30px 24px"><p style="font-size:40px;font-weight:600">Kulübün için 2 hafta ücretsiz · DENEME yaz</p></div>`, foot: 'Takvim kulübe ve yaş grubuna göre değişir.' },
  ],
};

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const pg = await browser.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => { throw e; });
const all = { ...POSTS, ...CAROUSELS };
for (const [name, slides] of Object.entries(all)) {
  for (const [i, s] of slides.entries()) {
    await pg.setContent(page(s.body, { n: i + 1, total: slides.length, foot: s.foot }));
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: resolve(OUT, `paket-${name}-${i + 1}.jpg`), type: 'jpeg', quality: 92 });
  }
}
await browser.close();
console.log(OUT);
