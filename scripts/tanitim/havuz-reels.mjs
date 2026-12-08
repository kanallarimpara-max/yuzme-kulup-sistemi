// Kuşbakışı havuz Reels'leri (15 sn, 1080x1920). "hayalet-yaris.mjs" tarzının genelleştirilmiş hâli.
// Rekorlar 3.12.2026'da kontrol edildi: 50 m serbest 20,88 (Cameron McEvoy, Mart 2026, olympics.com / Wikipedia),
// 50 m kurbağalama 25,95 (Adam Peaty, 2017). Diğer dereceler örnektir; gerçek çocuk adı veya görüntüsü yoktur.
// Kullanım: node scripts/tanitim/havuz-reels.mjs <ad|hepsi> [saniye...]
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { logoSvg } from './motor.mjs';
import { compose } from './muzik.mjs';

const OUT = resolve('tanitim-videolari', 'sosyal-medya', 'yukleme');
mkdirSync(OUT, { recursive: true });
const W = 1080; const H = 1920; const FPS = 30; const SECONDS = 15;
const font = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts', file)).toString('base64')}) format("woff2")}`;
const FONTS = [400, 500, 600].flatMap((w) => [font('Plex', `plex-sans-latin-ext-${w}.woff2`, w), font('Plex', `plex-sans-latin-${w}.woff2`, w)])
  .concat([500].map((w) => font('PlexMono', `plex-mono-latin-${w}.woff2`, w))).join('');
const FAR = 420; const NEAR = 1580; const CX = W / 2; const INK = '#2fd0e3';
const SKIN = ['#d9a47e', '#e8c7a8', '#c68b62', '#e2b48f'];
const CAP = { main: INK, ghost: '#ffffff', gold: '#f2c14e', plain: '#ffffff', red: '#e30a17' };
const SUIT = { main: '#0f1d29', ghost: '#ffffff', gold: '#0f1d29', plain: '#1d3b52', red: '#0f1d29' };
const TAG = { main: `background:#0f1d29;color:${INK}`, ghost: 'background:rgba(255,255,255,.92);color:#0f1d29', gold: 'background:#f2c14e;color:#0f1d29', plain: 'background:rgba(255,255,255,.92);color:#0f1d29', red: 'background:#e30a17;color:#fff' };

const END_DEFAULT = { title: `Her derece<br>kayıtta.<br><span style="color:${INK}">Gelişim<br>gözünün önünde.</span>` };
const REELS = {
  rekor: {
    hook: ['Dünya rekoru', 'yan kulvarda', 'olsa?'], sub: '50 m serbest · 50 m havuz', pool: 50, seed: 1301,
    lanes: [{ label: 'Dünya rekoru', total: 20.88, kind: 'gold' }, { label: '12 yaş', total: 31.40, kind: 'main' }],
    gap: { big: '17 m', l1: 'Rekor bittiğinde<br>12 yaşındaki yüzücü<br>17 metre gerideydi.', l2: 'Rekor: Cameron McEvoy, 20,88 (2026)' },
    end: { title: `Rekora giden yol<br><span style="color:${INK}">bir saniyeyle<br>başlar.</span>` },
  },
  stil: {
    hook: ['Serbest ile', 'kurbağalama', 'yarışsa?'], sub: 'Dünya rekorları · 50 m havuz', pool: 50, seed: 1402,
    lanes: [{ label: 'Kurbağalama', total: 25.95, kind: 'plain', stroke: 'breast' }, { label: 'Serbest', total: 20.88, kind: 'gold' }],
    gap: { big: '10 m', l1: 'Serbest bitirdiğinde<br>kurbağalama yaklaşık<br>10 metre gerideydi.', l2: 'Peaty 25,95 · McEvoy 20,88' },
    end: { title: `Her stilin<br>kendi hikâyesi var.<br><span style="color:${INK}">Hepsi kayıtta.</span>` },
  },
  donus: {
    hook: ['Aynı hız.', 'Tek fark', 'dönüş.'], sub: '50 m serbest · 25 m havuz · örnek', pool: 25, seed: 1503,
    lanes: [{ label: 'Elle dönüş', total: 33.90, kind: 'plain', turnLoss: 0.9 }, { label: 'Takla dönüş', total: 33.00, kind: 'main' }],
    gap: { big: '0,90 sn', l1: 'Kulvarda hız aynıydı.<br>Fark tamamen duvarda<br>kaybedildi.', l2: 'Dönüş çalışmak süre kazandırır.' },
    end: END_DEFAULT,
  },
  veli: {
    hook: ['Yarış bitti.', 'Sonuç listesi', 'ne zaman asılır?'], sub: '50 m serbest · örnek seri', pool: 25, seed: 1604,
    lanes: [{ label: 'K3', total: 34.12, kind: 'plain' }, { label: 'K4', total: 33.48, kind: 'main' }, { label: 'K5', total: 35.02, kind: 'plain' }, { label: 'K6', total: 33.91, kind: 'plain' }],
    gap: { big: 'Canlı', l1: 'Kulvar360\'ta TYF yarış<br>sonuçları telefonunda.<br>"Yalnız kulübüm" ile<br>sadece seninkiler.', l2: '' },
    end: { title: `Panoyu<br>beklemek yok.<br><span style="color:${INK}">Sonuç<br>cebinde.</span>` },
  },
  antrenor: {
    hook: ['4 kulvar,', '4 farklı set.', 'Hoca kimi sayıyor?'], sub: 'Örnek antrenman', pool: 25, seed: 1705, loop: true,
    lanes: [{ label: 'K1', speed: 1.55, offset: 0, kind: 'plain' }, { label: 'K2', speed: 1.35, offset: 9, kind: 'plain' }, { label: 'K3', speed: 1.7, offset: 21, kind: 'main' }, { label: 'K4', speed: 1.2, offset: 34, kind: 'plain' }],
    gap: { big: 'Tek ekran', l1: 'Kulvar360 Kronometre:<br>her kulvar kendi setinde,<br>hepsi tek ekranda.', l2: 'Sıradaki çıkış saati hazır.' },
    end: { title: `Hoca suya<br>baksın.<br><span style="color:${INK}">Saati<br>Kulvar360 tutsun.</span>` },
  },
  metre: {
    hook: ['Bir yüzücü', 'bir haftada kaç', 'kilometre yüzer?'], sub: 'Yarışmacı bir genç yüzücü · ortalama', pool: 25, seed: 1806, loop: true,
    lanes: [{ label: '', speed: 2.2, offset: 0, kind: 'main', noTag: true }],
    gap: null, custom: 'metre',
    end: { title: `Her metre<br>bir emek.<br><span style="color:${INK}">Her antrenman<br>kayıtta.</span>` },
  },
  grafik: {
    hook: ['Bir sezon.', 'Tek grafik.', ''], sub: '50 m serbest · 12 yaş · örnek veriler', pool: 25, seed: 1907,
    lanes: [], gap: null, custom: 'grafik', end: END_DEFAULT,
  },
  // Uygulama özelliği Reels'leri (yalnız uygulamada gerçekten olan ekranlar: src/pages altında).
  yoklama: {
    hook: ['Bugün kim', 'antrenmana', 'geldi?'], sub: 'Örnek antrenman', pool: 25, seed: 2101, loop: true,
    lanes: [{ label: 'Geldi', speed: 1.5, offset: 0, kind: 'main' }, { label: 'Geldi', speed: 1.3, offset: 12, kind: 'main' }, { label: 'Geldi', speed: 1.6, offset: 25, kind: 'main' }, { label: '?', speed: 1.2, offset: 38, kind: 'ghost' }],
    gap: { big: 'Yoklama', l1: 'Kulvar360\'ta listeden<br>işaretle, devamsızlık<br>raporu kendiliğinden<br>çıksın.', l2: 'Defter yok, kayıp sayfa yok.' },
    end: { title: `Yoklama<br>defteri<br><span style="color:${INK}">artık<br>telefonda.</span>` },
  },
  aidat: {
    hook: ['Bu ay', 'aidatı kim', 'ödemedi?'], sub: 'Örnek kulüp', pool: 25, seed: 2202, loop: true,
    lanes: [{ label: 'Ödendi', speed: 1.45, offset: 0, kind: 'main' }, { label: 'Ödendi', speed: 1.3, offset: 15, kind: 'main' }, { label: 'Bekliyor', speed: 1.55, offset: 28, kind: 'red' }, { label: 'Taksit 2/3', speed: 1.25, offset: 40, kind: 'plain' }],
    gap: { big: 'Aidat', l1: 'Kulvar360\'ta aidat<br>ve taksitler tek listede.<br>Kim ödedi, kim bekliyor<br>bir bakışta.', l2: '' },
    end: { title: `Defter yok.<br><span style="color:${INK}">Hesap<br>net.</span>` },
  },
  onkayit: {
    hook: ['Yeni sezon.', 'Kayıt kuyruğu', 'yine uzun mu?'], sub: 'Örnek kulüp', pool: 25, seed: 2303, loop: true,
    lanes: [{ label: 'Yeni', speed: 1.4, offset: 0, kind: 'main' }, { label: 'Yeni', speed: 1.25, offset: 10, kind: 'main' }, { label: 'Yeni', speed: 1.5, offset: 22, kind: 'main' }, { label: 'Yeni', speed: 1.3, offset: 33, kind: 'main' }],
    gap: { big: 'Tek link', l1: 'Kulvar360 Ön Kayıt:<br>linki paylaş, veli<br>formu telefondan<br>doldursun.', l2: 'Başvurular tek listede düşer.' },
    end: { title: `Kuyruk yok.<br><span style="color:${INK}">Kayıt<br>linkte.</span>` },
  },
  baraj: {
    hook: ['Bu derece', 'barajı geçti mi?', ''], sub: '50 m serbest · 25 m havuz · örnek', pool: 25, seed: 2404,
    lanes: [{ label: 'Örnek baraj', total: 33.50, kind: 'ghost' }, { label: 'Yüzücü', total: 33.21, kind: 'main' }],
    gap: { big: '−0,29', l1: 'Derece girildiği an<br>Kulvar360 baraj farkını<br>gösterir.', l2: 'Barajlar reglamana göre, örnek değerler.' },
    end: { title: `Baraj<br>hesabı<br><span style="color:${INK}">kâğıtta<br>kalmasın.</span>` },
  },
  siralama: {
    hook: ['Türkiye\'de', 'kaçıncı', 'sıradasın?'], sub: '50 m serbest · örnek seri', pool: 25, seed: 2505,
    lanes: [{ label: '', total: 33.62, kind: 'plain', noTag: true }, { label: 'Sen', total: 32.98, kind: 'main' }, { label: '', total: 33.10, kind: 'plain', noTag: true }, { label: '', total: 34.05, kind: 'plain', noTag: true }],
    gap: { big: 'Sıralama', l1: 'Kulvar360\'ta yaş grubuna<br>göre Türkiye sıralaması<br>tek ekranda.', l2: 'Kadın ve erkek ayrı listeler.' },
    end: { title: `Yerini<br>bil.<br><span style="color:${INK}">Hedefini<br>koy.</span>` },
  },
  rapor: {
    hook: ['Bu ay çocuğum', 'kaç antrenmana', 'gitti?'], sub: 'Veliler için · örnek', pool: 25, seed: 2606, loop: true,
    lanes: [{ label: '', speed: 1.9, offset: 0, kind: 'main', noTag: true }],
    gap: { big: 'Aylık rapor', l1: 'Kulvar360 veli raporu:<br>katılım, dereceler<br>ve gelişim<br>tek sayfada.', l2: '' },
    end: { title: `Sormana<br>gerek yok.<br><span style="color:${INK}">Rapor<br>cebinde.</span>` },
  },
  setler: {
    hook: ['Bugünkü set', 'tahtada mı,', 'telefonda mı?'], sub: 'Antrenörler için · örnek', pool: 25, seed: 2707, loop: true,
    lanes: [{ label: '8×50', speed: 1.6, offset: 0, kind: 'main' }, { label: '8×50', speed: 1.55, offset: 6, kind: 'main' }, { label: '4×100', speed: 1.35, offset: 18, kind: 'plain' }, { label: '4×100', speed: 1.3, offset: 24, kind: 'plain' }],
    gap: { big: 'Set hazır', l1: 'Kulvar360 Antrenman:<br>seti kur, kaydet,<br>her antrenmanda<br>tekrar kullan.', l2: '' },
    end: { title: `Tahta<br>silinir.<br><span style="color:${INK}">Set<br>kalır.</span>` },
  },
  takvim: {
    hook: ['Sıradaki yarış', 'ne zaman?', ''], sub: 'Örnek kulüp', pool: 25, seed: 2808, loop: true,
    lanes: [{ label: '', speed: 1.7, offset: 0, kind: 'main', noTag: true }, { label: '', speed: 1.5, offset: 14, kind: 'main', noTag: true }],
    gap: { big: 'Takvim', l1: 'Kulvar360 Yarış Takvimi:<br>kulübünün katılacağı<br>tüm yarışlar<br>tek yerde.', l2: '' },
    end: { title: `Yarışı<br>kaçırma.<br><span style="color:${INK}">Takvim<br>cebinde.</span>` },
  },
  karne: {
    fast: true, hook: ['Çocuğum', 'yüzmede', 'ne öğrendi?'], sub: 'Veliler için · örnek', pool: 25, seed: 2909, loop: true,
    lanes: [{ label: '', speed: 1.6, offset: 0, kind: 'main', noTag: true }],
    gap: { big: 'Beceri karnesi', l1: 'Antrenör her beceriyi<br>işaretler: çalışılıyor,<br>destekle, bağımsız.', l2: 'Veli telefonundan görür.' },
    end: { title: `Her kulaç<br>bir adım.<br><span style="color:${INK}">Karnesi<br>cebinde.</span>` },
  },
  yarisgun: {
    fast: true, hook: ['Federasyon', '"1-31 Ekim" dedi.', 'Yarış hangi gün?'], sub: 'İl vizesi · örnek', pool: 25, seed: 3010, loop: true,
    lanes: [{ label: '', speed: 1.7, offset: 0, kind: 'main', noTag: true }, { label: '', speed: 1.5, offset: 14, kind: 'main', noTag: true }],
    gap: { big: 'Günü seç', l1: 'Kulvar360\'ta yönetici<br>ya da antrenör<br>yarış günlerini<br>aralıktan seçer.', l2: 'Ayın geri kalanı antrenmana açık.' },
    end: { title: `Ay boyu<br>belirsizlik yok.<br><span style="color:${INK}">Yarış günü<br>net.</span>` },
  },
  taksit: {
    fast: true, hook: ['Taksit günü', 'yaklaştı.', 'Kim hatırlatacak?'], sub: 'Kulüp yöneticisine · örnek', pool: 25, seed: 3111, loop: true,
    lanes: [{ label: '', speed: 1.45, offset: 0, kind: 'main', noTag: true }, { label: '', speed: 1.3, offset: 15, kind: 'gold', noTag: true }, { label: '', speed: 1.55, offset: 28, kind: 'main', noTag: true }],
    gap: { big: '09:00', l1: 'Kulvar360 hatırlatmayı<br>senin seçtiğin saatte,<br>vadeden önce<br>veliye gönderir.', l2: 'Saat ve gün yöneticinin elinde.' },
    end: { title: `Telefon<br>açmana<br>gerek yok.<br><span style="color:${INK}">Uygulama<br>hatırlatır.</span>` },
  },
};

const swimmer = (id, kind, skin) => {
  const ghost = kind === 'ghost';
  return `<g id="${id}" ${ghost ? 'opacity=".5"' : ''}><g transform="scale(1.4)">
  <g id="${id}k"><rect x="-15" y="56" width="11" height="50" rx="5.5" fill="${skin}"/><rect x="4" y="56" width="11" height="50" rx="5.5" fill="${skin}"/></g>
  <ellipse cx="0" cy="18" rx="25" ry="44" fill="${skin}"/>
  <ellipse cx="0" cy="18" rx="25" ry="44" fill="${SUIT[kind]}" opacity="${ghost ? 0.25 : 0.88}"/>
  <g transform="translate(-22,-6)"><g id="${id}a"><rect x="-7" y="-74" width="14" height="80" rx="7" fill="${skin}"/></g></g>
  <g transform="translate(22,-6)"><g id="${id}b"><rect x="-7" y="-74" width="14" height="80" rx="7" fill="${skin}"/></g></g>
  <ellipse cx="0" cy="-26" rx="19" ry="22" fill="${CAP[kind]}"/></g></g>`;
};

const customHtml = {
  metre: `<div class="big" id="c1" style="top:520px;opacity:0"><p style="font-size:44px;font-weight:600">Tek antrenman</p><h1 class="num" id="cnt" style="font-size:210px;color:${INK}">0</h1><p style="font-size:64px;font-weight:600">metre</p></div>
  <div class="big" id="c2" style="top:520px;opacity:0"><p style="font-size:44px;font-weight:600">Haftada 5 antrenman</p><h1 class="num" style="font-size:210px;color:${INK}">25 km</h1></div>
  <div class="big" id="c3" style="top:520px;opacity:0"><p style="font-size:44px;font-weight:600">İstanbul Boğazı</p><h1 class="num" style="font-size:210px;color:#f2c14e">≈ 30 km</h1><p style="font-size:56px;font-weight:600;margin-top:20px">Neredeyse her hafta<br>bir Boğaz boyu.</p></div>`,
  grafik: (() => {
    const pts = [['Eyl', 36.84], ['Eki', 36.10], ['Kas', 35.62], ['Ara', 35.70], ['Oca', 34.90], ['Şub', 34.35], ['Mar', 33.80], ['Nis', 33.20], ['May', 32.70], ['Haz', 32.15]];
    const X0 = 150; const X1 = 960; const Y0 = 620; const Y1 = 1240; const lo = 31.8; const hi = 37.2;
    const xy = pts.map(([, v], i) => [X0 + (i * (X1 - X0)) / (pts.length - 1), Y0 + ((hi - v) / (hi - lo)) * 0 + ((v - lo) / (hi - lo)) * 0 + (Y1 - Y0) * ((hi - v) / (hi - lo))]);
    // Düşük süre daha iyi: grafik aşağıdan yukarı değil, yukarıdan aşağı iner; iyileşme sağa doğru alçalan çizgi olmasın diye ekseni ters çiziyoruz.
    const pts2 = xy.map(([x, y]) => [x, Y1 + Y0 - y]);
    const d = pts2.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    return `<svg id="chart" viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;opacity:0">
      <rect x="84" y="560" width="912" height="780" rx="34" fill="rgba(15,29,41,.86)"/>
      ${[33, 35, 37].map((v) => { const y = Y1 + Y0 - (Y0 + (Y1 - Y0) * ((hi - v) / (hi - lo))); return `<line x1="${X0}" x2="${X1}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.12)" stroke-width="2"/><text x="${X0 - 14}" y="${y + 10}" text-anchor="end" font-size="26" fill="rgba(255,255,255,.55)" font-family="Plex">${v}</text>`; }).join('')}
      <path id="line" d="${d}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
      ${pts2.map(([x, y], i) => `<circle class="pt" data-i="${i}" cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${INK}" stroke-width="6" opacity="0"/><text x="${x}" y="1300" text-anchor="middle" font-size="26" fill="rgba(255,255,255,.7)" font-family="Plex">${pts[i][0]}</text>`).join('')}
      <text id="v0" x="${pts2[0][0] + 6}" y="${pts2[0][1] - 34}" font-size="40" font-weight="600" fill="#fff" font-family="Plex">36,84</text>
      <text id="v1" x="${pts2.at(-1)[0] - 30}" y="${pts2.at(-1)[1] + 70}" text-anchor="end" font-size="40" font-weight="600" fill="${INK}" font-family="Plex" opacity="0">32,15</text>
    </svg>
    <div class="big" id="c1" style="top:390px;opacity:0"><h1 style="font-size:84px">−4,69 saniye</h1></div>
    <div class="big" id="c2" style="top:1380px;opacity:0"><p style="font-size:44px;font-weight:600">Her yarış bir nokta.<br>Hepsi bir hikâye.</p></div>`;
  })(),
};
const customJs = {
  metre: `const a=clamp((t-R0)/.3)*(1-clamp((t-6.2)/.3));$('c1').style.opacity=a;$('cnt').textContent=Math.round(5000*ease((t-R0-.2)/3.2)).toLocaleString('tr-TR');
    $('c2').style.opacity=clamp((t-6.4)/.3)*(1-clamp((t-8.9)/.3));$('c3').style.opacity=clamp((t-9.1)/.3)*(1-clamp((t-12.3)/.3));$('shade').style.opacity=Math.max($('shade').style.opacity,t>R0&&t<12.4?1:0);`,
  grafik: `const c=clamp((t-R0)/.4)*(1-clamp((t-12.3)/.3));$('chart').style.opacity=c;const k=ease((t-R0-.3)/6);$('line').style.strokeDashoffset=1-k;
    document.querySelectorAll('.pt').forEach((p)=>{p.setAttribute('opacity',clamp((k*9-(+p.dataset.i))*3+1));});$('v1').setAttribute('opacity',clamp((t-R0-6.3)/.3));
    $('c1').style.opacity=clamp((t-R0-6.5)/.3)*(1-clamp((t-12.3)/.3));$('c2').style.opacity=clamp((t-R0-7.2)/.3)*(1-clamp((t-12.3)/.3));`,
};

const html = (key, cfg) => {
  const n = cfg.lanes.length;
  const LANE = n ? Math.min(250, 920 / n) : 250;
  const lx = cfg.lanes.map((_, i) => CX + (i - (n - 1) / 2) * LANE);
  const ropes = [];
  for (let i = -3; i <= 3; i += 1) ropes.push(CX + (n % 2 ? (i + 0.5) : i) * LANE);
  const floors = [];
  for (let i = -3; i <= 3; i += 1) floors.push(CX + (n % 2 ? i : i + 0.5) * LANE);
  const totals = cfg.lanes.map((l) => l.total || 0);
  const endRace = Math.max(...totals, 0);
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:"Plex",sans-serif;color:#fff;background:#0f1d29;position:relative;-webkit-font-smoothing:antialiased}
.mono{font-family:"PlexMono",monospace;font-variant-numeric:tabular-nums;letter-spacing:-.04em}.num{font-variant-numeric:tabular-nums}
svg.pool{position:absolute;inset:0}
.hud{position:absolute;left:84px;right:84px;top:150px;display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600}
.clock{font-size:64px;font-weight:500;color:${INK};background:rgba(47,208,227,.12);padding:6px 26px 10px;border-radius:18px}
.tag{position:absolute;font-size:${n >= 4 ? 23 : 28}px;font-weight:600;padding:8px 16px 11px;border-radius:14px;white-space:nowrap;transform:translate(-50%,0)}
.big{position:absolute;left:84px;right:84px;text-shadow:0 4px 24px rgba(0,25,45,.6)}
#shade{position:absolute;left:0;right:0;top:330px;height:1150px;background:linear-gradient(180deg,rgba(15,29,41,.88),rgba(15,29,41,.66) 60%,rgba(15,29,41,0))}
h1{font-weight:600;letter-spacing:-.035em;line-height:1}
#end{position:absolute;inset:0;background:#0f1d29;opacity:0}
.cta{position:absolute;left:84px;right:84px;top:1080px;border-radius:30px;background:${INK};color:#0f1d29;padding:36px 40px 42px}
</style><body>
<svg class="pool" viewBox="0 0 ${W} ${H}"><defs>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa6d6"/><stop offset="1" stop-color="#0b78ad"/></linearGradient>
  <filter id="caus" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.009 0.014" numOctaves="2" seed="${cfg.seed % 50}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 1.25"/></filter>
  <pattern id="rope" width="24" height="30" patternUnits="userSpaceOnUse"><rect width="24" height="30" fill="#f4f7f9"/><rect y="15" width="24" height="15" fill="#e30a17"/></pattern>
  <filter id="soft" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <linearGradient id="wake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="#0f1d29"/>
  <rect x="0" y="${FAR - 40}" width="${W}" height="${NEAR - FAR + 80}" fill="url(#water)"/>
  ${floors.map((x) => `<rect x="${x - 9}" y="${FAR + 30}" width="18" height="${NEAR - FAR - 60}" fill="#0a3d66" opacity=".55"/><rect x="${x - 40}" y="${FAR + 30}" width="80" height="12" fill="#0a3d66" opacity=".55"/><rect x="${x - 40}" y="${NEAR - 42}" width="80" height="12" fill="#0a3d66" opacity=".55"/>`).join('')}
  <g id="causg" opacity=".2"><rect x="0" y="${FAR - 40}" width="${W}" height="${NEAR - FAR + 80}" filter="url(#caus)"/></g>
  ${cfg.lanes.map((l, i) => `<rect id="w${i}" x="${lx[i] - 26}" width="52" rx="26" filter="url(#soft)" fill="url(#wake)" opacity="${l.kind === 'main' ? 0.8 : 0.5}"/>`).join('')}
  ${ropes.map((x) => `<rect x="${x - 9}" y="${FAR - 40}" width="18" height="${NEAR - FAR + 80}" fill="url(#rope)"/>`).join('')}
  <rect x="0" y="${FAR - 60}" width="${W}" height="22" fill="${INK}" opacity=".9"/><rect x="0" y="${NEAR + 38}" width="${W}" height="22" fill="${INK}" opacity=".9"/>
  ${cfg.lanes.map((l, i) => swimmer(`s${i}`, l.kind, SKIN[i % SKIN.length])).join('')}
</svg>
<div class="hud"><div class="brand">${logoSvg(52)}Kulvar360</div><div class="clock mono" id="clock" style="${cfg.loop || !n ? 'visibility:hidden' : ''}">00,00</div></div>
${cfg.lanes.map((l, i) => (l.noTag ? '' : `<div class="tag" id="t${i}" style="${TAG[l.kind]}"></div>`)).join('')}
<div id="shade"></div>
<div class="big" id="hook" style="top:500px"><h1 style="font-size:124px">${cfg.hook.filter(Boolean).join('<br>')}</h1>
  <p style="font-size:42px;font-weight:500;margin-top:34px;opacity:.95">${cfg.sub}</p></div>
${cfg.gap ? `<div class="big" id="gap" style="top:540px;opacity:0"><h1 class="num" style="font-size:200px;color:${INK}">${cfg.gap.big}</h1>
  <h1 style="font-size:66px;margin-top:28px;line-height:1.12">${cfg.gap.l1}</h1>
  <p style="font-size:36px;font-weight:500;margin-top:34px;opacity:.85">${cfg.gap.l2}</p></div>` : ''}
${cfg.custom ? customHtml[cfg.custom] : ''}
<div id="end"><div class="big" style="top:150px"><div class="brand">${logoSvg(52)}Kulvar360</div></div>
  <div class="big" style="top:400px"><h1 style="font-size:112px">${cfg.end.title}</h1></div>
  <div class="cta" id="cta"><p style="font-size:52px;font-weight:600;line-height:1.1">Kulübün için 2 hafta ücretsiz</p><p style="font-size:38px;margin-top:14px">DM'den DENEME yaz · @kulvar.360</p></div></div>
<script>
const L=${JSON.stringify(cfg.lanes)},LX=${JSON.stringify(lx)},POOL=${cfg.pool},LOOP=${!!cfg.loop},FAR=${FAR},NEAR=${NEAR},END=${endRace};
const R0=2.4,R1=${cfg.fast?3.0:9.8},RATE=LOOP?1:(END/(R1-R0));
const clamp=(x)=>Math.max(0,Math.min(1,x));const ease=(x)=>1-Math.pow(1-clamp(x),3);const $=(id)=>document.getElementById(id);
const fmt=(s)=>s.toFixed(2).replace('.',',').padStart(5,'0');
const mmss=(s)=>{s=Math.floor(s%600);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
const base=(u)=>50*(u<.12?(u/.12)*.18:.18+(u-.12)/.88*.82);
const UT=.12+.32*.88/.82;
const distRace=(r,l)=>{const loss=l.turnLoss||0,T=l.total-loss;if(POOL===50||!loss)return base(clamp(r/l.total));const ta=UT*T;const s=r<ta?r:(r<ta+loss?ta:r-loss);return base(clamp(s/T));};
const SPAN=NEAR-FAR-140;
const place=(d)=>{if(POOL===50)return{y:NEAR-70-d*SPAN/50,rot:0};const PY=SPAN/25;const m=d%50;return{y:m<=25?NEAR-70-m*PY:FAR+70+(m-25)*PY,rot:m<=25?180*clamp((m-24.4)/1.2):180*(1-clamp((m-49.4)/1.2))};};
window.render=(t)=>{
  const race=Math.max(0,(t-R0)*RATE);
  $('clock').textContent=fmt(Math.min(race,END));
  L.forEach((l,i)=>{
    let d,fin,moving;
    if(LOOP){const r=t<R0?0:(t-R0);d=(l.offset*l.speed+r*l.speed*(t<${cfg.fast?7.4:12.3}?1:0))%50*1;fin=false;moving=t>=R0&&t<${cfg.fast?7.4:12.3};d=(l.offset*l.speed+Math.min(Math.max(t-R0,0),${cfg.fast?7.4:12.3}-R0)*l.speed*5.2)%50;}
    else{d=Math.min(distRace(race,l),50);fin=race>=l.total;moving=race>0&&!fin;}
    const p=place(d);const g=$('s'+i);g.setAttribute('transform','translate('+LX[i]+','+p.y+') rotate('+p.rot+')');
    const ph=(LOOP?(t*7+i):race*(7.6-i*.4))*(moving?1:0);
    if(l.stroke==='breast'){const c=Math.cos(ph*.8).toFixed(3);$('s'+i+'a').setAttribute('transform','rotate('+(Math.sin(ph*.8)*40)+',0,0)');$('s'+i+'b').setAttribute('transform','rotate('+(-Math.sin(ph*.8)*40)+',0,0)');}
    else{$('s'+i+'a').setAttribute('transform','scale(1,'+Math.cos(ph).toFixed(3)+')');$('s'+i+'b').setAttribute('transform','scale(1,'+Math.cos(ph+Math.PI).toFixed(3)+')');}
    $('s'+i+'k').setAttribute('transform','translate(0,'+Math.sin(ph*3)*5+')');
    const wk=$('w'+i),len=moving?160:0,up=p.rot<90;wk.setAttribute('y',up?p.y+90:p.y-90-len);wk.setAttribute('height',len);wk.setAttribute('transform',up?'':'rotate(180,'+LX[i]+','+(p.y-90-len/2)+')');
    const tg=$('t'+i);if(tg){tg.style.left=LX[i]+'px';tg.style.top=(up?p.y-215:p.y+165)+'px';
      tg.textContent=LOOP?l.label+' · '+mmss(l.offset+Math.max(0,t-R0)*4):l.label+' · '+fmt(Math.min(race,l.total));
      tg.style.opacity=clamp((t-R0)/.3)*(1-clamp((t-R1-0.3)/.3));}
  });
  $('causg').setAttribute('transform','translate('+(Math.sin(t*.6)*30)+','+(t*14%60)+')');
  const hk=1-clamp((t-R0+0.4)/.35);$('hook').style.opacity=hk;$('hook').style.transform='translateY('+(1-hk)*-40+'px)';
  const gp=clamp((t-R1-0.4)/.35)*(1-clamp((t-${cfg.fast?7.4:12.3})/.3));const gap=$('gap');if(gap){gap.style.opacity=gp;gap.style.transform='scale('+(0.94+0.06*ease((t-R1-0.4)/.4))+')';}
  $('shade').style.opacity=Math.max(hk,gap?gp:0);
  ${cfg.custom ? customJs[cfg.custom] : ''}
  const e=clamp((t-${cfg.fast?7.4:12.3})/.35);$('end').style.opacity=e;$('cta').style.transform='translateY('+(1-ease((t-${cfg.fast?7.9:12.8})/.4))*60+'px)';$('cta').style.opacity=clamp((t-${cfg.fast?7.9:12.8})/.3);
};
</script></body></html>`;
};

const [name, ...times] = process.argv.slice(2);
const names = name === 'hepsi' ? Object.keys(REELS) : [name];
if (!names.every((n) => REELS[n])) throw new Error(`Ad seç: ${Object.keys(REELS).join(', ')}, hepsi`);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
for (const n of names) {
  const cfg = REELS[n];
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => { throw e; });
  await page.setContent(html(n, cfg));
  await page.evaluate(() => document.fonts.ready);
  if (times.length) {
    for (const t of times.map(Number)) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: resolve(OUT, `hv-${n}-${t}.png`) }); }
    await page.close(); continue;
  }
  const FILE = resolve(OUT, `havuz-${n}.mp4`); const silent = `${FILE}.video.mp4`;
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))));
  const SEC = cfg.fast ? 10.5 : SECONDS;
  for (let f = 0; f < FPS * SEC; f += 1) {
    await page.evaluate((t) => window.render(t), f / FPS);
    if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; await page.close();
  const music = `${FILE}.wav`;
  compose(music, { bpm: 128, energies: [2, 3, 3, 3, 3, 2, 3, 3], seed: cfg.seed, transpose: (cfg.seed % 5) - 2, tail: 1.5 });
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=out:st=${SEC - 1}:d=1,loudnorm=I=-14:TP=-1.2:LRA=11`, '-c:a', 'aac', '-b:a', '160k', '-t', String(SEC), '-movflags', '+faststart', FILE]);
  rmSync(silent); rmSync(music);
  console.log(FILE);
}
await browser.close();
