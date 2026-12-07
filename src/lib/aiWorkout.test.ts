import { describe, expect, it } from 'vitest';
import { copyToDay, isShared, lessonMinutes, planToDrafts, withSharing, workoutLesson } from './aiWorkout';
import type { Workout } from './types';

const base: Workout = { id: 'w1', clubId: 'c1', coachId: 'u1', title: 'Kelebek günü', lessonId: 'l1', date: '2026-12-07', createdAt: 5,
  sets: [{ name: 'Ana', reps: 8, distance: 50, stroke: 'Kelebek', intervalMs: 70000, restMs: 15000 }] };

describe('yapay zekâ önerisini forma aktarma', () => {
  it('saniyeler forma dakika, saniye ve stil adı olarak geçer', () => {
    const drafts = planToDrafts({ title: 'x', focus: '', sets: [{ name: 'Ana set', reps: 8, distance: 50, stroke: 'kurbaga', intervalSec: 135, restSec: 75, aim: '' }] });
    expect(drafts).toEqual([{ name: 'Ana set', reps: 8, distance: 50, stroke: 'Kurbağa', min: 2, sec: 15, cs: 0, restMin: 1, restSec: 15 }]);
  });

  it('ders süresi dersin saatinden hesaplanır ve sınırlanır', () => {
    expect(lessonMinutes('17:00', '18:15')).toBe(75);
    expect(lessonMinutes('09:00', '09:05')).toBe(20);
    expect(lessonMinutes('', '')).toBe(60);
  });
});

describe('velilerle paylaşım', () => {
  it('paylaşılan antrenmanda ders lessonId alanındadır', () => {
    expect(isShared(base)).toBe(true);
    expect(workoutLesson(base)).toBe('l1');
  });

  it('gizlenen antrenmanda lessonId kalmaz, ders korunur', () => {
    const hidden = withSharing(base, false);
    expect(hidden).not.toHaveProperty('lessonId');
    expect(hidden).not.toHaveProperty('id');
    expect(hidden.privateLessonId).toBe('l1');
    expect(isShared({ ...hidden, id: 'w1' })).toBe(false);
    expect(workoutLesson({ ...hidden, id: 'w1' })).toBe('l1');
    expect(withSharing({ ...hidden, id: 'w1' }, true)).toMatchObject({ lessonId: 'l1' });
    expect(withSharing({ ...hidden, id: 'w1' }, true)).not.toHaveProperty('privateLessonId');
  });

  it('antrenman yeni güne ve başka derse aynı setlerle atanır', () => {
    const copy = copyToDay(base, { date: '2026-12-14', lessonId: 'l2', shared: false });
    expect(copy).toEqual({ clubId: 'c1', coachId: 'u1', title: 'Kelebek günü', sets: base.sets, date: '2026-12-14', privateLessonId: 'l2' });
  });
});
