import { hourSlots, type AvailabilitySlot } from './rules';
import { lessonSlots, type LessonSlot } from './lessonSlots';

export const GRID_HOURS = Array.from({ length: 17 }, (_, i) => i + 6);
export type GridCell = { state: 'musait' | 'dolu' | 'bos'; lesson?: string; draft: boolean };
type Dated = { id?: string; weekdays: number[]; startTime: string; endTime: string; startDate: string; endDate: string; slots?: LessonSlot[] };
type NamedLesson = Dated & { name: string; coachIds: string[] };

/**
 * Ders açma formundaki antrenör tablosu: gün-saat ("2-17") → müsait / dolu / boş ve formdaki dersin kapladığı saat.
 * Dolu: antrenörün tarihleri formla çakışan başka dersi (her şubede). Müsait: antrenörün bu şubede işaretlediği saat.
 */
export function coachGrid(coachId: string, branchId: string, draft: Dated, slots: AvailabilitySlot[], lessons: NamedLesson[]): Record<string, GridCell> {
  const grid: Record<string, GridCell> = {};
  const draftCells = new Set(lessonSlots(draft).flatMap((d) => hourSlots(d.startTime, d.endTime).map((h) => `${d.weekday}-${h}`)));
  for (let weekday = 0; weekday < 7; weekday += 1) {
    for (const hour of GRID_HOURS) {
      grid[`${weekday}-${hour}`] = { state: 'bos', draft: draftCells.has(`${weekday}-${hour}`) };
    }
  }
  for (const s of slots) {
    const cell = grid[`${s.weekday}-${s.hour}`];
    if (cell && s.coachId === coachId && s.branchId === branchId) cell.state = 'musait';
  }
  for (const l of lessons) {
    if (l.id === draft.id || !l.coachIds.includes(coachId) || l.startDate > draft.endDate || l.endDate < draft.startDate) continue;
    for (const slot of lessonSlots(l)) {
      for (const hour of hourSlots(slot.startTime, slot.endTime)) {
        const cell = grid[`${slot.weekday}-${hour}`];
        if (cell) Object.assign(cell, { state: 'dolu', lesson: l.name });
      }
    }
  }
  return grid;
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };

/**
 * Tablodaki hücreye tıklanınca seans listesi: o saati kapsayan seans varsa kaldırılır,
 * yoksa o gün o saatte yeni seans eklenir (süre son seansınki, yoksa bir saat).
 */
export function pickSlot(slots: LessonSlot[], weekday: number, hour: number): LessonSlot[] {
  const hit = slots.find((s) => s.weekday === weekday && hourSlots(s.startTime, s.endTime).includes(hour));
  if (hit) return slots.filter((s) => s !== hit);
  const last = slots.at(-1);
  const dur = last ? toMin(last.endTime) - toMin(last.startTime) : 60;
  return [...slots, { weekday, startTime: hhmm(hour * 60), endTime: hhmm(Math.min(hour * 60 + (dur > 0 ? dur : 60), 23 * 60 + 59)) }];
}
