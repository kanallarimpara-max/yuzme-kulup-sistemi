import { describe, expect, it } from 'vitest';
import { inOrder, menuDays, menuLoader, prepareAfterSave, menuPreparationMessage, type MenuReview, type MenuState, type TodayMenu } from './worker';
import { istanbulDate } from './format';

const review = (needed: boolean) => ({ needed } as MenuReview);
it('menü hazırlama boş, engelli, kurallı ve AI sonuçlarını ayırt eder', () => {
  const base = { needed: true, ai: true, note: '', children: [{ blocked: '' }] } as MenuReview;
  expect(menuPreparationMessage({ ...base, needed: false, note: 'Önce antrenmanı kaydedin.' })).toBe('Önce antrenmanı kaydedin.');
  expect(menuPreparationMessage({ ...base, children: [{ blocked: 'Alerji eksik' }] as MenuReview['children'] })).toContain('eksik bilgileri');
  expect(menuPreparationMessage({ ...base, ai: false })).toContain('yapay zekâ analizi kullanılmadı');
  expect(menuPreparationMessage(base)).toContain('yeniden analiz etti');
  expect(menuPreparationMessage(base)).toContain('aynı kalabilir');
});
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

describe('veli menüsü', () => {
  const menu = (date: string, food: string): TodayMenu => ({ date, menu: { meals: [{ when: '', label: 'Öğle', foods: [food] }], plan: '' } });
  const setup = () => {
    const seen: MenuState[] = [];
    const waiting: Array<{ resolve: (m: TodayMenu) => void; reject: (e: Error) => void }> = [];
    const clock = { day: '2026-12-01' };
    const loader = menuLoader(() => new Promise<TodayMenu>((resolve, reject) => { waiting.push({ resolve, reject }); }), () => clock.day, (x) => seen.push(x));
    return { seen, waiting, clock, loader };
  };

  it('yenilerken eski menüyü hemen gizler', async () => {
    const { seen, waiting, loader } = setup();
    const first = loader.refresh();
    waiting[0].resolve(menu('2026-12-01', 'Pirinç'));
    await first;
    expect(seen.at(-1)).toEqual({ kind: 'ready', menu: menu('', 'Pirinç').menu });
    void loader.refresh();
    expect(seen.at(-1)).toEqual({ kind: 'loading' });
  });

  it('yalnız son isteğin yanıtını gösterir', async () => {
    const { seen, waiting, loader } = setup();
    const old = loader.refresh();
    const last = loader.refresh();
    waiting[1].resolve(menu('2026-12-01', 'Yeni'));
    await last;
    waiting[0].resolve(menu('2026-12-01', 'Eski'));
    await old;
    expect(seen.at(-1)).toEqual({ kind: 'ready', menu: menu('', 'Yeni').menu });
  });

  it('gece yarısını geçen veya başka güne ait yanıtı göstermez', async () => {
    const { seen, waiting, clock, loader } = setup();
    const late = loader.refresh();
    clock.day = '2026-12-02';
    waiting[0].resolve(menu('2026-12-01', 'Dün'));
    await late;
    expect(seen.at(-1)).toEqual({ kind: 'ready', menu: null });
    const wrong = loader.refresh();
    waiting[1].resolve(menu('2026-12-01', 'Dün'));
    await wrong;
    expect(seen.at(-1)).toEqual({ kind: 'ready', menu: null });
  });

  it('bağlantı hatasında menü kalmaz, çocuk değişince gelen yanıt yok sayılır', async () => {
    const { seen, waiting, loader } = setup();
    const failed = loader.refresh();
    waiting[0].reject(Error('bağlantı yok'));
    await failed;
    expect(seen.at(-1)).toEqual({ kind: 'error' });
    const gone = loader.refresh();
    const count = seen.length;
    loader.stop();
    waiting[1].resolve(menu('2026-12-01', 'Önceki çocuk'));
    await gone;
    expect(seen.length).toBe(count);
  });
});
