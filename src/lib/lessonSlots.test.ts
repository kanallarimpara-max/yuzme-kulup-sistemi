import { describe, expect, it } from 'vitest';
import { lessonSlots, normalizeSlots, scheduleLabel, slotOverlaps, slotsOn } from './lessonSlots';
import { coachFit, lessonDates, lessonSessions, lessonsAt } from './rules';
import { attendanceKey, isSessionDoc } from './lessonSlots';

const perf = {
  id: 'P', coachIds: ['c1'], startDate: '2026-12-07', endDate: '2027-01-31',
  ...normalizeSlots([
    { weekday: 1, startTime: '17:00', endTime: '20:00' },
    { weekday: 1, startTime: '06:00', endTime: '09:00' },
    { weekday: 6, startTime: '14:00', endTime: '15:00' },
  ]),
};

describe('lessonSlots', () => {
  it('eski ders (seans listesi yok) her gün aynı saattir', () => {
    expect(lessonSlots({ weekdays: [5, 1], startTime: '10:00', endTime: '11:00' })).toEqual([
      { weekday: 1, startTime: '10:00', endTime: '11:00' }, { weekday: 5, startTime: '10:00', endTime: '11:00' },
    ]);
  });
  it('normalizeSlots sıralar, günleri ve ilk seansı eski alanlara yazar', () => {
    expect(perf.weekdays).toEqual([1, 6]);
    expect(perf.slots.map((s) => `${s.weekday} ${s.startTime}`)).toEqual(['1 06:00', '1 17:00', '6 14:00']);
    expect([perf.startTime, perf.endTime]).toEqual(['06:00', '09:00']);
  });
  it('aynı gün sabah ve akşam seansı ayrı döner', () => {
    expect(slotsOn(perf, 1).map((s) => s.startTime)).toEqual(['06:00', '17:00']);
    expect(slotsOn(perf, 2)).toEqual([]);
  });
  it('etiket gün gün saatleri gösterir', () => {
    expect(scheduleLabel(perf)).toBe('Pzt 06:00–09:00 + 17:00–20:00 · Cmt 14:00–15:00');
    expect(scheduleLabel({ weekdays: [1, 3], startTime: '10:00', endTime: '11:00' })).toBe('Pzt, Çar 10:00–11:00');
  });
  it('aynı gün çakışan seanslar bulunur', () => {
    expect(slotOverlaps(perf.slots)).toBe(false);
    expect(slotOverlaps([{ weekday: 1, startTime: '06:00', endTime: '09:00' }, { weekday: 1, startTime: '08:30', endTime: '10:00' }])).toBe(true);
  });
});

describe('çoklu seansla kurallar', () => {
  it('toplam seans her seansı sayar: aynı gün iki seans iki sayılır', () => {
    expect(lessonDates('2026-12-07', [1, 1, 6], 4)).toEqual(['2026-12-07', '2026-12-07', '2026-12-12', '2026-12-14']);
  });
  it('bugünkü dersler seans başına ayrı ve seans saatiyle döner', () => {
    const at = lessonsAt([perf], new Date(2026, 11, 7, 18, 0));
    expect(at.todays.map((l) => l.startTime)).toEqual(['06:00', '17:00']);
    expect(at.active?.startTime).toBe('17:00');
    expect(at.active?.endTime).toBe('20:00');
  });
  it('antrenör uygunluğu her seansın kendi saatine bakar', () => {
    const avail = [6, 7, 8, 17, 18, 19].map((hour) => ({ coachId: 'c1', branchId: 'b', weekday: 1, hour })).concat([{ coachId: 'c1', branchId: 'b', weekday: 6, hour: 14 }]);
    expect(coachFit('c1', 'b', { ...perf, id: 'yeni' }, avail, [])).toBe('uygun');
    expect(coachFit('c1', 'b', { ...perf, id: 'yeni' }, avail.slice(1), [])).toBe('musait-degil');
    const other = { id: 'O', coachIds: ['c1'], startDate: '2026-12-01', endDate: '2027-03-01', weekdays: [6], startTime: '14:30', endTime: '15:30' };
    expect(coachFit('c1', 'b', { ...perf, id: 'yeni' }, avail, [other])).toBe('cakisiyor');
    const evening = { ...other, weekdays: [1], startTime: '12:00', endTime: '13:00' };
    expect(coachFit('c1', 'b', { ...perf, id: 'yeni' }, avail, [evening])).toBe('uygun');
  });
});

describe('seans yoklaması', () => {
  it('günde tek seansta eski kimlik, iki seansta saatli kimlik', () => {
    expect(attendanceKey(perf, '2026-12-12', '14:00')).toBe('P_2026-12-12');
    expect(attendanceKey(perf, '2026-12-07', '17:00')).toBe('P_2026-12-07_1700');
  });
  it('yoklama kaydı seansına göre eşleşir; saatsiz eski kayıt tek seanslı güne aittir', () => {
    expect(isSessionDoc({ lessonId: 'P', date: '2026-12-07', startTime: '17:00' }, perf, '2026-12-07', '17:00')).toBe(true);
    expect(isSessionDoc({ lessonId: 'P', date: '2026-12-07', startTime: '06:00' }, perf, '2026-12-07', '17:00')).toBe(false);
    expect(isSessionDoc({ lessonId: 'P', date: '2026-12-07' }, perf, '2026-12-07', '06:00')).toBe(true);
    expect(isSessionDoc({ lessonId: 'P', date: '2026-12-12' }, perf, '2026-12-12', '14:00')).toBe(true);
  });
  it('rapor için seanslar tarih ve saatle sıralanır', () => {
    expect(lessonSessions({ ...perf, endDate: '2026-12-12' })).toEqual([
      { date: '2026-12-07', startTime: '06:00', endTime: '09:00' },
      { date: '2026-12-07', startTime: '17:00', endTime: '20:00' },
      { date: '2026-12-12', startTime: '14:00', endTime: '15:00' },
    ]);
  });
});
