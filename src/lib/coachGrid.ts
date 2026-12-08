import { hourSlots, type AvailabilitySlot } from './rules';

export const GRID_HOURS = Array.from({ length: 17 }, (_, i) => i + 6);
export type GridCell = { state: 'musait' | 'dolu' | 'bos'; lesson?: string; draft: boolean };
type Dated = { id?: string; weekdays: number[]; startTime: string; endTime: string; startDate: string; endDate: string };
type NamedLesson = Dated & { name: string; coachIds: string[] };

/**
 * Ders açma formundaki antrenör tablosu: gün-saat ("2-17") → müsait / dolu / boş ve formdaki dersin kapladığı saat.
 * Dolu: antrenörün tarihleri formla çakışan başka dersi (her şubede). Müsait: antrenörün bu şubede işaretlediği saat.
 */
export function coachGrid(coachId: string, branchId: string, draft: Dated, slots: AvailabilitySlot[], lessons: NamedLesson[]): Record<string, GridCell> {
  const grid: Record<string, GridCell> = {};
  const draftHours = new Set(hourSlots(draft.startTime, draft.endTime));
  for (let weekday = 0; weekday < 7; weekday += 1) {
    for (const hour of GRID_HOURS) {
      grid[`${weekday}-${hour}`] = { state: 'bos', draft: draft.weekdays.includes(weekday) && draftHours.has(hour) };
    }
  }
  for (const s of slots) {
    const cell = grid[`${s.weekday}-${s.hour}`];
    if (cell && s.coachId === coachId && s.branchId === branchId) cell.state = 'musait';
  }
  for (const l of lessons) {
    if (l.id === draft.id || !l.coachIds.includes(coachId) || l.startDate > draft.endDate || l.endDate < draft.startDate) continue;
    for (const weekday of l.weekdays) {
      for (const hour of hourSlots(l.startTime, l.endTime)) {
        const cell = grid[`${weekday}-${hour}`];
        if (cell) Object.assign(cell, { state: 'dolu', lesson: l.name });
      }
    }
  }
  return grid;
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };

/**
 * Tablodaki hücreye tıklanınca formun gün ve saati: günü ekler, başlangıcı o saate kurar, ders süresini korur.
 * Zaten seçili ders hücresine tıklanırsa o gün kaldırılır.
 */
export function pickSlot(cur: { weekdays: number[]; startTime: string; endTime: string }, weekday: number, hour: number) {
  const start = hhmm(hour * 60);
  if (cur.weekdays.includes(weekday) && cur.startTime === start) return { weekdays: cur.weekdays.filter((d) => d !== weekday), startTime: cur.startTime, endTime: cur.endTime };
  const dur = toMin(cur.endTime) - toMin(cur.startTime);
  const end = Math.min(hour * 60 + (dur > 0 ? dur : 60), 23 * 60 + 59);
  return { weekdays: [...new Set([...cur.weekdays, weekday])].sort((a, b) => a - b), startTime: start, endTime: hhmm(end) };
}
