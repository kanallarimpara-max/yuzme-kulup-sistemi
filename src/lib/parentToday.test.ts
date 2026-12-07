import { describe, expect, it } from 'vitest';
import { nextLessonDate } from './parentToday';

// 2026-12-08 salı (getDay 2).
const lesson = { weekdays: [2, 4], startDate: '2026-09-01', endDate: '2027-01-31', endTime: '18:00' };

describe('nextLessonDate', () => {
  it('bugün ders günüyse ve ders bitmediyse bugünü verir', () => {
    expect(nextLessonDate(lesson, '2026-12-08', '17:00')).toBe('2026-12-08');
  });
  it('bugünkü ders bittiyse bir sonraki ders gününü verir', () => {
    expect(nextLessonDate(lesson, '2026-12-08', '18:30')).toBe('2026-12-10');
  });
  it('dönem başlamadıysa ilk ders gününü verir', () => {
    expect(nextLessonDate({ ...lesson, startDate: '2026-12-14' }, '2026-12-08', '09:00')).toBe('2026-12-15');
  });
  it('dönem bittiyse null verir', () => {
    expect(nextLessonDate({ ...lesson, endDate: '2026-12-07' }, '2026-12-08', '09:00')).toBeNull();
    expect(nextLessonDate({ ...lesson, weekdays: [] }, '2026-12-08', '09:00')).toBeNull();
  });
});
