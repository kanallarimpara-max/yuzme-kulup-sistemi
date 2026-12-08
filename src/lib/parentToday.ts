import { slotsOn, type LessonSlot } from './lessonSlots';
/** Veli panelindeki "sıradaki ders" hesabı. Tarihler İstanbul günüdür (YYYY-MM-DD), saat "SS:DD". */
export function nextLessonDate(
  lesson: { weekdays: number[]; startDate: string; endDate: string; startTime?: string; endTime: string; slots?: LessonSlot[] },
  today: string,
  nowTime: string,
): string | null {
  if (!lesson.weekdays.length) return null;
  const start = today > lesson.startDate ? today : lesson.startDate;
  const day = new Date(`${start}T12:00:00Z`);
  for (let i = 0; i < 8; i += 1) {
    const iso = day.toISOString().slice(0, 10);
    if (iso > lesson.endDate) return null;
    // Günün bütün seansları bittiyse (sabah ve akşam) sonraki güne geçilir.
    const todays = slotsOn({ ...lesson, startTime: lesson.startTime ?? '' }, day.getUTCDay());
    const passed = iso === today && todays.every((s) => nowTime >= s.endTime);
    if (todays.length && !passed) return iso;
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return null;
}
