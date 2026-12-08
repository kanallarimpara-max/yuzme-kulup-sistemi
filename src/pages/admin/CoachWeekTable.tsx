import { useState } from 'react';
import { coachGrid, GRID_HOURS } from '../../lib/coachGrid';
import { WEEKDAYS } from '../../lib/format';
import type { AvailabilitySlot } from '../../lib/rules';
import type { Lesson, User } from '../../lib/types';

type Draft = { weekdays: number[]; startTime: string; endTime: string; startDate: string; endDate: string; slots?: import('../../lib/lessonSlots').LessonSlot[] };

/** Ders açarken seçilen antrenörün haftası: müsait, dolu (başka ders) ve bu formdaki ders. Ders kayıtları canlı gelir. */
export function CoachWeekTable({ coaches, branchId, draft, slots, lessons, onPick }: { coaches: User[]; branchId: string; draft: Draft; slots: AvailabilitySlot[]; lessons: Lesson[]; onPick?: (coachId: string, weekday: number, hour: number) => void }) {
  const [picked, setPicked] = useState('');
  const coach = coaches.find((c) => c.id === picked) ?? coaches[0];
  if (!coach || !branchId) return <p className="muted">Antrenörün haftalık tablosu için şube seçin.</p>;
  const grid = coachGrid(coach.id, branchId, draft, slots, lessons);
  const hours = GRID_HOURS.filter((h) => WEEKDAYS.some((d) => grid[`${d.value}-${h}`].state !== 'bos' || grid[`${d.value}-${h}`].draft));
  const shown = hours.length ? GRID_HOURS.filter((h) => h >= Math.min(...hours) && h <= Math.max(...hours)) : GRID_HOURS.filter((h) => h >= 8 && h <= 20);
  return (
    <div className="stack coach-week">
      <div className="chips" role="tablist" aria-label="Antrenör">{coaches.map((c) => (
        <button type="button" role="tab" key={c.id} aria-selected={c.id === coach.id} className={c.id === coach.id ? 'chip on' : 'chip'} onClick={() => setPicked(c.id)}>{c.name}</button>
      ))}</div>
      <div className="table-wrap"><table className="slot-table">
        <thead><tr><th>Saat</th>{WEEKDAYS.map((d) => <th key={d.value}>{d.short}</th>)}</tr></thead>
        <tbody>{shown.map((hour) => (
          <tr key={hour}>
            <th>{String(hour).padStart(2, '0')}:00</th>
            {WEEKDAYS.map((d) => {
              const cell = grid[`${d.value}-${hour}`];
              const clash = cell.draft && cell.state === 'dolu';
              const label = cell.state === 'dolu' ? `Dolu: ${cell.lesson}` : cell.state === 'musait' ? 'Müsait' : '';
              const cls = `slot cell ${cell.state}${cell.draft ? ' draft' : ''}${clash ? ' clash' : ''}`;
              const text = clash ? 'Çakışma' : cell.state === 'dolu' ? cell.lesson : cell.draft ? 'Bu ders' : cell.state === 'musait' ? '✓' : '';
              const title = `${d.long} ${hour}:00 ${label}${cell.draft ? ' · bu ders' : ''}`;
              // Müsait hücre forma gün ve saati yazar; seçili ders hücresi o günü kaldırır.
              const pickable = onPick && cell.state !== 'dolu' && (cell.state === 'musait' || cell.draft);
              return <td key={d.value}>{pickable
                ? <button type="button" className={`${cls} pick`} title={cell.draft ? `${title} · seansı kaldırmak için tıkla` : `${title} · seans eklemek için tıkla`} aria-label={cell.draft ? `${d.long} ${hour}:00 seansını kaldır` : `${d.long} ${hour}:00 saatine seans ekle`} onClick={() => onPick(coach.id, d.value, hour)}>{text}</button>
                : <span className={cls} title={title}>{text}</span>}</td>;
            })}
          </tr>
        ))}</tbody>
      </table></div>
      {onPick && <p className="muted">Yeşil müsait hücreye tıkla: o gün o saatte seans eklenir, antrenör derse eklenir. "Bu ders" hücresine tıklamak o seansı kaldırır. Aynı güne sabah ve akşam seansı ekleyebilirsin.</p>}
      <p className="muted legend"><span className="slot cell musait">✓</span> müsait <span className="slot cell dolu">Ders</span> dolu <span className="slot cell bos draft">Bu ders</span> açtığın ders <span className="slot cell dolu draft clash">Çakışma</span> aynı saatte başka dersi var</p>
    </div>
  );
}
