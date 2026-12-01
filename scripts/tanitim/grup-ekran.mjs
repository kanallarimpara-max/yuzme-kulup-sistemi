// "Yüzme kulübü grubu" Reels'i için yerel demo kulübünden (kurgusal veri) gerçek uygulama ekranlarını çeker.
// Önce: e2e sunucusu, demo-kulup.mjs --emulator ve demo-ozellikler.mjs --emulator
// Kullanım: node scripts/tanitim/grup-ekran.mjs   (çıktı: tanitim-videolari/kaynak/grup/*.png)
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const OUT = resolve('tanitim-videolari', 'kaynak', 'grup');
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:5175/#';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 400, height: 3000 }, deviceScaleFactor: 2.5, hasTouch: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
await ctx.addInitScript(() => localStorage.setItem('yuzme-tema', 'light'));
const p = await ctx.newPage();
await p.goto(`${BASE}/giris`);
await p.locator('input[type=email]').fill('veli2@kulvar360.test');
await p.locator('input[type=password]').fill(process.env.DEMO_PASSWORD);
await p.keyboard.press('Enter');
await p.waitForURL(/#\/panel/);
await p.waitForTimeout(2500);
const go = async (route) => { await p.evaluate((x) => { location.hash = x; }, route); await p.waitForTimeout(2500); };
// Uzun görünüm: alt menü kartların üstüne gelmez.
const shot = async (name, locator) => {
  await locator.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await locator.screenshot({ path: resolve(OUT, `${name}.png`) });
  console.log(name, await locator.boundingBox(), (await locator.innerText()).replace(/\s+/g, ' ').slice(0, 260));
};
await shot('ders', p.locator('main section.card', { hasText: 'Bugünün programı' }).first());
await go('/sporcularim');
await shot('kulvar', p.locator('.race-card').first());
const child = p.locator('main section.card.stack', { hasText: 'Performans Takımı' }).filter({ hasText: 'Toplam aidat' }).first();
console.log(await child.evaluate((e) => [...e.children].map((c, i) => `${i}:${c.tagName}.${c.className}:${c.innerText.replace(/\s+/g, ' ').slice(0, 70)}`)));
const fee = await child.locator(':scope > .stats').first().boundingBox();
const next = await child.locator(':scope > p', { hasText: 'Sonraki taksit' }).first().boundingBox();
await p.screenshot({ path: resolve(OUT, 'aidat.png'), clip: { x: fee.x, y: fee.y, width: fee.width, height: next.y + next.height - fee.y + 4 } });
await shot('beceri', child.locator('*', { hasText: 'Beceri karnesi' }).last().locator('xpath=ancestor-or-self::*[self::section or self::div or self::details][1]'));
await browser.close();
