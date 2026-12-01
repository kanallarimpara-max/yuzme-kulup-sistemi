import { describe, expect, it } from 'vitest';
import { inOrder, menuDays, prepareAfterSave, type MenuReview } from './worker';
import { istanbulDate } from './format';

const review = (needed: boolean) => ({ needed } as MenuReview);
const later = (k: number) => new Date(Date.parse(`${istanbulDate()}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10);

describe('antrenman kaydından sonra menü', () => {
  it('menü hatası kayıt sonucunu bozmaz', async () => {
    await expect(prepareAfterSave('l1', [later(0)], async () => { throw Error('kapalı'); }))
      .resolves.toBe('Antrenman kaydedildi. Menü hazırlanamadı; sezon sayfasında yeniden deneyin.');
  });

  it('aynı günü bir kez hazırlar', async () => {
    const days: string[] = [];
    await prepareAfterSave('l1', [later(0), later(0), later(1)], async (x) => { days.push(x.date); return review(true); });
    expect(days).toEqual([later(0), later(1)]);
  });

  it('menü gerekince onay bekler, gerekmeyince söz etmez', async () => {
    await expect(prepareAfterSave('l1', [later(0)], async () => review(true))).resolves.toBe('Antrenman kaydedildi. Menü sezon sayfasında onayınızı bekliyor.');
    await expect(prepareAfterSave('l1', [later(0)], async () => review(false))).resolves.toBe('Antrenman kaydedildi.');
  });

  it('geçmiş, çok uzak ve dersi olmayan antrenman için istek göndermez', async () => {
    const run = async () => { throw Error('çağrılmamalı'); };
    await expect(prepareAfterSave('l1', [later(-1), later(61)], run)).resolves.toBe('Antrenman kaydedildi.');
    await expect(prepareAfterSave('', [later(0)], run)).resolves.toBe('Antrenman kaydedildi.');
  });
});

it('aynı günün istekleri sırayla gider, hata sonrakini durdurmaz', async () => {
  const log: string[] = [];
  const job = (name: string, ms: number, fail = false) => () => new Promise<string>((resolve, reject) => {
    log.push(`${name} başladı`);
    setTimeout(() => { log.push(`${name} bitti`); if (fail) reject(Error(name)); else resolve(name); }, ms);
  });
  const first = inOrder('l1/gün', job('a', 15, true));
  const second = inOrder('l1/gün', job('b', 1));
  await expect(first).rejects.toThrow('a');
  await expect(second).resolves.toBe('b');
  expect(log).toEqual(['a başladı', 'a bitti', 'b başladı', 'b bitti']);
});

it('bugün, yarın ve uygun seçili gün hazırlanır', () => {
  expect(menuDays('2026-12-01', '2026-12-01')).toEqual(['2026-12-01', '2026-12-02']);
  expect(menuDays('2026-12-01', '2026-12-20')).toEqual(['2026-12-01', '2026-12-02', '2026-12-20']);
  expect(menuDays('2026-12-01', '2026-11-30')).toEqual(['2026-12-01', '2026-12-02']);
  expect(menuDays('2026-12-01', '2027-01-30')).toEqual(['2026-12-01', '2026-12-02', '2027-01-30']);
  expect(menuDays('2026-12-01', '2027-01-31')).toEqual(['2026-12-01', '2026-12-02']);
});

it('Türkiye tarihi gece yarısı değişir', () => {
  expect(istanbulDate(new Date('2026-12-01T20:59:59Z'))).toBe('2026-12-01');
  expect(istanbulDate(new Date('2026-12-01T21:00:00Z'))).toBe('2026-12-02');
});
