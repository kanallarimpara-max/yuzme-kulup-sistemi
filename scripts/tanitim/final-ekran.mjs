// "50 m kulüp yönetimi finali" filmi için yerel demo kulübünden (kurgusal veri) güncel uygulama ekranlarını çeker.
// Önce: e2e sunucusu, demo-kulup.mjs --emulator ve demo-ozellikler.mjs --emulator
// Kullanım: node scripts/tanitim/final-ekran.mjs   (çıktı: tanitim-videolari/kaynak/final/*.png)
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const OUT = resolve('tanitim-videolari', 'kaynak', 'final');
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:5175/#';
const SHOTS = [
  ['yonetici', [['panel', '/panel'], ['finans', '/finans'], ['dersler', '/dersler'], ['performans', '/performans']]],
  ['antrenor1', [['yoklama', '/yoklama'], ['antrenman', '/antrenman'], ['ogrencilerim', '/ogrencilerim']]],
  ['veli2', [['sporcularim', '/sporcularim']]],
];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
for (const [user, pages] of SHOTS) {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 1500 }, deviceScaleFactor: 2.2, hasTouch: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  await ctx.addInitScript(() => localStorage.setItem('yuzme-tema', 'light'));
  const p = await ctx.newPage();
  await p.goto(`${BASE}/giris`);
  await p.locator('input[type=email]').fill(`${user}@kulvar360.test`);
  await p.locator('input[type=password]').fill(process.env.DEMO_PASSWORD);
  await p.keyboard.press('Enter');
  await p.waitForURL(/#\/panel/);
  await p.waitForTimeout(2500);
  for (const [name, route] of pages) {
    await p.evaluate((x) => { location.hash = x; }, route);
    await p.waitForTimeout(2800);
    // Yoklama yalnız işaretlenir, kaydedilmez.
    if (name === 'yoklama') for (let i = 0; i < 4; i += 1) await p.locator('main button', { hasText: i === 2 ? 'İzinli' : /^Geldi$/ }).nth(i).click();
    await p.screenshot({ path: resolve(OUT, `${name}.png`) });
    console.log(name, (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160));
  }
  await ctx.close();
}
await browser.close();
