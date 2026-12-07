import { STROKE_LABEL } from './format';
import type { Workout } from './types';

/** Worker'ın yapılı antrenman önerisi (`/ai/session`, günlük ve haftalık). */
export type AiPlanSet = { name: string; reps: number; distance: number; stroke: keyof typeof STROKE_LABEL; intervalSec: number; restSec: number; aim: string };
export type AiPlanDay = { title: string; focus: string; sets: AiPlanSet[] };
export type AiPlan = { days: AiPlanDay[] };

/** "Antrenman oluştur" formundaki bir set satırı. */
export type SetDraft = { name: string; reps: number; distance: number; stroke: string; min: number; sec: number; cs: number; restMin: number; restSec: number };

export function planToDrafts(day: AiPlanDay): SetDraft[] {
  return day.sets.map((s) => ({
    name: s.name, reps: s.reps, distance: s.distance, stroke: STROKE_LABEL[s.stroke] ?? STROKE_LABEL.serbest,
    min: Math.floor(s.intervalSec / 60), sec: s.intervalSec % 60, cs: 0, restMin: Math.floor(s.restSec / 60), restSec: s.restSec % 60,
  }));
}

/** Öneri dersin gerçek süresine göre yapılır; Worker 20-180 dakika kabul eder. */
export function lessonMinutes(start: string, end: string): number {
  const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const diff = toMin(end) - toMin(start);
  return Number.isFinite(diff) && diff > 0 ? Math.min(Math.max(diff, 20), 180) : 60;
}

/**
 * Veli, dersinin antrenmanlarını `lessonId` alanıyla görür (Firestore kuralı ve veli sorgusu).
 * Gizli antrenmanda ders `privateLessonId` alanında tutulur; böylece veliye hiç ulaşmaz.
 */
export const lessonFields = (lessonId: string, shared: boolean) => (shared ? { lessonId } : { privateLessonId: lessonId });
export const workoutLesson = (w: Workout) => w.lessonId ?? w.privateLessonId ?? '';
export const isShared = (w: Workout) => Boolean(w.lessonId);

/** Kaydın tamamı yeniden yazılır (`db.put`), bu yüzden id ve eski ders alanları çıkarılır. */
export function withSharing(w: Workout, shared: boolean): Omit<Workout, 'id'> {
  const { id: _id, lessonId: _l, privateLessonId: _p, ...rest } = w;
  const lesson = workoutLesson(w);
  return lesson ? { ...rest, ...lessonFields(lesson, shared) } : rest;
}

export function copyToDay(w: Workout, to: { date: string; lessonId: string; shared: boolean }) {
  return {
    clubId: w.clubId, coachId: w.coachId, title: w.title, sets: w.sets, ...(w.description ? { description: w.description } : {}),
    date: to.date, ...lessonFields(to.lessonId, to.shared),
  };
}
