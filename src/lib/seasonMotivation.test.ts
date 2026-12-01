import { describe, expect, it } from 'vitest';
import { motivation, newBest, raceSummary } from './seasonMotivation';
import type { SwimResult } from './types';

const DAYS = ['2026-12-01', '2026-12-02', '2026-12-03'];
const BAD = /kilo|zayıfla|yenmelisin|mecbursun|başarısız|hayal kırıklığı|diğer sporcu|rakibinden|depresyon/i;
const PHASES = [null, 'base', 'specific', 'taper', 'race', 'recovery', 'past'] as const;

describe('motivasyon', () => {
  it('mesaj güne göre değişir, baskı dili içermez', () => {
    for (const phase of PHASES) for (const extra of [{ streak: 0, pb: false }, { streak: 3, pb: false }, { streak: 0, pb: true }]) {
      const text = DAYS.map((date) => motivation({ name: 'Ada', phase, date, ...extra }));
      expect(new Set(text).size).toBe(3);
      for (const t of text) {
        expect(t).toContain('Ada');
        expect(t).not.toMatch(BAD);
      }
    }
  });

  it('her dönemin genel mesajı farklıdır', () => {
    const text = PHASES.flatMap((phase) => DAYS.map((date) => motivation({ name: 'Ada', phase, date, streak: 0, pb: false })));
    expect(new Set(text).size).toBe(PHASES.length * DAYS.length);
  });

  it('gelişim ve devam mesajını kullanır', () => {
    for (const date of DAYS) {
      expect(motivation({ name: 'Ada', phase: 'base', date, streak: 5, pb: true })).toContain('yeni kişisel rekor');
      expect(motivation({ name: 'Ada', phase: 'base', date, streak: 3, pb: false })).toContain('3 derse');
      expect(motivation({ name: 'Ada', phase: 'base', date, streak: 2, pb: false })).not.toContain('derse');
    }
  });
});

describe('yarış özeti', () => {
  it('yarış hazırlığını tek cümleyle anlatır', () => {
    expect(raceSummary('taper', 11)).toBe('Yarışa 11 gün var. Antrenman azalıyor, dinlenme artıyor.');
    expect(raceSummary('race', 3)).toContain('Yarışa 3 gün var.');
    expect(raceSummary(null, null)).toBe('Henüz yarış hedefi yok.');
  });

  it('yarış başladıysa veya bittiyse gün saymaz', () => {
    expect(raceSummary('race', 0)).toMatch(/^Yarış zamanı\./);
    for (const [phase, left] of [['race', 0], ['race', -1], ['recovery', -1], ['past', -5], ['recovery', null]] as const) expect(raceSummary(phase, left)).not.toContain('gün var');
  });
});

describe('yeni kişisel rekor', () => {
  const row = (date: string, timeMs: number, more: Partial<SwimResult> = {}): SwimResult => ({ id: date + timeMs, clubId: 'c1', studentId: 's1', stroke: 'serbest', distance: 50, timeMs, date, source: 'tyf', kind: 'yaris', pool: '25m', ...more });
  it('bu ayki yarış, aynı branşın önceki en iyisinden hızlıysa rekordur', () => {
    expect(newBest([row('2026-11-01', 34000), row('2026-12-01', 33000)], '2026-12')).toBe(true);
    expect(newBest([row('2026-11-01', 33000), row('2026-12-01', 34000)], '2026-12')).toBe(false);
    expect(newBest([row('2026-12-01', 33000)], '2026-12')).toBe(false);
  });
  it('farklı stil, mesafe, havuz veya antrenman derecesiyle karşılaştırmaz', () => {
    const before = row('2026-11-01', 34000);
    for (const more of [{ stroke: 'sirt' }, { distance: 25 }, { pool: '50m' }, { kind: 'antrenman' }] as Array<Partial<SwimResult>>) expect(newBest([before, row('2026-12-01', 20000, more)], '2026-12')).toBe(false);
  });
});
