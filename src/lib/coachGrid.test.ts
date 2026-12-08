import { describe, expect, it } from 'vitest';
import { coachGrid, pickSlot } from './coachGrid';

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

describe('pickSlot', () => {
  const cur = [{ weekday: 1, startTime: '06:00', endTime: '09:00' }];
  it('aynı güne ikinci seans ekler, süreyi son seanstan alır', () => {
    expect(pickSlot(cur, 1, 17)).toEqual([...cur, { weekday: 1, startTime: '17:00', endTime: '20:00' }]);
  });
  it('başka güne farklı saatte seans ekler', () => {
    expect(pickSlot(cur, 6, 14).at(-1)).toEqual({ weekday: 6, startTime: '14:00', endTime: '17:00' });
  });
  it('seansın kapsadığı hücreye tıklamak o seansı kaldırır', () => {
    expect(pickSlot(cur, 1, 8)).toEqual([]);
  });
  it('boş listede bir saatlik seans açar, bitiş gece yarısını aşmaz', () => {
    expect(pickSlot([], 0, 20)).toEqual([{ weekday: 0, startTime: '20:00', endTime: '21:00' }]);
    expect(pickSlot([{ weekday: 2, startTime: '10:00', endTime: '13:00' }], 2, 22).at(-1)).toEqual({ weekday: 2, startTime: '22:00', endTime: '23:59' });
  });
});
describe('coachGrid seanslar', () => {
  it('aynı gün iki seans ve dolu ders seansları ayrı işlenir', () => {
    const d = { ...draft, weekdays: [1], slots: [{ weekday: 1, startTime: '06:00', endTime: '07:00' }, { weekday: 1, startTime: '17:00', endTime: '18:00' }] };
    const other = { id: 'L9', name: 'Çift', coachIds: ['c1'], weekdays: [3], startTime: '08:00', endTime: '09:00', startDate: '2026-11-01', endDate: '2027-01-01', slots: [{ weekday: 3, startTime: '08:00', endTime: '09:00' }, { weekday: 5, startTime: '19:00', endTime: '20:00' }] };
    const g2 = coachGrid('c1', 'b1', d, slots, [other]);
    expect([g2['1-6'].draft, g2['1-17'].draft, g2['1-12'].draft]).toEqual([true, true, false]);
    expect([g2['3-8'].state, g2['5-19'].state, g2['3-19'].state]).toEqual(['dolu', 'dolu', 'bos']);
  });
});
