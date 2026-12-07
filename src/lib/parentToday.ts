/** Veli panelindeki "sıradaki ders" hesabı. Tarihler İstanbul günüdür (YYYY-MM-DD), saat "SS:DD". */
export function nextLessonDate(
  lesson: { weekdays: number[]; startDate: string; endDate: string; endTime: string },
  today: string,
  nowTime: string,
): string | null {
  if (!lesson.weekdays.length) return null;
  const start = today > lesson.startDate ? today : lesson.startDate;
  const day = new Date(`${start}T12:00:00Z`);
  for (let i = 0; i < 8; i += 1) {
    const iso = day.toISOString().slice(0, 10);
    if (iso > lesson.endDate) return null;
    const passed = iso === today && nowTime >= lesson.endTime;
    if (lesson.weekdays.includes(day.getUTCDay()) && !passed) return iso;
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return null;
}
