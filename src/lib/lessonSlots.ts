// Ders seansları: bir ders haftada birden çok seans yapabilir (aynı gün sabah ve akşam, günlere göre farklı saat).
// Eski derslerde seans listesi yoktur; o zaman her seçili gün aynı başlangıç-bitiş saatindedir.

export type LessonSlot = { weekday: number; startTime: string; endTime: string };
type Timed = { weekdays: number[]; startTime: string; endTime: string; slots?: LessonSlot[] };

const SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
/** Pazartesi önce, pazar sonda sıralanır. */
const dayOrder = (d: number) => (d + 6) % 7;
const bySlot = (a: LessonSlot, b: LessonSlot) => dayOrder(a.weekday) - dayOrder(b.weekday) || a.startTime.localeCompare(b.startTime);
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };

export function lessonSlots(l: Timed): LessonSlot[] {
  const list = l.slots?.length ? l.slots : l.weekdays.map((weekday) => ({ weekday, startTime: l.startTime, endTime: l.endTime }));
  return [...list].sort(bySlot);
}

export const slotsOn = (l: Timed, weekday: number) => lessonSlots(l).filter((s) => s.weekday === weekday);

/** Kayda yazılacak alanlar: seanslar sıralı, weekdays benzersiz günler, startTime/endTime ilk seans (eski ekranlar için). */
export function normalizeSlots(slots: LessonSlot[]) {
  const sorted = [...slots].sort(bySlot);
  const first = sorted[0];
  return {
    slots: sorted,
    weekdays: [...new Set(sorted.map((s) => s.weekday))].sort((a, b) => dayOrder(a) - dayOrder(b)),
    startTime: first?.startTime ?? '',
    endTime: first?.endTime ?? '',
  };
}

/** "Pzt 06:00–09:00 + 17:00–20:00 · Cmt 14:00–15:00"; her gün aynı tek saatse "Pzt, Çar 10:00–11:00". */
export function scheduleLabel(l: Timed): string {
  const slots = lessonSlots(l);
  if (!slots.length) return '';
  const days = [...new Set(slots.map((s) => s.weekday))];
  const same = slots.length === days.length && slots.every((s) => s.startTime === slots[0].startTime && s.endTime === slots[0].endTime);
  if (same) return `${days.map((d) => SHORT[d]).join(', ')} ${slots[0].startTime}–${slots[0].endTime}`;
  return days.map((d) => `${SHORT[d]} ${slots.filter((s) => s.weekday === d).map((s) => `${s.startTime}–${s.endTime}`).join(' + ')}`).join(' · ');
}

/** Aynı gün içinde saatleri çakışan iki seans var mı? */
export const slotOverlaps = (slots: LessonSlot[]) =>
  slots.some((a, i) => slots.some((b, j) => j > i && a.weekday === b.weekday && toMin(a.startTime) < toMin(b.endTime) && toMin(b.startTime) < toMin(a.endTime)));

const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/**
 * Yoklama belgesinin ders-tarih anahtarı. Günde tek seans varsa eski biçim ("ders_tarih") korunur;
 * aynı gün birden çok seans varsa saat eklenir ("ders_tarih_1700"). Antrenör kimliği bunun arkasına eklenir.
 */
export function attendanceKey(l: Timed & { id: string }, date: string, startTime: string) {
  const multi = slotsOn(l, weekdayOf(date)).length > 1;
  return multi ? `${l.id}_${date}_${startTime.replace(':', '')}` : `${l.id}_${date}`;
}

/** Yoklama kaydı bu seansa mı ait? Saatsiz (eski) kayıt o günün ilk seansına sayılır. */
export function isSessionDoc(doc: { lessonId: string; date: string; startTime?: string }, l: Timed & { id: string }, date: string, startTime: string) {
  if (doc.lessonId !== l.id || doc.date !== date) return false;
  if (doc.startTime) return doc.startTime === startTime;
  return slotsOn(l, weekdayOf(date))[0]?.startTime === startTime;
}
