// Lacivert "paket" gönderilerinin profil ızgarasındaki degrade tarza (icerik.mjs) çevrilmiş sürümleri. 1080x1350.
// Kullanım: node scripts/tanitim/degrade-paket.mjs [ad...]  → tanitim-videolari/sosyal-medya/gonderiler/degrade-<ad>-<n>.png
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { BRAND, URL_TEXT, icon, logoSvg } from './motor.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'gonderiler');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1350;
const T = ['#3ff0ff', '#4b6bff']; const P = ['#ff9ad5', '#9a7bff']; const C = ['#b8ff5c', '#14c9a2'];

const page = (body, accent = T) => `<!doctype html><html lang="tr"><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Segoe UI",system-ui,sans-serif;color:#f2fbff;-webkit-font-smoothing:antialiased;position:relative;
background:radial-gradient(900px 600px at 85% 8%,${accent[0]}44,transparent 60%),radial-gradient(900px 700px at 5% 100%,${accent[1]}55,transparent 60%),linear-gradient(165deg,#061a2e,#08243f 55%,#0b1640)}
.lanes{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 178px,rgba(120,220,255,.05) 178px 181px)}
.wrap{position:absolute;left:84px;right:84px;top:96px;bottom:96px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:18px;font-weight:900;font-size:40px;letter-spacing:-.01em}
.kicker{display:inline-flex;align-items:center;gap:12px;font-size:28px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:${accent[0]}}
h1{font-size:96px;line-height:1.02;font-weight:900;letter-spacing:-.02em}
h2{font-size:64px;line-height:1.08;font-weight:900;letter-spacing:-.01em}
.hl{background:linear-gradient(90deg,${accent[0]},${accent[1]});-webkit-background-clip:text;color:transparent}
.sub{font-size:36px;line-height:1.4;font-weight:600;color:#cfe3ee}
.card{background:rgba(255,255,255,.06);border:1px solid rgba(160,230,255,.18);border-radius:30px;padding:26px 32px}
.row{display:flex;gap:24px;align-items:center}
.num{flex:none;width:68px;height:68px;border-radius:20px;display:grid;place-items:center;font-size:36px;font-weight:900;color:#03101e;background:linear-gradient(135deg,${accent[0]},${accent[1]})}
.ic{flex:none;width:68px;height:68px;border-radius:20px;display:grid;place-items:center;background:linear-gradient(135deg,${accent[0]},${accent[1]})}
.pill{display:inline-flex;align-items:center;gap:12px;border-radius:99px;font-weight:800;font-size:32px;padding:16px 34px;color:#03101e;background:linear-gradient(90deg,${accent[0]},${accent[1]})}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:700;color:#9fc3d6}
.swipe{font-size:28px;font-weight:800;color:${accent[0]}}
.big{font-size:240px;line-height:1;font-weight:900}
</style><body><div class="lanes"></div><div class="wrap">${body}</div></body></html>`;

const brand = `<div class="brand">${logoSvg(64)}<span>${BRAND}</span></div>`;
const foot = (n, total, last = false) => `<div class="foot"><span>@kulvar.360</span>${last ? `<span>${URL_TEXT}</span>` : `<span class="swipe">Kaydır → ${n}/${total}</span>`}</div>`;
const single = `<div class="foot"><span>@kulvar.360</span><span>${URL_TEXT}</span></div>`;
const item = (lead, title, text) => `<div class="card row">${lead}<div><div style="font-size:38px;font-weight:850">${title}</div>${text ? `<div class="sub" style="font-size:28px;margin-top:4px">${text}</div>` : ''}</div></div>`;
const num = (n) => `<div class="num">${n}</div>`;
const ic = (name) => `<div class="ic">${icon(name, 38, '#03101e', 2.4)}</div>`;
const list = (items, top = 44, gap = 20) => `<div style="display:grid;gap:${gap}px;margin-top:${top}px">${items.join('')}</div>`;
const kick = (name, text) => `<div class="kicker">${icon(name, 30, 'currentColor', 2.4)}${text}</div>`;

const SETS = {};

SETS.tanitim = [page(`${brand}<div style="margin-top:44px">${kick('Waves', 'Yüzme kulüpleri için')}
  <h1 style="margin-top:20px;font-size:74px">Kulübün defterle değil,<br><span class="hl">tek uygulamayla</span> döner.</h1></div>${list([
  item(ic('ClipboardCheck'), 'Yoklama', 'Tek dokunuşla'),
  item(ic('Wallet'), 'Aidat ve taksit', 'Kim ödedi, kim gecikti'),
  item(ic('Radio'), 'TYF canlı sonuçları', 'Yalnız kendi kulübün'),
  item(ic('Timer'), 'Kronometre', '4 kulvar tek ekranda'),
], 30, 12)}<div style="margin-top:26px"><span class="pill">${icon('Sparkles', 32, '#03101e', 2.4)}2 hafta ücretsiz · DM'den DENEME yaz</span></div>${single}`)];

SETS.canta = [page(`${brand}<div style="margin-top:60px">${kick('Backpack', 'Antrenmandan önce')}
  <h1 style="margin-top:24px;font-size:84px">Çantada olması<br>gereken <span class="hl">7 şey</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:40px">${[
  ['1', 'Mayo', ''], ['2', 'Bone', ''], ['3', 'Gözlük', 've yedeği'], ['4', 'Havlu', ''], ['5', 'Terlik', 'kaymamak için'], ['6', 'Su şişesi', 'suda da terlenir'], ['7', 'Ara öğün', 'muz, kuru meyve'],
].map(([n, a, b]) => `<div class="card row" style="padding:20px 24px">${num(n)}<div><div style="font-size:36px;font-weight:850">${a}</div>${b ? `<div class="sub" style="font-size:24px">${b}</div>` : ''}</div></div>`).join('')}</div>
  <p class="sub" style="margin-top:30px;font-size:30px">Kaydet, sabah evden çıkmadan bir bak.</p>${single}`, P)];

SETS.sozluk = [page(`${brand}<div style="margin-top:60px">${kick('BookOpen', 'Yeni yüzücü velisine')}
  <h1 style="margin-top:24px">Tribün <span class="hl">sözlüğü</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:44px">${[
  ['Seçme', 'Sabah yüzülen eleme yarışları.'], ['Final', 'Seçmelerde en iyi derece yapanların yarışı.'], ['DQ', 'Diskalifiye. Kural ihlali var, derece sayılmaz.'], ['Ara derece', 'Yarışın ortasında alınan süre, örneğin 50. metrede.'], ['Baraj', 'Bir yarışa katılmak için yapılması gereken süre.'], ['Kısa kulvar', '25 metrelik havuz. Uzun kulvar 50 metredir.'],
].map(([a, b]) => `<div class="card"><div class="hl" style="font-size:40px;font-weight:900">${a}</div><div class="sub" style="font-size:27px;margin-top:8px;line-height:1.3">${b}</div></div>`).join('')}</div>
  <p class="sub" style="margin-top:30px;font-size:30px">Kaydet, ilk yarış gününde işine yarar.</p>${single}`, P)];

SETS.kural15 = [page(`${brand}<div style="margin-top:80px">${kick('Ruler', 'Bunu bilen yüzücü')}
  <h1 style="margin-top:24px">Su altında<br>en fazla <span class="hl">15 metre.</span></h1></div>
  <svg style="margin-top:50px" width="912" height="190" viewBox="0 0 912 190"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${T[0]}"/><stop offset="1" stop-color="${T[1]}"/></linearGradient></defs>
    <rect width="912" height="190" rx="28" fill="rgba(255,255,255,.06)" stroke="rgba(160,230,255,.25)"/><rect x="0" y="0" width="14" height="190" rx="7" fill="#cfe3ee"/>
    <line x1="560" y1="10" x2="560" y2="180" stroke="#ff5c7a" stroke-width="7" stroke-dasharray="14 10"/><text x="576" y="64" font-size="34" font-weight="800" fill="#fff" font-family="Segoe UI">15 m</text>
    <path d="M36 128 C 170 160, 330 160, 528 52" stroke="url(#g)" stroke-width="7" fill="none" stroke-dasharray="4 14" stroke-linecap="round"/><circle cx="528" cy="52" r="18" fill="${T[0]}"/>
    <text x="34" y="176" font-size="24" fill="#9fc3d6" font-family="Segoe UI">Duvar</text></svg>
  <p class="sub" style="margin-top:44px">Serbest, sırtüstü ve kelebekte çıkıştan ve her dönüşten sonra başın en geç <b style="color:#fff">15. metrede</b> suyun yüzeyine çıkması gerekir. Bu çizgiyi su altında geçen yüzücü diskalifiye olur.</p>
  <p class="sub" style="margin-top:20px;font-size:24px;color:#9fc3d6">Kurbağalamada kural farklıdır. Kaynak: World Aquatics yüzme kuralları.</p>${single}`)];

const hata = [
  ['Başı fazla kaldırmak', 'Nefeste çene suya yakın kalır, bakış aşağı ve hafif ileridir.'],
  ['Kolları göğsün gerisine çekmek', 'Çekiş omuz hizasında biter. Eller göğsün önünde birleşip hemen ileri uzanır.'],
  ['Ayakları düz vurmak', 'Ayak bilekleri dışa döner. İtiş ayak tabanı ve iç kısımla yapılır.'],
  ['Süzülmeyi kısa kesmek', 'Her vuruştan sonra kollar uzanmış, vücut düz, kısa bir süzülme gelir.'],
  ['Kol ve bacağı aynı anda yapmak', 'Sıra hep aynıdır: çek, nefes al, vur, süzül.'],
];
const HT = hata.length + 2;
SETS.kurbagalama = [
  page(`${brand}<div style="margin-top:150px">${kick('Timer', 'Antrenörden not')}
    <h1 style="margin-top:28px;font-size:118px">Kurbağalamada<br>en sık <span class="hl">5 hata</span></h1>
    <p class="sub" style="margin-top:36px">Kaydır, hangisini yapıyorsun?</p></div>${foot(1, HT)}`, C),
  ...hata.map(([a, b], i) => page(`${brand}<div style="margin-top:90px"><div class="big hl">${i + 1}</div>
    <h2 style="margin-top:20px;font-size:76px">${a}</h2>
    <div class="card" style="margin-top:44px;border-left:10px solid ${C[0]}"><div class="kicker">${icon('BadgeCheck', 30, 'currentColor', 2.4)}Doğrusu</div><div class="sub" style="margin-top:12px;font-size:38px;color:#f2fbff">${b}</div></div></div>${foot(i + 2, HT)}`, C)),
  page(`${brand}<div style="margin-top:150px"><h1>Hepsini birden<br><span class="hl">düzeltme.</span></h1>
    <p class="sub" style="margin-top:36px">Her antrenmanda birine odaklan. Antrenörüne hangisinden başlaman gerektiğini sor.</p></div>
    <div style="margin-top:56px"><span class="pill">${icon('Bookmark', 32, '#03101e', 2.4)}Kaydet, bir sonraki antrenmanda dene</span></div>${foot(HT, HT, true)}`, C),
];

const sezon = [
  ['Eylül', 'Sezon açılır', 'Test yüzmeleriyle başlangıç dereceleri alınır.'],
  ['Ekim – Kasım', 'Temel dönem', 'Bol metre, teknik ve dayanıklılık.'],
  ['Aralık – Ocak', 'İlk yarışlar', 'Kısa kulvar yarışlarında sezonun ilk sınavı.'],
  ['Şubat – Mart', 'Hız dönemi', 'Setler kısalır, tempo artar.'],
  ['Nisan – Haziran', 'Büyük yarışlar', 'Şampiyonalar ve baraj dereceleri.'],
  ['Temmuz – Ağustos', 'Dinlenme', 'Vücut toparlanır, yeni sezona hazırlık başlar.'],
];
const ST = sezon.length + 2;
const bar = (i) => `<div style="display:flex;gap:10px;margin-top:60px">${sezon.map((_, j) => `<span style="flex:1;height:10px;border-radius:5px;background:${j <= i ? `linear-gradient(90deg,${P[0]},${P[1]})` : 'rgba(255,255,255,.15)'}"></span>`).join('')}</div>`;
SETS.sezon = [
  page(`${brand}<div style="margin-top:150px">${kick('Heart', 'Velisi için rehber')}
    <h1 style="margin-top:28px;font-size:120px">Bir yüzücünün sezonu: <span class="hl">6 durak</span></h1></div>${foot(1, ST)}`, P),
  ...sezon.map(([m, a, b], i) => page(`${brand}${bar(i)}<div style="margin-top:110px"><div class="kicker">${icon('CalendarDays', 30, 'currentColor', 2.4)}${m}</div>
    <h1 style="margin-top:24px;font-size:116px">${a}</h1><p class="sub" style="margin-top:30px;font-size:44px">${b}</p></div>${foot(i + 2, ST)}`, P)),
  page(`${brand}<div style="margin-top:150px"><h1>Her durağın derecesi <span class="hl">kayıtta.</span></h1>
    <p class="sub" style="margin-top:36px">Kulvar360 ile yoklama, yarış sonuçları ve dereceler tek yerde. Takvim kulübe ve yaş grubuna göre değişir.</p></div>
    <div style="margin-top:56px"><span class="pill">${icon('Sparkles', 32, '#03101e', 2.4)}Kulübün için 2 hafta ücretsiz</span></div>${foot(ST, ST, true)}`, P),
];


SETS.kulvar = [page(`${brand}<div style="margin-top:60px">${kick('Waves', 'Hiç merak ettin mi?')}
  <h1 style="margin-top:24px">En hızlı yüzücü neden <span class="hl">4. kulvarda?</span></h1></div>
  <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:10px;margin-top:50px">${[1,2,3,4,5,6,7,8].map((k) => { const s = [4,5,3,6,2,7,1,8].indexOf(k) + 1; return `<div class="card" style="padding:18px 0;text-align:center;${s === 1 ? `background:linear-gradient(180deg,${T[0]}55,${T[1]}55)` : ''}"><div style="font-size:24px;color:#9fc3d6">Kulvar</div><div style="font-size:54px;font-weight:900">${k}</div><div class="hl" style="font-size:30px;font-weight:900;margin-top:6px">${s}.</div></div>`; }).join('')}</div>
  <p class="sub" style="margin-top:20px;font-size:26px;color:#9fc3d6">Alttaki sayı: giriş derecesine göre sıra.</p>
  <p class="sub" style="margin-top:30px">Seriler giriş derecesine göre dizilir. En hızlı yüzücü ortaya, sonrakiler sırayla 5, 3, 6, 2, 7, 1 ve 8. kulvara yerleşir. Ortada dalga daha azdır, rakipler iki yandan görülür.</p>
  <p class="sub" style="margin-top:18px;font-size:24px;color:#9fc3d6">8 kulvarlı havuz için. Kaynak: World Aquatics yüzme kuralları.</p>${single}`)];

SETS.start = [page(`${brand}<div style="margin-top:56px">${kick('Flag', 'Yarış başlarken')}
  <h1 style="margin-top:20px;font-size:84px">Starttan önce <span class="hl">4 adım</span></h1></div>
  <div style="display:grid;gap:14px;margin-top:30px">${[
  ['Kısa düdükler', 'Hazırlan. Eşofman çıkar, bone ve gözlük takılır.'],
  ['Uzun düdük', 'Çıkış bloğuna çık. Sırtüstünde suya gir.'],
  ['"Yerlerinize"', 'Hemen çıkış pozisyonu al ve hareketsiz kal.'],
  ['Sinyal', 'Herkes hareketsizken çıkış sinyali verilir.'],
].map(([a, b], i) => item(num(i + 1), a, b)).join('')}</div>
  <div class="card" style="margin-top:18px;border-color:#ff5c7a88"><div style="font-size:34px;font-weight:900;color:#ff9aac">Tek start kuralı</div><div class="sub" style="font-size:28px;margin-top:6px">Sinyalden önce çıkan yüzücü diskalifiye olur. İkinci şans yoktur.</div></div>
  <p class="sub" style="margin-top:18px;font-size:24px;color:#9fc3d6">Kaynak: World Aquatics yüzme kuralları.</p>${single}`, C)];

SETS.donus = [page(`${brand}<div style="margin-top:56px">${kick('Ruler', 'Dönüşte ve bitişte')}
  <h1 style="margin-top:24px">Duvara nasıl <span class="hl">dokunulur?</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:44px">${[
  ['Serbest', 'Vücudun herhangi bir yeri duvara değmesi yeterli.'],
  ['Sırtüstü', 'Herhangi bir yerle dokunulur. Bitişte yüzücü sırtüstü olmalı.'],
  ['Kurbağalama', 'İki el aynı anda ve ayrı ayrı duvara değmeli.'],
  ['Kelebek', 'İki el aynı anda ve ayrı ayrı duvara değmeli.'],
].map(([a, b]) => `<div class="card"><div class="hl" style="font-size:42px;font-weight:900">${a}</div><div class="sub" style="font-size:28px;margin-top:8px;line-height:1.3">${b}</div></div>`).join('')}</div>
  <p class="sub" style="margin-top:34px">Tek elle dokunulan kurbağalama veya kelebek dönüşü diskalifiye sebebidir. Karışıkta her stil kendi kuralıyla bitirilir.</p>
  <p class="sub" style="margin-top:18px;font-size:24px;color:#9fc3d6">Kaynak: World Aquatics yüzme kuralları.</p>${single}`, P)];

SETS.tahta = [page(`${brand}<div style="margin-top:56px">${kick('ClipboardList', 'Antrenör böyle yazar')}
  <h1 style="margin-top:20px;font-size:84px">Antrenman tahtası <span class="hl">nasıl okunur?</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:30px">${[
  ['4×50 @1:00', '4 tekrar 50 m. Her dakika başı çıkış, kalan süre dinlenme.'],
  ['20 sn ara', 'Her tekrardan sonra 20 saniye dinlenme.'],
  ['Desc 1-4', 'Her tekrar bir öncekinden hızlı.'],
  ['Pull', 'Pull buoy ile, yalnız kollar.'],
  ['Kick', 'Tahta ile, yalnız ayaklar.'],
  ['Drill', 'Teknik çalışması, hız değil.'],
  ['IM', 'Karışık: kelebek, sırtüstü, kurbağalama, serbest.'],
  ['Neg split', 'İkinci yarı ilk yarıdan hızlı.'],
].map(([a, b]) => `<div class="card" style="padding:22px 26px"><div class="hl" style="font-size:38px;font-weight:900">${a}</div><div class="sub" style="font-size:25px;margin-top:6px;line-height:1.3">${b}</div></div>`).join('')}</div>
  <p class="sub" style="margin-top:20px;font-size:30px">Kaydet, havuz kenarında çocuğuna sorabilirsin.</p>${single}`, C)];

SETS.altin = [page(`${brand}<div style="margin-top:70px">${kick('Medal', 'Pekin · Dünya Kısa Kulvar Şampiyonası')}
  <h1 style="margin-top:24px">Türkiye'nin <span class="hl">ilk altını.</span></h1></div>
  <div class="big hl" style="margin-top:56px;font-size:260px;letter-spacing:-.03em">25.14</div>
  <div style="font-size:52px;font-weight:900;margin-top:18px">Emre Sakçı</div>
  <p class="sub" style="margin-top:10px">Erkekler 50 m kurbağalama, 6 Aralık 2026</p>
  <p class="sub" style="margin-top:40px">Dünya Kısa Kulvar Şampiyonası tarihinde Türkiye'nin ilk altın madalyası. Pekin'de İstiklal Marşı çaldı.</p>
  <p class="sub" style="margin-top:18px;font-size:24px;color:#9fc3d6">Kaynak: World Aquatics, Türkiye Yüzme Federasyonu.</p>${single}`, ['#ffd36b', '#ff7a59'])];

SETS.kisauzun = [page(`${brand}<div style="margin-top:56px">${kick('Waves', 'Aynı mesafe, farklı havuz')}
  <h1 style="margin-top:22px;font-size:88px">Kısa kulvar mı, <span class="hl">uzun kulvar mı?</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:40px">
  <div class="card"><div class="hl" style="font-size:44px;font-weight:900">25 m havuz</div><div class="sub" style="font-size:28px;margin-top:6px">Kısa kulvar</div><div style="font-size:30px;font-weight:800;margin-top:22px">100 m = 4 boy</div><div class="sub" style="font-size:28px">3 dönüş</div></div>
  <div class="card"><div class="hl" style="font-size:44px;font-weight:900">50 m havuz</div><div class="sub" style="font-size:28px;margin-top:6px">Uzun kulvar (olimpik)</div><div style="font-size:30px;font-weight:800;margin-top:22px">100 m = 2 boy</div><div class="sub" style="font-size:28px">1 dönüş</div></div></div>
  <p class="sub" style="margin-top:34px">Her dönüşte duvardan itiş ve su altı hareketi hız kazandırır. Bu yüzden kısa kulvar dereceleri genellikle daha hızlıdır.</p>
  <p class="sub" style="margin-top:18px">Dereceyi kıyaslarken havuzu da yaz: <b style="color:#fff">25 m</b> ve <b style="color:#fff">50 m</b> dereceleri ayrı tutulur, barajlar da ayrı yayımlanır.</p>${single}`)];

const deneme = `<div style="margin-top:22px"><span class="pill">${icon('Sparkles', 32, '#03101e', 2.4)}2 hafta ücretsiz · DM'den DENEME yaz</span></div>`;

SETS.hatirlatma = [page(`${brand}<div style="margin-top:30px">${kick('Bell', 'Kulüp yöneticisine')}
  <h1 style="margin-top:20px;font-size:80px">Aidat hatırlatmasını<br><span class="hl">sen atma.</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:26px">
  <div class="card"><div class="sub" style="font-size:26px">Saat</div><div class="hl" style="font-size:64px;font-weight:900">09:00</div><div class="sub" style="font-size:24px">06:00 ile 22:00 arası seç</div></div>
  <div class="card"><div class="sub" style="font-size:26px">Vadeden önce</div><div class="hl" style="font-size:64px;font-weight:900">3 gün</div><div class="sub" style="font-size:24px">Yok, 1-7, 10 ya da 14 gün</div></div></div>
  ${list([
  item(ic('CalendarClock'), 'Vadeye kala', 'Seçtiğin gün sayısında bir kez'),
  item(ic('CalendarCheck'), 'Vade günü', 'Ödeme günü hatırlatılır'),
  item(ic('AlarmClock'), 'Gecikmede', 'Geciken taksit de hatırlatılır'),
], 14, 10)}
  <p class="sub" style="margin-top:16px;font-size:28px">Bildirim veliye uygulamanın içinde gider.</p>${deneme}${single}`, C)];

SETS.yarisgun = [page(`${brand}<div style="margin-top:24px">${kick('CalendarDays', 'İl vizesi, kulüp yarışı')}
  <h1 style="margin-top:20px;font-size:72px">Federasyon "1-31 Ekim" dedi.<br><span class="hl">Yarış hangi gün?</span></h1></div>
  <div class="card" style="margin-top:34px;padding:24px 28px"><div style="font-size:30px;font-weight:850;margin-bottom:14px">Ekim · yarış günlerine dokun</div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px">${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => { const on = [18, 19].includes(d); return `<div style="height:52px;border-radius:12px;display:grid;place-items:center;font-size:24px;font-weight:800;${on ? `color:#03101e;background:linear-gradient(135deg,${T[0]},${T[1]})` : 'background:rgba(255,255,255,.06);color:#9fc3d6'}">${d}</div>`; }).join('')}</div></div>
  <p class="sub" style="margin-top:22px;font-size:30px">Federasyon aralık verdiğinde yönetici ya da antrenör yarışın yapılacağı günleri seçer.</p>
  <p class="sub" style="margin-top:14px;font-size:32px">Kulüp takviminde <b style="color:#fff">yalnız o günler</b> yarış görünür. Ayın geri kalanı antrenmana açık kalır.</p>${deneme}${single}`)];

SETS.analiz = [page(`${brand}<div style="margin-top:30px">${kick('Sparkles', 'Antrenöre yapay zekâ desteği')}
  <h1 style="margin-top:20px;font-size:82px">Grubun hangi stilde <span class="hl">geride?</span></h1></div>
  ${list([
  item(ic('Gauge'), 'Barajla karşılaştırır', 'Her sporcunun derecesi yaşına uygun baraja uzaklıkla'),
  item(ic('ChartColumn'), 'Grubun güçlü ve eksik stilleri', 'Ders ders, stil stil'),
  item(ic('Lightbulb'), 'Sporcuya çalışma önerisi', 'Eksik stile odaklanan öneriler'),
  item(ic('ClipboardList'), 'Antrenman önerisi', 'Antrenör forma aktarır, düzenler'),
], 24, 10)}
  <p class="sub" style="margin-top:22px;font-size:26px;color:#9fc3d6">Ad ve kimlik gönderilmez. Son karar antrenörün.</p>${deneme}${single}`, P)];

const lvl = (t, c) => `<span style="padding:6px 14px;border-radius:999px;font-size:22px;font-weight:800;${c}">${t}</span>`;
const sk = (name, l) => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:20px 26px"><div style="font-size:32px;font-weight:800">${name}</div>${l}</div>`;
const L1 = lvl('Çalışılıyor', 'background:rgba(255,255,255,.1);color:#9fc3d6');
const L2 = lvl('Destekle', 'background:rgba(255,154,213,.2);color:#ffb3e0');
const L3 = lvl('Bağımsız', 'color:#03101e;background:linear-gradient(135deg,#b8ff5c,#14c9a2)');
SETS.karne = [page(`${brand}<div style="margin-top:34px">${kick('Award', 'Yüzmeye yeni başlayan velisine')}
  <h1 style="margin-top:20px;font-size:78px">"Çocuğum ne öğrendi?"<br><span class="hl">Karnesi cevap verir.</span></h1></div>
  <div style="display:grid;gap:12px;margin-top:30px">
  ${sk('Suya yüzünü sokma', L3)}${sk('Su altında nefes verme', L3)}${sk('Yardımsız sırtüstü durma', L2)}${sk('Serbest bacak vuruşu', L2)}${sk('Yana nefes alma', L1)}${sk('Taklalı dönüş', L1)}</div>
  <p class="sub" style="margin-top:22px;font-size:28px">Antrenör her beceriyi işaretler, veli telefonundan görür.</p>${deneme}${single}`, C)];

const rk = (n, t, d, me) => `<div class="card" style="display:grid;grid-template-columns:90px 1fr auto;align-items:center;padding:18px 26px;${me ? 'outline:3px solid #3ff0ff' : ''}"><div class="hl" style="font-size:40px;font-weight:900">${n}.</div><div style="font-size:30px;font-weight:800">${t}</div><div style="font-size:30px;font-weight:800;color:#9fc3d6">${d}</div></div>`;
SETS.siralama = [page(`${brand}<div style="margin-top:40px">${kick('Trophy', 'TYF Türkiye ilk 100')}
  <h1 style="margin-top:20px;font-size:80px">Sporcun Türkiye'de<br><span class="hl">kaçıncı?</span></h1></div>
  <div class="sub" style="margin-top:26px;font-size:28px">Örnek görünüm · 50 m serbest · 12 yaş</div>
  <div style="display:grid;gap:12px;margin-top:14px">${rk(37, 'Sporcu A', '31.84')}${rk(38, 'Kulübünün sporcusu', '31.90', true)}${rk(39, 'Sporcu B', '31.97')}</div>
  ${list([
  item(ic('RefreshCw'), 'Kendiliğinden güncellenir', 'TYF listeleri düzenli kontrol edilir'),
  item(ic('Users'), 'Kulübün sporcuları bir arada', 'Kim hangi stilde listede, tek ekranda'),
], 26, 12)}${deneme}${single}`)];

const ask = (i, t, b) => `<div class="card row">${ic(i)}<div style="flex:1"><div style="font-size:32px;font-weight:850">${t}</div></div><span class="pill" style="font-size:24px;padding:10px 18px">${b}</span></div>`;
SETS.veli = [page(`${brand}<div style="margin-top:40px">${kick('Smartphone', 'Veli uygulamayı açınca')}
  <h1 style="margin-top:20px;font-size:80px">WhatsApp'ta kaybolan<br><span class="hl">soru kalmaz.</span></h1></div>
  <div class="sub" style="margin-top:28px;font-size:30px;font-weight:800">Cevap bekleyenler</div>
  <div style="display:grid;gap:14px;margin-top:14px">
  ${ask('Flag', 'Cumartesi yarışına katılacak mı?', 'Katılıyor')}
  ${ask('CalendarCheck', 'Ocak dönemi yenilensin mi?', 'Yenile')}
  ${ask('Wallet', '2. taksit vadesi 15 Aralık', 'Gör')}</div>
  <p class="sub" style="margin-top:26px;font-size:30px">Sıradaki ders, son antrenman ve duyurular da aynı ekranda. Veli yalnız kendi çocuğunu görür.</p>${deneme}${single}`, P)];

const nav = (i, t, dot) => `<div style="display:flex;align-items:center;gap:18px;padding:16px 22px;border-radius:16px;${dot ? 'background:rgba(63,240,255,.08)' : ''}">${icon(i, 34, '#9fc3d6', 2.2)}<span style="font-size:32px;font-weight:750;flex:1">${t}</span>${dot ? '<span style="width:18px;height:18px;border-radius:50%;background:#ff5c7a;box-shadow:0 0 0 8px rgba(255,92,122,.25)"></span>' : ''}</div>`;
SETS.nokta = [page(`${brand}<div style="margin-top:40px">${kick('BellDot', 'Kulüp sekreterine')}
  <h1 style="margin-top:20px;font-size:80px">Ön kaydı unuttun mu?<br><span class="hl">Menü unutmaz.</span></h1></div>
  <div class="card" style="margin-top:30px;padding:16px">${nav('LayoutDashboard', 'Panel')}${nav('UserPlus', 'Kayıt', true)}${nav('Users', 'Öğrenciler')}${nav('MessageCircle', 'Mesajlar', true)}${nav('Megaphone', 'Duyurular')}</div>
  <p class="sub" style="margin-top:28px;font-size:32px">İşlenmemiş ön kayıt ya da cevaplanmamış istek varsa menüde nokta <b style="color:#fff">yanıp söner</b>. İş bitince söner.</p>${deneme}${single}`)];

SETS.internetsiz = [page(`${brand}<div style="margin-top:44px">${kick('WifiOff', 'Antrenöre')}
  <h1 style="margin-top:20px;font-size:70px">Havuzda internet yok mu?<br><span class="hl">Derece yine kaydedilir.</span></h1></div>${list([
  item(num('1'), 'Önce internetteyken bir kez aç', 'Derece ve kronometre ekranları cihaza iner'),
  item(num('2'), 'Havuzda dereceyi gir', 'Cihaza kaydedilir, üstte bekleyen sayısı görünür'),
  item(num('3'), 'İnternet gelince kendisi gönderir', 'Normal antrenman derecesi olarak'),
], 34, 16)}<p class="sub" style="margin-top:26px;font-size:30px">Kronometre de internetsiz çalışır: kontrolü ve ekranı aynı cihazda aç.</p>${deneme}${single}`, C)];

const stat = (t, v) => `<div class="card" style="padding:22px 26px"><div class="sub" style="font-size:26px">${t}</div><div style="font-size:54px;font-weight:900;margin-top:4px">${v}</div></div>`;
SETS.analiz = [page(`${brand}<div style="margin-top:40px">${kick('Sparkles', 'Antrenöre ders analizi')}
  <h1 style="margin-top:20px;font-size:76px">Grubunun eksiğini<br><span class="hl">tahmin etme, gör.</span></h1></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:34px">${stat('En güçlü stil', 'Serbest')}${stat('En eksik stil', 'Kurbağa')}${stat('Derecesi olmayan', '3 sporcu')}${stat('Antrenman / yarış', '%4 yavaş')}</div>
  <p class="sub" style="margin-top:26px;font-size:30px">Her sporcu için katılım barajına uzaklık, akıllı saatten nabız ortalaması ve yapay zekânın ders yorumu tek ekranda.</p>
  <p class="sub" style="margin-top:10px;font-size:24px;color:#86a9bc">Örnek görünüm, kurgusal veri.</p>${deneme}${single}`)];

SETS.kronometre = [page(`${brand}<div style="margin-top:44px">${kick('Timer', 'Havuz kenarına')}
  <h1 style="margin-top:20px;font-size:80px">Antrenman tahtası<br><span class="hl">kendi kendine akar.</span></h1></div>${list([
  item(ic('Tablet'), 'Tablette kronometre ekranı', 'Set, tekrar ve kalan süre büyük yazıyla'),
  item(ic('Smartphone'), 'Telefondan kulvar yönetimi', 'Her kulvara ayrı antrenman'),
  item(ic('Monitor'), 'Bilgisayarda tam ekran', 'Windows uygulamasında F12'),
], 34, 16)}<p class="sub" style="margin-top:26px;font-size:30px">Sporcu setini tahtaya bakarak takip eder, antrenör sudakilere bakar.</p>${deneme}${single}`, P)];

// Kaynak: TYF 17-20 Aralık 2026 Milli Takım Seçmesi reglamanı, 50M (uzun kulvar) katılım ve harcırah barajları (sayfa 5 ve 7). 13.12.2026'da PDF'ten doğrulandı.
const SECME = [
  ['13', '2014', '28,63', '27,55', '29,72', '28,49'],
  ['14', '2013', '27,55', '26,46', '29,23', '28,00'],
  ['15', '2012', '26,24', '25,16', '28,74', '27,51'],
  ['16-18', '2009-2011', '25,38', '24,29', '28,24', '27,02'],
  ['19+', '2008 ve önce', '24,51', '23,43', '28,00', '26,77'],
];
const th = (t, c = '#9fc3d6') => `<th style="font-size:24px;font-weight:800;color:${c};text-align:right;padding:0 0 14px">${t}</th>`;
const td = (t, b) => `<td class="mono" style="font-size:40px;font-weight:${b ? 900 : 700};text-align:right;padding:9px 0;${b ? 'color:#fff' : 'color:#cfe3ee'}">${t}</td>`;
SETS.secme = [page(`${brand}<div style="margin-top:38px">${kick('Trophy', 'Milli Takım Seçmesi · 17-20 Aralık')}
  <h1 style="margin-top:16px;font-size:72px">50 m serbest<br><span class="hl">barajın kaç?</span></h1></div>
  <div class="card" style="margin-top:30px;padding:26px 30px"><table style="width:100%;border-collapse:collapse">
  <tr><th style="font-size:24px;font-weight:800;color:#9fc3d6;text-align:left;padding:0 0 14px">Yaş</th>${th('Erkek<br>katılım')}${th('Erkek<br>harcırah')}${th('Kadın<br>katılım', '#ff9ad5')}${th('Kadın<br>harcırah', '#ff9ad5')}</tr>
  ${SECME.map(([a, y, ek, eh, kk, kh]) => `<tr style="border-top:1px solid rgba(160,230,255,.15)"><td style="padding:9px 0"><div style="font-size:38px;font-weight:900">${a}</div><div style="font-size:22px;color:#9fc3d6">${y}</div></td>${td(ek, 1)}${td(eh)}${td(kk, 1)}${td(kh)}</tr>`).join('')}
  </table></div>
  <p class="sub" style="margin-top:22px;font-size:26px;line-height:1.35">50 m havuz (uzun kulvar). Reglamana göre baraj geçerlilik tarihi: <b style="color:#fff">1 Ekim 2025 – 15 Aralık 2026</b>.<br>Kaynak: TYF yarışma reglamanı.</p>${foot(1, 2)}`),
  page(`${brand}<div style="margin-top:60px">${kick('Target', 'Antrenöre')}
  <h1 style="margin-top:22px;font-size:84px">Kim baraja<br><span class="hl">kaç saniye uzak?</span></h1></div>${list([
  item(ic('Download'), 'Barajlar uygulamaya kendisi gelir', 'TYF reglamanlarından, yaşa ve havuza göre'),
  item(ic('Users'), 'Grubun baraja uzaklığı', 'Ders analizinde sporcu sporcu, yüzde olarak'),
  item(ic('Smartphone'), 'Veli de kendi çocuğununkini görür', 'Tek tek sorulmaz'),
], 40, 18)}${deneme}${foot(2, 2, true)}`),
];

const only = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.KANAL || 'msedge', headless: true });
for (const [name, slides] of Object.entries(SETS)) {
  if (only.length && !only.includes(name)) continue;
  for (const [i, html] of slides.entries()) {
    const p = await browser.newPage({ viewport: { width: W, height: H } });
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    const file = join(OUT, `degrade-${name}-${i + 1}.png`);
    await p.screenshot({ path: file, type: 'png' });
    await p.close();
    console.log('hazır', file.split(/[\\/]/).pop());
  }
}
await browser.close();
