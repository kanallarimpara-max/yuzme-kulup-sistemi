import { describe, expect, it } from 'vitest';
import { coachGrid } from './coachGrid';

const draft = { weekdays: [2], startTime: '17:00', endTime: '18:30', startDate: '2026-12-01', endDate: '2027-02-01' };
const slots = [{ coachId: 'c1', branchId: 'b1', weekday: 2, hour: 17 }, { coachId: 'c1', branchId: 'b2', weekday: 3, hour: 10 }];
const lessons = [
  { id: 'L1', name: 'Gelişim', coachIds: ['c1'], weekdays: [4], startTime: '15:00', endTime: '16:00', startDate: '2026-11-01', endDate: '2027-01-01' },
  { id: 'L2', name: 'Eski', coachIds: ['c1'], weekdays: [5], startTime: '15:00', endTime: '16:00', startDate: '2026-01-01', endDate: '2026-06-01' },
  { id: 'L3', name: 'Başkası', coachIds: ['c2'], weekdays: [1], startTime: '15:00', endTime: '16:00', startDate: '2026-11-01', endDate: '2027-01-01' },
];

describe('coachGrid', () => {
  const g = coachGrid('c1', 'b1', draft, slots, lessons);
  it('işaretli saat bu şubede müsaittir, başka şubenin işareti sayılmaz', () => {
    expect(g['2-17'].state).toBe('musait');
    expect(g['3-10'].state).toBe('bos');
  });
  it('tarihi çakışan kendi dersi dolu, adıyla', () => {
    expect(g['4-15']).toMatchObject({ state: 'dolu', lesson: 'Gelişim' });
  });
  it('bitmiş ders ve başka antrenörün dersi dolu sayılmaz', () => {
    expect(g['5-15'].state).toBe('bos');
    expect(g['1-15'].state).toBe('bos');
  });
  it('formdaki ders saatleri işaretlenir (17:00–18:30 → 17 ve 18)', () => {
    expect(g['2-17'].draft).toBe(true);
    expect(g['2-18'].draft).toBe(true);
    expect(g['2-19'].draft).toBe(false);
    expect(g['3-17'].draft).toBe(false);
  });
  it('kaydedilmiş ders kendi düzenlemesinde dolu görünmez', () => {
    expect(coachGrid('c1', 'b1', { ...draft, id: 'L1' }, slots, lessons)['4-15'].state).toBe('bos');
  });
});
