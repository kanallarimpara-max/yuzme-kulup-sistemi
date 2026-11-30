import { describe, expect, it } from 'vitest';
import { setSummary, toKurus, upcomingFirst } from './format';
import { laneElapsed, startLane } from './timer';

describe('para girişi', () => {
  it.each([
    ['1500', 150000], ['1.500', 150000], ['1.500,50', 150050], ['12,5', 1250], ['12.5', 1250],
    ['1.250.000', 125000000], ['₺ 2.000', 200000], ['', 0], ['abc', 0], ['-5', 0],
  ])('%s', (text, kurus) => expect(toKurus(text)).toBe(kurus));
});

describe('antrenman listesi', () => {
  it('art arda gelen aynı setleri birleştirir, araya giren farklı seti korur', () => {
    const one = (distance: number, stroke: string, reps = 1) => ({ reps, distance, stroke });
    expect(setSummary([...Array.from({ length: 12 }, () => one(25, 'Serbest')), one(50, 'Sırt', 4), one(25, 'Serbest')])).toBe('12×25 Serbest, 4×50 Sırt, 1×25 Serbest');
    expect(setSummary([])).toBe('');
  });
  it('bugünü ve yaklaşanı önce, geçmişi ve tarihsizi sonra gösterir', () => {
    const rows = [{ date: '2026-12-10' }, { date: '2026-11-20' }, { date: '2026-12-01' }, {}, { date: '2026-11-29' }];
    expect(upcomingFirst(rows, '2026-12-01').map((r) => r.date)).toEqual(['2026-12-01', '2026-12-10', '2026-11-29', '2026-11-20', undefined]);
  });
});

describe('kronometre', () => {
  it('çalışan kulvara tekrar başlat denince süre geri sarılmaz', () => {
    const running = startLane({ status: 'idle', startedAt: null, offsetMs: 0 }, 1000);
    expect(laneElapsed(startLane(running, 6000), 6000)).toBe(5000);
  });
});
