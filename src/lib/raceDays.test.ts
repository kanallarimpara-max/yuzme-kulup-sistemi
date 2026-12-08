import { describe, expect, it } from 'vitest';
import { defaultPick, pickedFields, raceOn, rangeDays, rangeText } from './raceDays';

describe('raceDays', () => {
  it('federasyon aralığındaki bütün günler', () => {
    expect(rangeDays('2026-09-29', '2026-10-02')).toEqual(['2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02']);
    expect(rangeDays('2026-10-01', '2026-10-31')).toHaveLength(31);
  });
  it('kısa yarışta bütün günler, uzun aralıkta (vize) hiçbiri hazır seçili gelir', () => {
    expect(defaultPick('2026-12-22', '2026-12-26')).toHaveLength(5);
    expect(defaultPick('2026-10-01', '2026-10-31')).toEqual([]);
    expect(defaultPick('2026-10-01', '2026-10-01')).toEqual(['2026-10-01']);
  });
  it('seçilen günlerden başlangıç, bitiş ve tarih yazısı çıkar', () => {
    expect(pickedFields(['2026-10-11', '2026-10-10', '2026-10-12'])).toEqual({
      days: ['2026-10-10', '2026-10-11', '2026-10-12'], startDate: '2026-10-10', endDate: '2026-10-12', dateText: '10 - 12 EKİM 2026',
    });
    expect(pickedFields(['2026-10-03', '2026-10-04', '2026-10-10']).dateText).toBe('3 - 4, 10 EKİM 2026');
    expect(pickedFields(['2026-09-30', '2026-10-01']).dateText).toBe('30 EYLÜL 2026, 1 EKİM 2026');
    expect(pickedFields(['2026-10-05']).dateText).toBe('5 EKİM 2026');
  });
  it('gün seçilmiş yarış yalnız o günlerde görünür; seçilmemişte aralık geçerli', () => {
    const picked = { startDate: '2026-10-10', endDate: '2026-10-17', days: ['2026-10-10', '2026-10-17'] };
    expect(raceOn(picked, '2026-10-10')).toBe(true);
    expect(raceOn(picked, '2026-10-12')).toBe(false);
    expect(raceOn({ startDate: '2026-10-10', endDate: '2026-10-12' }, '2026-10-11')).toBe(true);
  });
  it('federasyon aralığı tek parça yazılır', () => {
    expect(rangeText('2026-10-01', '2026-12-31')).toBe('1 EKİM - 31 ARALIK 2026');
    expect(rangeText('2026-10-01', '2026-10-31')).toBe('1 - 31 EKİM 2026');
    expect(rangeText('2026-12-20', '2027-01-05')).toBe('20 ARALIK 2026 - 5 OCAK 2027');
  });
});
